#!/usr/bin/env python3
"""
Flow-to-Prose Standalone Feature Film Soundtrack & Precision SFX Synthesizer.
Pure Python standard library (zero external deps), 44.1kHz 16-bit Stereo WAV, 80.0 seconds.

Musical Direction (Crisp 112-BPM Modern Apple Launch Score in D Major / B Minor 9):
- Distinct uplifting harmonic palette (Dmaj9 -> Bm9 -> Gmaj7 -> Aadd9)
- Articulate wooden marimba / Rhodes plucks + tight minimalist kick & silky hi-hat groove
- Precision VFX SFX locked to all 5 Acts:
  * Act 1 (0-10s): Split-screen dual cards -> mechanical shutter whoosh (6.5s) -> Hero chime (6.8s)
  * Act 2 (10-25s): Idea seed expansion node chimes (11.5..15.5s) -> 3D Loupe radar lock (18.8s)
  * Act 3 (25-43s): 3-step article extraction & slot morph locks (29.0, 30.2, 31.4s) -> Blueprint apply sweep (36.5s)
  * Act 4A (43-55s): Flowchart-to-Beat light beam pings (44.5..48.5s) + Anti-Spoiler lock click (50.2s)
  * Act 4B (55-68s): Crisp streaming typewriter micro-ticks (56.5..62.5s) + emerald constraint check chimes (58.5..64.5s)
  * Act 5 (68-80s): 4-stage pipeline sweep (69.5..72.5s) -> Serene Dmaj9 Finale bell resolution (74.2s) -> fade-out
"""

from __future__ import annotations

import array
import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
DURATION_SEC = 80.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)
TWO_PI = 2.0 * math.pi

TABLE_SIZE = 8192
TABLE_MASK = TABLE_SIZE - 1
SIN_TABLE = [math.sin(TWO_PI * i / TABLE_SIZE) for i in range(TABLE_SIZE)]


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def add_pad(
    left: array.array,
    right: array.array,
    start_s: float,
    end_s: float,
    midi_notes: list[int],
    amp: float = 0.068,
    atk_s: float = 1.0,
    rel_s: float = 1.4,
) -> None:
    DECIM = 4
    i0 = max(0, int(start_s * SAMPLE_RATE))
    i1 = min(NUM_SAMPLES, int(end_s * SAMPLE_RATE))
    if i1 <= i0:
        return
    sr_sub = SAMPLE_RATE / DECIM
    total_sub = (i1 - i0) // DECIM + 2
    atk_n = max(1, int(atk_s * sr_sub))
    rel_n = max(1, int(rel_s * sr_sub))

    vl, vr = [], []
    for idx, note in enumerate(midi_notes):
        hz = midi_to_hz(note)
        det = 0.0015 if idx % 2 == 0 else -0.0014
        w = 1.0 if idx < 2 else 0.62
        vl.append([(idx * 1367.0) % TABLE_SIZE, hz * (1.0 + det) * TABLE_SIZE / sr_sub, w])
        vr.append([(idx * 2659.0 + 820.0) % TABLE_SIZE, hz * (1.0 - det) * TABLE_SIZE / sr_sub, w])

    norm = amp / max(1.0, len(midi_notes) * 0.76)
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    cos_fn = math.cos
    pi_val = math.pi
    prev_l = prev_r = 0.0

    for s in range(total_sub):
        env = 1.0
        if s < atk_n:
            env = 0.5 - 0.5 * cos_fn(pi_val * s / atk_n)
        rem = total_sub - 1 - s
        if rem < rel_n:
            env *= 0.5 - 0.5 * cos_fn(pi_val * rem / rel_n)
        g = env * norm
        sl = 0.0
        for v in vl:
            p = int(v[0])
            sl += (sin_tbl[p & mask] + 0.17 * sin_tbl[(p << 1) & mask]) * v[2]
            v[0] += v[1]
        sr = 0.0
        for v in vr:
            p = int(v[0])
            sr += (sin_tbl[p & mask] + 0.17 * sin_tbl[(p << 1) & mask]) * v[2]
            v[0] += v[1]
        cur_l, cur_r = sl * g, sr * g
        if s > 0:
            base = i0 + (s - 1) * DECIM
            dl = (cur_l - prev_l) * 0.25
            dr = (cur_r - prev_r) * 0.25
            if base + 3 < i1:
                left[base] += prev_l
                right[base] += prev_r
                left[base + 1] += prev_l + dl
                right[base + 1] += prev_r + dr
                left[base + 2] += prev_l + dl * 2.0
                right[base + 2] += prev_r + dr * 2.0
                left[base + 3] += prev_l + dl * 3.0
                right[base + 3] += prev_r + dr * 3.0
            else:
                for u in range(DECIM):
                    idx_out = base + u
                    if idx_out < i1:
                        left[idx_out] += prev_l + dl * u
                        right[idx_out] += prev_r + dr * u
        prev_l, prev_r = cur_l, cur_r


