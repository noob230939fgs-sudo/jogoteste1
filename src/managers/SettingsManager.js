export class SettingsManager {
  constructor() {
    this.settings = {
      shuffleOnStart: true,
      vibrationEnabled: true,
      holdTime: 600
    };
    this.load();
  }

  load() {
    const saved = localStorage.getItem('nocturna-settings');
    if (saved) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      } catch (e) {
        console.error('Failed to load settings', e);
      }
    }
  }

  save() {
    localStorage.setItem('nocturna-settings', JSON.stringify(this.settings));
  }

  get(key) {
    return this.settings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this.save();
  }

  getAll() {
    return { ...this.settings };
  }
}

let settingsInstance = null;

export function getSettings() {
  if (!settingsInstance) {
    settingsInstance = new SettingsManager();
  }
  return settingsInstance;
}
