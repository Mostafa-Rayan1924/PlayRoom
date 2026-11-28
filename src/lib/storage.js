/**
 * غلاف آمن حوالين localStorage.
 * أي مشكلة في القراءة أو الكتابة (وضع التصفح الخاص، مساحة ممتلئة، بيانات قديمة)
 * بترجع القيمة الافتراضية بدل ما التطبيق يقع.
 */

const NAMESPACE = 'playroom';
const VERSION = 'v1';

export const STORAGE_KEYS = {
  settings: `${NAMESPACE}:settings:${VERSION}`,
  stats: `${NAMESPACE}:stats:${VERSION}`,
};

function getStore() {
  try {
    return window.localStorage;
  } catch (error) {
    console.warn('[playroom] localStorage مش متاح في المتصفح ده', error);
    return null;
  }
}

export function readJSON(key, fallback) {
  const store = getStore();
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (error) {
    console.warn(`[playroom] فيه بيانات بايظة في "${key}"، هنستخدم القيمة الافتراضية`, error);
    return fallback;
  }
}

export function writeJSON(key, value) {
  const store = getStore();
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[playroom] مقدرناش نحفظ "${key}"`, error);
    return false;
  }
}

export function removeKey(key) {
  const store = getStore();
  if (!store) return false;
  try {
    store.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`[playroom] مقدرناش نمسح "${key}"`, error);
    return false;
  }
}
