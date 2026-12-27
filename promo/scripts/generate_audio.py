#!/usr/bin/env python3
"""
Keynote 3.0 Modern Apple Launch Film Soundtrack & Precision SFX Synthesizer.
Pure Python standard library (zero external deps), 44.1kHz 16-bit Stereo WAV, 86.0 seconds.

Musical & Sound Design Direction:
- Crisp, energetic 112 BPM Apple Keynote Launch groove (tight minimalist kick + silky hi-hat tick)
- Bright, articulate marimba / Rhodes harmonic plucks (modern F#m9 / Dmaj7 / Aadd9 / E6 progression)
- Clean, deep sub-bass punch supporting every downbeat
- Precision-synthesized VFX SFX aligned to the EXACT frame of every visual highlight:
  * Glitch/fracture ticks on Act 1 pain tags + crisp shutter whoosh -> Hero chime (8.2s)
  * Energy pulse + crystalline glass-shatter on P_honest breakdown (16.5s)
  * Crisp toggle clicks on Dung Preferred branch flips (21.5s, 23.6s)
  * Magnifying loupe lock ping (28.8s) + Swanson gold bridge chime sweep (34.4s)
  * FactorGraph bar ticks (39.5s..41.5s)
  * Rolling odometer clicks (51.5s..53.8s) -> Heroic 98.2% impact bloom (54.0s)
  * Entity slot lock clicks (59.5s..61.2s) + Adversarial duel pulse (66.5s)
  * MCP hub radiation pings (73.5s..76.0s)
  * Razor-sharp diagonal Light↔Dark split-wipe air sweep (78.5s)
  * Resolving Apple Finale bell chord (82.3s) + silky fade-out
"""

from __future__ import annotations

import array
import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
DURATION_SEC = 86.0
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
    rel_s: float = 1.4,
) -> None:
    """Clean, restrained wide-stereo studio pad (computed at 1/4 rate with linear interp)."""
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
        det = 0.0016 if idx % 2 == 0 else -0.0015
        w = 1.0 if idx < 2 else 0.64
        vl.append([(idx * 1423.0) % TABLE_SIZE, hz * (1.0 + det) * TABLE_SIZE / sr_sub, w])
        vr.append([(idx * 2719.0 + 900.0) % TABLE_SIZE, hz * (1.0 - det) * TABLE_SIZE / sr_sub, w])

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
            sl += (sin_tbl[p & mask] + 0.18 * sin_tbl[(p << 1) & mask]) * v[2]
            v[0] += v[1]
        sr = 0.0
        for v in vr:
            p = int(v[0])
            sr += (sin_tbl[p & mask] + 0.18 * sin_tbl[(p << 1) & mask]) * v[2]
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


