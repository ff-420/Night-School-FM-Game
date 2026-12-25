#!/bin/bash
# Night School FM: Marlowe's realistic voice. Free, no account, runs on this Mac only.
# Everything goes in ~/NightSchoolVoice. To uninstall, delete that folder (and ~/.local/bin/uv, uvx if this script added them).
set -e
D="$HOME/NightSchoolVoice"
if [ "$(uname -s)" != "Darwin" ] || [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" != "1" ]; then echo "This voice needs a Mac with an Apple chip (M1 or newer)."; exit 1; fi
mkdir -p "$D"; cd "$D"
export HF_HOME="$D/models" UV_CACHE_DIR="$D/uv-cache" UV_PYTHON_INSTALL_DIR="$D/python" PATH="$HOME/.local/bin:$PATH"
if [ ! -f .installed ]; then
  FREE=$(df -g "$HOME" | awk 'NR==2{print $4}')
  if [ "$FREE" -lt 14 ]; then echo "Needs about 14 GB free to set up. You have $FREE GB."; exit 1; fi
  echo "First time only: installing, then downloading the voice models (several GB). Leave this window open."
  command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | env UV_NO_MODIFY_PATH=1 sh
  uv venv --clear --python 3.12 env
  uv pip install --python env/bin/python "mlx-audio[tts]==0.6.13" numpy
  touch .installed
fi
cat > server.py <<'PYEND'
"""Night School FM voice booth. Runs only on this Mac (127.0.0.1). Free models: Qwen3-TTS (Apache 2.0) through mlx-audio (MIT).
First start: an invented voice is designed from a written description, four versions. After that every line is spoken in the version picked in the game."""
import os, sys, json, wave, time, hashlib, queue, threading, itertools, subprocess
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); VOICES = os.path.join(HERE, 'voices'); LINES = os.path.join(HERE, 'lines')
for d in (VOICES, LINES): os.makedirs(d, exist_ok=True)
PORT = int(os.environ.get('MARLOWE_PORT', 8777)); FAKE = os.environ.get('MARLOWE_FAKE') == '1'
DESIGN = ['mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16', 'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit']
def ram():
    try: return int(subprocess.check_output(['sysctl', '-n', 'hw.memsize'])) / 2**30
    except Exception: return 8
BIG, SMALL = 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit', 'mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16'
SPEAK = [os.environ['MARLOWE_MODEL']] if os.environ.get('MARLOWE_MODEL') else [BIG, SMALL] if ram() >= 15 else [SMALL]
REF = "Evening, you lot. This is Night School, coming to you live from the roof. I've got a cup of tea, the cat's asleep on the mixer, and honestly? We've got all night. So take your time."
WHO = 'British woman in her thirties with a natural London accent, a late-night radio presenter. Relaxed, unhurried, dry sense of humour, smiling slightly. Close to the microphone, clean studio recording, natural pauses, ordinary conversation, not an advert or an announcer. '
TAKES = {'warm': WHO + 'Warm, mid-low pitch, friendly and easy-going.', 'smoky': WHO + 'Lower pitch, a little raspy and sleepy.',
         'bright': WHO + 'Slightly higher pitch, lively and amused.', 'calm': WHO + 'Quiet, gentle and steady, like someone explaining something patiently.'}
state = {'ready': False, 'stage': 'Starting', 'error': '', 'model': ''}; jobs = queue.PriorityQueue(); seq = itertools.count(); newest = 0; lock = threading.Lock()

def save(path, audio, rate):
    a = np.asarray(audio, dtype=np.float32).reshape(-1); peak = float(np.abs(a).max()) if a.size else 0
    if a.size < rate * .1 or peak < 1e-3: raise RuntimeError('the model returned silence')
    a = a * min(4, .89 / peak); tmp = path + f'.{threading.get_ident()}.tmp'
    with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((a * 32767).astype('<i2').tobytes())
    os.replace(tmp, path)
def gather(model, results):
    r = list(results); rate = int(getattr(r[0], 'sample_rate', 0) or getattr(model, 'sample_rate', 0) or 24000)
    return np.concatenate([np.array(x.audio, dtype=np.float32).reshape(-1) for x in r]), rate
def first(names):
    from mlx_audio.tts.utils import load_model
    err = None
    for n in names:
        try: m = load_model(n); state['model'] = n; return m
        except Exception as e: err = e; print('could not load', n, e, flush=True)
    raise err

class Fake:   # used only for testing the plumbing without the models
    def design(self, k, text): return np.sin(np.arange(24000) * .05), 24000
    def say(self, k, text): time.sleep(.05); return np.sin(np.arange(9600) * .06), 24000
