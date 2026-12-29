#!/usr/bin/env python3
"""
《落日之外》Real Case Study Walkthrough Soundtrack & SFX Synthesizer.
Pure Python standard library (zero external deps), 44.1kHz 16-bit Stereo WAV, 90.0 seconds.

Musical Direction (Warm 108-BPM Golden-Hour Editorial Mystery Score in Eb Major / C Minor 9):
- Warm Rhodes / felt-piano harmonic palette (Ebmaj9 -> Cm9 -> Abmaj7 -> Bbadd9)
- Clean, tactile 108-BPM minimalist studio pulse + crisp bright mystery plucks
- Precision SFX aligned to every walkthrough step:
  * Step 0 (0-12s): 4 character card chimes -> shutter whoosh (8.5s) -> Title bloom (8.8s)
  * Step 1 (12-26s): 4 provenance chips flowing onto canvas
  * Step 2 (26-44s): Loupe lock ping (30.2s) + 3 audit alert chimes (32.2s, 36.2s, 40.2s)
  * Step 3 (44-58s): Bipolar tie-break chime (47.5s) + FactorGraph posterior bars (52.0s)
  * Step 4A (58-68s): Chapter Plan compile sweep + Anti-Spoiler lock click (63.2s)
  * Step 4B (68-78s): Streaming script typewriter ticks + 4 emerald check chimes (70..75.5s)
  * Step 5 (78-90s): Slot morph clicks (80.0..81.6s) -> Serene Ebmaj9 Finale resolution (84.2s)
"""

from __future__ import annotations

import array
import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
DURATION_SEC = 90.0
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
    atk_s: float = 1.1,
    rel_s: float = 1.5,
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
        vl.append([(idx * 1511.0) % TABLE_SIZE, hz * (1.0 + det) * TABLE_SIZE / sr_sub, w])
        vr.append([(idx * 2789.0 + 780.0) % TABLE_SIZE, hz * (1.0 - det) * TABLE_SIZE / sr_sub, w])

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
            sl += (sin_tbl[p & mask] + 0.16 * sin_tbl[(p << 1) & mask]) * v[2]
            v[0] += v[1]
        sr = 0.0
        for v in vr:
            p = int(v[0])
            sr += (sin_tbl[p & mask] + 0.16 * sin_tbl[(p << 1) & mask]) * v[2]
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


