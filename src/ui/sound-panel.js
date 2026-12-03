import { getAudioVolumes } from "../core/storage.js";
import {
  initAudio,
  isSoundEnabled,
  onSoundChange,
  setMusicVolume,
  setSfxVolume,
  toggleSound
} from "../core/sound.js";

const panel = document.getElementById("soundPanel");
const musicInput = document.getElementById("musicVolume");
const sfxInput = document.getElementById("sfxVolume");
const musicValue = document.getElementById("musicValue");
const sfxValue = document.getElementById("sfxValue");
const masterButton = document.getElementById("soundToggle");
const closeButton = document.getElementById("soundClose");

function syncControls() {
  const volumes = getAudioVolumes();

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
  musicInput?.focus();
}

export function closeSoundPanel() {
  if (panel) {
    panel.hidden = true;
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
