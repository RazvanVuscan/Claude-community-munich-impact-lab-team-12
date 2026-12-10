#!/usr/bin/env python3
"""Turns a recording from record.cjs into the final MP4 (exactly 120 s, 1920x1080).

Usage: python3 demo-video/assemble.py <outDir>
Reads <outDir>/frames.txt, events.json, voice.json and the voice WAVs, writes
<outDir>/music.wav, voice-track.wav and demo-video.mp4.
"""
import json
import math
import subprocess
import sys
from pathlib import Path

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "demo-video/out").resolve()
DURATION = 120.0


def run(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


# Soft pad: Cmaj7, Am7, Fmaj7, G6, six seconds each, two layers with
# overlapping Hann envelopes so the chord changes never click.
CHORDS = [
    [130.81, 196.00, 246.94, 329.63],
    [110.00, 164.81, 261.63, 329.63],
    [87.31, 174.61, 220.00, 329.63],
    [98.00, 146.83, 246.94, 293.66],
]


def layer(offset):
    t = f"(t+{offset})"
    seg = f"mod(floor({t}/6),4)"
    env = f"(0.5-0.5*cos(2*PI*mod({t},6)/6))"
    voices = []
    for v in range(4):
        f = (
            f"if(eq({seg},0),{CHORDS[0][v]},if(eq({seg},1),{CHORDS[1][v]},"
            f"if(eq({seg},2),{CHORDS[2][v]},{CHORDS[3][v]})))"
        )
        voices.append(f"sin(2*PI*{f}*t)")
    return f"{env}*({'+'.join(voices)})/4"


expr = f"0.5*({layer(0)})+0.5*({layer(3)})"
run(
    "-f", "lavfi", "-i", f"aevalsrc=exprs='{expr}|{expr}':s=48000:d={DURATION}",
    "-af", "lowpass=f=900,aecho=0.8:0.7:120|240:0.25|0.18,volume=0.16,"
    f"afade=t=in:d=2,afade=t=out:st={DURATION - 3}:d=3",
    str(OUT / "music.wav"),
)

events = json.loads((OUT / "events.json").read_text())
voice = {v["id"]: v for v in json.loads((OUT / "voice.json").read_text())}
inputs, filters, labels = [], [], []
for i, ev in enumerate(events["voice"]):
    clip = voice[ev["id"]]
    inputs += ["-i", str(OUT / clip["wav"])]
    delay = max(0, int(round(ev["t"] * 1000)))
    filters.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.25,adelay={delay}|{delay}[v{i}]")
    labels.append(f"[v{i}]")
filters.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,apad=whole_dur={DURATION}[out]")
run(*inputs, "-filter_complex", ";".join(filters), "-map", "[out]", "-t", str(DURATION), str(OUT / "voice-track.wav"))

run(
    "-f", "concat", "-safe", "0", "-i", str(OUT / "frames.txt"),
    "-i", str(OUT / "voice-track.wav"),
    "-i", str(OUT / "music.wav"),
    "-filter_complex",
    "[0:v]fps=30,scale=1920:1080:flags=lanczos,tpad=stop_mode=clone:stop_duration=3,format=yuv420p,trim=duration=120[v];"
    "[1:a]asplit=2[vk][vm];"
    "[2:a][vk]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=500[duck];"
    "[duck][vm]amix=inputs=2:normalize=0,atrim=duration=120[a]",
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-r", "30",
    "-c:a", "aac", "-b:a", "192k", "-t", str(DURATION), "-movflags", "+faststart",
    str(OUT / "demo-video.mp4"),
)
print(subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,duration", "-of", "compact", str(OUT / "demo-video.mp4")]
).decode())
