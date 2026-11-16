# python3 scripts/sound.py -> out/sound.wav : keyboard clicks + soft whooshes, synthesized (no music)
import json, wave, numpy as np, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(root, 'out/events.json')))
SR = 48000; N = int((d['total'] + 0.5) * SR); mix = np.zeros(N); rng = np.random.default_rng(7)

def lp(x, a):  # one-pole low-pass, a in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y

def click(var):
    n = int(0.09 * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n); hp = noise - lp(noise, 0.25)          # crisp top
    snap = hp * np.exp(-t / 0.006) * 0.55
    thock = np.sin(2 * np.pi * (150 + 40 * var) * t) * np.exp(-t / 0.025) * 0.5   # keycap bottoming out
    body = lp(noise, 0.08) * np.exp(-t / 0.018) * 0.9
    return snap + thock + body

def whoosh():
    n = int(0.75 * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n); env = np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 2
    sweep = lp(noise, 0.03) + 0.5 * lp(noise - lp(noise, 0.2), 0.3) * env
    return sweep * env * 0.9

for e in d['events']:
    s = click(rng.random()) if e['type'] == 'key' else whoosh()
    i = int(e['t'] * SR); seg = s[:max(0, N - i)]; mix[i:i + len(seg)] += seg * (1.0 if e['type'] == 'key' else 0.6)

mix /= max(1e-9, np.abs(mix).max()); mix *= 0.7
out = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(os.path.join(root, 'out/sound.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('events', len(d['events']), 'seconds', d['total'])
