// function createGameField({
//   renderingContext,
//   width = 460,
//   height = 460,
//   cellSize = 20,
// }) {
//   const context = renderingContext;
//   const cols = width / cellSize;
//   const rows = height / cellSize;
//   const walls = [];

//   function clear() {
//     context.clearRect(0, 0, width, height);
//   }

//   function drawCell(x, y, color) {
//     context.fillStyle = color;
//     context.fillRect(
//       x * cellSize + 1,
//       y * cellSize + 1,
//       cellSize - 2,
//       cellSize - 2,
//     );
//   }

//   function randomEmptyCell() {
//     return {
//       x: Math.floor(Math.random() * cols),
//       y: Math.floor(Math.random() * rows),
//     };
//   }

//   function render() {
//     clear();
//   }

//   return { cols, rows, walls, clear, drawCell, randomEmptyCell, render };
// }
//WITHOUT PIXI JS

function createGameField({ app, cellSize = 20 }) {
  const width = app.screen.width;
  const height = app.screen.height;
  const cols = width / cellSize;
  const rows = height / cellSize;
  const graphics = new PIXI.Graphics();

  app.stage.addChild(graphics);

  function drawCell(x, y, color) {
    graphics
      .rect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2)
      .fill(color);
  }

  function render() {
    graphics.clear();
  }

  function randomEmptyCell(occupied = []) {
    let cell;
    do {
      cell = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
    } while (occupied.some((c) => c.x === cell.x && c.y === cell.y));
    return cell;
  }

  return { cols, rows, drawCell, render, randomEmptyCell };
}

function createScoreBoard() {
  let score = 0;
  let bestScore = Number(localStorage.getItem('bestScore')) || 0;

  function increment(points = 1) {
    score += points;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('bestScore', bestScore);
    }
  }

  function reset() {
    score = 0;
  }

  function getScore() {
    return score;
  }
  function getBestScore() {
    return bestScore;
  }

  return { increment, reset, getScore, getBestScore };
}

function createModeManager() {
  let selected = 'Classic';

  function select(mode) {
    selected = mode;
  }

  function is(mode) {
    return selected === mode;
  }

  function loadFromDOM() {
    const radios = document.querySelectorAll('#mode-list input[type="radio"]');
    const checked = document.querySelector(
      '#mode-list input[type="radio"]:checked',
    );
    selected = checked?.value ?? 'Classic';

    radios.forEach((radio) => {
      radio.addEventListener('change', () => select(radio.value));
    });
  }

  return { select, is, loadFromDOM };
}

function createSnake(cols, rows) {
  let body = [
    { x: 12, y: 10 },
    { x: 11, y: 10 },
    { x: 10, y: 10 },
  ];
  let direction = { dx: 1, dy: 0 };
  let nextDirection = { dx: 1, dy: 0 };
  let grew = false;

  function setDirection(dx, dy) {
    if (dx === -direction.dx && dy === -direction.dy) return;
    nextDirection = { dx, dy };
  }

  function move() {
    direction = nextDirection;
    const head = getHead();
    const newHead = { x: head.x + direction.dx, y: head.y + direction.dy };
    body.unshift(newHead);
    if (!grew) body.pop();
    grew = false;
  }

  function grow() {
    grew = true;
  }

  function getHead() {
    return body[0];
  }

  function getBody() {
    return body;
  }
  function teleportTo(x, y) {
    body.unshift({ x, y });
  }
  function hitsWall() {
    const { x, y } = getHead();
    return x < 0 || x >= cols || y < 0 || y >= rows;
  }

  function hitsItself() {
    const head = getHead();
    return body.slice(1).some((cell) => cell.x === head.x && cell.y === head.y);
  }

  function wrapPosition() {
    const head = getHead();
    head.x = (head.x + cols) % cols;
    head.y = (head.y + rows) % rows;
  }

  return {
    setDirection,
    move,
    grow,
    getHead,
    getBody,
    hitsWall,
    hitsItself,
    wrapPosition,
    teleportTo,
  };
}

function createFoodManager(field) {
  let items = [];

  function spawn() {
    const cell = field.randomEmptyCell();
    items.push(cell);
  }

  function checkEaten(head) {
    const index = items.findIndex((f) => f.x === head.x && f.y === head.y);
    if (index === -1) return false;
    items.splice(index, 1);
    return true;
  }

  function getItems() {
    return items;
  }

  return { spawn, checkEaten, getItems };
}

function createGameLoop(callback, intervalMs = 200) {
  let timerId = null;
  let currentMs = intervalMs;

  function start() {
    timerId = setInterval(callback, currentMs);
  }

  function stop() {
    clearInterval(timerId);
    timerId = null;
  }

  function setSpeed(ms) {
    stop();
    currentMs = ms;
    start();
  }

  function getIntervalMs() {
    return currentMs;
  }

  return { start, stop, setSpeed, getIntervalMs };
}

function createGame(app, onScoreUpdate, onGameOver) {
  const field = createGameField({ app });
  const modes = createModeManager();

  let snake, food, score, loop;

  modes.loadFromDOM();
  document.addEventListener('keydown', (e) => handleInput(e.key));

  function handleInput(key) {
    const map = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    if (map[key]) snake.setDirection(...map[key]);
  }

  function start() {
    loop?.stop();
    snake = createSnake(field.cols, field.rows);
    food = createFoodManager(field);
    score = createScoreBoard();
    loop = createGameLoop(() => update());
    field.render();

    if (modes.is('Portal')) {
      food.spawn();
      food.spawn();
    } else {
      food.spawn();
    }

    loop.start();
  }

  function update() {
    snake.move();

    if (modes.is('God')) {
      snake.wrapPosition();
    } else if (snake.hitsWall() || snake.hitsItself()) {
      loop.stop();
      field.render();
      onGameOver();
      return;
    }

    const eaten = food.checkEaten(snake.getHead());

    if (eaten) {
      if (modes.is('Portal')) {
        const remaining = food.getItems()[0];
        if (remaining) {
          snake.teleportTo(remaining.x, remaining.y);
        }
        food.spawn();
        food.spawn();
      } else {
        snake.grow();
        score.increment();
        food.spawn();

        if (modes.is('Speed')) {
          loop.setSpeed(loop.getIntervalMs() * 0.9);
        }
      }
    }
    onScoreUpdate(score.getScore(), score.getBestScore());
    render();
  }

  function render() {
    field.render();
    food.getItems().forEach((f) => field.drawCell(f.x, f.y, 'red'));
    snake
      .getBody()
      .forEach((cell, i) =>
        field.drawCell(cell.x, cell.y, i === 0 ? 'lime' : 'green'),
      );
  }

  return { start };
}
export { createGame };
