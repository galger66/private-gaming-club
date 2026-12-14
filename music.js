(function () {
  "use strict";

  var TRACKS = [
    { name: "Night Drive", bpm: 100, root: 45, mode: [0, 3, 7, 10], bass: [0, 0, 7, 0, 3, 3, 10, 7] },
    { name: "Neon Sunset", bpm: 112, root: 50, mode: [0, 4, 7, 12], bass: [0, 0, 0, 7, 5, 5, 12, 7] },
    { name: "Ocean Drive", bpm: 92, root: 40, mode: [0, 3, 7, 8], bass: [0, 7, 3, 7, 0, 10, 7, 3] },
    { name: "Grid Runner", bpm: 120, root: 41, mode: [0, 3, 6, 10], bass: [0, 0, 12, 7, 3, 0, 6, 10] }
  ];

  var ctx = null;
  var master = null;
  var analyser = null;
  var playing = false;
  var timer = null;
  var step = 0;
  var nextTime = 0;
  var trackIndex = 0;
  var volume = 0.42;

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function ensure() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.72;
    master.connect(comp);
    comp.connect(analyser);
    analyser.connect(ctx.destination);
  }

  function tone(time, freq, type, dur, gain, cutoff) {
    var osc = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, time);
    filter.Q.value = 0.8;
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), time + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  function noise(time, dur, gain, high) {
    var length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = high ? "highpass" : "bandpass";
    filter.frequency.value = high ? 7200 : 1600;
    filter.Q.value = high ? 0.7 : 0.9;
    var amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, time);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  function kick(time) {
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(148, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.11);
    amp.gain.setValueAtTime(0.62, time);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
    osc.connect(amp);
    amp.connect(master);
    osc.start(time);
    osc.stop(time + 0.28);
  }

  function schedule(time, index) {
    var track = TRACKS[trackIndex];
    var beat = index % 16;
    if (beat % 4 === 0) kick(time);
    if (beat === 4 || beat === 12) noise(time, 0.11, 0.16, false);
    if (beat % 2 === 0) noise(time, 0.035, beat % 4 === 0 ? 0.035 : 0.07, true);

    if (beat % 2 === 0) {
      var bassStep = Math.floor(index / 2) % track.bass.length;
      var degree = track.bass[bassStep];
      tone(time, midi(track.root + degree), "sawtooth", 0.2, 0.16, 240);
    }

    var arp = track.mode[beat % track.mode.length];
    var lift = beat % 8 > 3 ? 12 : 0;
    tone(time, midi(track.root + 12 + arp + lift), "square", 0.1, 0.055, 2400);

    if (beat % 8 === 0) {
      tone(time, midi(track.root + 24 + track.mode[0]), "triangle", 1.5, 0.04, 980);
      tone(time, midi(track.root + 24 + track.mode[2]), "triangle", 1.5, 0.032, 980);
    }
  }

  function tick() {
    if (!playing || !ctx) return;
    var seconds = 60 / TRACKS[trackIndex].bpm / 4;
    while (nextTime < ctx.currentTime + 0.16) {
      schedule(nextTime, step);
      step += 1;
      nextTime += seconds;
    }
  }

  function start() {
    ensure();
    var ready = ctx.state === "suspended" ? ctx.resume() : Promise.resolve();
    return ready.then(function () {
      if (playing) return;
      playing = true;
      step = 0;
      nextTime = ctx.currentTime + 0.05;
      timer = window.setInterval(tick, 25);
      tick();
    });
  }

  function stop() {
    playing = false;
    if (timer) window.clearInterval(timer);
    timer = null;
  }

  function setVolume(value) {
    volume = value;
    if (master && ctx) master.gain.setTargetAtTime(value, ctx.currentTime, 0.04);
  }

  function draw() {
    if (!playing) return;
    var canvas = document.getElementById("neon-eq");
    if (!canvas || !analyser) return;
    var g = canvas.getContext("2d");
    var bins = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(bins);
    g.clearRect(0, 0, canvas.width, canvas.height);
    var bars = 18;
    var width = canvas.width / bars;
    for (var i = 0; i < bars; i++) {
      var level = bins[i + 1] / 255;
      var h = Math.max(2, level * canvas.height);
      g.fillStyle = i % 2 === 0 ? "#00f0ff" : "#ff2d95";
      g.shadowColor = g.fillStyle;
      g.shadowBlur = 8;
      g.fillRect(i * width + 1, canvas.height - h, width - 3, h);
    }
    window.requestAnimationFrame(draw);
  }

  function mount() {
    if (document.getElementById("neon-deck")) return;
    var deck = document.createElement("aside");
    deck.id = "neon-deck";
    deck.className = "neon-deck";
    deck.setAttribute("aria-label", "Synthwave player");
    deck.innerHTML =
      '<button type="button" class="neon-toggle" id="neon-toggle" aria-pressed="false">&#9654; NEON BEATS</button>' +
      '<div class="neon-panel" id="neon-panel" hidden>' +
      '<label class="neon-field">Track<select id="neon-track"></select></label>' +
      '<label class="neon-field">Volume<input id="neon-vol" type="range" min="0" max="100" value="42" aria-valuemin="0" aria-valuemax="100" aria-valuenow="42"></label>' +
      '<canvas id="neon-eq" width="240" height="40" aria-hidden="true"></canvas>' +
      '<p class="neon-credit">Original procedural synth. Not a recording.</p>' +
      "</div>";
    document.body.appendChild(deck);

    var select = deck.querySelector("#neon-track");
    TRACKS.forEach(function (track, index) {
      var option = document.createElement("option");
      option.value = String(index);
      option.textContent = track.name;
      select.appendChild(option);
    });

    var savedTrack = window.localStorage.getItem("vice-track");
    var savedVol = window.localStorage.getItem("vice-vol");
    if (savedTrack && TRACKS[Number(savedTrack)]) {
      trackIndex = Number(savedTrack);
      select.value = savedTrack;
    }
    var volInput = deck.querySelector("#neon-vol");
    if (savedVol !== null && savedVol !== "") {
      volInput.value = savedVol;
      volume = Number(savedVol) / 100;
    }

    var button = deck.querySelector("#neon-toggle");
    var panel = deck.querySelector("#neon-panel");
    button.addEventListener("click", function () {
      if (!playing) {
        panel.hidden = false;
        start().then(function () {
          button.innerHTML = "&#10074;&#10074; NEON BEATS";
          button.classList.add("on");
          button.setAttribute("aria-pressed", "true");
          draw();
        });
      } else {
        stop();
        button.innerHTML = "&#9654; NEON BEATS";
        button.classList.remove("on");
        button.setAttribute("aria-pressed", "false");
      }
    });

    select.addEventListener("change", function () {
      trackIndex = Number(select.value);
      window.localStorage.setItem("vice-track", select.value);
    });

    volInput.addEventListener("input", function () {
      var next = Number(volInput.value);
      volInput.setAttribute("aria-valuenow", String(next));
      setVolume(next / 100);
      window.localStorage.setItem("vice-vol", String(next));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
