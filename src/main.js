import { NautilusGame } from './game.js';

const canvas = document.getElementById('game-canvas');
const game = new NautilusGame(canvas);

window.__NAUTILUS__ = game;

let lastTime = performance.now();

function frame(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.max(0, Math.min(rawDt, 0.05));

  game.step(dt);
  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
