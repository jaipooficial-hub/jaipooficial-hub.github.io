export const input = { up: false, down: false, left: false, right: false, fire: false };
const keyboard = new Set(), touch = new Map();
const keyMap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyC: 'fire', Space: 'fire' };
function sync() {
  for (const dir of Object.keys(input)) input[dir] = [...keyboard].some(k => keyMap[k] === dir) || [...touch.values()].includes(dir);
}
export function clearInput() { keyboard.clear(); touch.clear(); sync(); document.querySelectorAll('[data-drive]').forEach(button => button.classList.remove('pressed')); }
export function bindControls(actions) {
  // The embedded game has its own document: desktop selection rules do not
  // reach these controls. Cancel long-press selection without blocking clicks.
  const blockControlSelection = event => {
    if (event.target?.closest?.('button, canvas')) event.preventDefault();
  };
  document.addEventListener('selectstart', blockControlSelection);
  document.addEventListener('contextmenu', blockControlSelection);
  document.addEventListener('keydown', e => {
    if (e.target?.closest?.('dialog, input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['btn-ranking','btn-fullscreen'].includes(e.target?.id) && ['Space','Enter'].includes(e.code)) return;
    if (e.code === 'KeyT') { e.preventDefault(); if (!e.repeat) actions.showRanking(); return; }
    if (keyMap[e.code]) { e.preventDefault(); if (!e.repeat) { actions.start(); keyboard.add(e.code); sync(); } }
    else if (['Enter', 'KeyP', 'Escape', 'KeyR'].includes(e.code)) {
      e.preventDefault(); if (e.repeat) return;
      if (e.code === 'KeyR') actions.nitro();
      else if (e.code === 'KeyP' || e.code === 'Escape') actions.pause();
      else actions.start();
    }
  });
  document.addEventListener('keyup', e => { if (keyMap[e.code]) { e.preventDefault(); keyboard.delete(e.code); sync(); } });
  const pads = [...document.querySelectorAll('[data-drive]')];
  const nitro = document.getElementById('btn-touch-nitro');
  function hold(id, dir) {
    if (dir) touch.set(id, dir);
    else touch.delete(id);
    sync();
    const held = new Set(touch.values());
    for (const pad of pads) pad.classList.toggle('pressed', held.has(pad.dataset.drive));
  }
  function slide(id, point) {
    // Capture stays on the original button, so hit-test the finger itself.
    if (!touch.has(id)) return;
    const target = document.elementFromPoint(point.clientX, point.clientY)?.closest('[data-drive]');
    const dir = target?.dataset.drive;
    // Keep the current input across gaps. Weapons require a deliberate press.
    if (!['left', 'right', 'up'].includes(dir) || touch.get(id) === dir) return;
    if (touch.get(id) === 'nitro') actions.start();
    hold(id, dir);
    window.pulseGameDirection?.();
  }
  function bindHold(button) {
    const begin = (id, e) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      document.getElementById('canvas').focus({preventScroll:true});
      if (button === nitro) actions.nitro();
      else actions.start();
      hold(id, button.dataset.drive || 'nitro');
    };
    const end = id => { if (touch.has(id)) hold(id, null); };
    if ('PointerEvent' in window) {
      button.addEventListener('pointerdown', e => {
        begin(e.pointerId, e);
        if (touch.has(e.pointerId)) button.setPointerCapture(e.pointerId);
      });
      button.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') slide(e.pointerId, e);
      });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, e => end(e.pointerId));
    } else {
      button.addEventListener('mousedown', e => begin('mouse', e));
      window.addEventListener('mouseup', () => end('mouse'));
      button.addEventListener('touchstart', e => { for (const t of e.changedTouches) begin(t.identifier, e); }, { passive: false });
      button.addEventListener('touchmove', e => { for (const t of e.changedTouches) slide(t.identifier, t); }, { passive: true });
      for (const event of ['touchend', 'touchcancel']) button.addEventListener(event, e => { e.preventDefault(); for (const t of e.changedTouches) end(t.identifier); }, { passive: false });
    }
  }
  for (const button of [...pads, nitro]) bindHold(button);
  // The toggle itself remains press-only, including assistive activation.
  nitro.addEventListener('click', e => { if (e.detail === 0) actions.nitro(); });
  document.getElementById('btn-start').addEventListener('click', actions.start);
  document.getElementById('btn-pause').addEventListener('click', actions.pause);
  document.getElementById('btn-reload-mini').addEventListener('click', actions.reset);
  document.getElementById('canvas').addEventListener('click', actions.start);
  window.addEventListener('blur', () => { clearInput(); actions.suspend(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); actions.suspend(); } });
}
