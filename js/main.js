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

    Horology.engine = engine;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
