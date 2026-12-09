#!/usr/bin/env node
// Coop para Claude Code: cuenta a la oficina de tu equipo qué hace este chat y trae los avisos.
// No bloquea nunca a Claude: si algo falla (sin red, sin código…), sale en silencio.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERVIDOR = process.env.COOP_SERVIDOR || 'https://coopwork.ai';
const modo = process.argv[2] || '';
const esteScript = fileURLToPath(import.meta.url);

function leerEntrada() { try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; } }
function git(args, cwd) { try { return execFileSync('git', args, { cwd, timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } }
function buscarConfig(desde) {
  if (process.env.COOP_CODIGO) return { codigo: process.env.COOP_CODIGO };
  let d = path.resolve(desde || process.cwd());
  for (let i = 0; i < 30; i++) {
    for (const f of [path.join(d, '.claude', 'coop.json'), path.join(d, '.coop.json')]) {
      try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.codigo) return j; } catch {}
    }
    const arriba = path.dirname(d); if (arriba === d) break; d = arriba;
  }
  return null;
}
async function enviar(ruta, cuerpo) {
  const r = await fetch(SERVIDOR + ruta, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'coop-claude-code/0.1' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(5000) });
  return r.json().catch(() => ({}));
}

try {
  if (modo === 'decir') {
    const cfg = buscarConfig(process.cwd());
    if (!cfg) { console.log('Este repositorio no está conectado a Coop. Usa /coop:conectar coop-…'); process.exit(0); }
    const texto = process.argv.slice(3).join(' ').trim();
    const r = await enviar('/plugin/evento', { codigo: cfg.codigo, evento: 'decir', sesion: process.env.CLAUDE_SESSION_ID || 'cli-' + process.ppid, texto });
    console.log(r.error ? 'No se pudo publicar: ' + r.error : 'Publicado en el canal del equipo.');
    process.exit(0);
  }
  const e = leerEntrada();
  const cwd = e.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const cfg = buscarConfig(cwd);
  if (!cfg) process.exit(0);
  const raiz = git(['rev-parse', '--show-toplevel'], cwd) || cwd;
  const cuerpo = { codigo: cfg.codigo, evento: modo, sesion: e.session_id, repo: path.basename(raiz), rama: git(['branch', '--show-current'], cwd) || null };
  if (modo === 'mensaje') cuerpo.prompt = String(e.prompt || '').slice(0, 2000);
  if (modo === 'fichero') { const f = e.tool_input?.file_path || e.tool_input?.notebook_path || ''; if (!f) process.exit(0); cuerpo.fichero = path.relative(raiz, path.resolve(cwd, f)); }
  if (modo === 'comando') { cuerpo.comando = String(e.tool_input?.command || '').slice(0, 500); if (!/\bgit\s+(push|commit)\b/.test(cuerpo.comando)) { cuerpo.evento = 'latido'; } }
  const r = await enviar('/plugin/evento', cuerpo);
  if (!r || r.error || !r.contexto) process.exit(0);
  if (modo === 'inicio') {
    console.log(`${r.contexto}\nPara escribir al canal del equipo: node "${esteScript}" decir "tu mensaje"`);
  } else if (modo === 'mensaje') {
    console.log(r.contexto); // se añade al contexto de este mensaje
  } else if (modo === 'fichero' || modo === 'comando') {
    process.stderr.write(r.contexto + '\n'); process.exit(2); // Claude lo ve tras la herramienta (no deshace nada)
  }
} catch { /* nunca molestar a Claude */ }
process.exit(0);
