---
description: Escribe un mensaje en el canal de tu equipo en Coop
argument-hint: texto del mensaje
allowed-tools: Bash(node:*)
---
Publica este mensaje en el canal del equipo de Coop ejecutando exactamente:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/coop.mjs" decir "$ARGUMENTS"`

Después confirma en una frase que se ha publicado (o explica el error si lo hay).
