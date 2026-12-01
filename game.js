import {
  GameLoop,
  init,
  initKeys,
  keyPressed,
  Sprite,
  SpriteSheet
} from "https://unpkg.com/kontra@10.0.0/kontra.mjs";

const CANVAS_SIZE = 480;
const CLASS_FRAME_SIZE = 96;
const GAME_STATES = Object.freeze({
  INTRO_CLASS_SELECT: "INTRO_CLASS_SELECT",
  TOWER_READY: "TOWER_READY",
  EXPLORE: "EXPLORE"
});

const { canvas, context } = init("game");
initKeys();

const hudClass = document.querySelector("#hud-class");
const hudHp = document.querySelector("#hud-hp");
const hudFloor = document.querySelector("#hud-floor");

function defineClass(definition) {
  const requiredStats = ["hp", "atk", "def", "spd"];
  if (!definition.id || !definition.name || !definition.description || !definition.ability) {
    throw new Error("Class definitions need an id, name, description, and ability.");
  }
  if (requiredStats.some((stat) => !Number.isFinite(definition.stats?.[stat]))) {
    throw new Error(`Class ${definition.id} has invalid base stats.`);
  }
  if (typeof definition.spritePath !== "string" || !definition.spritePath.endsWith(".svg")) {
    throw new Error(`Class ${definition.id} needs a valid .svg file path.`);
  }
  if (typeof definition.fallbackColor !== "string" || typeof definition.fallbackMark !== "string") {
    throw new Error(`Class ${definition.id} needs fallback sprite data.`);
  }
  return Object.freeze(definition);
}

const characterClasses = [
  defineClass({
    id: "heroe",
    name: "Heroe",
    description: "Un combatiente equilibrado que despierta con una voluntad inquebrantable.",
    stats: { hp: 120, atk: 18, def: 14, spd: 12 },
    ability: { name: "Pulso ancestral", description: "Recupera fuerzas y resiste el proximo golpe." },
    fallbackColor: "#3d78b8",
    fallbackMark: "H",
    spritePath: "./assets/heroe.svg"
  }),
  defineClass({
    id: "caballero",
    name: "Caballero",
    description: "Un guardian de armadura firme, experto en proteger a sus aliados.",
    stats: { hp: 150, atk: 15, def: 22, spd: 8 },
    ability: { name: "Muro de hierro", description: "Reduce el dano recibido durante un turno." },
    fallbackColor: "#9b7950",
    fallbackMark: "C",
    spritePath: "./assets/caballero.svg"
  }),
  defineClass({
    id: "asesino",
    name: "Asesino",
    description: "Un duelista veloz que busca el punto debil antes de ser visto.",
    stats: { hp: 92, atk: 25, def: 9, spd: 21 },
    ability: { name: "Sombra fugaz", description: "Un ataque veloz con oportunidad de esquivar." },
    fallbackColor: "#704b9d",
    fallbackMark: "A",
    spritePath: "./assets/asesino.svg"
  }),
  defineClass({
    id: "mago",
    name: "Mago Arcano",
    description: "Canaliza energia antigua para lanzar conjuros devastadores.",
    stats: { hp: 88, atk: 27, def: 8, spd: 14 },
    ability: { name: "Rayo astral", description: "Ataque magico que ignora parte de la defensa." },
    fallbackColor: "#6854bd",
    fallbackMark: "M",
    spritePath: "./assets/mago.svg"
  }),
  defineClass({
    id: "clerigo",
    name: "Clerigo",
    description: "Portador de luz sagrada capaz de sanar heridas en combate.",
    stats: { hp: 125, atk: 13, def: 16, spd: 11 },
    ability: { name: "Luz restauradora", description: "Restaura HP y fortalece su espiritu." },
    fallbackColor: "#4b9b81",
    fallbackMark: "L",
    spritePath: "./assets/clerigo.svg"
  }),
  defineClass({
    id: "arquero",
    name: "Arquero",
    description: "Tirador preciso que golpea primero desde larga distancia.",
    stats: { hp: 102, atk: 21, def: 10, spd: 19 },
    ability: { name: "Flecha certera", description: "Disparo rapido con alta probabilidad critica." },
    fallbackColor: "#aa7441",
    fallbackMark: "F",
    spritePath: "./assets/arquero.svg"
  })
];

