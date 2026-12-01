// Sprout Hollow — boot + game loop. Renders every animation frame; the garden
// is turn-based (days advance on N / End Day), so the loop is just redraws and
// the toast timer. ?shot=<name>&seed=<n> loads a deterministic screenshot scene.
import { CANVAS_W, CANVAS_H } from './config.js';
import { newState } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { setMuted } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const state = newState(seed);
let shotApplied = false;
if (shot) {
  shotApplied = applyShot(state, shot);
  if (!shotApplied) {
    state.message = `Unknown scene "${shot}". Playing a fresh garden instead.`;
    state.messageUntil = performance.now() + 3000;
  }
}
setMuted(state.muted);

let ui;
const redraw = () => render(canvas.getContext('2d'), state, ui);
ui = attachInput(canvas, state, redraw);

function frame() {
  render(canvas.getContext('2d'), state, ui);
  requestAnimationFrame(frame);
}
frame();

// Expose a little debug handle for play-testing (not part of the game UI).
window.__sprout = { state, shot: shotApplied ? shot : null };
