import {
  getAudioVolumes,
  getMusicSettings,
  getSoundEnabled,
  saveAudioVolumes,
  saveMusicSettings,
  setSoundEnabled
} from "./storage.js";
import { generateMusic } from "./music.js";
// ============================================
// ЗВУКИ И МУЗЫКА
// ============================================
// Короткие сигналы и простая фоновая мелодия генерируются прямо
// в браузере через WebAudio. Внешние mp3/wav не нужны.

let audioContext = null;
let masterGain = null;
let sfxGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;

const soundListeners = new Set();
let volumes = getAudioVolumes();
let musicSettings = getMusicSettings();
let musicTrack = generateMusic(musicSettings);
let soundEnabled = getSoundEnabled();

// Игра и панель звука подписываются на изменения.
export function onSoundChange(callback) {
  soundListeners.add(callback);

  return () => soundListeners.delete(callback);
}

function notifySoundChange() {
  for (const callback of soundListeners) {
    callback();
  }
}

export function isSoundEnabled() {
  return soundEnabled;
}

function ensureAudio() {
  if (!soundEnabled || typeof window === "undefined") {
    return false;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return false;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (!masterGain) {
    masterGain = audioContext.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(audioContext.destination);

    sfxGain = audioContext.createGain();
    sfxGain.gain.value = volumes.sfx;
    sfxGain.connect(masterGain);

    musicGain = audioContext.createGain();
    musicGain.gain.value = volumes.music;
    musicGain.connect(masterGain);
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return true;
}

// Вызывается при первом клике или нажатии клавиши:
// браузеры разрешают звук только после действия пользователя.
export function initAudio() {
  if (ensureAudio()) {
    startMusic();
  }
}

function tone(frequency, duration, type, volume, delay, endFrequency, bus) {
  if (!audioContext) {
    return;
  }

  const start = audioContext.currentTime + (delay || 0);
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type || "square";
  oscillator.frequency.setValueAtTime(frequency, start);

  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFrequency),
      start + duration
    );
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume || 0.1, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain);
  gain.connect(bus || sfxGain || audioContext.destination);

  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

export function getMusicOptions() {
  return { ...musicSettings };
}

export function setMusicOptions(options) {
  musicSettings = {
    ...musicSettings,
    ...options
  };

  musicTrack = generateMusic(musicSettings);
  saveMusicSettings(musicSettings);

  if (musicTimer) {
    stopMusic();
    startMusic();
  }
}

function startMusic() {
  if (!soundEnabled || musicTimer || !ensureAudio()) {
    return;
  }

  musicStep = 0;

  const tick = () => {
    if (!soundEnabled || !musicGain) {
      musicTimer = null;
      return;
    }

    const step = musicTrack.steps[musicStep % musicTrack.steps.length];
    const noteLength = musicTrack.stepDuration * 1.6;

    if (step.lead) {
      tone(step.lead, noteLength, "triangle", 0.05, 0, null, musicGain);
    }

    if (step.bass) {
      tone(step.bass, noteLength * 1.4, "sine", 0.04, 0, null, musicGain);
    }

    if (step.pad) {
      for (const frequency of step.pad) {
        tone(frequency, noteLength * 2, "triangle", 0.012, 0, null, musicGain);
      }
    }

    musicStep += 1;
    musicTimer = setTimeout(tick, musicTrack.stepDuration * 1000);
  };

  tick();
}

function stopMusic() {
  if (musicTimer) {
    clearTimeout(musicTimer);
    musicTimer = null;
  }
}

function applyVolumes() {
  if (sfxGain) {
    sfxGain.gain.value = volumes.sfx;
  }

  if (musicGain) {
    musicGain.gain.value = volumes.music;
  }
}

export function getMusicVolume() {
  return volumes.music;
}

export function getSfxVolume() {
  return volumes.sfx;
}

export function setMusicVolume(value) {
  volumes = {
    ...volumes,
    music: Math.max(0, Math.min(1, Number(value)))
  };

  saveAudioVolumes(volumes);
  applyVolumes();
}

export function setSfxVolume(value) {
  volumes = {
    ...volumes,
    sfx: Math.max(0, Math.min(1, Number(value)))
  };

  saveAudioVolumes(volumes);
  applyVolumes();
}

