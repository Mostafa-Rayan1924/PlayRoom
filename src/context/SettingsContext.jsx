import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../lib/settings.js';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => loadSettings());

  // أي تغيير في الإعدادات بيتحفظ على الجهاز على طول
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // شدة الحركة بتتطبق على مستوى الصفحة كلها من CSS
  useEffect(() => {
    document.documentElement.dataset.anim = settings.animations;
  }, [settings.animations]);

  const updateSetting = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
  }, []);

  const value = useMemo(
    () => ({ settings, updateSetting, resetSettings }),
    [settings, updateSetting, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings لازم يتستخدم جوه SettingsProvider');
  return context;
}
