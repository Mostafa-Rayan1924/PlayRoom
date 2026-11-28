import { readJSON, STORAGE_KEYS, writeJSON } from './storage.js';

export const DEFAULT_SETTINGS = {
  sound: true,
  music: false,
  animations: 'full',
};

export const ANIMATION_LEVELS = [
  { id: 'full', label: 'كامل', hint: 'كل الحركات والتوهج' },
  { id: 'reduced', label: 'خفيف', hint: 'حركات بسيطة من غير توهج' },
  { id: 'off', label: 'مقفول', hint: 'مفيش حركة خالص' },
];

const VALID_ANIMATIONS = ANIMATION_LEVELS.map((level) => level.id);

export function normalizeSettings(raw) {
  const settings = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  return {
    sound: Boolean(settings.sound),
    music: Boolean(settings.music),
    animations: VALID_ANIMATIONS.includes(settings.animations) ? settings.animations : 'full',
  };
}

export function loadSettings() {
  return normalizeSettings(readJSON(STORAGE_KEYS.settings, DEFAULT_SETTINGS));
}

export function saveSettings(settings) {
  return writeJSON(STORAGE_KEYS.settings, normalizeSettings(settings));
}
