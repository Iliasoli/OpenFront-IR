import { createWorld } from "./engine.mjs";

const status = document.querySelector("#status");
const toggle = document.querySelector("#toggle");
const speed = document.querySelector("#speed");
const canvas = document.querySelector("canvas");
const context = canvas.getContext("2d");
const palette = [
  0x56dbc4, 0xefa666, 0x89abff, 0xf37487, 0xbfe275, 0xe7a1ec, 0x6dc3ff,
  0xffd468, 0x57c294, 0xc499ff, 0xec8d6e, 0x77dedf,
];

function renderer(game) {
  canvas.width = game.width();
  canvas.height = game.height();
  const image = context.createImageData(canvas.width, canvas.height);
  const pixels = image.data;

  return () => {
    for (let tile = 0; tile < pixels.length / 4; tile++) {
      const owner = game.ownerID(tile);
      let color = 0x0d1e30;
      let shade = 0;
      if (game.isLand(tile)) {
        color = owner ? palette[owner % palette.length] : 0x697f89;
        shade = game.magnitude(tile) + (owner && game.isBorder(tile) ? 42 : 0);
      } else if (game.isShoreline(tile)) {
        color = 0x234259;
      }
      pixels[tile * 4] = (color >> 16) - shade;
      pixels[tile * 4 + 1] = ((color >> 8) & 255) - shade;
      pixels[tile * 4 + 2] = (color & 255) - shade;
      pixels[tile * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  };
}

document.querySelector("#restart").onclick = () => location.reload();
let timer;
function fail(error) {
  clearInterval(timer);
  toggle.disabled = true;
  status.textContent = error.message;
  console.error(error);
}

async function start() {
  const world = await createWorld();
  const draw = renderer(world.game);
  function refresh() {
    draw();
    const { ticks, alive, claimed, land, winner } = world.stats();
    document.querySelector("#tick").textContent = ticks;
    document.querySelector("#alive").textContent = alive;
    document.querySelector("#claimed").textContent =
      ((100 * claimed) / land).toFixed(1) + "%";
    if (winner !== null) {
      clearInterval(timer);
      status.textContent = winner + " won";
      toggle.disabled = true;
    }
  }

  function advance() {
    try {
      for (let i = 0; i < Number(speed.value); i++) {
        if (!world.step()) break;
      }
      refresh();
    } catch (error) {
      fail(error);
    }
  }

  function play() {
    timer = setInterval(advance, 100);
    toggle.textContent = "Pause";
    status.textContent = "Running";
  }
  toggle.onclick = () => {
    if (timer === undefined) return play();
    clearInterval(timer);
    timer = undefined;
    toggle.textContent = "Resume";
    status.textContent = "Paused";
  };
  toggle.disabled = false;
  refresh();
  play();
}

start().catch(fail);
