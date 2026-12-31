import { createRace, startRace, pauseRace, stepRace, toggleNitro } from './race-model.js?v=trafico1';
import { input, bindControls, clearInput } from './arcade-controls.js?v=trafico1';
import { drawRace, loadCarSprites } from './arcade-view.js?v=trafico1';
import { drawMissileBadge } from './instruments.js?v=trafico1';
import { createLeaderboard } from './leaderboard.js?v=trafico1';

const byId = id => document.getElementById(id);
const stage = byId('stage'), canvas = byId('canvas'), ctx = canvas.getContext('2d', {alpha:false});
const audio = byId('music-background'), help = byId('help');
const board = createLeaderboard(), ranking = byId('ranking'), nickname = byId('pilot-name');
let state = createRace(), lastTime = 0, accumulator = 0, assetsReady = false, assetError = '';
drawMissileBadge(byId('missile-icon').getContext('2d'));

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
  drawRace(ctx, state, board.best);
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
  if (!assetsReady || help.open || ranking.open || ['racing','countdown'].includes(state.phase)) return;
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
    ready: assetError || (assetsReady ? 'Tres vidas. Recoge gasolina y misiles. Pulsa R para activar o cortar el nitro.' : 'Cargando autos…'),
    countdown: 'Mantén acelerar para salir.',
    racing: (state.messageTime ? state.message : 'En carrera. Vidas restantes ' + state.lives) + '. Bajas ' + state.hits,
    paused: 'Partida en pausa.',
    over: (state.endReason === 'fuel' ? 'Sin gasolina. ' : 'Tres choques. ') + Math.floor(state.distance) + ' metros. Bajas ' + state.hits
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
  drawRace(ctx, state, board.best);
}
function nitro() {
  start();
  toggleNitro(state);
  updateUI();
}
function renderRanking() {
  const list = byId('ranking-list'), index = board.rows.findIndex(row => row.id === state.runId);
  if (state.phase === 'over') state.placement = index + 1;
  list.replaceChildren();
  board.rows.forEach((score, i) => {
    const row = list.insertRow();
    if (i === index) row.className = 'latest';
    for (const value of [i+1, score.name, Math.floor(score.distance).toLocaleString('es-CL'), score.hits, score.peak]) {
      row.insertCell().textContent = value ?? '–';
    }
  });
  byId('ranking-empty').hidden = !!board.rows.length;
  byId('backup-save').disabled = !board.rows.length;
  byId('ranking-summary').textContent = index >= 0
    ? 'Tu carrera · Puesto ' + (index+1) + ' de 10'
    : state.phase === 'over' ? 'Tu carrera quedó fuera del Top 10.' : 'Mejores distancias · Este navegador';
  byId('ranking-status').textContent = !board.persistent ? 'El navegador bloqueó el guardado. Solo se conserva esta sesión.'
    : index >= 0 ? 'El apodo se aplica a esta marca y a tus próximas carreras.'
    : 'Las marcas se guardan en este navegador al terminar cada carrera.';
}
function showRanking() {
  suspend();
  board.refresh();
  renderRanking();
  nickname.value = board.name;
  ranking.showModal();
}
byId('pilot-form').addEventListener('submit', event => {
  event.preventDefault();
  board.rename(nickname.value, state.runId);
  nickname.value = board.name;
  renderRanking();
  if (board.persistent) byId('ranking-status').textContent = 'Apodo guardado en este navegador.';
});
byId('btn-ranking').addEventListener('click', showRanking);
const backupFile = byId('backup-file');
byId('backup-save').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([board.backup()], {type:'application/json'}));
  link.download = 'retro-racer-top10.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});
byId('backup-load').addEventListener('click', () => backupFile.click());
backupFile.addEventListener('change', async () => {
  const file = backupFile.files[0];
  if (!file) return;
  backupFile.value = '';
  try {
    if (file.size > 32768) throw new Error('Tamaño inválido');
    board.restore(await file.text());
    renderRanking();
    if (board.persistent) byId('ranking-status').textContent = 'Copia restaurada. Se conservan las diez mejores marcas.';
  } catch {
    byId('ranking-status').textContent = 'Copia inválida. Elige un archivo JSON de Retro Racer.';
  }
});
ranking.addEventListener('close', () => {
  canvas.focus({preventScroll:true});
  updateUI();
});
bindControls({ start, pause, reset, suspend, nitro, showRanking });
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
    board.finish(state);
  }
  updateUI();
}
const driveButtons = document.querySelectorAll('[data-drive]');
const nitroButton = byId('btn-touch-nitro');
updateUI(); resize(); requestAnimationFrame(frame);
loadCarSprites().then(() => {
  assetsReady = true; updateUI();
}).catch(error => { assetError = error.message; byId('race-status').style.cssText = 'position:fixed;top:40%;width:100%;height:auto;clip-path:none;background:#721921;text-align:center;padding:12px'; updateUI(); });
