import { createRace, startRace, pauseRace, stepRace, toggleNitro } from './race-model.js?v=nitro2';
import { input, bindControls, clearInput } from './arcade-controls.js?v=nitro2';
import { drawRace, loadCarSprites } from './arcade-view.js?v=nitro2';

const byId = id => document.getElementById(id);
const stage = byId('stage'), canvas = byId('canvas'), ctx = canvas.getContext('2d', {alpha:false});
const audio = byId('music-background'), help = byId('help');
const recordKey = 'axbyz-racer-distance-best';
let state = createRace(), lastTime = 0, accumulator = 0, best = 0, assetsReady = false, assetError = '';
try { best = Math.max(0, Number(localStorage.getItem(recordKey)) || 0); } catch (_) {}

// Choose a whole number of physical display pixels per art pixel, then extend
// the world to fill the available aspect ratio, including portrait phones.
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(stage.clientWidth * dpr), h = Math.round(stage.clientHeight * dpr);
  if (!w || !h) return;
  const zoom = Math.max(1, Math.floor(Math.min(w / 308, h / 214)));
  canvas.width = Math.floor(w / zoom);
  canvas.height = Math.floor(h / zoom);
  canvas.style.width = canvas.width * zoom / dpr + 'px';
  canvas.style.height = canvas.height * zoom / dpr + 'px';
  drawRace(ctx, state, best);
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);

function music(play) {
  audio.volume = 0.2;
  if (play) audio.play()?.catch(() => {});
  else audio.pause();
}
function reset() {
  clearInput(); state = createRace(); accumulator = 0; lastTime = 0;
  music(false); updateUI();
}
function start() {
  if (!assetsReady || help.open || ['racing','countdown'].includes(state.phase)) return;
  if (state.phase === 'over') reset();
  if (state.phase === 'paused') pauseRace(state);
  else startRace(state);
  music(true); updateUI();
}
function pause() {
  if (!['racing','countdown','paused'].includes(state.phase)) return;
  pauseRace(state); clearInput(); accumulator = 0; lastTime = 0;
  music(state.phase !== 'paused'); updateUI();
}
function suspend() { if (['racing','countdown'].includes(state.phase)) pause(); }
function updateUI() {
  const status = byId('race-status');
  const descriptions = {
    ready: assetError || (assetsReady ? 'Tres vidas. Recoge gasolina y balas. Pulsa R para activar o cortar el nitro.' : 'Cargando autos…'),
    countdown: 'Mantén acelerar para salir.',
    racing: state.messageTime ? state.message : 'En carrera. Vidas restantes ' + state.lives,
    paused: 'Partida en pausa.',
    over: (state.endReason === 'fuel' ? 'Sin gasolina. ' : 'Tres choques. ') + Math.floor(state.distance) + ' metros.'
  };
  if (status.textContent !== descriptions[state.phase]) status.textContent = descriptions[state.phase];
  const startBtn = byId('btn-start'), pauseBtn = byId('btn-pause');
  startBtn.hidden = !['ready','over'].includes(state.phase);
  pauseBtn.hidden = !startBtn.hidden;
  const label = state.phase === 'over' ? 'Otra vez' : 'Jugar';
  if (startBtn.textContent !== label) startBtn.textContent = label;
  startBtn.disabled = !assetsReady;
  const pauseLabel = state.phase === 'paused' ? 'Continuar' : 'Pausa';
  if (pauseBtn.textContent !== pauseLabel) pauseBtn.textContent = pauseLabel;
  for (const button of driveButtons) {
    button.classList.toggle('pressed', input[button.dataset.drive]);
  }
  nitroButton.classList.toggle('pressed', state.nitroOn);
  if (nitroButton.getAttribute('aria-pressed') !== String(state.nitroOn)) {
    nitroButton.setAttribute('aria-pressed', String(state.nitroOn));
  }
  drawRace(ctx, state, best);
}
function nitro() {
  start();
  toggleNitro(state);
  updateUI();
}
bindControls({ start, pause, reset, suspend, nitro });
byId('btn-audio-toggle').addEventListener('click', () => {
  audio.muted = !audio.muted;
  byId('btn-audio-toggle').textContent = audio.muted ? 'Sonido: OFF' : 'Sonido: ON';
});
byId('btn-help').addEventListener('click', () => { suspend(); help.showModal(); });
const back = byId('btn-back');
if (window.parent !== window && window.frameElement?.id === 'retroracer-game-iframe') {
  back.hidden = false;
  canvas.focus({preventScroll:true});
  back.addEventListener('click', () => window.parent.showGamesCatalog());
}
const full = byId('btn-fullscreen');
full.hidden = !document.fullscreenEnabled;
full.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { full.hidden = true; }
});

function frame(timestamp) {
  requestAnimationFrame(frame);
  const dt = lastTime ? Math.min(0.2, Math.max(0, (timestamp-lastTime)/1000)) : 0;
  lastTime = timestamp;
  if (!['racing','countdown'].includes(state.phase)) return;
  accumulator += dt;
  while (accumulator >= 1/60) { stepRace(state,input,1/60); accumulator -= 1/60; }
  if (state.phase === 'over') {
    clearInput(); music(false);
    if (state.distance > best) {
      best = state.distance;
      try { localStorage.setItem(recordKey, String(best)); } catch (_) {}
    }
  }
  updateUI();
}
const driveButtons = document.querySelectorAll('[data-drive]');
const nitroButton = byId('btn-touch-nitro');
updateUI(); resize(); requestAnimationFrame(frame);
loadCarSprites().then(() => {
  assetsReady = true; updateUI();
}).catch(error => { assetError = error.message; byId('race-status').style.cssText = 'position:fixed;top:40%;width:100%;height:auto;clip-path:none;background:#721921;text-align:center;padding:12px'; updateUI(); });
