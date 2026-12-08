/**
 * @fileoverview Entry point bootstrapping the CanvasEngine, states, and rAF loop.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Could not find #game-canvas element.');
    }

    if (Horology.Sound && Horology.Progression && Horology.Progression.getSettings) {
      Horology.Sound.applySettings(Horology.Progression.getSettings());
    }

    const engine = new Horology.CanvasEngine({
      canvas,
      logicalWidth: 1280,
      logicalHeight: 720,
    });

    const sm = engine.stateManager;
    sm.setTransitionController(new Horology.TransitionManager({ duration: 0.42 }));
    sm.register('menu', new Horology.MenuState());
    sm.register('level-select', new Horology.LevelSelectState());
    sm.register('instructions', new Horology.InstructionsState());
    sm.register('playing', new Horology.PlayingState());
    sm.register('paused', new Horology.PausedState());
    sm.register('game-over', new Horology.GameOverState());
    sm.register('level-complete', new Horology.LevelCompleteState());
    sm.register('victory', new Horology.VictoryState());

    sm.change('menu');
    engine.start();

    _setupTouchControls(engine);

    Horology.engine = engine;
  }

  /**
   * Wires optional on-screen touch controls and auto-detects coarse touch screens
   * while keeping menus and overlays unobstructed.
   * @param {Horology.CanvasEngine} engine
   */
  function _setupTouchControls(engine) {
    const controlsEl = document.getElementById('touch-controls');
    const toggleBtn = document.getElementById('touch-toggle-btn');
    if (!controlsEl || !toggleBtn) {
      return;
    }

    const coarseQuery =
      typeof global.matchMedia === 'function' ? global.matchMedia('(pointer: coarse)') : null;
    let touchEnabled = Boolean(coarseQuery && coarseQuery.matches);
    let userOverride = null;

    const syncVisibility = () => {
      const playing = engine.stateManager && engine.stateManager.currentName === 'playing';
      const active = userOverride !== null ? userOverride : touchEnabled || engine.input.hasTouchInput;
      const shouldShow = Boolean(playing && active);

      controlsEl.classList.toggle('visible', shouldShow);
      controlsEl.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
      toggleBtn.style.display = playing ? 'inline-flex' : 'none';
      toggleBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      toggleBtn.textContent = active ? 'Touch: On' : 'Touch Pad';
    };

    toggleBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const currentlyActive =
        userOverride !== null ? userOverride : touchEnabled || engine.input.hasTouchInput;
      userOverride = !currentlyActive;
      if (!userOverride) {
        engine.input.virtualKeysDown.clear();
      }
      syncVisibility();
    });

    const buttons = controlsEl.querySelectorAll('.touch-btn[data-key]');
    for (let i = 0; i < buttons.length; i += 1) {
      const btn = buttons[i];
      const keyCode = btn.getAttribute('data-key');
      const press = (event) => {
        if (event.cancelable) {
          event.preventDefault();
        }
        event.stopPropagation();
        btn.classList.add('active');
        engine.input.setVirtualKey(keyCode, true);
      };
      const release = (event) => {
        if (event.cancelable) {
          event.preventDefault();
        }
        event.stopPropagation();
        btn.classList.remove('active');
        engine.input.setVirtualKey(keyCode, false);
      };
      btn.addEventListener('pointerdown', press, { passive: false });
      btn.addEventListener('pointerup', release, { passive: false });
      btn.addEventListener('pointercancel', release, { passive: false });
      btn.addEventListener('pointerleave', release, { passive: false });
      btn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      btn.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }

    const origChange = engine.stateManager.change.bind(engine.stateManager);
    engine.stateManager.change = function (name, payload) {
      const res = origChange(name, payload);
      if (name !== 'playing') {
        engine.input.virtualKeysDown.clear();
      }
      syncVisibility();
      return res;
    };

    global.addEventListener(
      'touchstart',
      () => {
        touchEnabled = true;
        syncVisibility();
      },
      { passive: true, once: true }
    );

    syncVisibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
