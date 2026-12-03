import { getAudioVolumes } from "../core/storage.js";
import { state } from "../core/state.js";
import {
  getMusicOptions,
  initAudio,
  isSoundEnabled,
  onSoundChange,
  setMusicOptions,
  setMusicVolume,
  setSfxVolume,
  toggleSound
} from "../core/sound.js";

const panel = document.getElementById("soundPanel");
const musicInput = document.getElementById("musicVolume");
const sfxInput = document.getElementById("sfxVolume");
const musicValue = document.getElementById("musicValue");
const sfxValue = document.getElementById("sfxValue");
const musicMood = document.getElementById("musicMood");
const musicTempo = document.getElementById("musicTempo");
const musicTempoValue = document.getElementById("musicTempoValue");
const musicSeed = document.getElementById("musicSeed");
const musicGenerate = document.getElementById("musicGenerate");
const masterButton = document.getElementById("soundToggle");
const closeButton = document.getElementById("soundClose");

function syncControls() {
  const volumes = getAudioVolumes();
  const options = getMusicOptions();

  if (musicInput) {
    musicInput.value = String(Math.round(volumes.music * 100));
  }

  if (sfxInput) {
    sfxInput.value = String(Math.round(volumes.sfx * 100));
  }

  if (musicValue) {
    musicValue.textContent = `${Math.round(volumes.music * 100)}%`;
  }

  if (sfxValue) {
    sfxValue.textContent = `${Math.round(volumes.sfx * 100)}%`;
  }

  if (musicMood) {
    musicMood.value = options.mood;
  }

  if (musicTempo) {
    musicTempo.value = String(options.tempo);
  }

  if (musicTempoValue) {
    musicTempoValue.textContent = String(options.tempo);
  }

  if (musicSeed) {
    musicSeed.value = String(options.seed);
  }

  if (masterButton) {
    masterButton.textContent = isSoundEnabled()
      ? "Выключить звук"
      : "Включить звук";
  }
}

export function openSoundPanel() {
  if (!panel) {
    return;
  }

  initAudio();
  syncControls();
  panel.hidden = false;
  state.modalOpen = true;
  musicInput?.focus();
}

export function closeSoundPanel() {
  if (panel) {
    panel.hidden = true;
    state.modalOpen = false;
  }
}

if (panel) {
  musicInput?.addEventListener("input", () => {
    setMusicVolume(Number(musicInput.value) / 100);
    syncControls();
  });

  sfxInput?.addEventListener("input", () => {
    setSfxVolume(Number(sfxInput.value) / 100);
    syncControls();
  });

  const applyMusicOptions = () => {
    setMusicOptions({
      mood: musicMood?.value || "calm",
      tempo: Number(musicTempo?.value) || 96,
      seed: Number(musicSeed?.value) || 20261203
    });
    syncControls();
  };

  musicMood?.addEventListener("change", applyMusicOptions);

  musicTempo?.addEventListener("input", () => {
    if (musicTempoValue) {
      musicTempoValue.textContent = musicTempo.value;
    }
  });

  musicTempo?.addEventListener("change", applyMusicOptions);
  musicSeed?.addEventListener("change", applyMusicOptions);

  musicGenerate?.addEventListener("click", () => {
    if (musicSeed) {
      musicSeed.value = String(1 + Math.floor(Math.random() * 999999));
    }

    applyMusicOptions();
  });

  masterButton?.addEventListener("click", () => {
    toggleSound();
    syncControls();
  });

  closeButton?.addEventListener("click", closeSoundPanel);

  panel.addEventListener("click", event => {
    if (event.target === panel) {
      closeSoundPanel();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.code === "Escape" && !panel.hidden) {
      closeSoundPanel();
    }
  });

  onSoundChange(syncControls);
  syncControls();
}
