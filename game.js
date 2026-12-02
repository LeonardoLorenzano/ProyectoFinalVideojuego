import {
  GameLoop,
  init,
  initKeys,
  keyPressed
} from "https://unpkg.com/kontra@10.0.0/kontra.mjs";

const COLUMNS = 10;
const ROWS = 20;
const BLOCK_SIZE = 24;
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 480;
const BOARD_X = 24;
const BOARD_Y = 0;
const BOARD_WIDTH = COLUMNS * BLOCK_SIZE;
const BOARD_HEIGHT = ROWS * BLOCK_SIZE;
const GAME_STATES = Object.freeze({
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER"
});

const PIECES = Object.freeze({
  I: {
    color: "#48d7e8",
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ]
  },
  O: {
    color: "#f4d64e",
    shape: [
      [1, 1],
      [1, 1]
    ]
  },
  T: {
    color: "#b776ed",
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  S: {
    color: "#65df82",
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ]
  },
  Z: {
    color: "#f26367",
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ]
  },
  J: {
    color: "#5b8df6",
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ]
  },
  L: {
    color: "#f3a64b",
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  }
});

const { canvas, context } = init("game");
initKeys();

const hudScore = document.querySelector("#hud-score");
const hudLines = document.querySelector("#hud-lines");
const hudLevel = document.querySelector("#hud-level");
const hudState = document.querySelector("#hud-state");
const pieceTypes = Object.keys(PIECES);
const previousKeys = new Map();

let board;
let bag;
let currentPiece;
let nextType;
let score;
let lines;
let level;
let gameState;
let gravityTimer;

canvas.addEventListener("keydown", (event) => {
  if (["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp", " ", "Enter"].includes(event.key)) {
    event.preventDefault();
  }
});
canvas.addEventListener("pointerdown", () => canvas.focus());

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLUMNS).fill(null));
}

function shuffleBag() {
  bag = [...pieceTypes];
  for (let index = bag.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
  }
}

function takePieceType() {
  if (!bag.length) {
    shuffleBag();
  }
  return bag.pop();
}

function createPiece(type) {
  const shape = PIECES[type].shape.map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor((COLUMNS - shape[0].length) / 2),
    y: 0
  };
}

function updateHud() {
  hudScore.textContent = String(score);
  hudLines.textContent = String(lines);
  hudLevel.textContent = String(level);
  hudState.textContent = gameState;
}

function setGameState(nextState) {
  gameState = nextState;
  updateHud();
}

function collides(shape, x, y) {
  for (let row = 0; row < shape.length; row += 1) {
    for (let column = 0; column < shape[row].length; column += 1) {
      if (!shape[row][column]) {
        continue;
      }

      const boardX = x + column;
      const boardY = y + row;
      if (
        boardX < 0 ||
        boardX >= COLUMNS ||
        boardY >= ROWS ||
        (boardY >= 0 && board[boardY][boardX] !== null)
      ) {
        return true;
      }
    }
  }
  return false;
}

function spawnPiece() {
  currentPiece = createPiece(nextType);
  nextType = takePieceType();
  if (collides(currentPiece.shape, currentPiece.x, currentPiece.y)) {
    setGameState(GAME_STATES.GAME_OVER);
  }
}

function rotateShape(shape) {
  return shape[0].map((_, column) =>
    shape.map((row) => row[column]).reverse()
  );
}

function rotatePiece() {
  const rotated = rotateShape(currentPiece.shape);
  for (const offset of [0, -1, 1, -2, 2]) {
    if (!collides(rotated, currentPiece.x + offset, currentPiece.y)) {
      currentPiece.shape = rotated;
      currentPiece.x += offset;
      return;
    }
  }
}

function clearLines() {
  let cleared = 0;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (board[row].every((cell) => cell !== null)) {
      board.splice(row, 1);
      board.unshift(Array(COLUMNS).fill(null));
      cleared += 1;
      row += 1;
    }
  }

  if (cleared) {
    const pointsByLines = [0, 100, 300, 500, 800];
    score += pointsByLines[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
  }
}

function lockPiece() {
  let aboveBoard = false;
  for (let row = 0; row < currentPiece.shape.length; row += 1) {
    for (let column = 0; column < currentPiece.shape[row].length; column += 1) {
      if (!currentPiece.shape[row][column]) {
        continue;
      }
      const boardX = currentPiece.x + column;
      const boardY = currentPiece.y + row;
      if (boardY < 0) {
        aboveBoard = true;
      } else {
        board[boardY][boardX] = currentPiece.type;
      }
    }
  }

  if (aboveBoard) {
    setGameState(GAME_STATES.GAME_OVER);
    return;
  }

  clearLines();
  spawnPiece();
  updateHud();
}

