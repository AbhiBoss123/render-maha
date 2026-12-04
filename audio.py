"""Synthesized music bed + SFX for "Brain Sirf 10% Use Hota Hai?", mixed at -6 dB gated RMS under voice.mp3."""
import numpy as np, subprocess, wave

SR = 48000
DUR = 1422 / 30
N = int(DUR * SR)
rng = np.random.default_rng(11)

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32)
    out[:min(N, len(v))] = v[:N]
    return out

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[:j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
BPM = 108; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (60, [60, 64, 67]), (55, [55, 59, 62])]  # Am F C G

def pluck(f, dur=0.32, bright=0.55):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)

def pad(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 4.5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.4 for k in range(6))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1600) / len(fs)

def drum(kind):
    if kind == "kick":
        n = int(0.32 * SR); t = np.arange(n) / SR; f = 52 + 95 * np.exp(-t * 32)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)).astype(np.float32)
    n = int(0.16 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 30) * 0.55 + np.sin(2 * np.pi * 200 * t) * np.exp(-t * 22) * 0.45
    return hp_fast(s.astype(np.float32), 320)

MUSIC_END = 40.85  # stops on "Toh agar tum already sau percent pe ho"
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    place(music, pad([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.09)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.52 if b % 2 == 0 else 0.28)
        place(music, pluck(midi(root - 12), 0.36, 0.42), tb, 0.34)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.62), tb + beat / 2, 0.14)
    bar += 1; tt += beat * 4

i0 = int((MUSIC_END - 0.08) * SR)
music[i0:] *= np.linspace(1, 0, N - i0) ** 6
# subtle low drone under the final twist + outro
dn = int((DUR - MUSIC_END) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.4 * np.sin(2 * np.pi * 110 * td)) * np.minimum(1, td / 0.8)
place(music, lp_fast(drone.astype(np.float32), 500), MUSIC_END, 0.08)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=95, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 180) * 2.5 * np.minimum(1, t / 0.2) * np.exp(-t / (d * 0.5))).astype(np.float32)
def buzz():
    n = int(0.38 * SR); t = np.arange(n) / SR
    s = np.sign(np.sin(2 * np.pi * 130 * t)) * 0.4 + np.sign(np.sin(2 * np.pi * 137 * t)) * 0.4
    return lp_fast((s * np.exp(-t * 5)).astype(np.float32), 1400)
def ting():
    n = int(1.0 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.35).astype(np.float32)
def sting():
    n = int(1.5 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 44 * t) * np.exp(-t * 1.8) * 1.1
    hit = lp_fast(noise(1.5), 950) * np.exp(-t * 6) * 0.75
    return (low + hit).astype(np.float32)
def snap():
    d = 0.4; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 900) * np.exp(-t * 20) * 1.3 + np.pad(thunk(140, 0.3), (0, n - int(0.3 * SR))) * 0.5).astype(np.float32)
def whoosh(d=0.45):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1600) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    b = (np.mod(np.cumsum(62 + 22 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(b * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)

F = lambda f: f / 30
place(sfx, ting(), F(4), 0.55)                  # hook 10%
place(sfx, thunk(90, 0.3), F(106), 0.9)         # Jhooth hai!
place(sfx, buzz(), F(107), 0.65)
place(sfx, whoosh(0.5), F(160), 0.55)           # MRI scan
place(sfx, ting(), F(236), 0.6)                 # 100% active
place(sfx, whoosh(0.45), F(305), 0.5)           # 2% weight
place(sfx, ting(), F(378), 0.65)                # 20% energy
place(sfx, whoosh(0.4), F(459), 0.6)            # sleep flash
place(sfx, snore(1.0), F(464), 0.55)
place(sfx, snore(1.0), F(500), 0.5)
place(sfx, whoosh(0.4), F(543), 0.6)            # math flash
place(sfx, ting(), F(623), 0.55)                # +5%
place(sfx, rumble(2.0), F(701), 0.7)            # >100% overload
place(sfx, sting(), F(827), 0.85)               # seizure!
place(sfx, whoosh(0.4), F(931), 0.6)            # movie flash
place(sfx, snap(), F(1052), 0.9)                # movie pop!
place(sfx, ting(), F(1167), 0.6)                # genius efficiency
place(sfx, sting(), F(1297), 0.75)              # excuse kya hai?
place(sfx, ting(), F(1337), 0.65)               # follow karo!

# ---------------- gated-RMS mix (-6 dB = 50% of voice level) ----------------
voice = load_voice()
def gated_rms(x):
    sq = x ** 2
    win = int(0.05 * SR)
    env_sq = np.convolve(sq, np.ones(win) / win, "same")
    thresh = np.max(env_sq) * 0.02
    active = sq[env_sq > thresh]
    return float(np.sqrt(np.mean(active))) if len(active) else float(np.sqrt(np.mean(sq) + 1e-12))

v_rms = gated_rms(voice)
m_rms = gated_rms(music)
s_rms = gated_rms(sfx)
v_peak = float(np.max(np.abs(voice)))

music_scaled = music * ((0.5 * v_rms) / max(m_rms, 1e-9))
sfx_scaled = sfx * min((0.5 * v_rms) / max(s_rms, 1e-9), (0.7 * v_peak) / max(float(np.max(np.abs(sfx))), 1e-9))

mix = voice + music_scaled + sfx_scaled
peak = float(np.max(np.abs(mix)))
if peak > 0.98:
    mix *= 0.98 / peak

fade = int(0.04 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

print(f"ok dur={len(pcm)/SR:.2f}s | music_vs_voice={20*np.log10(gated_rms(music_scaled)/v_rms):.1f}dB | sfx_vs_voice={20*np.log10(gated_rms(sfx_scaled)/v_rms):.1f}dB")
