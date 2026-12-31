// The desktop owns fullscreen even when Retro Racer is inside its iframe.
(() => {
  const net = document.getElementById('window-network');
  const surface = net || document.documentElement;
  const button = document.getElementById(net ? 'bomber-fullscreen' : 'btn-fullscreen');
  if (!button) return;
  const embedded = !net && window.frameElement?.id === 'retroracer-game-iframe';
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  let activeButton = null;
  let nativeMode = false;
  function render(control, active) {
    control.setAttribute('aria-pressed', String(active));
    control.title = active ? 'Salir de pantalla completa' : 'Pantalla completa';
    control.setAttribute('aria-label', control.title);
  }
  function close() {
    if (!activeButton) return;
    render(activeButton, false);
    activeButton = null;
    nativeMode = false;
    surface.classList.remove('game-expanded');
    if (fsElement() === surface) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try { exit?.call(document)?.catch(() => {}); } catch {}
    }
  }
  function sync() {
    if (!activeButton) return;
    if (fsElement() === surface) nativeMode = true;
    else if (nativeMode) close();
  }
  function toggle(control) {
    if (activeButton) return close();
    activeButton = control;
    surface.classList.add('game-expanded');
    render(control, true);
    // Keep the viewport layout if native fullscreen is unavailable or denied.
    const request = surface.requestFullscreen || surface.webkitRequestFullscreen;
    if (!request || fsElement()) return;
    try {
      request.call(surface, {navigationUI:'hide'})?.then(() => {
        if (!activeButton && fsElement() === surface) {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          exit?.call(document)?.catch(() => {});
        }
      }).catch(() => {});
    } catch {}
  }
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  const local = {toggle,close,isActive:() => !!activeButton};
  if (net) window.arcadeScreen = local;
  const owner = embedded && window.parent.arcadeScreen || local;
  button.addEventListener('click', () => {
    owner.toggle(button);
    document.getElementById(net ? 'bomberman-game' : 'canvas')?.focus({preventScroll:true});
  });
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !owner.isActive() || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    owner.close();
  }, true);
  window.addEventListener('pagehide', () => owner.close());
})();