function createFallbackSvg({ fallbackColor, fallbackMark }) {
  const makeFrame = (offset, bob) => `
    <g transform="translate(${offset} 0)">
      <ellipse cx="48" cy="85" rx="25" ry="5" fill="#080d16" opacity=".55"/>
      <path d="M37 45 L59 45 L64 69 L32 69 Z" fill="${fallbackColor}"/>
      <path d="M41 25 Q48 17 56 25 L55 40 Q48 47 41 40 Z" fill="#e8c59d"/>
      <path d="M39 27 Q40 17 49 17 Q58 18 58 28 L54 25 L42 27 Z" fill="#292638"/>
      <path d="M39 67 L57 67 L60 83 L51 83 L48 73 L45 83 L36 83 Z" fill="#252e40"/>
      <path d="M32 48 L24 ${54 + bob} L29 ${59 + bob} L39 54 Z" fill="#d8d5ca"/>
      <path d="M62 48 L70 ${54 - bob} L65 ${59 - bob} L56 54 Z" fill="#d8d5ca"/>
      <circle cx="48" cy="56" r="7" fill="#f3d37a" stroke="#624e28" stroke-width="1"/>
      <text x="48" y="59" text-anchor="middle" font-family="sans-serif" font-size="8" font-weight="bold" fill="#252e40">${fallbackMark}</text>
      <path d="M35 83 L46 83 L45 88 L31 88 Q30 85 35 83 M51 83 L60 83 L66 87 L51 88 Z" fill="#111724"/>
    </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="96" viewBox="0 0 192 96">${makeFrame(0, 0)}${makeFrame(96, 3)}</svg>`;
}

function loadImage(sourcePath) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load SVG file: ${sourcePath}`));
    image.src = sourcePath;
  });
}

async function loadClassImage(characterClass) {
  try {
    return await loadImage(characterClass.spritePath);
  } catch (error) {
    console.warn(
      `Could not load ${characterClass.spritePath}; using the fallback sprite.`,
      error
    );
    const fallbackUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(createFallbackSvg(characterClass))}`;
    return loadImage(fallbackUrl);
  }
}

async function createClassSprite(definition) {
  const image = await loadClassImage(definition);
  const spriteSheet = SpriteSheet({
    image,
    frameWidth: CLASS_FRAME_SIZE,
    frameHeight: CLASS_FRAME_SIZE,
    animations: {
      idle: { frames: "0..1", frameRate: 2 }
    }
  });

  return Sprite({
    x: 390,
    y: 352,
    width: CLASS_FRAME_SIZE,
    height: CLASS_FRAME_SIZE,
    anchor: { x: 0.5, y: 0.5 },
    animations: spriteSheet.animations
  });
}

const classSprites = await Promise.all(characterClasses.map(createClassSprite));
let gameState = GAME_STATES.INTRO_CLASS_SELECT;
let classIndex = 0;
let chosenClass = null;
let stateMessage = "";
const previousKeys = new Map();
const stars = Array.from({ length: 34 }, (_, index) => ({
  x: (index * 137 + 19) % CANVAS_SIZE,
  y: (index * 83 + 13) % 205,
  radius: index % 4 === 0 ? 1.5 : 1
}));