def add_pluck(
    left: array.array,
    right: array.array,
    time_s: float,
    midi_note: float,
    amp: float = 0.072,
    decay_s: float = 0.38,
    pan: float = 0.0,
) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(decay_s * 3.4 * SAMPLE_RATE))
    if n <= 0:
        return
    hz = midi_to_hz(midi_note)
    s1 = hz * TABLE_SIZE / SAMPLE_RATE
    s2 = (hz * 2.0) * TABLE_SIZE / SAMPLE_RATE
    s4 = (hz * 3.98) * TABLE_SIZE / SAMPLE_RATE
    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    atk_n = max(1, int(0.004 * SAMPLE_RATE))
    d1 = math.exp(-1.0 / (decay_s * SAMPLE_RATE))
    d2 = math.exp(-1.0 / (decay_s * 0.36 * SAMPLE_RATE))
    d4 = math.exp(-1.0 / (decay_s * 0.11 * SAMPLE_RATE))
    e1 = e2 = e4 = 1.0
    p1 = p2 = p4 = 0.0
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        atk = (k / atk_n) if k < atk_n else 1.0
        v = (
            sin_tbl[int(p1) & mask] * e1
            + 0.28 * sin_tbl[int(p2) & mask] * e2
            + 0.20 * sin_tbl[int(p4) & mask] * e4
        ) * atk
        p1 += s1
        p2 += s2
        p4 += s4
        e1 *= d1
        e2 *= d2
        e4 *= d4
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_kick(left: array.array, right: array.array, time_s: float, amp: float = 0.135) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(0.14 * SAMPLE_RATE))
    if n <= 0:
        return
    ph = 0.0
    env = 1.0
    decay = math.exp(-1.0 / (0.040 * SAMPLE_RATE))
    atk_n = max(1, int(0.002 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        t = k / n
        freq = 46.0 + 110.0 * ((1.0 - t) ** 4.2)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def add_tick(
    left: array.array,
    right: array.array,
    time_s: float,
    amp: float = 0.025,
    pan: float = 0.15,
    dur_s: float = 0.036,
) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(time_s * 10000) + 19)
    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    prev = 0.0
    decay = math.exp(-1.0 / (dur_s * 0.34 * SAMPLE_RATE))
    env = 1.0
    for k in range(n):
        x = rng.uniform(-1.0, 1.0)
        hp = x - 0.87 * prev
        prev = x
        v = hp * env
        env *= decay
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_sub(left: array.array, right: array.array, start_s: float, end_s: float, midi_note: int, amp: float = 0.11) -> None:
    i0 = max(0, int(start_s * SAMPLE_RATE))
    i1 = min(NUM_SAMPLES, int(end_s * SAMPLE_RATE))
    if i1 <= i0:
        return
    hz = midi_to_hz(midi_note)
    step = hz * TABLE_SIZE / SAMPLE_RATE
    ph = 0.0
    total = i1 - i0
    atk_n = max(1, int(0.08 * SAMPLE_RATE))
    rel_n = max(1, int(0.35 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(total):
        env = 1.0
        if k < atk_n:
            env = k / atk_n
        rem = total - 1 - k
        if rem < rel_n:
            env *= rem / rel_n
        p = int(ph)
        v = (sin_tbl[p & mask] + 0.14 * sin_tbl[(p << 1) & mask]) * amp * env
        ph += step
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def add_whoosh(left: array.array, right: array.array, center_s: float, dur_s: float = 0.60, amp: float = 0.068, pan_sweep: float = 0.55) -> None:
    i0 = max(0, int((center_s - dur_s * 0.5) * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(center_s * 1000) + 77)
    l1 = l2 = r1 = r2 = 0.0
    for k in range(n):
        t = k / n
        env = math.sin(math.pi * t) ** 1.7
        alpha = 0.02 + 0.21 * (math.sin(math.pi * t) ** 2.0)
        nl, nr = rng.uniform(-1.0, 1.0), rng.uniform(-1.0, 1.0)
        l1 += alpha * (nl - l1)
        l2 += alpha * (l1 - l2)
        r1 += alpha * (nr - r1)
        r2 += alpha * (r1 - r2)
        pan = pan_sweep * (2.0 * t - 1.0)
        angle = (pan + 1.0) * 0.25 * math.pi
        idx = i0 + k
        left[idx] += l2 * math.cos(angle) * amp * env
        right[idx] += r2 * math.sin(angle) * amp * env


def add_bell(left: array.array, right: array.array, time_s: float, midi_note: float, amp: float = 0.082, decay_s: float = 1.6, pan: float = 0.0) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(decay_s * 3.0 * SAMPLE_RATE))
    if n <= 0:
        return
    hz = midi_to_hz(midi_note)
    s1 = hz * TABLE_SIZE / SAMPLE_RATE
    s2 = (hz * 2.0) * TABLE_SIZE / SAMPLE_RATE
    s3 = (hz * 3.003) * TABLE_SIZE / SAMPLE_RATE
    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    atk_n = max(1, int(0.006 * SAMPLE_RATE))
    d1 = math.exp(-1.0 / (decay_s * SAMPLE_RATE))
    d2 = math.exp(-1.0 / (decay_s * 0.42 * SAMPLE_RATE))
    d3 = math.exp(-1.0 / (decay_s * 0.18 * SAMPLE_RATE))
    e1 = e2 = e3 = 1.0
    p1 = p2 = p3 = 0.0
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        atk = (k / atk_n) if k < atk_n else 1.0
        v = (
            sin_tbl[int(p1) & mask] * e1
            + 0.30 * sin_tbl[int(p2) & mask] * e2
            + 0.13 * sin_tbl[int(p3) & mask] * e3
        ) * atk
        p1 += s1
        p2 += s2
        p3 += s3
        e1 *= d1
        e2 *= d2
        e3 *= d3
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_impact(left: array.array, right: array.array, time_s: float, amp: float = 0.19) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(1.05 * SAMPLE_RATE))
    if n <= 0:
        return
    ph = 0.0
    env = 1.0
    decay = math.exp(-1.0 / (0.36 * SAMPLE_RATE))
    atk_n = max(1, int(0.012 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        t = k / n
        freq = 38.0 + 48.0 * ((1.0 - t) ** 4.0)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def synthesize_f2p_audio(out_path: str) -> None:
    left = array.array("f", [0.0]) * NUM_SAMPLES
    right = array.array("f", [0.0]) * NUM_SAMPLES

    # =========================================================================
    # 1. UPLIFTING D MAJOR / B MINOR 9TH HARMONY
    #    D2=38, G2=43, A2=45, B2=47, D3=50, E3=52, F#3=54, G3=55, A3=57, B3=59,
    #    C#4=61, D4=62, E4=64, F#4=66, G4=67, A4=69, B4=71, C#5=73, D5=74, E5=76, F#5=78, A5=81
    # =========================================================================
    pads = [
        # Act 1 (0-10s): Dual paths Bm9 -> Reveal Dmaj9
        (0.0, 6.8, [47, 54, 59, 61, 66], 0.056, 1.0, 1.0),
        (6.4, 10.8, [50, 57, 61, 64, 66, 74], 0.078, 0.7, 1.4),
        # Act 2 (10-25s): Idea -> Flowchart -> Loupe Audit (Gmaj7 -> Aadd9 -> Bm9)
        (10.0, 17.8, [43, 55, 59, 62, 66], 0.074, 1.0, 1.4),
        (17.0, 25.8, [45, 52, 57, 61, 64, 71], 0.076, 1.0, 1.4),
        # Act 3 (25-43s): Deconstruct Article -> Template -> Apply (Bm9 -> Gmaj9 -> Dmaj9)
        (25.0, 34.2, [47, 54, 57, 61, 66], 0.076, 1.0, 1.4),
        (33.4, 43.8, [43, 50, 57, 59, 66, 71], 0.078, 1.0, 1.4),
        # Act 4A (43-55s): Flowchart -> Beat Outline (Dmaj9 -> Aadd9)
        (43.0, 49.5, [50, 57, 61, 64, 66, 74], 0.080, 0.9, 1.2),
        (48.8, 55.8, [45, 52, 57, 61, 64, 69], 0.080, 0.9, 1.2),
        # Act 4B (55-68s): 1-Click Streaming Prose (Bm9 -> Gmaj9 -> A6)
        (55.0, 62.0, [47, 54, 59, 61, 66, 73], 0.082, 0.8, 1.2),
        (61.2, 68.8, [43, 55, 59, 62, 66, 74], 0.084, 0.8, 1.4),
        # Act 5 (68-80s): 4-Stage Pipeline -> Serene Dmaj9 Finale
        (68.0, 74.2, [45, 52, 57, 61, 64, 71], 0.080, 0.9, 1.2),
        (73.6, 79.8, [50, 57, 62, 64, 66, 69, 74], 0.084, 0.8, 3.2),
    ]
    for s, e, notes, amp, atk, rel in pads:
        add_pad(left, right, s, e, notes, amp=amp, atk_s=atk, rel_s=rel)

    # =========================================================================
    # 2. CLEAN SUB-BASS FOUNDATION
    # =========================================================================
    for s, e, note in [
        (6.8, 10.2, 38),
        (10.2, 17.5, 43),
        (17.5, 25.2, 45),
        (25.2, 33.8, 47),
        (33.8, 43.2, 43),
        (43.2, 49.2, 38),
        (49.2, 55.2, 45),
        (55.2, 61.6, 47),
        (61.6, 68.2, 43),
        (68.2, 74.0, 45),
        (74.0, 79.4, 38),
    ]:
        add_sub(left, right, s, e, note, amp=0.11)

    # =========================================================================
    # 3. 112-BPM MODERN APPLE LAUNCH GROOVE + BRIGHT MARIMBA PLUCKS
    # =========================================================================
    eighth = 60.0 / 112.0 / 2.0
    motif = [74, 76, 78, 81, 78, 76, 74, 73]  # D major pentatonic + maj7 sparkle
    t = 6.8
    step = 0
    while t < 73.6:
        m = step % 8
        if m == 0:
            add_kick(left, right, t, amp=0.132)
        elif m == 4:
            add_kick(left, right, t, amp=0.100)
        elif m == 6 and (step // 8) % 2 == 1:
            add_kick(left, right, t, amp=0.072)

        if m % 2 == 1:
            add_tick(left, right, t, amp=0.024, pan=0.25 if m in (1, 5) else -0.25)
        elif m in (2, 6):
            add_tick(left, right, t, amp=0.014, pan=0.0, dur_s=0.025)

        if m in (0, 2, 3, 5, 6):
            note = motif[step % len(motif)]
            if 43.0 <= t < 68.0 and m == 3:
                note += 12 if (step // 8) % 2 == 0 else 0
            add_pluck(left, right, t, note, amp=0.046, decay_s=0.33, pan=math.sin(step * 0.8) * 0.45)

        t += eighth
        step += 1

    # =========================================================================
    # 4. PRECISION VFX SFX CUES LOCKED TO ALL 5 ACTS
    # =========================================================================
    # Act 1: Dual cards (1.2s, 2.6s) -> Shutter whoosh (6.5s) -> Hero reveal (6.8s)
    add_pluck(left, right, 1.2, 74, amp=0.068, decay_s=0.35, pan=-0.45)
    add_pluck(left, right, 2.6, 78, amp=0.068, decay_s=0.35, pan=0.45)
    add_whoosh(left, right, 6.5, dur_s=0.62, amp=0.078, pan_sweep=0.6)
    add_impact(left, right, 6.8, amp=0.20)
    add_bell(left, right, 6.8, 74, amp=0.085, decay_s=1.8, pan=-0.25)
    add_bell(left, right, 6.88, 81, amp=0.080, decay_s=2.0, pan=0.25)

    # Act 2 (10s): Idea seed spawns nodes (11.2, 12.2, 13.2, 14.2s) -> Loupe radar lock (18.8s)
    add_whoosh(left, right, 10.0, dur_s=0.55, amp=0.062, pan_sweep=-0.5)
    for i, mn in enumerate([74, 76, 78, 81]):
        add_pluck(left, right, 11.2 + i * 0.95, mn, amp=0.068, decay_s=0.45, pan=-0.45 + i * 0.3)
    add_whoosh(left, right, 17.5, dur_s=0.55, amp=0.062, pan_sweep=0.5)
    add_bell(left, right, 18.8, 81, amp=0.072, decay_s=1.0, pan=0.2)

    # Act 3 (25s): 3-Step Article -> Slot Morph locks (29.0, 30.2, 31.4s) -> Apply Blueprint sweep (35.8s)
    add_whoosh(left, right, 25.0, dur_s=0.58, amp=0.066, pan_sweep=0.5)
    for i, mn in enumerate([74, 78, 81]):
        add_pluck(left, right, 29.0 + i * 1.1, mn, amp=0.076, decay_s=0.42, pan=-0.35 + i * 0.35)
    add_whoosh(left, right, 35.8, dur_s=0.62, amp=0.070, pan_sweep=-0.55)
    add_bell(left, right, 36.1, 86, amp=0.072, decay_s=1.2, pan=0.15)

    # Act 4A (43s): Flowchart -> Beat Sheet light beams + Anti-Spoiler Lock chime (49.8s)
    add_whoosh(left, right, 43.0, dur_s=0.60, amp=0.070, pan_sweep=0.55)
    for i, mn in enumerate([74, 76, 78, 81, 86]):
        add_pluck(left, right, 44.6 + i * 0.72, mn, amp=0.064, decay_s=0.50, pan=-0.5 + i * 0.25)
    add_bell(left, right, 49.8, 85, amp=0.078, decay_s=1.1, pan=0.0)

    # Act 4B (55s): Streaming Prose typewriter ticks + 4 emerald constraint check chimes
    add_whoosh(left, right, 55.0, dur_s=0.60, amp=0.072, pan_sweep=-0.55)
    add_impact(left, right, 55.3, amp=0.17)
    for k in range(28):
        add_tick(left, right, 56.2 + k * 0.18, amp=0.022, pan=-0.25 + (k % 3) * 0.12, dur_s=0.018)
    for i, mn in enumerate([74, 78, 81, 86]):
        add_bell(left, right, 58.2 + i * 1.55, mn, amp=0.068, decay_s=0.95, pan=0.35)

    # Act 5 (68s): 4-Stage pipeline chimes -> Serene Dmaj9 Finale Resolution (74.2s)
    add_whoosh(left, right, 68.0, dur_s=0.62, amp=0.068, pan_sweep=0.5)
    for i, mn in enumerate([74, 76, 78, 81]):
        add_pluck(left, right, 69.2 + i * 0.65, mn, amp=0.070, decay_s=0.55, pan=-0.45 + i * 0.3)
    add_impact(left, right, 74.2, amp=0.18)
    add_bell(left, right, 74.2, 74, amp=0.090, decay_s=2.8, pan=-0.3)
    add_bell(left, right, 74.28, 78, amp=0.084, decay_s=3.0, pan=0.0)
    add_bell(left, right, 74.36, 81, amp=0.086, decay_s=3.2, pan=0.3)
    add_bell(left, right, 74.45, 86, amp=0.070, decay_s=3.4, pan=0.0)

    # =========================================================================
    # 5. MASTERING
    # =========================================================================
    fade_in_n = int(0.6 * SAMPLE_RATE)
    fade_out_n = int(2.6 * SAMPLE_RATE)
    peak = 0.001
    for i in range(NUM_SAMPLES):
        al, ar = abs(left[i]), abs(right[i])
        if al > peak:
            peak = al
        if ar > peak:
            peak = ar

    gain = min(1.30, 0.84 / peak)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    pcm = bytearray(NUM_SAMPLES * 4)
    pack_into = struct.pack_into
    tanh = math.tanh

    for i in range(NUM_SAMPLES):
        env = 1.0
        if i < fade_in_n:
            env = 0.5 - 0.5 * math.cos(math.pi * (i / fade_in_n))
        rem = NUM_SAMPLES - 1 - i
        if rem < fade_out_n:
            env *= 0.5 - 0.5 * math.cos(math.pi * (rem / fade_out_n))
        vl = tanh(left[i] * gain * env * 1.04) * 0.92
        vr = tanh(right[i] * gain * env * 1.04) * 0.92
        pack_into(
            "<hh",
            pcm,
            i * 4,
            max(-32767, min(32767, int(vl * 32767.0))),
            max(-32767, min(32767, int(vr * 32767.0))),
        )

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm)

    print(
        f"[OK] Synthesized Flow-to-Prose 112-BPM stereo audio: {out_path} "
        f"({DURATION_SEC:.1f}s, {SAMPLE_RATE}Hz, stereo 16-bit, pre-peak={peak:.3f}, gain={gain:.3f})"
    )


if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    default_out = os.path.normpath(os.path.join(script_dir, "..", "public", "f2p_audio.wav"))
    synthesize_f2p_audio(default_out)
