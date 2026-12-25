import { WORLDS, GAME_CONFIG } from '../config.js';
import { GameState } from '../core/state.js';

export function formatTime(sec) {
  const s = Math.max(0, sec || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export class UIManager {
  constructor(app) {
    this.app = app;
    this.selectedWorldId = 1;
    this.settingsReturnScreen = 'menu';
    this.levelsReturnScreen = 'menu';
    this.bannerTimeout = null;
    this.toastTimeout = null;

    this.$ = (id) => document.getElementById(id);
    this.screens = {
      menu: this.$('screen-menu'),
      levels: this.$('screen-levels'),
      settings: this.$('screen-settings'),
      howto: this.$('screen-howto'),
      credits: this.$('screen-credits'),
      pause: this.$('screen-pause'),
      gameover: this.$('screen-gameover'),
      victory: this.$('screen-victory'),
      grand_victory: this.$('screen-grand-victory'),
    };
    this.hud = this.$('hud');
    this.appRoot = this.$('app');
    this.debugFps = this.$('debug-fps');

    this._bindEvents();
    this.syncSettingsUI();
    this.refreshMenuStats();
  }

  _bindEvents() {
    // Menu buttons
    this.$('btn-play').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      const target = Math.min(
        this.app.levels.length,
        Math.max(1, this.app.storage.data.lastPlayedLevel || 1)
      );
      this.app.startLevel(this.app.storage.isUnlocked(target) ? target : 1);
    });

    this.$('btn-levels').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      this.levelsReturnScreen = 'menu';
      this.openLevelSelect();
    });

    this.$('btn-howto').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      this.showScreen('howto');
    });

    this.$('btn-settings').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      this.settingsReturnScreen = 'menu';
      this.syncSettingsUI();
      this.showScreen('settings');
    });

    this.$('btn-credits').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      this.showScreen('credits');
    });

    // Close modal buttons
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.unlockAudio();
        this.app.sfx.uiBack();
        const which = btn.getAttribute('data-close');
        if (which === 'settings') {
          this.showScreen(this.settingsReturnScreen === 'pause' ? 'pause' : 'menu');
        } else if (which === 'levels') {
          this.showScreen(this.levelsReturnScreen === 'pause' ? 'pause' : 'menu');
        } else {
          this.showScreen('menu');
        }
      });
    });

    // HUD buttons
    this.$('btn-hud-restart').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.sfx.uiClick();
      this.app.restartLevel();
    });
    this.$('btn-hud-mute').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.toggleMute();
    });
    this.$('btn-hud-pause').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.togglePause();
    });

    // Pause menu
    this.$('btn-resume').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.resumeGame();
    });
    this.$('btn-pause-restart').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.restartLevel();
    });
    this.$('btn-pause-settings').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.settingsReturnScreen = 'pause';
      this.syncSettingsUI();
      this.showScreen('settings');
    });
    this.$('btn-pause-levels').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.levelsReturnScreen = 'pause';
      this.openLevelSelect();
    });
    this.$('btn-pause-menu').addEventListener('click', () => {
      this.app.sfx.uiBack();
      this.app.goToMenu();
    });

    // Game Over
    this.$('btn-go-checkpoint').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.retryFromCheckpoint();
    });
    this.$('btn-go-restart').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.restartLevel();
    });
    this.$('btn-go-menu').addEventListener('click', () => {
      this.app.sfx.uiBack();
      this.app.goToMenu();
    });

    // Victory
    this.$('btn-vic-next').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.nextLevel();
    });
    this.$('btn-vic-replay').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.app.restartLevel();
    });
    this.$('btn-vic-levels').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.levelsReturnScreen = 'menu';
      this.openLevelSelect();
    });

    // Grand victory
    this.$('btn-gv-levels').addEventListener('click', () => {
      this.app.sfx.uiClick();
      this.levelsReturnScreen = 'menu';
      this.openLevelSelect();
    });
    this.$('btn-gv-menu').addEventListener('click', () => {
      this.app.sfx.uiBack();
      this.app.goToMenu();
    });

    // Settings controls
    this.$('opt-master').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.app.storage.updateSetting('masterVolume', v);
      this.app.applyAudioSettings();
      this.$('opt-master-val').textContent = `${Math.round(v * 100)}%`;
    });
    this.$('opt-music').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.app.storage.updateSetting('musicVolume', v);
      this.app.applyAudioSettings();
      this.$('opt-music-val').textContent = `${Math.round(v * 100)}%`;
    });
    this.$('opt-sfx').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.app.storage.updateSetting('sfxVolume', v);
      this.app.applyAudioSettings();
      this.$('opt-sfx-val').textContent = `${Math.round(v * 100)}%`;
    });
    this.$('opt-mute').addEventListener('click', () => {
      this.app.unlockAudio();
      this.app.toggleMute();
      this.syncSettingsUI();
    });
    this.$('opt-motion').addEventListener('click', () => {
      const next = !this.app.storage.settings.reducedMotion;
      this.app.storage.updateSetting('reducedMotion', next);
      this.syncSettingsUI();
      this.app.sfx.uiClick();
    });
    this.$('opt-mode').addEventListener('click', () => {
      const next = !this.app.storage.settings.infiniteMode;
      this.app.storage.updateSetting('infiniteMode', next);
      this.syncSettingsUI();
      this.app.sfx.uiClick();
    });
    this.$('opt-touch').addEventListener('click', () => {
      const order = ['auto', 'on', 'off'];
      const cur = this.app.storage.settings.touchMode || 'auto';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      this.app.storage.updateSetting('touchMode', next);
      this.app.touch.setMode(next);
      this.syncSettingsUI();
      this.app.sfx.uiClick();
    });
    this.$('opt-fps').addEventListener('click', () => {
      const next = !this.app.storage.settings.showFps;
      this.app.storage.updateSetting('showFps', next);
      this.syncSettingsUI();
      this.app.sfx.uiClick();
    });
    this.$('btn-reset-save').addEventListener('click', () => {
      if (confirm('Reset all unlocked levels, best times, and relics?')) {
        this.app.storage.reset();
        this.refreshMenuStats();
        this.app.sfx.uiBack();
        this.$('settings-saved-note').textContent = 'SAVE DATA CLEARED';
        setTimeout(() => {
          this.$('settings-saved-note').textContent = 'SETTINGS AUTO-SAVED';
        }, 2000);
      }
    });

    // Keyboard navigation inside menus with ArrowUp / ArrowDown
    window.addEventListener('keydown', (e) => {
      if (this.app.state === GameState.PLAYING) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const activeScreen = document.querySelector('.screen:not(.hidden)');
        if (!activeScreen) return;
        const focusables = [...activeScreen.querySelectorAll('button:not(:disabled), input')];
        if (!focusables.length) return;
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        if (idx === -1) {
          focusables[0].focus();
        } else {
          const nextIdx =
            e.key === 'ArrowDown'
              ? (idx + 1) % focusables.length
              : (idx - 1 + focusables.length) % focusables.length;
          focusables[nextIdx].focus();
        }
      }
    });
  }

  syncSettingsUI() {
    const s = this.app.storage.settings;
    this.$('opt-master').value = Math.round(s.masterVolume * 100);
    this.$('opt-master-val').textContent = `${Math.round(s.masterVolume * 100)}%`;
    this.$('opt-music').value = Math.round(s.musicVolume * 100);
    this.$('opt-music-val').textContent = `${Math.round(s.musicVolume * 100)}%`;
    this.$('opt-sfx').value = Math.round(s.sfxVolume * 100);
    this.$('opt-sfx-val').textContent = `${Math.round(s.sfxVolume * 100)}%`;

    const setToggle = (id, on, text) => {
      const el = this.$(id);
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
      el.textContent = text;
    };

    setToggle('opt-mute', s.muted, s.muted ? 'ON (MUTED)' : 'OFF');
    setToggle('opt-motion', s.reducedMotion, s.reducedMotion ? 'ON' : 'OFF');
    setToggle('opt-mode', s.infiniteMode, s.infiniteMode ? 'ENDLESS KO' : `HEARTS (${GAME_CONFIG.DEFAULT_LIVES})`);
    setToggle('opt-touch', s.touchMode === 'on', s.touchMode.toUpperCase());
    setToggle('opt-fps', s.showFps, s.showFps ? 'ON' : 'OFF');

    this.$('hud-mute-glyph').textContent = s.muted ? '✕' : '♪';
    this.debugFps.classList.toggle('hidden', !s.showFps);
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('hidden', key !== name);
      el.classList.toggle('active', key === name);
    });
    const isHud = name === null;
    this.hud.classList.toggle('hidden', !isHud);
    this.appRoot.dataset.state = name || 'playing';

    if (name && this.screens[name]) {
      const firstBtn = this.screens[name].querySelector('button:not(:disabled)');
      if (firstBtn) setTimeout(() => firstBtn.focus(), 40);
    }
    if (name === 'menu') {
      this.refreshMenuStats();
    }
  }

  refreshMenuStats() {
    const sum = this.app.storage.getSummary();
    this.$('menu-stats').textContent = `CLEARED: ${sum.cleared}/${sum.total} · RELICS: ${sum.relics}/${sum.totalRelics}`;
    const last = this.app.storage.data.lastPlayedLevel || 1;
    this.$('btn-play-label').textContent = sum.cleared > 0 ? `CONTINUE ${last}` : 'PLAY';
  }

  openLevelSelect() {
    this.renderWorldTabs();
    this.renderLevelGrid();
    const sum = this.app.storage.getSummary();
    this.$('levels-progress').textContent = `${sum.cleared} / ${sum.total} STAGES CLEARED · ${sum.relics}/${sum.totalRelics} RELICS`;
    this.showScreen('levels');
  }

  renderWorldTabs() {
    const wrap = this.$('world-tabs');
    wrap.innerHTML = '';
    for (const w of WORLDS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-tab' + (w.id === this.selectedWorldId ? ' active' : '');
      btn.style.setProperty('--tab-accent', w.accent);
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(w.id === this.selectedWorldId));
      btn.textContent = `W${w.id}: ${w.name.split(' ')[0]}`;
      btn.addEventListener('click', () => {
        this.app.sfx.uiClick();
        this.selectedWorldId = w.id;
        this.renderWorldTabs();
        this.renderLevelGrid();
      });
      wrap.appendChild(btn);
    }
  }

  renderLevelGrid() {
    const grid = this.$('level-grid');
    const world = WORLDS.find((w) => w.id === this.selectedWorldId) || WORLDS[0];
    this.$('world-desc').textContent = `WORLD ${world.id} · ${world.name.toUpperCase()} — ${world.subtitle}`;
    this.$('world-desc').style.borderLeftColor = world.accent;
    grid.innerHTML = '';

    const stageList = this.app.levels.filter((l) => l.worldId === world.id);
    for (const lvl of stageList) {
      const unlocked = this.app.storage.isUnlocked(lvl.id);
      const rec = this.app.storage.getLevelRecord(lvl.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card' + (rec ? ' cleared' : '') + (!unlocked ? ' locked' : '');
      card.disabled = !unlocked;

      const relics = rec && Array.isArray(rec.relics) ? rec.relics : [false, false, false];
      card.innerHTML = `
        <div class="lvl-top">
          <span>${lvl.code}</span>
          <span>${unlocked ? (rec ? '★' : '►') : '🔒'}</span>
        </div>
        <div class="lvl-name">${lvl.name}</div>
        <div class="lvl-meta">
          <span>${rec ? formatTime(rec.bestTime) : unlocked ? 'NEW' : 'LOCKED'}</span>
          <span class="lvl-relics">
            ${relics.map((got) => `<i class="lvl-gem${got ? ' got' : ''}"></i>`).join('')}
          </span>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          this.app.unlockAudio();
          this.app.sfx.uiClick();
          this.app.startLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    }
  }

  updateHUD({ level, lives, deaths, relicsCollected, timer, infiniteMode }) {
    this.$('hud-level-text').textContent = level.code;
    this.$('hud-lives-wrap').classList.toggle('hidden', infiniteMode);
    if (!infiniteMode) {
      const max = GAME_CONFIG.DEFAULT_LIVES;
      this.$('hud-lives').textContent = '♥'.repeat(Math.max(0, lives)) + '·'.repeat(Math.max(0, max - lives));
    }
    this.$('hud-deaths').textContent = String(deaths);
    this.$('hud-relics-text').textContent = `${relicsCollected}/3`;
    this.$('hud-timer').textContent = formatTime(timer);
  }

  showBanner(world, level) {
    const el = this.$('level-banner');
    this.$('banner-world').textContent = `WORLD ${world.id} · ${world.name.toUpperCase()}`;
    this.$('banner-title').textContent = `${level.code} · ${level.name.toUpperCase()}`;
    this.$('banner-sub').textContent = level.hint || GAME_CONFIG.TAGLINE;
    el.style.borderColor = world.accent;
    el.classList.remove('hidden');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  showToast(text, duration = 1600) {
    const el = this.$('game-toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => el.classList.add('hidden'), duration);
  }

  showPause(level) {
    this.$('pause-stage-label').textContent = `${level.code} · ${level.name}`;
    this.showScreen('pause');
  }

  showGameOver({ level, quip, deaths, timer, hasCheckpoint }) {
    this.$('gameover-quip').textContent = quip;
    this.$('go-stage').textContent = level.code;
    this.$('go-deaths').textContent = String(deaths);
    this.$('go-time').textContent = formatTime(timer);
    this.$('btn-go-checkpoint').classList.toggle('hidden', !hasCheckpoint);
    this.showScreen('gameover');
  }

  showVictory({ level, time, bestTime, isNewBest, deaths, relicsCount, hasNext }) {
    this.$('victory-badge').textContent = isNewBest ? '★ NEW BEST TIME ★' : 'STAGE CLEAR!';
    this.$('victory-title').textContent = `${level.code} · ${level.name.toUpperCase()}`;
    this.$('victory-sub').textContent =
      relicsCount === 3 ? 'Perfect! All 3 relics found!' : hasNext ? 'Ready for the next trap?' : 'Final stage cleared!';
    this.$('vic-time').textContent = formatTime(time);
    this.$('vic-best').textContent = formatTime(bestTime);
    this.$('vic-deaths').textContent = String(deaths);
    this.$('vic-relics').textContent = `${relicsCount}/3`;
    this.$('btn-vic-next').textContent = hasNext ? '► NEXT STAGE' : '★ FINALE';
    this.showScreen('victory');
  }

  showGrandVictory(summary) {
    this.$('gv-stages').textContent = `${summary.cleared}/${summary.total}`;
    this.$('gv-relics').textContent = `${summary.relics}/${summary.totalRelics}`;
    this.$('gv-deaths').textContent = String(summary.totalDeaths);
    this.$('gv-time').textContent = formatTime(summary.totalTime);
    this.showScreen('grand_victory');
  }

  setFps(fps) {
    if (this.app.storage.settings.showFps) {
      this.debugFps.textContent = `${fps} FPS`;
    }
  }
}
