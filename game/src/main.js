import { createAudio } from './audio.js';
import { createMatch } from './match.js';
import { createView } from './view.js';

const canvas = document.querySelector('#pitch');
const live = document.querySelector('#live');
const match = createMatch();
const view = createView(canvas);
const audio = createAudio();
const state = match.state;
const shot = new URLSearchParams(location.search).get('shot');
if (shot) match.setupShot(shot);
window.__match = match;
window.__gameState = state;

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return { x: (event.clientX - bounds.left) / bounds.width * canvas.width, y: (event.clientY - bounds.top) / bounds.height * canvas.height };
}

function handleDown(event) {
  const point = canvasPoint(event);
  state.mouse = point;
  if (state.screen === 'title' || state.screen === 'final') {
    match.start();
  } else if (event.button === 0) {
    state.pressed.add('KeyX');
  }
  canvas.focus?.();
}

canvas.addEventListener('pointermove', (event) => { state.mouse = canvasPoint(event); });
canvas.addEventListener('pointerdown', handleDown);
window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) event.preventDefault();
  state.keys.add(event.code);
  if (!event.repeat) state.pressed.add(event.code);
  if ((state.screen === 'title' || state.screen === 'final') && ['Enter', 'Space'].includes(event.code)) match.start();
  if (event.code === 'KeyM' && !event.repeat) state.soundOn = !state.soundOn;
});
window.addEventListener('keyup', (event) => state.keys.delete(event.code));
window.addEventListener('blur', () => { state.keys.clear(); state.pressed.clear(); });

let previous = performance.now();
let announcement = '';
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!shot) match.update(dt);
  for (const event of state.events.splice(0)) if (state.soundOn) audio.play(event);
  if (state.screen !== announcement) {
    announcement = state.screen;
    live.textContent = announcement === 'play' ? 'Match started.' : announcement === 'final' ? `Full time. Meadow FC ${state.score.blue}, River Reds ${state.score.red}.` : 'Sunday League. Press enter to kick off.';
  }
  view.render(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
