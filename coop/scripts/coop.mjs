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
// Solo el programa y la orden (npm test, git status): los argumentos pueden llevar secretos y no salen del equipo.
function comandoCorto(cmd) {
  const ts = String(cmd || '').trim().split(/\s+/).filter((x) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(x));
  const prog = (ts[0] || '').split('/').pop();
  if (!/^[a-z0-9][a-z0-9._+-]{0,30}$/i.test(prog)) return '';
  return prog + (ts[1] && /^[a-z][a-z0-9:_-]{0,24}$/i.test(ts[1]) ? ' ' + ts[1] : '');
}
async function enviar(ruta, cuerpo) {
  const r = await fetch(SERVIDOR + ruta, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'coop-claude-code/0.3' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(5000) });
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
  if (modo === 'decidir') {
    // node coop.mjs decidir aparto|sigo [fichero] [nota…]: lo que has decidido tras un aviso de Coop, en una línea del canal.
    const cfg = buscarConfig(process.cwd());
    if (!cfg) { console.log('Este repositorio no está conectado a Coop. Usa /coop:conectar coop-…'); process.exit(0); }
    const [d = '', fichero = '', ...resto] = process.argv.slice(3);
    const decision = /^(sigo|sigue|go|go_ahead|seguir)$/i.test(d) ? 'sigue' : 'aparta';
    const raiz = git(['rev-parse', '--show-toplevel'], process.cwd()) || process.cwd();
    const rel = fichero ? path.relative(raiz, path.resolve(process.cwd(), fichero)) : '';
    const r = await enviar('/plugin/evento', { codigo: cfg.codigo, evento: 'decidir', sesion: process.env.CLAUDE_SESSION_ID || '', decision, fichero: rel, texto: resto.join(' ') });
    console.log(r.error ? 'No se pudo publicar: ' + r.error : decision === 'sigue'
      ? `Publicado en el canal: sigues adelante con ${r.ruta}. Vuelve a leerlo y repite la edición (ahora pasará).`
      : `Publicado en el canal: te apartas de ${r.ruta} y ${r.otro} tiene vía libre. No lo edites ahora.`);
    process.exit(0);
  }
  const e = leerEntrada();
  const cwd = e.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const cfg = buscarConfig(cwd);
  if (!cfg) process.exit(0);
  const raiz = git(['rev-parse', '--show-toplevel'], cwd) || cwd;
  const cuerpo = { codigo: cfg.codigo, evento: modo, sesion: e.session_id, repo: path.basename(raiz), rama: git(['branch', '--show-current'], cwd) || null };
  if (e.agent_id) cuerpo.agente = String(e.agent_id); // la herramienta la ha usado un subagente
  if (modo === 'mensaje') cuerpo.prompt = String(e.prompt || '').slice(0, 2000);
  // Subagentes (herramienta Agent, antes Task): cuándo nacen, a qué se dedican y cuándo acaban.
  if (modo === 'subagente' || modo === 'subagente_vuelve') {
    cuerpo.k = e.tool_use_id || null; cuerpo.tipo = e.tool_input?.subagent_type || 'general-purpose';
    cuerpo.desc = String(e.tool_input?.description || '').slice(0, 200);
    cuerpo.bg = !!e.tool_input?.run_in_background || e.tool_response?.status === 'async_launched';
  }
  if (modo === 'subagente_inicio' || modo === 'subagente_para') { cuerpo.agente = e.agent_id || null; cuerpo.tipo = e.agent_type || null; if (!cuerpo.agente) process.exit(0); }
  if (modo === 'leer') { const f = e.tool_input?.file_path || ''; if (!f) process.exit(0); cuerpo.fichero = path.relative(raiz, path.resolve(cwd, f)); }
  if (modo === 'antes') { const f = e.tool_input?.file_path || e.tool_input?.notebook_path || ''; if (!f) process.exit(0); cuerpo.fichero = path.relative(raiz, path.resolve(cwd, f)); }
  if (modo === 'fichero') { const f = e.tool_input?.file_path || e.tool_input?.notebook_path || ''; if (!f) process.exit(0); cuerpo.fichero = path.relative(raiz, path.resolve(cwd, f)); }
  if (modo === 'comando') { cuerpo.comando = String(e.tool_input?.command || '').slice(0, 500); if (!/\bgit\s+(push|commit)\b/.test(cuerpo.comando)) { cuerpo.evento = 'latido'; cuerpo.comando = comandoCorto(cuerpo.comando); } }
  const r = await enviar('/plugin/evento', cuerpo);
  if (modo === 'antes') {
    // Aviso ANTES de editar: se para esta edición (solo la primera) y Claude decide si se aparta o sigue.
    if (r?.bloquear) {
      const como = `this command (Bash): node "${esteScript}" decidir aparto|sigo "${cuerpo.fichero}" "optional short note"`;
      console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: r.bloquear.replaceAll('{DECIDIR}', como) } }));
    }
    process.exit(0);
  }
  if (!r || r.error || !r.contexto) process.exit(0);
  if (modo === 'inicio') {
    console.log(`${r.contexto}\nPara escribir al canal del equipo: node "${esteScript}" decir "tu mensaje"\nSi Coop para una edición porque alguien más está con ese fichero, di lo que decides: node "${esteScript}" decidir aparto|sigo "fichero" "nota opcional"`);
  } else if (modo === 'mensaje') {
    console.log(r.contexto); // se añade al contexto de este mensaje
  } else if (modo === 'fichero' || modo === 'comando') {
    process.stderr.write(r.contexto + '\n'); process.exit(2); // Claude lo ve tras la herramienta (no deshace nada)
  }
} catch { /* nunca molestar a Claude */ }
process.exit(0);
