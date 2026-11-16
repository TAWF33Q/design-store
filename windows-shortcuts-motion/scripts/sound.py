# python3 scripts/sound.py -> out/sound.wav
# Voice-over (vo/*.wav) + synthesized sound design (key clicks, whooshes, swooshes, UI pops, chime,
# shutter, lock, boom). No music. SFX are ducked under the voice so the narration stays clear.
import json, wave, os, numpy as np
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(root, 'out/events.json')))
SR = 48000; N = int((d['total'] + 0.5) * SR)
sfx = np.zeros(N); vo = np.zeros(N); rng = np.random.default_rng(7)
T = lambda dur: np.arange(int(dur * SR)) / SR

def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
hp = lambda x, a: x - lp(x, a)
noise = lambda dur: rng.standard_normal(int(dur * SR))

def click():
    t = T(.09); n = noise(.09)
    return hp(n, .25) * np.exp(-t / .006) * .55 + np.sin(2*np.pi*(150+40*rng.random())*t) * np.exp(-t/.025) * .5 + lp(n, .08) * np.exp(-t/.018) * .9

def whoosh(v='circle'):
    dur = .8; t = T(dur); n = noise(dur)
    f = {'circle': .03, 'diag': .05, 'slide': .04, 'split': .025, 'zoom': .02}.get(v, .03)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    if v == 'zoom': env = np.clip(t / dur, 0, 1) ** 2 * np.exp(-np.clip(t - .55, 0, None) / .08)
    return (lp(n, f) * 1.6 + .35 * lp(hp(n, .2), .3)) * env * .9

def swoosh():  # short airy pass for flying items
    dur = .45; t = T(dur); n = noise(dur); env = np.sin(np.pi * t / dur) ** 3
    return lp(hp(n, .05), .25) * env * .9

def pop():  # soft UI pop (pitch drop), not cartoonish
    t = T(.12); f = 520 * np.exp(-t / .03) + 180
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/.035) * .6

def tick():
    t = T(.04); return hp(noise(.04), .4) * np.exp(-t/.004) * .5 + np.sin(2*np.pi*1800*t) * np.exp(-t/.01) * .15

def chime():  # gentle two-note confirmation
    out = np.zeros(int(.9 * SR))
    for k, (f, st) in enumerate([(880, 0), (1318.5, .09)]):
        t = T(.8); s = (np.sin(2*np.pi*f*t) + .3*np.sin(2*np.pi*2*f*t)) * np.exp(-t/.22) * np.minimum(1, t/.004)
        i = int(st * SR); out[i:i+len(s)] += s[:len(out)-i] * .28
    return out

def snip():
    t = T(.06); return hp(noise(.06), .5) * np.exp(-t/.008) * .7 + np.sin(2*np.pi*2600*t) * np.exp(-t/.006) * .2

def shutter():
    a = snip(); b = click() * .8; out = np.zeros(int(.25*SR)); out[:len(a)] += a; i = int(.07*SR); out[i:i+len(b)] += b; return out

def lockclk():
    t = T(.15); return np.sin(2*np.pi*95*t) * np.exp(-t/.04) * .9 + hp(noise(.15), .3) * np.exp(-t/.01) * .5

def drop():  # item removed
    t = T(.3); f = 400 * np.exp(-t/.08) + 90
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/.09) * .5

def rewind():
    dur = .6; t = T(dur); f = 300 + 900 * (t/dur)**2
    return (np.sin(2*np.pi*np.cumsum(f)/SR) * .15 + lp(noise(dur), .06) * .8) * np.sin(np.pi*t/dur)**2

def boom():
    t = T(1.4); f = 70 * np.exp(-t/.5) + 38
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/.45) * 1.1 + lp(noise(1.4), .02) * np.exp(-t/.2) * .8

GEN = dict(key=click, swoosh=swoosh, pop=pop, tick=tick, chime=chime, snip=snip, shutter=shutter,
           lock=lockclk, drop=drop, rewind=rewind, boom=boom)
GAIN = dict(key=1.0, whoosh=.6, swoosh=.45, pop=.55, tick=.5, chime=.55, snip=.8, shutter=.9, lock=.8, drop=.6, rewind=.6, boom=.9)

def place(buf, s, t, g=1.0):
    i = int(t * SR)
    if i >= N: return
    seg = s[:N - i]; buf[i:i+len(seg)] += seg * g

def read_wav(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768

for e in d['events']:
    ty = e['type']
    if ty == 'vo': place(vo, read_wav(os.path.join(root, e['file'])), e['t'])
    elif ty == 'whoosh': place(sfx, whoosh(e.get('v', 'circle')), e['t'], GAIN['whoosh'])
    else: place(sfx, GEN[ty](), e['t'], GAIN[ty])

# duck SFX by ~7 dB while the narrator speaks (smoothed envelope)
act = lp(np.abs(vo), 0.0008); duck = 1 - 0.55 * np.clip(act / (act.max() * 0.15 + 1e-9), 0, 1)
sfx = sfx / max(1e-9, np.abs(sfx).max()) * 0.55
mix = vo * 0.95 + sfx * duck
mix /= max(1.0, np.abs(mix).max() / 0.97)
with wave.open(os.path.join(root, 'out/sound.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('events', len(d['events']), 'seconds', round(d['total'], 2))
