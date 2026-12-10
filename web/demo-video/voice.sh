#!/usr/bin/env sh
# Generates Mara's voice lines with Piper (en_US "lessac" medium voice) into <outDir>.
# Voice model: https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-lessac-medium.tar.gz
set -eu
OUT="${1:-demo-video/out}"
MODEL="${PIPER_MODEL:-/tmp/voice/en-us-lessac-medium.onnx}"
mkdir -p "$OUT"
if [ ! -f "$MODEL" ]; then
  mkdir -p "$(dirname "$MODEL")"
  curl -sSL https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-lessac-medium.tar.gz | tar xz -C "$(dirname "$MODEL")"
fi
python3 - "$OUT" "$MODEL" <<'EOF'
import json, subprocess, sys
out, model = sys.argv[1], sys.argv[2]
lines = [
    "I use Claude now and then, mostly for first drafts and meeting summaries.",
    "I skim it and fix the tone. Honestly, I'm never sure how to check if it's right.",
    "Draft user stories for ordering and pickup, with acceptance criteria.",
]
voice = []
for i, text in enumerate(lines, 1):
    wav = f"v{i}.wav"
    subprocess.run(["python3", "-m", "piper", "-m", model, "--length_scale", "1.05", "--sentence_silence", "0.25", "-f", f"{out}/{wav}"],
                   input=text.encode(), check=True, capture_output=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{out}/{wav}"]))
    voice.append({"id": f"v{i}", "text": text, "duration": dur, "wav": wav})
json.dump(voice, open(f"{out}/voice.json", "w"), indent=1)
print(json.dumps(voice, indent=1))
EOF
