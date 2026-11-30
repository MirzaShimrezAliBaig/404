/**
 * The Night Registry — persistent sound-effects controller.
 * Sound is enabled by default; the visitor can turn it off at any time.
 * Browser autoplay permission is separate from the saved ON/OFF preference.
 */
(function (window, document) {
  'use strict';

  // A versioned key intentionally gives this release a default-ON preference.
  // Choices made after this update are preserved across pages and reloads.
  var STORAGE_KEY = 'the_night_registry_sound_v2';
  var LEGACY_KEY = 'the_night_registry_sound';
  var isMuted = false;
  var audioContext = null;
  var buffers = Object.create(null);
  var loading = Object.create(null);
  var pending = [];
  var activeSources = [];
  var buttons = [];
  var listenersBound = false;
  var flushing = false;
  var PENDING_TTL_MS = 15000;

  var SOUNDS = {
    stamp: '/audio/stamp-impact.wav',
    open: '/audio/paper-open.wav',
    close: '/audio/paper-close.wav',
    sweep: '/audio/light-sweep.wav'
  };

  var SOUND_GAP_MS = { stamp: 240, open: 110, close: 100, sweep: 110 };

  function readPreference() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'enabled' || saved === 'disabled') return saved;
    } catch (error) {}

    // The previous release defaulted to OFF without recording an explicit
    // visitor choice. Only migrate its explicit ON state; otherwise start ON.
    try {
      if (window.localStorage.getItem(LEGACY_KEY) === 'enabled') return 'enabled';
    } catch (error) {}
    try {
      if (window.sessionStorage.getItem(LEGACY_KEY) === 'enabled') return 'enabled';
    } catch (error) {}

    return 'enabled';
  }

  function persistPreference() {
    try {
      window.localStorage.setItem(STORAGE_KEY, isMuted ? 'disabled' : 'enabled');
    } catch (error) {
      // Sound still works for the current page when storage is unavailable.
    }
  }

  function syncButtons() {
    buttons = buttons.filter(function (button) { return button && button.isConnected; });
    buttons.forEach(function (button) {
      var label = button.querySelector('.sound-toggle__label');
      var icon = button.querySelector('.sound-toggle__icon');
      var soundOn = !isMuted;

      button.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      button.setAttribute('aria-label', soundOn
        ? 'Sound effects: On. Click to turn audio off.'
        : 'Sound effects: Off. Click to enable audio.');
      button.title = soundOn ? 'Sound effects are on. Click to turn them off.' : 'Sound effects are off. Click to turn them on.';
      button.classList.toggle('sound-toggle--active', soundOn);
      if (label) label.textContent = soundOn ? 'Sound: ON' : 'Sound: OFF';
      if (icon) {
        icon.innerHTML = soundOn
          ? '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.8" fill="none"/>'
          : '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M17 9l6 6m0-6l-6 6" stroke="currentColor" stroke-width="2" fill="none"/>';
      }
    });
  }

  function getContext() {
    if (audioContext) return audioContext;
    var Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return null;
    try {
      audioContext = new Constructor();
      if (audioContext && typeof audioContext.addEventListener === 'function') {
        audioContext.addEventListener('statechange', function () {
          if (audioContext && audioContext.state === 'running') flushPending();
        });
      }
      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function loadBuffer(name) {
    var context = getContext();
    if (!context || !SOUNDS[name] || typeof window.fetch !== 'function') {
      return Promise.reject(new Error('Web Audio or fetch unavailable'));
    }
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (loading[name]) return loading[name];

    loading[name] = window.fetch(SOUNDS[name], {
      credentials: 'same-origin',
      cache: 'force-cache'
    }).then(function (response) {
      if (!response || !response.ok) {
        throw new Error('Audio asset returned ' + (response ? response.status : 'no response'));
      }
      return response.arrayBuffer();
    }).then(function (arrayBuffer) {
      return context.decodeAudioData(arrayBuffer.slice(0));
    }).then(function (buffer) {
      buffers[name] = buffer;
      delete loading[name];
      return buffer;
    }).catch(function (error) {
      delete loading[name];
      throw error;
    });

    return loading[name];
  }

  function preloadAll() {
    return Promise.all(Object.keys(SOUNDS).map(function (name) {
      return loadBuffer(name).catch(function () { return null; });
    }));
  }

  function removeSource(source) {
    activeSources = activeSources.filter(function (item) { return item !== source; });
  }

  function startBuffer(name, buffer) {
    if (isMuted || !audioContext || audioContext.state !== 'running') return false;
    try {
      var source = audioContext.createBufferSource();
      var gain = audioContext.createGain();
      var levels = { stamp: 0.92, open: 0.92, close: 0.88, sweep: 0.62 };
      source.buffer = buffer;
      gain.gain.value = levels[name] || 0.85;
      source.connect(gain);
      gain.connect(audioContext.destination);
      activeSources.push(source);
      source.onended = function () { removeSource(source); };
      source.start(0);
      return true;
    } catch (error) {
      return false;
    }
  }

  function synthesize(name) {
    var context = audioContext;
    if (isMuted || !context || context.state !== 'running') return false;

    var duration = name === 'stamp' ? 0.34 : (name === 'sweep' ? 0.38 : 0.42);
    var length = Math.max(1, Math.floor(context.sampleRate * duration));
    var buffer = context.createBuffer(1, length, context.sampleRate);
    var data = buffer.getChannelData(0);

    for (var i = 0; i < length; i++) {
      var t = i / length;
      var noise = Math.random() * 2 - 1;
      var envelope;
      if (name === 'stamp') {
        envelope = Math.exp(-t * 15);
        data[i] = (Math.sin(2 * Math.PI * (75 - 28 * t) * (t * duration)) * 0.72 + noise * Math.exp(-t * 75) * 0.24) * envelope;
      } else if (name === 'sweep') {
        envelope = Math.pow(Math.sin(Math.PI * t), 1.25);
        data[i] = noise * envelope * 0.30;
      } else {
        envelope = Math.sin(Math.PI * t) * Math.exp(-t * (name === 'open' ? 1.4 : 2.8));
        data[i] = noise * envelope * (name === 'open' ? 0.30 : 0.25);
      }
    }

    try {
      var source = context.createBufferSource();
      var filter = context.createBiquadFilter();
      var gain = context.createGain();
      source.buffer = buffer;
      filter.type = name === 'stamp' ? 'lowpass' : 'bandpass';
      filter.frequency.value = name === 'stamp' ? 1300 : (name === 'sweep' ? 1100 : 2400);
      gain.gain.value = name === 'sweep' ? 0.72 : 0.95;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      activeSources.push(source);
      source.onended = function () { removeSource(source); };
      source.start(0);
      return true;
    } catch (error) {
      return false;
    }
  }

  function queue(name) {
    if (isMuted || !SOUNDS[name]) return;
    var now = Date.now();
    pending = pending.filter(function (item) { return now - item.time < PENDING_TTL_MS; });
    if (pending.length < 8) pending.push({ name: name, time: now });
  }

  function wait(ms) {
    return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
  }

  function playImmediately(name) {
    if (isMuted) return Promise.resolve(false);
    return loadBuffer(name).then(function (buffer) {
      if (startBuffer(name, buffer)) return true;
      if (audioContext && audioContext.state !== 'running') return false;
      return synthesize(name);
    }).catch(function () {
      return synthesize(name);
    });
  }

  function flushPending() {
    if (flushing || isMuted || !audioContext || audioContext.state !== 'running' || !pending.length) return;
    var now = Date.now();
    var items = pending.splice(0).filter(function (item) { return now - item.time < PENDING_TTL_MS; });
    if (!items.length) return;

    flushing = true;
    var chain = Promise.resolve();
    items.forEach(function (item) {
      chain = chain.then(function () {
        if (isMuted) return false;
        return playImmediately(item.name);
      }).then(function () {
        if (isMuted) return;
        return wait(SOUND_GAP_MS[item.name] || 100);
      });
    });
    chain.then(function () {
      flushing = false;
      if (pending.length && !isMuted) flushPending();
    }).catch(function () { flushing = false; });
  }

  function play(name) {
    if (isMuted || !SOUNDS[name]) return false;
    var context = getContext();
    if (!context || context.state !== 'running') {
      queue(name);
      return false;
    }
    playImmediately(name).then(function (played) {
      if (!played && !isMuted && audioContext && audioContext.state !== 'running') queue(name);
    });
    return true;
  }

  function unlockFromGesture() {
    if (isMuted) return Promise.resolve(false);
    var context = getContext();
    if (!context) return Promise.resolve(false);

    // resume() is called synchronously from the user's pointer/keyboard event.
    // Browser autoplay restrictions never overwrite the saved ON preference.
    var resumePromise = context.state === 'running'
      ? Promise.resolve()
      : (typeof context.resume === 'function' ? context.resume() : Promise.resolve());

    return Promise.resolve(resumePromise).then(function () {
      if (isMuted || !audioContext || audioContext.state !== 'running') return false;
      return preloadAll().then(function () {
        flushPending();
        return true;
      });
    }).catch(function () {
      return false;
    });
  }

  function stopAll() {
    pending = [];
    activeSources.slice().forEach(function (source) {
      try { source.stop(0); } catch (error) {}
    });
    activeSources = [];
  }

  function tinyToggleConfirmation() {
    var context = audioContext;
    if (!context || context.state !== 'running' || isMuted) return;
    try {
      var oscillator = context.createOscillator();
      var gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(720, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(520, context.currentTime + 0.055);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, context.currentTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.07);
      oscillator.connect(gain);
      gain.connect(context.destination);
      activeSources.push(oscillator);
      oscillator.onended = function () { removeSource(oscillator); };
      oscillator.start();
      oscillator.stop(context.currentTime + 0.075);
    } catch (error) {}
  }

  function setMuted(value) {
    isMuted = Boolean(value);
    persistPreference();
    syncButtons();

    if (isMuted) {
      stopAll();
      return;
    }

    unlockFromGesture().then(function (unlocked) {
      if (unlocked && !isMuted) tinyToggleConfirmation();
    });
  }

  function bindButton(button) {
    if (!button || button.dataset.nightAudioBound === 'true') return;
    button.dataset.nightAudioBound = 'true';
    if (buttons.indexOf(button) === -1) buttons.push(button);
    button.addEventListener('click', function (event) {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      setMuted(!isMuted);
    });
  }

  function init(button) {
    if (typeof button === 'string') button = document.querySelector(button);
    if (button) bindButton(button);

    if (!listenersBound) {
      listenersBound = true;
      document.addEventListener('pointerdown', unlockFromGesture, true);
      document.addEventListener('keydown', unlockFromGesture, true);
      document.addEventListener('touchstart', unlockFromGesture, { capture: true, passive: true });
      window.addEventListener('storage', function (event) {
        if (event.key !== STORAGE_KEY) return;
        isMuted = event.newValue !== 'enabled';
        syncButtons();
        if (isMuted) stopAll();
      });
    }

    isMuted = readPreference() !== 'enabled';
    persistPreference();
    syncButtons();
    return window.NightAudio;
  }

  window.NightAudio = {
    init: init,
    playStamp: function () { return play('stamp'); },
    playOpen: function () { return play('open'); },
    playClose: function () { return play('close'); },
    playSweep: function () { return play('sweep'); },
    isMuted: function () { return isMuted; },
    setMuted: setMuted,
    unlock: unlockFromGesture
  };
})(window, document);