class Real:
    def __init__(self): self.d = self.m = None
    def design(self, k, text):
        if self.d is None: self.d = first(DESIGN)
        return gather(self.d, self.d.generate_voice_design(text=text, language='English', instruct=TAKES[k]))
    def ready(self):
        import gc, mlx.core as mx
        self.d = None; gc.collect(); getattr(mx, 'clear_cache', lambda: None)(); self.m = first(SPEAK)
    def say(self, k, text): return gather(self.m, self.m.generate(text=text, ref_audio=os.path.join(VOICES, k + '.wav'), ref_text=REF))

def booth():   # all model work stays on the main thread
    e = Fake() if FAKE else Real()
    for i, k in enumerate(TAKES):
        p = os.path.join(VOICES, k + '.wav')
        if not os.path.exists(p):
            state['stage'] = f'Making her voice, version {i+1} of {len(TAKES)}'; print(state['stage'], flush=True); a, r = e.design(k, REF); save(p, a, r)
    if not FAKE: state['stage'] = 'Loading the speaking voice'; print(state['stage'], flush=True); e.ready()
    state.update(ready=True, stage='Ready'); print('\n  Marlowe is ready. Leave this window open while you play.\n', flush=True)
    while True:
        _, _, j = jobs.get()
        if j['turn'] < newest: j['error'] = 'skipped'; j['done'].set(); continue
        try:
            if not os.path.exists(j['path']): a, r = e.say(j['voice'], j['text']); save(j['path'], a, r)
        except Exception as x: j['error'] = str(x) or 'failed'; print('line failed:', x, flush=True)
        j['done'].set()

OK_HOST = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}
class H(BaseHTTPRequestHandler):
    def origin(s):
        o = s.headers.get('Origin'); return o is None or o == 'null' or o.startswith(('http://localhost', 'http://127.0.0.1', 'file://'))
    def out(s, code, body, kind='application/json'):
        if not isinstance(body, bytes): body = json.dumps(body).encode()
        s.send_response(code); s.send_header('Content-Type', kind); s.send_header('Content-Length', str(len(body)))
        if s.origin(): s.send_header('Access-Control-Allow-Origin', s.headers.get('Origin') or 'null')
        s.send_header('Access-Control-Allow-Headers', 'content-type'); s.send_header('Access-Control-Allow-Methods', 'GET, POST'); s.send_header('Access-Control-Allow-Private-Network', 'true'); s.end_headers()
        try: s.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError): pass
    def good(s): return s.origin() and s.headers.get('Host') in OK_HOST
    def do_OPTIONS(s): s.out(204 if s.good() else 403, b'')
    def do_GET(s):
        if not s.good(): return s.out(403, {'error': 'no'})
        s.out(200, {**state, 'voices': list(TAKES)}) if s.path == '/health' else s.out(404, {'error': 'no'})
    def do_POST(s):
        global newest
        if not s.good() or s.path != '/say': return s.out(403, {'error': 'no'})
        try:
            n = int(s.headers.get('Content-Length') or 0); assert 0 < n < 8000
            d = json.loads(s.rfile.read(n)); text = str(d['text']).strip()[:600]; k = d.get('voice'); k = k if k in TAKES else 'warm'; turn = float(d.get('turn') or 0); assert text
        except Exception: return s.out(400, {'error': 'bad request'})
        if not state['ready']: return s.out(503, {'error': state['stage']})
        p = os.path.join(LINES, hashlib.sha1(f"{state['model']}|{k}|{text}".encode()).hexdigest() + '.wav')
        with lock: newest = max(newest, turn)
        if not os.path.exists(p):
            j = {'text': text, 'voice': k, 'turn': turn, 'path': p, 'done': threading.Event()}; jobs.put((-turn, next(seq), j))
            if not j['done'].wait(90) or j.get('error'): return s.out(500, {'error': j.get('error', 'too slow')})
        s.out(200, open(p, 'rb').read(), 'audio/wav')
    def log_message(s, *a): pass

if __name__ == '__main__':
    old = sorted((os.path.join(LINES, f) for f in os.listdir(LINES)), key=os.path.getmtime)
    for f in old[:-3000]: os.remove(f)
    try: srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    except OSError: sys.exit('The voice is already running in another window.')
    srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    try: booth()
    except KeyboardInterrupt: print('\nOff air.')
    except Exception as x:
        import traceback; traceback.print_exc(); state.update(ready=False, stage='Stopped', error=str(x)[:300]); print('\nThe voice could not start. Copy the text above to Claude.'); time.sleep(20); sys.exit(1)
PYEND
exec env/bin/python server.py
