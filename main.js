import { createGame } from './game.js';

const playBtn = document.getElementById('play-button');
const exitBtn = document.getElementById('exit-button');
const menuBtn = document.getElementById('menu-button');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const message = document.querySelector('.alert-message');

const app = new PIXI.Application();

await app.init({
  canvas: document.getElementById('game-canvas'),
  width: 460,
  height: 460,
  background: '#000000',
});

const game = createGame(app, updateScore, onGameOver);

let currentMode = 'Classic';

function showMenu() {
  playBtn.hidden = false;
  exitBtn.hidden = false;
  menuBtn.hidden = true;
}

function showPlaying() {
  playBtn.hidden = true;
  exitBtn.hidden = true;
  menuBtn.hidden = false;
}
function onGameOver() {
  showMenu();
  message.hidden = false;
  setTimeout(() => {
    message.hidden = true;
    scoreEl.textContent = `Current Score: 0`;
  }, 2000);
}

function updateScore(current, best) {
  scoreEl.textContent = `Current Score: ${current}`;
  highScoreEl.textContent = `Best Score: ${best}`;
}

playBtn.addEventListener('click', () => {
  showPlaying();
  game.start();
});

exitBtn.addEventListener('click', () => window.close());

menuBtn.addEventListener('click', () => {
  showMenu();
});

// const game = createGame(app, updateScore);
// const canvas = document.getElementById('game-canvas');
// const game = createGame(canvas);

// document.getElementById('play-button').addEventListener('click', () => {
//   game.start();
// });
//WITHOUT PIXI JS
// updateScore(10, 25);