def add_marimba_pluck(
    left: array.array,
    right: array.array,
    time_s: float,
    midi_note: float,
    amp: float = 0.075,
    decay_s: float = 0.42,
    pan: float = 0.0,
) -> None:
    """Crisp bright Apple Keynote marimba/Rhodes pluck (articulate, percussive warmth)."""
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(decay_s * 3.5 * SAMPLE_RATE))
    if n <= 0:
        return
    hz = midi_to_hz(midi_note)
    step1 = hz * TABLE_SIZE / SAMPLE_RATE
    step2 = (hz * 2.0) * TABLE_SIZE / SAMPLE_RATE
    step4 = (hz * 3.98) * TABLE_SIZE / SAMPLE_RATE  # marimba wooden overtone

    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    atk_n = max(1, int(0.004 * SAMPLE_RATE))
    d1 = math.exp(-1.0 / (decay_s * SAMPLE_RATE))
    d2 = math.exp(-1.0 / (decay_s * 0.35 * SAMPLE_RATE))
    d4 = math.exp(-1.0 / (decay_s * 0.10 * SAMPLE_RATE))
    e1 = e2 = e4 = 1.0
    p1 = p2 = p4 = 0.0
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK

    for k in range(n):
        atk = (k / atk_n) if k < atk_n else 1.0
        v = (
            sin_tbl[int(p1) & mask] * e1
            + 0.30 * sin_tbl[int(p2) & mask] * e2
            + 0.22 * sin_tbl[int(p4) & mask] * e4
        ) * atk
        p1 += step1
        p2 += step2
        p4 += step4
        e1 *= d1
        e2 *= d2
        e4 *= d4
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_kick(left: array.array, right: array.array, time_s: float, amp: float = 0.145) -> None:
    """Tight modern Apple Launch electronic kick (punchy, clean 150Hz -> 46Hz)."""
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(0.14 * SAMPLE_RATE))
    if n <= 0:
        return
    ph = 0.0
    env = 1.0
    decay = math.exp(-1.0 / (0.042 * SAMPLE_RATE))
    atk_n = max(1, int(0.002 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        t = k / n
        freq = 46.0 + 112.0 * ((1.0 - t) ** 4.2)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def add_hihat(
    left: array.array,
    right: array.array,
    time_s: float,
    amp: float = 0.028,
    pan: float = 0.18,
    dur_s: float = 0.042,
) -> None:
    """Crisp high-passed studio shaker/hi-hat tick."""
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(time_s * 10000) + 7)
    angle = (pan + 1.0) * 0.25 * math.pi
    gl, gr = math.cos(angle) * amp, math.sin(angle) * amp
    prev = 0.0
    decay = math.exp(-1.0 / (dur_s * 0.35 * SAMPLE_RATE))
    env = 1.0
    for k in range(n):
        x = rng.uniform(-1.0, 1.0)
        hp = x - 0.86 * prev  # crisp high-pass
        prev = x
        v = hp * env
        env *= decay
        idx = i0 + k
        left[idx] += v * gl
        right[idx] += v * gr


def add_sub_note(
    left: array.array,
    right: array.array,
    start_s: float,
    end_s: float,
    midi_note: int,
    amp: float = 0.115,
) -> None:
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


def add_whoosh(
    left: array.array,
    right: array.array,
    center_s: float,
    dur_s: float = 0.65,
    amp: float = 0.068,
    pan_sweep: float = 0.55,
) -> None:
    """Silky resonant stereo air-whoosh for shutter & diagonal split-wipes."""
    i0 = max(0, int((center_s - dur_s * 0.5) * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(dur_s * SAMPLE_RATE))
    if n <= 0:
        return
    rng = random.Random(int(center_s * 1000) + 99)
    lp1_l = lp2_l = lp1_r = lp2_r = 0.0
    for k in range(n):
        t = k / n
        env = math.sin(math.pi * t) ** 1.7
        alpha = 0.02 + 0.22 * (math.sin(math.pi * t) ** 2.0)
        nl, nr = rng.uniform(-1.0, 1.0), rng.uniform(-1.0, 1.0)
        lp1_l += alpha * (nl - lp1_l)
        lp2_l += alpha * (lp1_l - lp2_l)
        lp1_r += alpha * (nr - lp1_r)
        lp2_r += alpha * (lp1_r - lp2_r)
        pan = pan_sweep * (2.0 * t - 1.0)
        angle = (pan + 1.0) * 0.25 * math.pi
        idx = i0 + k
        left[idx] += lp2_l * math.cos(angle) * amp * env
        right[idx] += lp2_r * math.sin(angle) * amp * env


def add_glass_shatter_sfx(left: array.array, right: array.array, time_s: float) -> None:
    """Crisp crystalline geometric shatter (P_honest breakdown VFX at 16.5s!)."""
    # Sharp metallic micro-burst + staggered crystalline shards
    add_hihat(left, right, time_s, amp=0.11, pan=0.0, dur_s=0.16)
    shard_notes = [88, 93, 97, 100, 105, 95, 102]
    for i, mn in enumerate(shard_notes):
        add_marimba_pluck(
            left,
            right,
            time_s + i * 0.022,
            mn,
            amp=0.052 * (1.0 - i * 0.08),
            decay_s=0.28 + i * 0.04,
            pan=-0.6 + (i / 6.0) * 1.2,
        )


def add_bell(
    left: array.array,
    right: array.array,
    time_s: float,
    midi_note: float,
    amp: float = 0.085,
    decay_s: float = 1.6,
    pan: float = 0.0,
) -> None:
    """Clean luminous Apple reveal bell chime."""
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
            + 0.32 * sin_tbl[int(p2) & mask] * e2
            + 0.14 * sin_tbl[int(p3) & mask] * e3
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


def add_impact_bloom(left: array.array, right: array.array, time_s: float, amp: float = 0.20) -> None:
    """Clean low-end Keynote hero impact bloom (88Hz -> 38Hz)."""
    i0 = max(0, int(time_s * SAMPLE_RATE))
    n = min(NUM_SAMPLES - i0, int(1.1 * SAMPLE_RATE))
    if n <= 0:
        return
    ph = 0.0
    env = 1.0
    decay = math.exp(-1.0 / (0.38 * SAMPLE_RATE))
    atk_n = max(1, int(0.012 * SAMPLE_RATE))
    sin_tbl = SIN_TABLE
    mask = TABLE_MASK
    for k in range(n):
        t = k / n
        freq = 38.0 + 50.0 * ((1.0 - t) ** 4.0)
        ph += freq * TABLE_SIZE / SAMPLE_RATE
        atk = (k / atk_n) if k < atk_n else 1.0
        v = sin_tbl[int(ph) & mask] * env * atk * amp
        env *= decay
        idx = i0 + k
        left[idx] += v
        right[idx] += v


def synthesize_keynote3_audio(out_path: str) -> None:
    left = array.array("f", [0.0]) * NUM_SAMPLES
    right = array.array("f", [0.0]) * NUM_SAMPLES

    # =========================================================================
    # 1. MODERN APPLE LAUNCH HARMONY (A major / F# minor 9th — crisp, uplifting)
    #    D2=38, E2=40, F#2=42, A2=45, B2=47, C#3=49, D3=50, E3=52, F#3=54,
    #    G#3=56, A3=57, B3=59, C#4=61, D4=62, E4=64, F#4=66, G#4=68, A4=69,
    #    B4=71, C#5=73, D5=74, E5=76, F#5=78, A5=81
    # =========================================================================
    pads = [
        # Act 1 (0 - 12s): Tension F#m9 -> Hero Reveal Aadd9
        (0.0, 8.2, [42, 54, 61, 64, 68], 0.055, 1.2, 1.0),
        (7.8, 12.8, [45, 52, 57, 61, 64, 71], 0.078, 0.7, 1.4),
        # Act 2 (12 - 26s): Dung Reduction & Preferred Flip (Dmaj9 -> E6 -> F#m9)
        (12.0, 19.2, [50, 57, 61, 64, 66], 0.074, 1.0, 1.4),
        (18.5, 26.8, [42, 54, 57, 61, 64, 68], 0.076, 1.0, 1.4),
        # Act 3 (26 - 44s): Epistemic Loupe -> Swanson Bridge -> FactorGraph
        (26.0, 33.5, [45, 52, 57, 61, 64], 0.076, 1.0, 1.4),
        (32.8, 39.5, [50, 57, 61, 66, 69], 0.078, 1.0, 1.4),
        (38.8, 44.8, [52, 59, 64, 66, 68], 0.078, 0.9, 1.4),
        # Act 4 (44 - 58s): 3-Pane Write-to-Graph -> Charcoal Odometer 98.2%
        (44.0, 51.5, [42, 54, 57, 61, 64], 0.080, 0.9, 1.2),
        (51.0, 58.8, [50, 57, 61, 64, 69, 73], 0.084, 0.7, 1.4),
        # Act 5 (58 - 72s): Blueprint Morph -> 4 Corpora & Adversarial Duel
        (58.0, 65.5, [45, 52, 57, 61, 64, 71], 0.080, 1.0, 1.4),
        (64.8, 72.8, [52, 59, 64, 68, 71], 0.082, 0.9, 1.4),
        # Act 6 (72 - 86s): MCP Hub -> Diagonal Wipe -> Serene Amaj9 Finale
        (72.0, 78.8, [50, 57, 61, 66, 69], 0.082, 0.9, 1.2),
        (78.2, 85.8, [45, 52, 57, 61, 64, 68, 73], 0.085, 0.8, 3.0),
    ]
    for s, e, notes, amp, atk, rel in pads:
        add_pad(left, right, s, e, notes, amp=amp, atk_s=atk, rel_s=rel)

    # =========================================================================
    # 2. CLEAN SUB-BASS PROGRESSION
    # =========================================================================
    subs = [
        (8.2, 12.2, 45),
        (12.2, 18.8, 38),
        (18.8, 26.0, 42),
        (26.0, 33.0, 45),
        (33.0, 39.0, 38),
        (39.0, 44.2, 40),
        (44.2, 51.2, 42),
        (51.2, 58.2, 38),
        (58.2, 65.0, 45),
        (65.0, 72.0, 40),
        (72.0, 78.4, 38),
        (78.4, 85.4, 45),
    ]
    for s, e, note in subs:
        add_sub_note(left, right, s, e, note, amp=0.11)

    # =========================================================================
    # 3. ENERGETIC 112 BPM APPLE LAUNCH GROOVE + BRIGHT MARIMBA PLUCKS
    #    112 BPM -> beat = 0.535714s, 8th note = 0.267857s
    # =========================================================================
    eighth = 60.0 / 112.0 / 2.0
    arp_motif = [69, 73, 76, 73, 78, 76, 73, 71]  # crisp bright A-major pentatonic sparkle

    t = 8.2
    step = 0
    while t < 81.8:
        # Brief breath right before 98.2% reveal (53.2..53.95s) for max punch!
        if not (53.25 <= t <= 53.95):
            # Tight kick on 1 and syncopated 3.5 / 3
            m = step % 8
            if m == 0:
                add_kick(left, right, t, amp=0.135)
            elif m == 4:
                add_kick(left, right, t, amp=0.105)
            elif m == 6 and (step // 8) % 2 == 1:
                add_kick(left, right, t, amp=0.075)

            # Silky studio hi-hat groove on off-beats
            if m % 2 == 1:
                add_hihat(left, right, t, amp=0.026, pan=0.25 if m in (1, 5) else -0.25)
            elif m in (2, 6):
                add_hihat(left, right, t, amp=0.015, pan=0.0, dur_s=0.028)

            # Articulate bright marimba/Rhodes plucks driving kinetic energy
            if m in (0, 2, 3, 5, 6):
                note = arp_motif[step % len(arp_motif)]
                # Gently lift octave during high-energy Acts 4 & 6A
                if 44.0 <= t < 51.0 or 72.0 <= t < 78.2:
                    if m == 5:
                        note += 12
                pan_p = math.sin(step * 0.85) * 0.45
                add_marimba_pluck(left, right, t, note, amp=0.048, decay_s=0.34, pan=pan_p)
        t += eighth
        step += 1

    # =========================================================================
    # 4. PRECISION VFX SFX CUES LOCKED TO EVERY VISUAL HIGHLIGHT
    # =========================================================================
    # Act 1: 3 glitch pain tags (4.2s, 5.2s, 6.2s) -> Shutter wipe (7.85s) -> Hero reveal (8.2s)
    for ts, mn, p in [(4.2, 61, -0.4), (5.2, 64, 0.0), (6.2, 68, 0.4)]:
        add_hihat(left, right, ts, amp=0.055, pan=p, dur_s=0.06)
        add_marimba_pluck(left, right, ts, mn, amp=0.07, decay_s=0.22, pan=p)
    add_whoosh(left, right, 7.9, dur_s=0.65, amp=0.078, pan_sweep=0.6)
    add_impact_bloom(left, right, 8.2, amp=0.20)
    add_bell(left, right, 8.2, 76, amp=0.088, decay_s=1.8, pan=-0.25)
    add_bell(left, right, 8.27, 81, amp=0.082, decay_s=2.0, pan=0.25)

    # Act 2 (12.0s): P_honest shatter VFX (16.5s) + Dung Preferred branch flips (21.5s, 23.6s)
    add_whoosh(left, right, 12.0, dur_s=0.55, amp=0.062, pan_sweep=-0.5)
    add_glass_shatter_sfx(left, right, 16.5)
    add_marimba_pluck(left, right, 21.5, 81, amp=0.082, decay_s=0.45, pan=-0.3)
    add_marimba_pluck(left, right, 23.6, 85, amp=0.085, decay_s=0.45, pan=0.3)

    # Act 3 (26.0s): 3D Loupe lock (28.8s) + Swanson Gold Bridge sweep (34.4s) + FactorGraph bars (39.5..41.5s)
    add_whoosh(left, right, 26.0, dur_s=0.58, amp=0.065, pan_sweep=0.5)
    add_bell(left, right, 28.8, 81, amp=0.068, decay_s=0.9, pan=0.15)
    add_whoosh(left, right, 33.2, dur_s=0.55, amp=0.060, pan_sweep=-0.45)
    for i, mn in enumerate([73, 76, 81, 85]):
        add_bell(left, right, 34.3 + i * 0.14, mn, amp=0.056, decay_s=0.85, pan=-0.4 + i * 0.27)
    for i, mn in enumerate([71, 73, 76, 66]):
        add_marimba_pluck(left, right, 39.6 + i * 0.42, mn, amp=0.068, decay_s=0.35, pan=-0.2 + i * 0.14)

    # Act 4 (44.0s): 3-pane flow pulses + Odometer roll ticks (51.5..53.7s) -> 98.2% HERO IMPACT (54.0s!)
    add_whoosh(left, right, 44.0, dur_s=0.60, amp=0.068, pan_sweep=0.55)
    add_whoosh(left, right, 51.0, dur_s=0.55, amp=0.066, pan_sweep=-0.5)
    # Crisp accelerating odometer micro-ticks
    for i in range(12):
        add_hihat(left, right, 51.6 + i * 0.17, amp=0.032, pan=(i % 2 - 0.5) * 0.3, dur_s=0.022)
    add_impact_bloom(left, right, 54.0, amp=0.22)
    add_bell(left, right, 54.0, 73, amp=0.092, decay_s=2.0, pan=-0.3)
    add_bell(left, right, 54.07, 76, amp=0.088, decay_s=2.2, pan=0.0)
    add_bell(left, right, 54.14, 81, amp=0.084, decay_s=2.4, pan=0.3)

    # Act 5 (58.0s): Slot morph lock ticks (59.6, 60.4, 61.2s) + Corpora & Duel (65.2s)
    add_whoosh(left, right, 58.0, dur_s=0.58, amp=0.064, pan_sweep=0.5)
    for i, mn in enumerate([73, 76, 81]):
        add_marimba_pluck(left, right, 59.6 + i * 0.72, mn, amp=0.075, decay_s=0.38, pan=-0.35 + i * 0.35)
    add_whoosh(left, right, 65.0, dur_s=0.58, amp=0.064, pan_sweep=-0.5)
    add_bell(left, right, 66.8, 78, amp=0.066, decay_s=0.9, pan=0.25)

    # Act 6 (72.0s): MCP Hub radiation pings (73.2..75.5s) -> Diagonal Wipe (78.5s) -> Finale (82.3s)
    add_whoosh(left, right, 72.0, dur_s=0.60, amp=0.068, pan_sweep=0.5)
    for i, mn in enumerate([73, 76, 78, 81, 85, 88]):
        add_marimba_pluck(left, right, 73.1 + i * 0.22, mn, amp=0.058, decay_s=0.55, pan=-0.55 + i * 0.22)
    # Show-stopping Light↔Dark Diagonal Split-Wipe sweep!
    add_whoosh(left, right, 78.6, dur_s=0.85, amp=0.095, pan_sweep=0.75)
    add_bell(left, right, 78.75, 81, amp=0.078, decay_s=1.2, pan=0.0)
    # Resolving Finale chord at 82.3s
    add_impact_bloom(left, right, 82.3, amp=0.18)
    add_bell(left, right, 82.3, 69, amp=0.092, decay_s=2.6, pan=-0.3)
    add_bell(left, right, 82.38, 73, amp=0.086, decay_s=2.8, pan=0.0)
    add_bell(left, right, 82.46, 76, amp=0.088, decay_s=3.0, pan=0.3)
    add_bell(left, right, 82.55, 81, amp=0.074, decay_s=3.2, pan=0.0)

    # =========================================================================
    # 5. MASTERING: SMOOTH FADE-IN / FADE-OUT + CLEAN SOFT LIMITER
    # =========================================================================
    fade_in_n = int(0.6 * SAMPLE_RATE)
    fade_out_n = int(2.4 * SAMPLE_RATE)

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
        f"[OK] Synthesized Keynote 3.0 112-BPM launch stereo audio: {out_path} "
        f"({DURATION_SEC:.1f}s, {SAMPLE_RATE}Hz, stereo 16-bit, pre-peak={peak:.3f}, gain={gain:.3f})"
    )


if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    default_out = os.path.normpath(os.path.join(script_dir, "..", "public", "keynote_audio.wav"))
    synthesize_keynote3_audio(default_out)
