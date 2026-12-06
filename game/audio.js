// audio.js — synthesized WebAudio sounds only. No audio files, no network.
// One job: tiny chimes, clicks and a low storm rumble, all built from oscillators.

(function () {
  'use strict';

  var ctx = null;
  var muted = false;
  var rumbleNodes = null;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (when || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  var sounds = {
    click: function () { tone(660, 0.07, 'triangle', 0.08); },
    select: function () { tone(520, 0.09, 'triangle', 0.1); tone(780, 0.1, 'triangle', 0.08, 0.06); },
    pour: function () { tone(300, 0.35, 'sine', 0.09, 0, 180); tone(420, 0.3, 'triangle', 0.05, 0.1, 240); },
    clank: function () { tone(180, 0.16, 'square', 0.07); tone(90, 0.22, 'sawtooth', 0.06, 0.02); },
    gear: function () { tone(220, 0.12, 'square', 0.06); tone(330, 0.12, 'square', 0.06, 0.12); tone(440, 0.18, 'square', 0.07, 0.24); },
    chime: function () { tone(523, 0.5, 'sine', 0.12); tone(659, 0.5, 'sine', 0.1, 0.12); tone(784, 0.7, 'sine', 0.12, 0.24); },
    fanfare: function () {
      var notes = [523, 659, 784, 1047, 784, 1047];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.35, 'triangle', 0.12, i * 0.14);
    },
    sad: function () { tone(392, 0.4, 'sine', 0.1); tone(330, 0.4, 'sine', 0.1, 0.3); tone(262, 0.8, 'sine', 0.11, 0.6); },
    error: function () { tone(160, 0.14, 'square', 0.06); tone(140, 0.18, 'square', 0.06, 0.12); },
    thunder: function () { tone(70, 0.9, 'sawtooth', 0.08, 0, 45); }
  };

  function startRumble() {
    if (muted || rumbleNodes) return;
    var ac = ensureCtx();
    if (!ac) return;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var lfo = ac.createOscillator();
    var lfoGain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.018;
    lfo.type = 'sine';
    lfo.frequency.value = 0.13;
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    lfo.start();
    rumbleNodes = { osc: osc, lfo: lfo, gain: gain };
  }

  function stopRumble() {
    if (!rumbleNodes) return;
    try { rumbleNodes.osc.stop(); rumbleNodes.lfo.stop(); } catch (e) {}
    rumbleNodes = null;
  }

  window.LighthouseAudio = {
    play: function (name) { if (sounds[name]) sounds[name](); },
    unlock: function () { ensureCtx(); },
    setMuted: function (m) {
      muted = !!m;
      if (muted) stopRumble();
      else if (window.LighthouseGame && window.LighthouseGame.playing) startRumble();
    },
    isMuted: function () { return muted; },
    startRumble: startRumble,
    stopRumble: stopRumble
  };
})();
