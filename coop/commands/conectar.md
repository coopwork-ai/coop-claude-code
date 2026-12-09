---
description: Conecta este repositorio con tu plaza de Coop (pega tu código coop-…)
argument-hint: coop-xxxxxxxxxxxxxxxxxxxx
allowed-tools: Read, Write, Edit, Bash(git rev-parse:*)
---
Conecta este repositorio con la oficina de Coop usando el código `$ARGUMENTS`.

1. Busca la raíz del repositorio (`git rev-parse --show-toplevel`; si no es un repositorio git, usa la carpeta actual).
2. Crea o sobrescribe el fichero `.claude/coop.json` en esa raíz con exactamente este contenido:
   `{"codigo": "$ARGUMENTS"}`
3. Asegúrate de que `.claude/coop.json` aparece en el `.gitignore` de la raíz (añádelo en una línea nueva si no está): es una llave personal y no se debe subir nunca.
4. Contesta en una o dos frases: ya está conectado; desde el próximo mensaje el equipo verá este chat en la oficina de Coop y Coop avisará si alguien toca lo mismo.
