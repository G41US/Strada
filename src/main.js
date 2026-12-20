import { Engine } from './engine/Engine.js';
import { SYSTEMS } from './systems/index.js';

const loading = document.getElementById('loading');
const fill = loading.querySelector('.fill');
const label = loading.querySelector('.label');

const engine = new Engine(document.getElementById('app'));
await engine.init(SYSTEMS, (p, name) => {
  fill.style.width = `${(p * 100).toFixed(0)}%`;
  label.textContent = name.toUpperCase();
});
label.textContent = 'WARMING UP';
// A phone GPU can hang on the first full frames. Give the warm-up 20 s; if the
// GPU device is lost or nothing returns, say so plainly with a way back.
const fail = () => {
  label.innerHTML = 'THIS DEVICE CAN\'T RUN NEON KAIDO YET<br><a href="../" style="color:inherit">BACK TO STRADA</a>';
  fill.style.width = '100%';
};
engine.renderer.backend?.device?.lost?.then(() => fail());
const warm = (async () => { for (let i = 0; i < 2; i++) { engine.postfx.render(); await new Promise((r) => requestAnimationFrame(r)); } })();
// First frames now compile their shaders, which can take a while on a laptop
// GPU: wait for them, and only report failure if the GPU device is lost.
await warm;
loading.classList.add('done');
engine.start();
