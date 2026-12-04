"""Synthesized music bed + SFX stems for the Mahabharata 30s short."""
import numpy as np, wave

SR = 48000
DUR = 1263 / 30
N = int(DUR * SR)
rng = np.random.default_rng(108)

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

def save_wav(path, sig):
    pk = float(np.max(np.abs(sig)))
    if pk > 0.95: sig = sig * (0.95 / pk)
    pcm = (np.clip(sig, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music (D minor epic march -> stops at twist f1141 -> low drone) ----------------
music = np.zeros(N, np.float32)
BPM = 108; beat = 60 / BPM
# Dm -> Bb -> Gm -> A7
prog = [(50, [50, 53, 57]), (46, [46, 50, 53]), (43, [43, 46, 50]), (45, [45, 49, 52])]

def pluck(f, dur=0.35, bright=0.55):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)

def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)

def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 48 + 92 * np.exp(-t * 28)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5)).astype(np.float32)
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 26) * 0.6 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)

MUSIC_END = 1141 / 30  # 38.03 s: stops on "18 din baad sab raakh tha"
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.12)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.55 if b % 2 == 0 else 0.30)
        place(music, pluck(midi(root - 12), 0.4, 0.45), tb, 0.35)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.14)
    bar += 1; tt += beat * 4

i0 = int((MUSIC_END - 0.08) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 8
dn = int((DUR - MUSIC_END) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.3 * np.sin(2 * np.pi * 110.3 * td)) * np.minimum(1, td / 1.2)
place(music, lp_fast(drone.astype(np.float32), 600), MUSIC_END, 0.12)
save_wav("music.wav", music)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))).astype(np.float32)
def crash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for _ in range(12):
        tk = rng.uniform(0, d * 0.5); i = int(tk * SR); g = thunk(rng.uniform(70, 170), 0.3) * rng.uniform(0.3, 0.8)
        s[i:i + len(g)] += g[: n - i]
    return s + lp_fast(noise(d), 2500) * np.exp(-t * 3.5) * 0.25
def scrape(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    return (hp_fast(lp_fast(s, 5000), 1500) * 0.6 + np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.35).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.0 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def leaves(d=2.4):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)

F = lambda f: f / 30
place(sfx, thunk(160, 0.15), F(6), 0.7)          # dice land
place(sfx, thunk(190, 0.12), F(14), 0.6)
place(sfx, whoosh(0.6), F(34), 0.55)             # pull back to palace hall
place(sfx, rumble(1.8), F(95), 0.85)             # embers / "raakh kar diya"
place(sfx, whoosh(0.55), F(225), 0.5)            # pan to Kauravas
place(sfx, whoosh(0.45), F(326), 0.5)            # cut to dice match
place(sfx, ting(), F(425), 0.7)                  # rigged die glint
place(sfx, scrape(0.55), F(485), 0.65)           # crown lifted
place(sfx, whoosh(0.4), F(526), 0.65)            # white flash -> exile forest
place(sfx, leaves(2.6), F(528), 0.45)            # forest wind/leaves
place(sfx, whoosh(0.45), F(609), 0.5)            # back to map table
place(sfx, scrape(0.45), F(752), 0.7)            # giant needle drawn
place(sfx, thunk(70, 0.45), F(765), 1.0)         # needle slams table
place(sfx, crash(0.7), F(766), 0.75)             # 5 huts scatter
place(sfx, whoosh(0.7), F(820), 0.55)            # crane over Kurukshetra
place(sfx, rumble(2.8), F(830), 0.65)            # armies rumble
place(sfx, thunk(65, 0.4), F(925), 0.9)          # "talvaar se hota hai"
place(sfx, ting(), F(1018), 0.85)                # Krishna pauses time
place(sfx, sting(), F(1141), 0.95)               # twist sting: "18 din baad sab raakh tha"

save_wav("sfx.wav", sfx)
print("stems ready: music.wav, sfx.wav")