export function playSound(name) {
  if (!soundEnabled || !ensureAudio()) {
    return;
  }

  startMusic();

  if (name === "jump") {
    tone(330, 0.14, "square", 0.07, 0, 560);
  }

  if (name === "coin") {
    tone(880, 0.08, "sine", 0.09, 0);
    tone(1320, 0.1, "sine", 0.09, 0.07);
  }

  if (name === "stomp") {
    tone(240, 0.14, "square", 0.09, 0, 110);
  }

  if (name === "hurt") {
    tone(220, 0.28, "sawtooth", 0.08, 0, 70);
  }

  if (name === "checkpoint") {
    tone(660, 0.09, "sine", 0.08, 0);
    tone(990, 0.13, "sine", 0.08, 0.08);
  }

  if (name === "key") {
    tone(740, 0.07, "triangle", 0.08, 0);
    tone(1108, 0.1, "triangle", 0.08, 0.06);
  }

  if (name === "door") {
    tone(440, 0.08, "triangle", 0.08, 0);
    tone(587, 0.12, "triangle", 0.08, 0.07);
  }

  if (name === "click") {
    tone(700, 0.04, "square", 0.04, 0);
  }

  if (name === "win") {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      tone(frequency, 0.14, "triangle", 0.08, index * 0.11);
    });
  }

  if (name === "gameover") {
    tone(330, 0.18, "triangle", 0.1, 0);
    tone(247, 0.2, "triangle", 0.1, 0.18);
    tone(165, 0.42, "triangle", 0.1, 0.38);
  }

  if (name === "spring") {
    tone(240, 0.2, "sine", 0.09, 0, 780);
  }

  if (name === "crack") {
    tone(170, 0.08, "square", 0.05, 0);
    tone(120, 0.1, "square", 0.05, 0.08);
  }

  if (name === "bossroar") {
    tone(90, 0.5, "sawtooth", 0.09, 0, 55);
    tone(140, 0.35, "square", 0.06, 0.08, 90);
  }

  if (name === "bosshit") {
    tone(180, 0.16, "square", 0.1, 0, 80);
  }

  if (name === "bossphase") {
    tone(110, 0.25, "sawtooth", 0.09, 0, 220);
    tone(220, 0.3, "square", 0.08, 0.2, 440);
  }

  if (name === "bossdown") {
    [220, 330, 440, 660, 880].forEach((frequency, index) => {
      tone(frequency, 0.18, "triangle", 0.09, index * 0.12);
    });
  }

  if (name === "cannon") {
    tone(120, 0.12, "square", 0.08, 0, 70);
    tone(180, 0.08, "sawtooth", 0.05, 0.02, 90);
  }

  if (name === "switch") {
    tone(660, 0.05, "triangle", 0.06, 0);
    tone(880, 0.07, "triangle", 0.06, 0.05);
  }

  if (name === "torch") {
    tone(240, 0.1, "triangle", 0.05, 0, 520);
    tone(680, 0.08, "sine", 0.05, 0.05);
  }

  if (name === "thunder") {
    tone(70, 0.9, "sawtooth", 0.1, 0, 34);
    tone(52, 1.1, "square", 0.05, 0.08, 28);
  }

  if (name === "gate") {
    tone(300, 0.12, "square", 0.06, 0, 200);
    tone(180, 0.1, "triangle", 0.06, 0.1);
  }

  if (name === "push") {
    tone(140, 0.09, "triangle", 0.08, 0, 90);
    tone(110, 0.07, "square", 0.04, 0.03);
  }

  if (name === "ability") {
    [523, 659, 880].forEach((frequency, index) => {
      tone(frequency, 0.12, "triangle", 0.08, index * 0.09);
    });
  }

  if (name === "relic") {
    [880, 1174, 1568].forEach((frequency, index) => {
      tone(frequency, 0.14, "sine", 0.08, index * 0.08);
    });
  }

  if (name === "portal") {
    tone(240, 0.3, "sine", 0.08, 0, 720);
    tone(360, 0.25, "triangle", 0.05, 0.08, 540);
  }

  if (name === "buy") {
    tone(988, 0.08, "sine", 0.07, 0);
    tone(1318, 0.12, "sine", 0.07, 0.07);
  }

  if (name === "deny") {
    tone(220, 0.08, "square", 0.05, 0);
    tone(180, 0.12, "square", 0.05, 0.09);
  }

  if (name === "dialogue") {
    tone(520, 0.04, "square", 0.03, 0);
  }

  if (name === "splash") {
    tone(520, 0.12, "sine", 0.07, 0, 260);
    tone(300, 0.16, "sine", 0.05, 0.05, 160);
  }

  if (name === "hook") {
    tone(360, 0.12, "triangle", 0.07, 0, 900);
    tone(720, 0.08, "sine", 0.04, 0.08, 1100);
  }

  if (name === "glide") {
    tone(620, 0.18, "sine", 0.035, 0, 380);
    tone(460, 0.2, "triangle", 0.025, 0.06, 300);
  }
}

export function toggleSound() {
  soundEnabled = !soundEnabled;
  setSoundEnabled(soundEnabled);

  if (masterGain) {
    masterGain.gain.value = soundEnabled ? 1 : 0;
  }

  if (soundEnabled) {
    if (ensureAudio()) {
      startMusic();
      playSound("click");
    }
  } else {
    stopMusic();
  }

  notifySoundChange();
}

// Музыка замолкает, когда вкладка скрыта, и возвращается вместе со звуком.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopMusic();

      if (audioContext) {
        audioContext.suspend();
      }

      return;
    }

    if (soundEnabled && ensureAudio()) {
      startMusic();
    }
  });
}