canvas.addEventListener("keydown", (event) => {
  if (["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(event.key)) {
    event.preventDefault();
  }
});

function isNewPress(key) {
  const pressed = keyPressed(key);
  const wasPressed = previousKeys.get(key) || false;
  previousKeys.set(key, pressed);
  return pressed && !wasPressed;
}

function anyNewPress(keys) {
  let pressed = false;
  keys.forEach((key) => {
    pressed = isNewPress(key) || pressed;
  });
  return pressed;
}

function updateHud() {
  const activeClass = chosenClass || characterClasses[classIndex];
  hudClass.textContent = chosenClass
    ? `Clase: ${activeClass.name}`
    : `Vista previa: ${activeClass.name}`;
  hudHp.textContent = chosenClass
    ? `HP: ${activeClass.stats.hp}`
    : `HP: ${activeClass.stats.hp} (preview)`;

  if (gameState === GAME_STATES.INTRO_CLASS_SELECT) {
    hudFloor.textContent = "Estado: seleccion de clase";
  } else if (gameState === GAME_STATES.TOWER_READY) {
    hudFloor.textContent = "Piso: 1 | Estado: torre lista";
  } else {
    hudFloor.textContent = "Piso: 1 | Estado: exploracion";
  }
}

function setGameState(nextState, message = "") {
  gameState = nextState;
  stateMessage = message;
  updateHud();
}

function confirmClass() {
  chosenClass = characterClasses[classIndex];
  setGameState(
    GAME_STATES.TOWER_READY,
    `${chosenClass.name} esta listo para ascender.`
  );
}

function returnToClassSelect() {
  chosenClass = null;
  setGameState(GAME_STATES.INTRO_CLASS_SELECT);
}

function handleInput() {
  const moveUp = anyNewPress(["arrowup", "w"]);
  const moveDown = anyNewPress(["arrowdown", "s"]);
  const moveLeft = anyNewPress(["arrowleft", "a"]);
  const moveRight = anyNewPress(["arrowright", "d"]);
  const confirm = anyNewPress(["enter", "space"]);
  const cancel = isNewPress("esc");

  if (gameState === GAME_STATES.INTRO_CLASS_SELECT) {
    if (moveUp || moveLeft) {
      classIndex = (classIndex - 1 + characterClasses.length) % characterClasses.length;
      updateHud();
    } else if (moveDown || moveRight) {
      classIndex = (classIndex + 1) % characterClasses.length;
      updateHud();
    }

    if (confirm) {
      confirmClass();
    }
    return;
  }

  if (cancel) {
    returnToClassSelect();
  } else if (gameState === GAME_STATES.TOWER_READY && confirm) {
    setGameState(
      GAME_STATES.EXPLORE,
      "La exploracion y el combate se conectaran en la siguiente fase."
    );
  }
}

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, CANVAS_SIZE);
  gradient.addColorStop(0, "#131b2b");
  gradient.addColorStop(0.7, "#20243a");
  gradient.addColorStop(1, "#101522");
  context.fillStyle = gradient;
  context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  for (const star of stars) {
    context.fillStyle = "rgba(228, 218, 187, 0.7)";
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "rgba(87, 105, 143, 0.12)";
  context.beginPath();
  context.moveTo(280, 0);
  context.lineTo(420, 0);
  context.lineTo(365, 116);
  context.lineTo(300, 116);
  context.fill();
}

function drawPanel(x, y, width, height, fill = "rgba(12, 17, 29, 0.82)") {
  context.fillStyle = fill;
  context.strokeStyle = "rgba(215, 173, 99, 0.48)";
  context.lineWidth = 1;
  context.beginPath();
  context.roundRect(x, y, width, height, 8);
  context.fill();
  context.stroke();
}

function drawText(text, x, y, { size = 14, color = "#f3f0e8", weight = 400 } = {}) {
  context.font = `${weight} ${size}px ui-sans-serif, system-ui, sans-serif`;
  context.fillStyle = color;
  context.fillText(text, x, y);
}

function drawWrappedText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let lineY = y;

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      context.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = candidate;
    }
  }

  if (line) {
    context.fillText(line, x, lineY);
  }
}

