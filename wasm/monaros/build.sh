#!/bin/bash
# Fabrique « Mon AROS » : la dernière version nocturne d'AROS pour Amiga 68k (SourceForge),
# sans le tiroir Developer, avec la personnalisation de overlay/, sur un disque dur de 200 Mo.
# Sortie (dossier $1, par défaut wasm/dist/monaros) : disque.hdf.gz, rom.bin.gz, ext.bin.gz, version.json
# Usage : wasm/monaros/build.sh [sortie] [AAAAMMJJ]
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="${1:-wasm/dist/monaros}"; WANT="${2:-}"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
SF=https://sourceforge.net/projects/aros/files/nightly2

# Version : la plus récente qui a un CD de démarrage Amiga 68k (SourceForge ne garde que quelques nuits)
if [ -z "$WANT" ]; then
  for d in $(curl -sfL --retry 3 "$SF/" | grep -o 'nightly2/[0-9]\{8\}/' | grep -o '[0-9]\{8\}' | sort -ru); do
    PAGE="$(curl -sfL --retry 3 "$SF/$d/Binaries/" || true)"
    if [[ "$PAGE" == *"AROS-$d-amiga-m68k-boot-iso.zip"* ]]; then WANT=$d; break; fi
  done
fi
[ -n "$WANT" ] || { echo "::error::aucune version nocturne d'AROS pour Amiga 68k sur SourceForge"; exit 1; }
echo "AROS $WANT"
curl -fL --no-progress-meter --retry 3 -o "$WORK/iso.zip" "$SF/$WANT/Binaries/AROS-$WANT-amiga-m68k-boot-iso.zip/download"
mkdir "$WORK/zip" && unzip -q "$WORK/iso.zip" -d "$WORK/zip"
ISO="$(find "$WORK/zip" -name '*.iso' | head -1)"

# Système (sans Developer, 200 Mo de sources et d'outils)
python3 -I wasm/monaros/isoext.py "$ISO" "$WORK/sys" Developer
rm -f "$WORK/sys/Developer.info"
# Wanderer (le Workbench d'AROS) plante dans les versions nocturnes 68k actuelles : démarrage dans la Shell
python3 -I - "$WORK/sys/S/Startup-Sequence" <<'EOF'
import sys
p = sys.argv[1]; s = open(p, encoding='latin1').read()
i = s.find('If EXISTS "WANDERER:Wanderer"')
if i >= 0:
    s = s[:i] + '; Mon AROS : Wanderer plante dans les versions nocturnes 68k actuelles,\n; on reste dans la Shell. Pour l\'essayer : WANDERER:Wanderer\n'
open(p, 'w', encoding='latin1').write(s)
EOF
cp -r wasm/monaros/overlay/. "$WORK/sys/"
sed -i "s/version [0-9]\{8\}/version $WANT/" "$WORK/sys/S/User-Startup"

mkdir -p "$OUT"
node wasm/monaros/mkhdf.mjs "$WORK/sys" "$WORK/disque.hdf" 200 MonAROS
gzip -9 -c "$WORK/disque.hdf" > "$OUT/disque.hdf.gz"
gzip -9 -c "$WORK/sys/boot/amiga/aros-rom.bin" > "$OUT/rom.bin.gz"
gzip -9 -c "$WORK/sys/boot/amiga/aros-ext.bin" > "$OUT/ext.bin.gz"
MO=$(( ($(stat -c %s "$OUT/disque.hdf.gz") + 999999) / 1000000 ))
printf '{"version":"%s","mo":%d}\n' "$WANT" "$MO" > "$OUT/version.json"
ls -la "$OUT"; cat "$OUT/version.json"