def add_pluck(left: array.array, right: array.array, time_s: float, midi_note: float, amp: float = 0.068, decay_s: float = 0.42, pan: float = 0.0) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(decay_s * 3.4 * SAMPLE_RATE))
    if n <= 0:
        return
    hz = midi_to_hz(midi_note)
    s1 = hz * TABLE_SIZE / SAMPLE_RATE
    s2 = (hz * 2.0) * TABLE_SIZE / SAMPLE_RATE
    s3 = (hz * 3.002) * TABLE_SIZE / SAMPLE_RATE
    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    atk_n = max(1, int(0.005 * SAMPLE_RATE))
    d1 = math.exp(-1.0 / (decay_s * SAMPLE_RATE))
    d2 = math.exp(-1.0 / (decay_s * 0.36 * SAMPLE_RATE))
    d3 = math.exp(-1.0 / (decay_s * 0.14 * SAMPLE_RATE))
    e1 = e2 = e3 = 1.0
    p1 = p2 = p3 = 0.0
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        atk = (k / atk_n) if k < atk_n else 1.0
        v = (sin_tbl[int(p1) & mask] * e1 + 0.26 * sin_tbl[int(p2) & mask] * e2 + 0.12 * sin_tbl[int(p3) & mask] * e3) * atk
        p1 += s1
        p2 += s2
        p3 += s3
        e1 *= d1
        e2 *= d2
        e3 *= d3
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_kick(left: array.array, right: array.array, time_s: float, amp: float = 0.125) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(0.14 * SAMPLE_RATE))
    if n <= 0:
        return
    ph = 0.0
    env = 1.0
    decay = math.exp(-1.0 / (0.040 * SAMPLE_RATE))
    atk_n = max(1, int(0.003 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        t = k / n
        freq = 46.0 + 104.0 * ((1.0 - t) ** 4.2)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def add_tick(left: array.array, right: array.array, time_s: float, amp: float = 0.022, pan: float = 0.15, dur_s: float = 0.034) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(time_s * 10000) + 31)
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


def add_sub(left: array.array, right: array.array, start_s: float, end_s: float, midi_note: int, amp: float = 0.105) -> None:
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
        v = (sin_tbl[p & mask] + 0.13 * sin_tbl[(p << 1) & mask]) * amp * env
        ph += step
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def add_whoosh(left: array.array, right: array.array, center_s: float, dur_s: float = 0.60, amp: float = 0.064, pan_sweep: float = 0.5) -> None:
    i0 = max(0, int((center_s - dur_s * 0.5) * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(center_s * 1000) + 53)
    l1 = l2 = r1 = r2 = 0.0
    for k in range(n):
        t = k / n
        env = math.sin(math.pi * t) ** 1.7
        alpha = 0.02 + 0.20 * (math.sin(math.pi * t) ** 2.0)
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


def add_bell(left: array.array, right: array.array, time_s: float, midi_note: float, amp: float = 0.080, decay_s: float = 1.7, pan: float = 0.0) -> None:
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
    atk_n = max(1, int(0.007 * SAMPLE_RATE))
    d1 = math.exp(-1.0 / (decay_s * SAMPLE_RATE))
    d2 = math.exp(-1.0 / (decay_s * 0.42 * SAMPLE_RATE))
    d3 = math.exp(-1.0 / (decay_s * 0.18 * SAMPLE_RATE))
    e1 = e2 = e3 = 1.0
    p1 = p2 = p3 = 0.0
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        atk = (k / atk_n) if k < atk_n else 1.0
        v = (sin_tbl[int(p1) & mask] * e1 + 0.28 * sin_tbl[int(p2) & mask] * e2 + 0.12 * sin_tbl[int(p3) & mask] * e3) * atk
        p1 += s1
        p2 += s2
        p3 += s3
        e1 *= d1
        e2 *= d2
        e3 *= d3
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_impact(left: array.array, right: array.array, time_s: float, amp: float = 0.18) -> None:
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(1.0 * SAMPLE_RATE))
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
        freq = 39.0 + 48.0 * ((1.0 - t) ** 4.0)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def synthesize_sunset_audio(out_path: str) -> None:
    left = array.array("f", [0.0]) * NUM_SAMPLES
    right = array.array("f", [0.0]) * NUM_SAMPLES

    # =========================================================================
    # 1. GOLDEN-HOUR Eb MAJOR / C MINOR 9TH HARMONY
    #    Eb2=39, G2=43, Ab2=44, Bb2=46, C3=48, D3=50, Eb3=51, F3=53, G3=55,
    #    Ab3=56, Bb3=58, C4=60, D4=62, Eb4=63, F4=65, G4=67, Ab4=68, Bb4=70, C5=72, D5=74, Eb5=75, G5=79
    # =========================================================================
    pads = [
        # Step 0 (0-12s): Golden-hour Cm9 mystery intro -> Ebmaj9 lift
        (0.0, 8.8, [48, 55, 58, 62, 63], 0.058, 1.1, 1.0),
        (8.4, 12.8, [51, 58, 62, 65, 67, 75], 0.076, 0.7, 1.4),
        # Step 1 (12-26s): Provenance onto Canvas (Abmaj7 -> Bbadd9)
        (12.0, 19.5, [44, 51, 55, 60, 63, 67], 0.074, 1.0, 1.4),
        (18.8, 26.8, [46, 53, 58, 62, 65, 70], 0.076, 1.0, 1.4),
        # Step 2 (26-44s): 1-Click Audit catches 3 real script flaws (Cm9 -> Fm9 -> Abmaj7)
        (26.0, 34.5, [48, 55, 58, 62, 63, 67], 0.076, 1.0, 1.4),
        (33.8, 44.8, [44, 51, 55, 60, 63, 72], 0.078, 1.0, 1.4),
        # Step 3 (44-58s): Bipolar Support & FactorGraph (Ebmaj9 -> Bbadd9)
        (44.0, 51.5, [51, 58, 62, 65, 67, 74], 0.078, 0.9, 1.3),
        (50.8, 58.8, [46, 53, 58, 62, 65, 72], 0.080, 0.9, 1.3),
        # Step 4 (58-78s): Chapter Plan & Streaming Prose (Cm9 -> Abmaj9 -> Ebmaj9)
        (58.0, 68.5, [48, 55, 58, 62, 63, 70], 0.080, 0.9, 1.2),
        (67.8, 78.8, [44, 51, 55, 60, 63, 74], 0.082, 0.8, 1.4),
        # Step 5 (78-90s): Save as Campus Template -> Serene Ebmaj9 Finale
        (78.0, 84.4, [46, 53, 58, 62, 67, 72], 0.080, 0.9, 1.2),
        (83.8, 89.8, [51, 58, 63, 65, 67, 70, 75], 0.082, 0.8, 3.2),
    ]
    for s, e, notes, amp, atk, rel in pads:
        add_pad(left, right, s, e, notes, amp=amp, atk_s=atk, rel_s=rel)

    # =========================================================================
    # 2. WARM SUB-BASS
    # =========================================================================
    for s, e, note in [
        (8.8, 12.2, 39),
        (12.2, 19.2, 44),
        (19.2, 26.2, 46),
        (26.2, 34.2, 36),
        (34.2, 44.2, 44),
        (44.2, 51.2, 39),
        (51.2, 58.2, 46),
        (58.2, 68.2, 36),
        (68.2, 78.2, 44),
        (78.2, 84.2, 46),
        (84.2, 89.4, 39),
    ]:
        add_sub(left, right, s, e, note, amp=0.105)

    # =========================================================================
    # 3. 108-BPM MODERN EDITORIAL MYSTERY GROOVE
    # =========================================================================
    eighth = 60.0 / 108.0 / 2.0
    motif = [75, 74, 70, 67, 72, 74, 75, 79]  # Eb major / C minor golden-hour arpeggio
    t = 8.8
    step = 0
    while t < 83.6:
        m = step % 8
        if m == 0:
            add_kick(left, right, t, amp=0.122)
        elif m == 4:
            add_kick(left, right, t, amp=0.092)
        elif m == 6 and (step // 8) % 2 == 1:
            add_kick(left, right, t, amp=0.068)

        if m % 2 == 1:
            add_tick(left, right, t, amp=0.021, pan=0.25 if m in (1, 5) else -0.25)
        elif m in (2, 6):
            add_tick(left, right, t, amp=0.013, pan=0.0, dur_s=0.024)

        if m in (0, 2, 3, 5, 6):
            note = motif[step % len(motif)]
            add_pluck(left, right, t, note, amp=0.044, decay_s=0.36, pan=math.sin(step * 0.75) * 0.45)

        t += eighth
        step += 1

    # =========================================================================
    # 4. PRECISION WALKTHROUGH SFX CUES
    # =========================================================================
    # Step 0: 4 character badges -> shutter whoosh (8.5s) -> Hero bloom (8.8s)
    for i, mn in enumerate([67, 70, 72, 74]):
        add_pluck(left, right, 2.2 + i * 0.9, mn, amp=0.064, decay_s=0.40, pan=-0.45 + i * 0.3)
    add_whoosh(left, right, 8.5, dur_s=0.60, amp=0.072, pan_sweep=0.55)
    add_impact(left, right, 8.8, amp=0.19)
    add_bell(left, right, 8.8, 75, amp=0.084, decay_s=1.8, pan=-0.25)
    add_bell(left, right, 8.88, 79, amp=0.078, decay_s=2.0, pan=0.25)

    # Step 1 (12s): 4 provenance chips onto canvas
    add_whoosh(left, right, 12.0, dur_s=0.55, amp=0.060, pan_sweep=-0.5)
    for i, mn in enumerate([70, 72, 74, 75]):
        add_pluck(left, right, 13.5 + i * 1.1, mn, amp=0.064, decay_s=0.42, pan=-0.4 + i * 0.27)

    # Step 2 (26s): Loupe lock (29.8s) + 3 real audit hits (31.5s, 35.5s, 39.5s)
    add_whoosh(left, right, 26.0, dur_s=0.58, amp=0.064, pan_sweep=0.5)
    add_bell(left, right, 29.8, 79, amp=0.068, decay_s=0.9, pan=0.2)
    for i, (ts, mn) in enumerate([(31.5, 72), (35.5, 74), (39.5, 75)]):
        add_bell(left, right, ts, mn, amp=0.072, decay_s=1.0, pan=-0.35 + i * 0.35)

    # Step 3 (44s): Bipolar support break + FactorGraph posterior lock
    add_whoosh(left, right, 44.0, dur_s=0.58, amp=0.064, pan_sweep=-0.5)
    add_bell(left, right, 47.2, 79, amp=0.072, decay_s=1.1, pan=-0.2)
    add_bell(left, right, 51.6, 82, amp=0.074, decay_s=1.2, pan=0.25)

    # Step 4A (58s): Chapter Plan compile + Anti-Spoiler lock click (62.8s)
    add_whoosh(left, right, 58.0, dur_s=0.58, amp=0.066, pan_sweep=0.5)
    add_bell(left, right, 62.8, 84, amp=0.076, decay_s=1.1, pan=0.0)

    # Step 4B (68s): Streaming screenplay typewriter ticks + 4 emerald check chimes
    add_whoosh(left, right, 68.0, dur_s=0.60, amp=0.068, pan_sweep=-0.5)
    add_impact(left, right, 68.3, amp=0.16)
    for k in range(26):
        add_tick(left, right, 69.2 + k * 0.18, amp=0.020, pan=-0.25 + (k % 3) * 0.12, dur_s=0.018)
    for i, mn in enumerate([72, 75, 79, 84]):
        add_bell(left, right, 70.6 + i * 1.4, mn, amp=0.066, decay_s=0.95, pan=0.35)

    # Step 5 (78s): Slot morph clicks -> Serene Ebmaj9 Finale (84.2s)
    add_whoosh(left, right, 78.0, dur_s=0.60, amp=0.066, pan_sweep=0.5)
    for i, mn in enumerate([70, 74, 79]):
        add_pluck(left, right, 79.6 + i * 0.85, mn, amp=0.070, decay_s=0.45, pan=-0.35 + i * 0.35)
    add_impact(left, right, 84.2, amp=0.18)
    add_bell(left, right, 84.2, 70, amp=0.088, decay_s=2.8, pan=-0.3)
    add_bell(left, right, 84.28, 75, amp=0.086, decay_s=3.0, pan=0.0)
    add_bell(left, right, 84.36, 79, amp=0.084, decay_s=3.2, pan=0.3)
    add_bell(left, right, 84.45, 82, amp=0.068, decay_s=3.4, pan=0.0)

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
        f"[OK] Synthesized 《落日之外》 108-BPM stereo audio: {out_path} "
        f"({DURATION_SEC:.1f}s, {SAMPLE_RATE}Hz, stereo 16-bit, pre-peak={peak:.3f}, gain={gain:.3f})"
    )


if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    default_out = os.path.normpath(os.path.join(script_dir, "..", "public", "sunset_audio.wav"))
    synthesize_sunset_audio(default_out)
