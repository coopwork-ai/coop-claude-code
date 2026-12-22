---
description: Tras un aviso de choque de Coop, cuenta al equipo si te apartas del fichero o sigues
argument-hint: aparto|sigo [fichero] [nota]
allowed-tools: Bash(node:*)
---
Publica la decisión en el canal del equipo de Coop ejecutando exactamente:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/coop.mjs" decidir $ARGUMENTS`

Después confirma en una frase lo que se ha publicado (o explica el error si lo hay).
