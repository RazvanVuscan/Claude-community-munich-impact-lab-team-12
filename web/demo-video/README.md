# Demo video

Records the 2-minute product demo (1920x1080, 30 fps, H.264 + AAC, exactly 120 s) from the running app.
Every run is the same because the app runs in scripted demo mode (`CLAUDE_MOCK=1`, no API key).

Everything that only exists for the video lives in this folder and is injected into the page by the
recorder: the role badge and "Now acting" flash, captions, the visible cursor, spotlight and zoom,
title and end cards. The overlay also hides the demo-data switcher, the theme button, the
"Claude demo mode" chip and the "Skeleton:" build notes. The app itself is unchanged. The existing
"View as" switch is the superuser role switch.

| File | What it does |
| --- | --- |
| `record.cjs` | Drives the app with Playwright on a fixed timeline and captures frames over the Chrome DevTools screencast |
| `overlay.js` | The video-only overlay (badge, captions, cursor, spotlight, zoom, cards) |
| `assemble.py` | Builds the music bed, places Mara's voice lines, ducks the music under them and encodes the MP4 |
| `voice.sh` | Generates Mara's voice lines with Piper (local, free neural TTS) |
| `SHOTLIST.md` | Script (captions and voice lines) and shot list with timecodes |

## Run

```sh
cd web
npm ci && npx next build
CLAUDE_MOCK=1 npx next start -p 3001 &

pip install piper-tts                     # once
demo-video/voice.sh /tmp/dv/run           # Mara's voice lines + voice.json
node demo-video/record.cjs /tmp/dv/run    # ~2.5 min, needs Playwright + Chromium
python3 demo-video/assemble.py /tmp/dv/run
ffprobe -v error -show_entries format=duration /tmp/dv/run/demo-video.mp4   # 120.000000
```

`record.cjs` resolves `playwright` from `NODE_PATH` if the project does not install it
(`NODE_PATH=$(npm root -g) node demo-video/record.cjs ...`). Set `BASE_URL` to record another server.
The recorder prints a `late by` warning when a scene runs past its slot; the timeline in the script is
the storyboard.
