/*
  One looping track, played quietly, with one button to pause it.
  Browsers block sound until the visitor taps, clicks or presses a key, so it starts there.
  Nothing is downloaded before that, and a visitor who paused it stays paused next time.

  The file is fetched whole and played through Web Audio, not <audio src>: iPhones refuse to
  stream from a host that ignores Range requests, and this one does.
*/
const TRACK = new URL('../assets/milaona.mp3', import.meta.url).href;
const LEVEL = 0.28;
const button = document.getElementById('music');
let ctx;
let gain;
let tune; // promise of the decoded track
let source; // set while something is actually playing
let startedAt = 0;
let position = 0;
let on = false;

/* the one AudioContext, shared with the horn */
export function sound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  ctx ||= new Ctx();
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

const fade = (to, secs, wait = 0) => gain.gain.setTargetAtTime(to, ctx.currentTime + wait, secs / 3);

/* the horn gets the road to itself for a second */
export function duck() {
  if (!source) return;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  fade(LEVEL * 0.3, 0.12);
  fade(LEVEL, 0.8, 1);
}

function mark(playing) {
  on = playing;
  const label = playing ? 'Pause music' : 'Play music';
  button.classList.toggle('is-on', playing);
  button.setAttribute('aria-label', label);
  button.querySelector('span').textContent = label;
}

async function begin() {
  tune ||= fetch(TRACK)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`music: ${r.status}`))))
    .then((data) => new Promise((ok, no) => ctx.decodeAudioData(data, ok, no)));
  let buffer;
  try {
    buffer = await tune;
  } catch {
    tune = null; // offline or missing: the button goes back to "Play" and can try again
    return mark(false);
  }
  if (!on || source || document.hidden) return; // changed their mind while it was loading
  gain = ctx.createGain();
  gain.gain.value = 0;
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain).connect(ctx.destination);
  source.start(0, position);
  startedAt = ctx.currentTime - position;
  fade(LEVEL, 1.5);
}

function halt(secs) {
  if (!source) return;
  position = (ctx.currentTime - startedAt) % source.buffer.duration;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  fade(0, secs);
  source.stop(ctx.currentTime + secs * 1.5);
  source = null;
}

async function play() {
  if (!sound()) return false;
  // resume() never settles if the browser does not count this as a real tap
  await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))]);
  if (ctx.state !== 'running') return false;
  mark(true);
  begin();
  return true;
}

function pause() {
  mark(false);
  halt(0.25);
}

/* private mode may forbid storage: the button still works, it just forgets */
const saved = {
  get off() {
    try {
      return localStorage.getItem('music') === 'off';
    } catch {
      return false;
    }
  },
  set off(v) {
    try {
      if (v) localStorage.setItem('music', 'off');
      else localStorage.removeItem('music');
    } catch {}
  },
};

const starters = ['pointerup', 'click', 'keydown'];
const disarm = () => starters.forEach((n) => removeEventListener(n, first));
function first(e) {
  if (e.target.closest?.('#music')) return;
  if (e.type === 'click' && !e.defaultPrevented && e.target.closest?.('a')) return; // on their way out
  if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey || /^(Tab|Escape|Shift)$/.test(e.key))) return;
  play().then((ok) => ok && disarm());
}

button.hidden = false;
button.addEventListener('click', () => {
  disarm();
  saved.off = on;
  if (on) pause();
  else play();
});
if (!saved.off) starters.forEach((n) => addEventListener(n, first));

document.addEventListener('visibilitychange', () => {
  if (!on) return;
  if (document.hidden) halt(0.1);
  else play();
});