function moveDown(awardPoint = false) {
  if (!collides(currentPiece.shape, currentPiece.x, currentPiece.y + 1)) {
    currentPiece.y += 1;
    if (awardPoint) {
      score += 1;
      updateHud();
    }
    return true;
  }
  lockPiece();
  return false;
}

function hardDrop() {
  let distance = 0;
  while (!collides(currentPiece.shape, currentPiece.x, currentPiece.y + 1)) {
    currentPiece.y += 1;
    distance += 1;
  }
  score += distance * 2;
  lockPiece();
  updateHud();
}

function dropInterval() {
  return Math.max(0.08, 0.8 * 0.82 ** (level - 1));
}

function isNewPress(key) {
  const pressed = keyPressed(key);
  const wasPressed = previousKeys.get(key) || false;
  previousKeys.set(key, pressed);
  return pressed && !wasPressed;
}

function anyNewPress(keys) {
  let wasPressed = false;
  for (const key of keys) {
    wasPressed = isNewPress(key) || wasPressed;
  }
  return wasPressed;
}

function handleInput() {
  const restart = isNewPress("r");
  const pause = isNewPress("p");
  const left = anyNewPress(["arrowleft", "a"]);
  const right = anyNewPress(["arrowright", "d"]);
  const rotate = anyNewPress(["arrowup", "w"]);
  const drop = anyNewPress(["space", "enter"]);

  if (restart) {
    resetGame();
    return;
  }

  if (pause && gameState !== GAME_STATES.GAME_OVER) {
    setGameState(
      gameState === GAME_STATES.PAUSED ? GAME_STATES.PLAYING : GAME_STATES.PAUSED
    );
    return;
  }

  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  if (left && !collides(currentPiece.shape, currentPiece.x - 1, currentPiece.y)) {
    currentPiece.x -= 1;
  }
  if (right && !collides(currentPiece.shape, currentPiece.x + 1, currentPiece.y)) {
    currentPiece.x += 1;
  }
  if (rotate) {
    rotatePiece();
  }
  if (drop) {
    hardDrop();
  }
}

function update(deltaTime) {
  handleInput();
  if (gameState !== GAME_STATES.PLAYING) {
    return;
  }

  const softDrop = keyPressed("arrowdown") || keyPressed("s");
  gravityTimer += deltaTime;
  const interval = softDrop ? 0.045 : dropInterval();
  if (gravityTimer >= interval) {
    gravityTimer %= interval;
    moveDown(softDrop);
  }
}

function drawCell(x, y, color, alpha = 1) {
  const inset = 1;
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(
    BOARD_X + x * BLOCK_SIZE + inset,
    BOARD_Y + y * BLOCK_SIZE + inset,
    BLOCK_SIZE - inset * 2,
    BLOCK_SIZE - inset * 2
  );
  context.fillStyle = "rgba(255, 255, 255, 0.2)";
  context.fillRect(
    BOARD_X + x * BLOCK_SIZE + inset,
    BOARD_Y + y * BLOCK_SIZE + inset,
    BLOCK_SIZE - inset * 2,
    3
  );
  context.fillStyle = "rgba(0, 0, 0, 0.16)";
  context.fillRect(
    BOARD_X + x * BLOCK_SIZE + inset,
    BOARD_Y + (y + 1) * BLOCK_SIZE - 4,
    BLOCK_SIZE - inset * 2,
    3
  );
  context.globalAlpha = 1;
}

function drawPiece(piece, alpha = 1, y = piece.y) {
  for (let row = 0; row < piece.shape.length; row += 1) {
    for (let column = 0; column < piece.shape[row].length; column += 1) {
      if (piece.shape[row][column] && y + row >= 0) {
        drawCell(piece.x + column, y + row, PIECES[piece.type].color, alpha);
      }
    }
  }
}

