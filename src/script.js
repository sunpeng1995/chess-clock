const STORAGE_KEY = "chess-clock-settings";

const els = {
  app: document.querySelector(".app"),
  presets: [...document.querySelectorAll(".preset")],
  minutes: document.querySelector("#minutesInput"),
  increment: document.querySelector("#incrementInput"),
  whitePanel: document.querySelector("#whitePanel"),
  blackPanel: document.querySelector("#blackPanel"),
  whiteTime: document.querySelector("#whiteTime"),
  blackTime: document.querySelector("#blackTime"),
  whiteMoves: document.querySelector("#whiteMoves"),
  blackMoves: document.querySelector("#blackMoves"),
  whiteBonus: document.querySelector("#whiteBonus"),
  blackBonus: document.querySelector("#blackBonus"),
  whiteTurn: document.querySelector("#whiteTurn"),
  blackTurn: document.querySelector("#blackTurn"),
  whiteStarts: document.querySelector("#whiteStarts"),
  blackStarts: document.querySelector("#blackStarts"),
  pauseResume: document.querySelector("#pauseResume"),
  reset: document.querySelector("#reset"),
  tableMode: document.querySelector("#tableMode"),
  sound: document.querySelector("#soundToggle"),
  keepAwake: document.querySelector("#keepAwakeToggle"),
  status: document.querySelector("#status"),
};

const state = {
  baseMs: 60_000,
  incrementMs: 0,
  times: [60_000, 60_000],
  moves: [0, 0],
  active: null,
  lastTick: null,
  paused: true,
  gameOver: false,
  frame: null,
  audio: null,
  audioPlayers: new Set(),
  audioUrls: {},
  audioUnlocked: false,
  wakeLock: null,
  keepAwakeVideo: null,
  keepAwakeWatchdog: null,
  keepAwakeActive: false,
  keepAwakeMode: null,
  bonusTimers: [null, null],
};

