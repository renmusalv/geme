'use strict';
(() => {
  // Keep this separate from scoring, transitions, and the individual game sounds.
  // Native click covers mouse, touch, and keyboard activation without double-firing.
  const stage = document.getElementById('stage');
  if (!stage || stage.dataset.commonClickSound || typeof Audio !== 'function') return;
  stage.dataset.commonClickSound = 'on';

  const ownScript = document.currentScript;
  const source = new URL('normal-click.mp3', ownScript?.src || document.baseURI);
  const audio = new Audio(source.href);
  audio.preload = 'auto';

  const controlSelector = 'button,a[href],[role="button"],input[type="button"],input[type="submit"]';
  const gameplayControls = [
    '#lesson-navigation',
    '#games',
    '#start-lesson',
    '#start-lesson-mobile',
    '#fullscreen',
    '#restart',
    '#replay-bubble-guide',
    '#explain',
    'body[data-bubble-voice-trial] .back-link'
  ].join(',');

  // Pop/guide, narration, and mic have independent feedback. Dragging or
  // dropping must not turn into a generic click sound when released.
  const independentAction = [
    '.float-bubble',
    '.bubble-guide-target',
    '.prompt-audio',
    '.reading-audio',
    '.reading-material-audio',
    '.selection-listen',
    '.voiceControls',
    '#replay',
    '.drag-item',
    '[data-drop]',
    '[draggable="true"]',
    '[data-click-sfx="off"]'
  ].join(',');

  document.addEventListener('click', event => {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0
      || !(event.target instanceof Element)) return;
    const control = event.target.closest(controlSelector);
    if (!control || (!stage.contains(control) && !control.closest(gameplayControls))) return;
    if (control.matches(':disabled,[disabled]')
      || control.closest('[hidden],[inert],[aria-disabled="true"],[aria-hidden="true"]')
      || control.closest(independentAction)) return;
    try {
      // Restart instead of layering several copies on quick successive taps.
      if (audio.currentTime !== 0) audio.currentTime = 0;
      audio.play()?.catch(() => {});
    } catch {}
  }, {capture: true, passive: true});
})();