function drawIntro() {
  drawText("DESPIERTA, HEROE", 28, 35, { size: 11, color: "#d7ad63", weight: 800 });
  drawText("La Torre del Despertar", 28, 62, { size: 22, weight: 800 });
  context.font = "13px ui-sans-serif, system-ui, sans-serif";
  context.fillStyle = "#c2cad8";
  drawWrappedText(
    "Tras dormir durante milenios, despiertas ante una torre que amenaza al mundo. Asciende y derrota a sus tres jefes.",
    28,
    87,
    418,
    19
  );

  drawPanel(24, 153, 432, 280);
  drawText("ELIGE TU CLASE", 40, 179, { size: 12, color: "#d7ad63", weight: 800 });

  const rowStartY = 201;
  const rowSpacing = 30;
  characterClasses.forEach((characterClass, index) => {
    const rowY = rowStartY + index * rowSpacing;
    const active = index === classIndex;
    if (active) {
      context.fillStyle = "rgba(215, 173, 99, 0.15)";
      context.fillRect(34, rowY - 14, 145, 25);
      drawText(">", 42, rowY + 2, { size: 13, color: "#f0ca7c", weight: 800 });
    }
    drawText(characterClass.name, 59, rowY + 2, {
      size: 12,
      color: active ? "#f5d994" : "#c2cad8",
      weight: active ? 700 : 400
    });
  });

  const activeClass = characterClasses[classIndex];
  context.fillStyle = "#e3e7ed";
  context.font = "13px ui-sans-serif, system-ui, sans-serif";
  drawWrappedText(activeClass.description, 194, 207, 220, 18);
  drawText(
    `HP ${activeClass.stats.hp}  ATK ${activeClass.stats.atk}`,
    194,
    255,
    { size: 12, color: "#e7c77f", weight: 700 }
  );
  drawText(
    `DEF ${activeClass.stats.def}  SPD ${activeClass.stats.spd}`,
    194,
    276,
    { size: 12, color: "#e7c77f", weight: 700 }
  );
  drawText(activeClass.ability.name, 194, 307, { size: 12, color: "#d7ad63", weight: 700 });
  context.fillStyle = "#aeb8c9";
  context.font = "11px ui-sans-serif, system-ui, sans-serif";
  drawWrappedText(activeClass.ability.description, 194, 327, 130, 14);
  classSprites[classIndex].render();
  drawText("Flechas o WASD para cambiar", 40, 408, { size: 11, color: "#9aa6bb" });
  drawText("ENTER / ESPACIO: confirmar", 40, 425, { size: 11, color: "#f0ca7c", weight: 700 });
}

function drawTowerState() {
  const activeClass = chosenClass;
  drawText("ASCENSO INICIADO", 28, 37, { size: 11, color: "#d7ad63", weight: 800 });
  drawText(
    gameState === GAME_STATES.TOWER_READY ? "La torre te espera" : "Exploracion",
    28,
    69,
    { size: 25, weight: 800 }
  );
  drawPanel(24, 101, 432, 326);
  drawText(`${activeClass.name} - Piso 1`, 44, 135, { size: 16, color: "#f5d994", weight: 700 });
  drawText(`HP ${activeClass.stats.hp}   ATK ${activeClass.stats.atk}`, 44, 165, {
    size: 13,
    color: "#d4dbea"
  });
  drawText(`DEF ${activeClass.stats.def}   SPD ${activeClass.stats.spd}`, 44, 187, {
    size: 13,
    color: "#d4dbea"
  });
  drawText(activeClass.ability.name, 44, 230, { size: 13, color: "#d7ad63", weight: 700 });
  context.fillStyle = "#c2cad8";
  context.font = "13px ui-sans-serif, system-ui, sans-serif";
  drawWrappedText(stateMessage, 44, 257, 350, 20);
  classSprites[characterClasses.indexOf(activeClass)].render();

  if (gameState === GAME_STATES.TOWER_READY) {
    drawText("ENTER / ESPACIO: preparar exploracion", 44, 378, {
      size: 11,
      color: "#f0ca7c",
      weight: 700
    });
  } else {
    drawText("Aqui se conectaran el movimiento y el combate.", 44, 378, {
      size: 11,
      color: "#f0ca7c"
    });
  }
  drawText("ESC: volver al selector de clase", 44, 405, { size: 11, color: "#9aa6bb" });
}

function render() {
  drawBackground();
  if (gameState === GAME_STATES.INTRO_CLASS_SELECT) {
    drawIntro();
  } else {
    drawTowerState();
  }
}

const loop = GameLoop({
  update() {
    handleInput();
    classSprites.forEach((sprite) => sprite.update());
  },
  render
});

updateHud();
canvas.focus();
loop.start();