function syncViewportHeight() {
  const viewportHeight = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty("--app-height", `${Math.round(viewportHeight)}px`);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function readSettings() {
  const minutes = clamp(Number.parseInt(els.minutes.value, 10) || 1, 1, 180);
  const increment = clamp(Number.parseInt(els.increment.value, 10) || 0, 0, 120);
  els.minutes.value = String(minutes);
  els.increment.value = String(increment);
  return { minutes, increment };
}

function persistSettings() {
  const settings = {
    ...readSettings(),
    tableMode: els.tableMode.checked,
    sound: els.sound.checked,
    keepAwake: els.keepAwake.checked,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function restoreSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (saved.minutes) els.minutes.value = String(saved.minutes);
    if (Number.isFinite(saved.increment)) els.increment.value = String(saved.increment);
    if (typeof saved.tableMode === "boolean") els.tableMode.checked = saved.tableMode;
    if (typeof saved.sound === "boolean") els.sound.checked = saved.sound;
    if (typeof saved.keepAwake === "boolean") els.keepAwake.checked = saved.keepAwake;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  syncSelectedPreset();
  syncTableMode();
}

function applySettings() {
  const { minutes, increment } = readSettings();
  state.baseMs = minutes * 60_000;
  state.incrementMs = increment * 1_000;
  state.times = [state.baseMs, state.baseMs];
  state.moves = [0, 0];
  state.active = null;
  state.paused = true;
  state.gameOver = false;
  state.lastTick = null;
  clearBonuses();
  persistSettings();
  render();
}

function syncSelectedPreset() {
  const { minutes, increment } = readSettings();
  els.presets.forEach((button) => {
    const matches =
      Number(button.dataset.minutes) === minutes && Number(button.dataset.increment) === increment;
    button.classList.toggle("is-selected", matches);
  });
}

function syncTableMode() {
  els.app.classList.toggle("table-mode", els.tableMode.checked);
}

function formatTime(ms) {
  const safeMs = Math.max(0, Math.ceil(ms / 1000) * 1000);
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${String(mins).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getPlayerElements(player) {
  return player === 0
    ? {
        panel: els.whitePanel,
        time: els.whiteTime,
        moves: els.whiteMoves,
        turn: els.whiteTurn,
        bonus: els.whiteBonus,
        name: "白方",
      }
    : {
        panel: els.blackPanel,
        time: els.blackTime,
        moves: els.blackMoves,
        turn: els.blackTurn,
        bonus: els.blackBonus,
        name: "黑方",
      };
}

function clearBonus(player) {
  const parts = getPlayerElements(player);
  clearTimeout(state.bonusTimers[player]);
  state.bonusTimers[player] = null;
  parts.bonus.classList.remove("is-visible");
  parts.bonus.textContent = "";
}

function clearBonuses() {
  clearBonus(0);
  clearBonus(1);
}

function flashIncrement(player) {
  if (state.incrementMs <= 0) return;

  const parts = getPlayerElements(player);
  const seconds = Math.round(state.incrementMs / 1000);
  clearTimeout(state.bonusTimers[player]);
  parts.bonus.textContent = `+${seconds}秒`;
  parts.bonus.classList.remove("is-visible");
  void parts.bonus.offsetWidth;
  parts.bonus.classList.add("is-visible");
  state.bonusTimers[player] = setTimeout(() => {
    parts.bonus.classList.remove("is-visible");
    parts.bonus.textContent = "";
  }, 900);
}

function render() {
  [0, 1].forEach((player) => {
    const parts = getPlayerElements(player);
    const time = state.times[player];
    const percentLeft = state.baseMs > 0 ? clamp((time / state.baseMs) * 100, 0, 100) : 0;
    const isActive = state.active === player && !state.paused && !state.gameOver;
    const isLow = time <= 10_000 && time > 0;
    const isFlagged = time <= 0;

    parts.panel.style.setProperty("--left", percentLeft.toFixed(2));
    parts.panel.classList.toggle("is-active", isActive);
    parts.panel.classList.toggle("is-low", isLow);
    parts.panel.classList.toggle("is-flagged", isFlagged);
    parts.time.textContent = formatTime(time);
    parts.moves.textContent = `${state.moves[player]} 手`;

    if (state.gameOver && isFlagged) {
      parts.turn.textContent = "超时";
    } else if (isActive) {
      parts.turn.textContent = "计时中";
    } else if (state.active === player && state.paused) {
      parts.turn.textContent = "暂停";
    } else {
      parts.turn.textContent = "等待";
    }
  });

  const canPause = state.active !== null && !state.gameOver;
  els.pauseResume.disabled = !canPause;
  els.pauseResume.textContent = state.paused && canPause ? "▶" : "Ⅱ";
  els.pauseResume.setAttribute("aria-label", state.paused && canPause ? "继续" : "暂停");
  els.pauseResume.title = state.paused && canPause ? "继续" : "暂停";
  els.whiteStarts.disabled = !state.paused || state.active !== null || state.gameOver;
  els.blackStarts.disabled = !state.paused || state.active !== null || state.gameOver;

  if (state.gameOver) {
    const loser = state.times[0] <= 0 ? "白方" : "黑方";
    const winner = loser === "白方" ? "黑方" : "白方";
    els.status.textContent = `${loser}超时，${winner}胜`;
  } else if (state.active === null) {
    els.status.textContent = "选择先手开始";
  } else if (state.paused) {
    els.status.textContent = "已暂停";
  } else {
    els.status.textContent = `轮到${getPlayerElements(state.active).name}`;
  }
}

function tick(now = performance.now()) {
  if (state.paused || state.active === null || state.gameOver) {
    state.frame = null;
    return;
  }

  if (state.lastTick === null) {
    state.lastTick = now;
  }

  const elapsed = now - state.lastTick;
  state.lastTick = now;
  state.times[state.active] = Math.max(0, state.times[state.active] - elapsed);

  if (state.times[state.active] <= 0) {
    state.gameOver = true;
    state.paused = true;
    playTone("flag");
    vibrate([160, 70, 160]);
  }

  render();

  if (!state.paused && !state.gameOver) {
    state.frame = requestAnimationFrame(tick);
  }
}

function startTimer(player) {
  if (state.gameOver) return;
  if (state.active === null) {
    applySettings();
  }
  state.active = player;
  state.paused = false;
  state.lastTick = performance.now();
  playTone("start");
  vibrate(30);
  enableKeepAwake();
  scheduleTick();
  render();
}

function pauseTimer() {
  if (state.active === null || state.gameOver) return;
  updateActiveTime();
  state.paused = true;
  state.lastTick = null;
  cancelAnimationFrame(state.frame);
  state.frame = null;
  render();
}

function resumeTimer() {
  if (state.active === null || state.gameOver) return;
  state.paused = false;
  state.lastTick = performance.now();
  enableKeepAwake();
  scheduleTick();
  render();
}

function updateActiveTime() {
  if (state.paused || state.active === null || state.lastTick === null) return;
  const now = performance.now();
  const elapsed = now - state.lastTick;
  state.lastTick = now;
  state.times[state.active] = Math.max(0, state.times[state.active] - elapsed);
  if (state.times[state.active] <= 0) {
    state.gameOver = true;
    state.paused = true;
    playTone("flag");
    vibrate([160, 70, 160]);
  }
}

function switchTurn(fromPlayer) {
  if (state.gameOver) return;

  if (state.active === null) {
    startTimer(fromPlayer);
    return;
  }

  if (state.paused || state.active !== fromPlayer) return;

  updateActiveTime();
  if (state.gameOver) {
    render();
    return;
  }

  state.times[fromPlayer] += state.incrementMs;
  state.moves[fromPlayer] += 1;
  flashIncrement(fromPlayer);
  state.active = fromPlayer === 0 ? 1 : 0;
  state.lastTick = performance.now();
  playTone("switch");
  vibrate(18);
  render();
}

function scheduleTick() {
  cancelAnimationFrame(state.frame);
  state.frame = requestAnimationFrame(tick);
}

function resetTimer() {
  cancelAnimationFrame(state.frame);
  state.frame = null;
  applySettings();
  syncSelectedPreset();
  playTone("reset");
}

function ensureAudio() {
  if (state.audio) return state.audio;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  state.audio = new AudioContext();
  return state.audio;
}

function getToneProfile(kind) {
  return {
    frequency:
      kind === "flag" ? 220 : kind === "start" ? 740 : kind === "reset" ? 390 : kind === "test" ? 880 : 620,
    duration: kind === "flag" ? 0.48 : kind === "reset" ? 0.16 : 0.13,
    peak: kind === "flag" ? 0.34 : kind === "test" ? 0.28 : 0.24,
    type: kind === "flag" ? "sawtooth" : "triangle",
  };
}

function createToneUrl(kind) {
  if (state.audioUrls[kind]) return state.audioUrls[kind];
  if (typeof Blob === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) return null;

  const { frequency, duration, peak } = getToneProfile(kind);
  const sampleRate = 44_100;
  const bytesPerSample = 2;
  const sampleCount = Math.max(1, Math.floor(duration * sampleRate));
  const buffer = new ArrayBuffer(44 + sampleCount * bytesPerSample);
  const view = new DataView(buffer);

  function writeString(offset, value) {
    [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + sampleCount * bytesPerSample, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 8 * bytesPerSample, true);
  writeString(36, "data");
  view.setUint32(40, sampleCount * bytesPerSample, true);

  for (let i = 0; i < sampleCount; i += 1) {
    const progress = i / sampleCount;
    const envelope = Math.min(1, progress / 0.12, (1 - progress) / 0.18);
    const wave = Math.sin((2 * Math.PI * frequency * i) / sampleRate);
    const sample = Math.max(-1, Math.min(1, wave * peak * envelope));
    view.setInt16(44 + i * bytesPerSample, sample * 0x7fff, true);
  }

  state.audioUrls[kind] = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  return state.audioUrls[kind];
}

function playElementTone(kind) {
  if (!els.sound.checked || typeof Audio === "undefined") return;

  const url = createToneUrl(kind);
  if (!url) return;

  const player = new Audio(url);
  player.preload = "auto";
  player.volume = 1;
  state.audioPlayers.add(player);
  player.addEventListener("ended", () => state.audioPlayers.delete(player), { once: true });
  player.play().catch(() => {
    state.audioPlayers.delete(player);
  });
}

async function unlockAudio() {
  if (!els.sound.checked) return false;

  const audio = ensureAudio();
  if (!audio) return false;

  try {
    if (audio.state === "suspended") {
      await audio.resume();
    }

    if (!state.audioUnlocked) {
      const buffer = audio.createBuffer(1, 1, audio.sampleRate);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.start(0);
    }

    state.audioUnlocked = audio.state === "running";
  } catch {
    state.audioUnlocked = false;
  }

  return state.audioUnlocked;
}

async function playTone(kind) {
  if (!els.sound.checked) return;
  const audio = ensureAudio();
  if (!audio) {
    playElementTone(kind);
    return;
  }

  const ready = await unlockAudio();
  if (!ready) {
    playElementTone(kind);
    return;
  }

  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  const { frequency, duration, peak, type } = getToneProfile(kind);

  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.type = type;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function vibrate(pattern) {
  if ("vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

async function requestWakeLock() {
  if (!("wakeLock" in navigator) || !window.isSecureContext || state.wakeLock) return false;
  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    state.keepAwakeActive = true;
    state.keepAwakeMode = "native";
    state.wakeLock.addEventListener("release", () => {
      state.wakeLock = null;
      if (state.keepAwakeMode === "native") {
        state.keepAwakeActive = false;
        state.keepAwakeMode = null;
      }
    });
    return true;
  } catch {
    state.wakeLock = null;
    return false;
  }
}

function releaseWakeLock() {
  if (!state.wakeLock) return;
  state.wakeLock.release();
  state.wakeLock = null;
}

function ensureKeepAwakeVideo() {
  if (state.keepAwakeVideo) return state.keepAwakeVideo;

  const video = document.createElement("video");
  video.setAttribute("title", "Keep screen awake");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("preload", "auto");
  video.src = "./assets/keep-awake.mp4?v=13";
  video.className = "keep-awake-video";
  video.addEventListener("timeupdate", () => {
    if (video.currentTime > 0.45) {
      video.currentTime = 0.1;
    }
  });
  video.addEventListener("ended", startKeepAwakeVideo);
  video.addEventListener("pause", () => {
    if (els.keepAwake.checked && document.visibilityState === "visible") {
      startKeepAwakeVideo();
    }
  });

  document.body.appendChild(video);
  state.keepAwakeVideo = video;
  return video;
}

function startKeepAwakeVideo() {
  if (!els.keepAwake.checked || document.visibilityState !== "visible") return false;

  const video = ensureKeepAwakeVideo();
  const playAttempt = video.play();
  if (playAttempt?.then) {
    playAttempt
      .then(() => {
        state.keepAwakeActive = true;
        state.keepAwakeMode = state.wakeLock ? "native+video" : "video";
      })
      .catch(() => {
        if (!state.wakeLock) {
          state.keepAwakeActive = false;
          state.keepAwakeMode = null;
        }
      });
  } else {
    state.keepAwakeActive = true;
    state.keepAwakeMode = state.wakeLock ? "native+video" : "video";
  }

  startKeepAwakeWatchdog();
  return true;
}

function startKeepAwakeWatchdog() {
  if (state.keepAwakeWatchdog) return;

  state.keepAwakeWatchdog = setInterval(() => {
    if (!els.keepAwake.checked || document.visibilityState !== "visible") return;

    if (state.keepAwakeVideo?.paused || state.keepAwakeVideo?.ended) {
      startKeepAwakeVideo();
    }

    if (!state.wakeLock) {
      requestWakeLock();
    }
  }, 15_000);
}

function stopKeepAwakeVideo() {
  if (state.keepAwakeVideo) {
    state.keepAwakeVideo.pause();
  }

  clearInterval(state.keepAwakeWatchdog);
  state.keepAwakeWatchdog = null;
}

async function enableKeepAwake() {
  if (!els.keepAwake.checked || document.visibilityState !== "visible") return false;

  startKeepAwakeVideo();
  const nativeLocked = await requestWakeLock();
  const videoPlaying = Boolean(state.keepAwakeVideo && !state.keepAwakeVideo.paused);
  state.keepAwakeActive = nativeLocked || videoPlaying;
  state.keepAwakeMode = nativeLocked && videoPlaying ? "native+video" : nativeLocked ? "native" : videoPlaying ? "video" : null;
  return state.keepAwakeActive;
}

function releaseKeepAwake() {
  releaseWakeLock();
  stopKeepAwakeVideo();

  state.keepAwakeActive = false;
  state.keepAwakeMode = null;
}

els.presets.forEach((button) => {
  button.addEventListener("click", () => {
    els.minutes.value = button.dataset.minutes;
    els.increment.value = button.dataset.increment;
    applySettings();
    syncSelectedPreset();
  });
});

[els.minutes, els.increment].forEach((input) => {
  input.addEventListener("change", () => {
    applySettings();
    syncSelectedPreset();
  });
});

els.whiteStarts.addEventListener("click", () => startTimer(0));
els.blackStarts.addEventListener("click", () => startTimer(1));
els.whitePanel.addEventListener("click", () => switchTurn(0));
els.blackPanel.addEventListener("click", () => switchTurn(1));

els.pauseResume.addEventListener("click", () => {
  if (state.paused) {
    resumeTimer();
  } else {
    pauseTimer();
  }
});

els.reset.addEventListener("click", resetTimer);

els.tableMode.addEventListener("change", () => {
  syncTableMode();
  persistSettings();
});

els.sound.addEventListener("change", persistSettings);

els.sound.addEventListener("change", () => {
  if (!els.sound.checked) return;
  playTone("test");
  els.status.textContent = state.active === null ? "声音已开启" : els.status.textContent;
});

function primeUserGestureFeatures() {
  unlockAudio();
  startKeepAwakeVideo();
  enableKeepAwake();
}

document.addEventListener("pointerdown", primeUserGestureFeatures, { capture: true });
document.addEventListener("touchstart", primeUserGestureFeatures, { capture: true });

els.keepAwake.addEventListener("change", () => {
  persistSettings();

  if (els.keepAwake.checked) {
    enableKeepAwake().then((enabled) => {
      if (state.active === null) {
        els.status.textContent = enabled ? "常亮已开启" : "点一下页面启用常亮";
      }
    });
  } else {
    releaseKeepAwake();
    if (state.active === null) {
      els.status.textContent = "常亮已关闭";
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (state.active === null) {
      startTimer(0);
    } else if (!state.paused && state.active !== null) {
      switchTurn(state.active);
    }
  }

  if (event.key.toLowerCase() === "p") {
    state.paused ? resumeTimer() : pauseTimer();
  }

  if (event.key.toLowerCase() === "r") {
    resetTimer();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    releaseKeepAwake();
    return;
  }

  if (document.visibilityState === "visible") {
    enableKeepAwake();
  }

  if (document.visibilityState === "visible" && !state.paused && state.active !== null) {
    updateActiveTime();
    if (!state.gameOver) {
      scheduleTick();
    }
    render();
  }
});

window.addEventListener("resize", syncViewportHeight);
window.visualViewport?.addEventListener("resize", syncViewportHeight);
window.visualViewport?.addEventListener("scroll", syncViewportHeight);
window.addEventListener("beforeunload", releaseKeepAwake);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

syncViewportHeight();
restoreSettings();
applySettings();