function drawBoard() {
  context.fillStyle = "#0a101c";
  context.fillRect(BOARD_X, BOARD_Y, BOARD_WIDTH, BOARD_HEIGHT);
  context.strokeStyle = "rgba(151, 170, 202, 0.08)";
  context.lineWidth = 1;
  for (let column = 0; column <= COLUMNS; column += 1) {
    const x = BOARD_X + column * BLOCK_SIZE + 0.5;
    context.beginPath();
    context.moveTo(x, BOARD_Y);
    context.lineTo(x, BOARD_Y + BOARD_HEIGHT);
    context.stroke();
  }
  for (let row = 0; row <= ROWS; row += 1) {
    const y = BOARD_Y + row * BLOCK_SIZE + 0.5;
    context.beginPath();
    context.moveTo(BOARD_X, y);
    context.lineTo(BOARD_X + BOARD_WIDTH, y);
    context.stroke();
  }

  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const type = board[row][column];
      if (type) {
        drawCell(column, row, PIECES[type].color);
      }
    }
  }
}

function drawNextPiece() {
  const shape = PIECES[nextType].shape;
  const cellSize = 20;
  const areaX = 288;
  const areaY = 164;
  const pieceWidth = shape[0].length * cellSize;
  const pieceHeight = shape.length * cellSize;
  const startX = areaX + (88 - pieceWidth) / 2;
  const startY = areaY + (76 - pieceHeight) / 2;
  context.fillStyle = "#d7ad63";
  context.font = "700 12px ui-sans-serif, system-ui, sans-serif";
  context.fillText("SIGUIENTE", areaX, 146);
  context.fillStyle = "#0a101c";
  context.fillRect(areaX, areaY, 88, 76);
  for (let row = 0; row < shape.length; row += 1) {
    for (let column = 0; column < shape[row].length; column += 1) {
      if (shape[row][column]) {
        context.fillStyle = PIECES[nextType].color;
        context.fillRect(
          startX + column * cellSize + 1,
          startY + row * cellSize + 1,
          cellSize - 2,
          cellSize - 2
        );
      }
    }
  }
}

function drawSidebar() {
  context.fillStyle = "#d7ad63";
  context.font = "700 12px ui-sans-serif, system-ui, sans-serif";
  context.fillText("TETRIS", 288, 34);
  context.fillStyle = "#8f9bb0";
  context.font = "11px ui-sans-serif, system-ui, sans-serif";
  context.fillText("10 x 20", 288, 52);

  drawNextPiece();
  context.fillStyle = "#9aa6bb";
  context.font = "11px ui-sans-serif, system-ui, sans-serif";
  context.fillText("P  PAUSA", 288, 286);
  context.fillText("R  REINICIAR", 288, 306);
  context.fillText("Flechas / A-D", 288, 350);
  context.fillText("W / Arriba rota", 288, 368);
  context.fillText("Espacio baja", 288, 386);
}

function drawOverlay(title, subtitle) {
  context.fillStyle = "rgba(7, 11, 19, 0.76)";
  context.fillRect(BOARD_X, BOARD_Y, BOARD_WIDTH, BOARD_HEIGHT);
  context.textAlign = "center";
  context.fillStyle = "#f5d994";
  context.font = "800 26px ui-sans-serif, system-ui, sans-serif";
  context.fillText(title, BOARD_X + BOARD_WIDTH / 2, 220);
  context.fillStyle = "#e3e7ed";
  context.font = "13px ui-sans-serif, system-ui, sans-serif";
  context.fillText(subtitle, BOARD_X + BOARD_WIDTH / 2, 248);
  context.textAlign = "left";
}

function render() {
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  context.fillStyle = "#101827";
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawBoard();

  if (currentPiece) {
    let ghostY = currentPiece.y;
    while (!collides(currentPiece.shape, currentPiece.x, ghostY + 1)) {
      ghostY += 1;
    }
    drawPiece(currentPiece, 0.22, ghostY);
    drawPiece(currentPiece);
  }

  context.strokeStyle = "#34445d";
  context.strokeRect(BOARD_X + 0.5, BOARD_Y + 0.5, BOARD_WIDTH - 1, BOARD_HEIGHT - 1);
  drawSidebar();

  if (gameState === GAME_STATES.PAUSED) {
    drawOverlay("PAUSA", "Pulsa P para continuar");
  } else if (gameState === GAME_STATES.GAME_OVER) {
    drawOverlay("FIN DEL JUEGO", "Pulsa R para reiniciar");
  }
}

function resetGame() {
  board = createBoard();
  bag = [];
  score = 0;
  lines = 0;
  level = 1;
  gravityTimer = 0;
  gameState = GAME_STATES.PLAYING;
  nextType = takePieceType();
  spawnPiece();
  updateHud();
}

resetGame();
canvas.focus();

const loop = GameLoop({
  update,
  render
});

loop.start();
