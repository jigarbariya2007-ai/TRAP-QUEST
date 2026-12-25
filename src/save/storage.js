import { GAME_CONFIG } from '../config.js';

const DEFAULT_SETTINGS = {
  masterVolume: 0.7,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  muted: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  infiniteMode: false, // false = 5 hearts w/ Game Over screen; true = endless deaths
  touchMode: 'auto', // 'auto' | 'on' | 'off'
  showFps: false,
};

function createDefaultSave() {
  return {
    version: 1,
    unlockedLevel: 1,
    lastPlayedLevel: 1,
    totalDeaths: 0,
    completed: {}, // { [levelId]: { bestTime, deaths, relics: [bool, bool, bool] } }
    settings: { ...DEFAULT_SETTINGS },
  };
}

export class SaveStorage {
  constructor(totalLevels = 20) {
    this.key = GAME_CONFIG.STORAGE_KEY;
    this.totalLevels = totalLevels;
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultSave(),
        ...parsed,
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };
    } catch {
      return createDefaultSave();
    }
  }

  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  reset() {
    const keepSettings = { ...this.data.settings };
    this.data = createDefaultSave();
    this.data.settings = keepSettings;
    this.save();
  }

  get settings() {
    return this.data.settings;
  }

  updateSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  isUnlocked(levelId) {
    return levelId <= this.data.unlockedLevel;
  }

  getLevelRecord(levelId) {
    return this.data.completed[String(levelId)] || null;
  }

  recordLevelPlayed(levelId) {
    this.data.lastPlayedLevel = levelId;
    this.save();
  }

  addDeath() {
    this.data.totalDeaths = (this.data.totalDeaths || 0) + 1;
    this.save();
  }

  recordCompletion(levelId, timeSec, deaths, relicsFlags) {
    const id = String(levelId);
    const prev = this.data.completed[id];
    const isNewBest = !prev || timeSec < prev.bestTime;
    const mergedRelics = [0, 1, 2].map(
      (i) => Boolean((prev && prev.relics && prev.relics[i]) || relicsFlags[i])
    );

    this.data.completed[id] = {
      bestTime: prev ? Math.min(prev.bestTime, timeSec) : timeSec,
      deaths: prev ? Math.min(prev.deaths, deaths) : deaths,
      relics: mergedRelics,
    };

    if (levelId < this.totalLevels) {
      this.data.unlockedLevel = Math.max(this.data.unlockedLevel, levelId + 1);
    }
    this.data.lastPlayedLevel = Math.min(this.totalLevels, levelId + 1);
    this.save();

    return { isNewBest, record: this.data.completed[id] };
  }

  getSummary() {
    let cleared = 0;
    let relics = 0;
    let totalTime = 0;
    for (let i = 1; i <= this.totalLevels; i++) {
      const rec = this.getLevelRecord(i);
      if (rec) {
        cleared += 1;
        totalTime += rec.bestTime || 0;
        if (Array.isArray(rec.relics)) {
          relics += rec.relics.filter(Boolean).length;
        }
      }
    }
    return {
      cleared,
      total: this.totalLevels,
      relics,
      totalRelics: this.totalLevels * 3,
      totalDeaths: this.data.totalDeaths || 0,
      totalTime,
    };
  }
}
