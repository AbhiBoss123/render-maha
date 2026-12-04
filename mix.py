"""Gated-RMS level-locked mixer: music at 50% (-6 dB) of voice, SFX at <= 50% with peaks capped at 0.7x voice peak."""
import numpy as np, subprocess, sys, wave

SR = 48000

def load_mono(path, n=None):
    if path.endswith(".wav"):
        with wave.open(path, "rb") as w:
            raw = w.readframes(w.getnframes())
            x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    else:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32).copy()
    if n is not None:
        out = np.zeros(n, np.float32)
        out[:min(n, len(x))] = x[:n]
        return out
    return x

def gated_rms(x, frame_ms=50, thresh_db=-30):
    fl = int(SR * frame_ms / 1000)
    n_frames = len(x) // fl
    if n_frames == 0:
        return float(np.sqrt(np.mean(x ** 2) + 1e-12))
    blocks = x[:n_frames * fl].reshape(n_frames, fl)
    rms_b = np.sqrt(np.mean(blocks ** 2, axis=1) + 1e-12)
    peak_rms = np.max(rms_b)
    gate = peak_rms * (10 ** (thresh_db / 20))
    active = rms_b[rms_b >= gate]
    return float(np.sqrt(np.mean(active ** 2))) if len(active) else float(peak_rms)

if __name__ == "__main__":
    voice_path, music_path, sfx_path = sys.argv[1:4]
    out_path = sys.argv[4] if len(sys.argv) > 4 else "mix_raw.wav"
    v = load_mono(voice_path)
    N = len(v)
    m = load_mono(music_path, N)
    s = load_mono(sfx_path, N)

    v_rms = gated_rms(v)
    m_rms = gated_rms(m)
    s_rms = gated_rms(s)
    v_peak = float(np.max(np.abs(v)))

    # Lock music to 50% (-6 dB) of voice gated RMS
    m_gain = (0.5 * v_rms / m_rms) if m_rms > 1e-8 else 0.0
    m_scaled = m * m_gain

    # Lock SFX to <= 50% (-6 dB) of voice gated RMS, and cap peaks at 0.7x voice peak
    s_gain = (0.48 * v_rms / s_rms) if s_rms > 1e-8 else 0.0
    s_scaled = s * s_gain
    s_cap = 0.7 * v_peak
    s_max = float(np.max(np.abs(s_scaled)))
    if s_max > s_cap and s_max > 1e-8:
        s_scaled = np.tanh(s_scaled / s_cap) * s_cap

    mix = v + m_scaled + s_scaled
    # Soft peak limiter only if exceeding 0.98
    pk = float(np.max(np.abs(mix)))
    if pk > 0.98:
        mix = mix * (0.98 / pk)
    fade = int(0.04 * SR)
    if len(mix) > fade:
        mix[-fade:] *= np.linspace(1, 0, fade)

    pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

    m_db = 20 * np.log10(max(gated_rms(m_scaled), 1e-12) / max(v_rms, 1e-12))
    s_db = 20 * np.log10(max(gated_rms(s_scaled), 1e-12) / max(v_rms, 1e-12))
    print(f"voice_rms={v_rms:.4f} music_vs_voice={m_db:.1f} dB sfx_vs_voice={s_db:.1f} dB sfx_peak/voice_peak={np.max(np.abs(s_scaled))/max(v_peak,1e-8):.2f}")
