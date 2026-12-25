import { GAME_CONFIG, getWorldById } from './config.js';
import { Engine } from './core/engine.js';
import { Camera } from './core/camera.js';
import { GameState } from './core/state.js';
import { InputState } from './controls/input.js';
import { KeyboardController } from './controls/keyboard.js';
import { TouchController } from './controls/touch.js';
import { SaveStorage } from './save/storage.js';
import { AudioEngine } from './audio/audioEngine.js';
import { SoundFX } from './audio/sfx.js';
import { MusicPlayer } from './audio/music.js';
import { PixelAtlas } from './render/pixelArt.js';
import { BackgroundRenderer } from './render/backgrounds.js';
import { ParticleSystem } from './render/particles.js';
import { TransitionEffect } from './render/transitions.js';
import { GameRenderer } from './render/renderer.js';
import { Player } from './player/player.js';
import { triggerDeathEffect } from './player/deathEffects.js';
import { TrapSystem } from './traps/trapSystem.js';
import { updateAndCheckProps } from './traps/worldProps.js';
import { buildAllLevels, RAW_LEVELS } from './levels/index.js';
import { MenuDiorama } from './ui/menuCanvas.js';
import { UIManager } from './ui/uiManager.js';

class GameApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.storage = new SaveStorage(RAW_LEVELS.length);
    this.levels = buildAllLevels();

    this.audio = new AudioEngine();
    this.sfx = new SoundFX(this.audio);
    this.music = new MusicPlayer(this.audio);
    this.applyAudioSettings();

    this.atlas = new PixelAtlas();
    this.backgrounds = new BackgroundRenderer();
    this.renderer = new GameRenderer(this.canvas, this.atlas, this.backgrounds);
    this.menuDiorama = new MenuDiorama(this.atlas, this.backgrounds);
    this.particles = new ParticleSystem();
    this.transition = new TransitionEffect();
    this.camera = new Camera();
    this.player = new Player();
    this.traps = new TrapSystem();

    this.input = new InputState();
    this.keyboard = new KeyboardController(this.input, {
      isPlaying: () => this.state === GameState.PLAYING,
      onPauseKey: () => this.handleEscape(),
      onMuteKey: () => {
        this.unlockAudio();
        this.toggleMute();
      },
    });
    this.touch = new TouchController(this.input);
    this.touch.setMode(this.storage.settings.touchMode || 'auto');

    this.state = GameState.MENU;
    this.currentLevel = this.levels[0];
    this.currentWorld = getWorldById(1);
    this.activeCheckpoint = null;
    this.lives = GAME_CONFIG.DEFAULT_LIVES;
    this.deaths = 0;
    this.levelTimer = 0;
    this.globalTime = 0;
    this.respawnTimer = 0;
    this.victoryTimer = 0;
    this.lastDeathQuip = '';

    this.ui = new UIManager(this);

    this.keyboard.attach();
    this.touch.attach();
    window.addEventListener('resize', () => this._handleResize());
    this._handleResize();

    this.engine = new Engine({
      update: (dt) => this.update(dt),
      render: () => this.render(),
      onFps: (fps) => this.ui.setFps(fps),
    });

    // Expose safe read-only handle for automated testing if needed
    window.__TRAP_QUEST__ = {
      getState: () => this.state,
      getLevel: () => this.currentLevel.code,
      getLevelCount: () => this.levels.length,
      getPlayerPos: () => ({ x: this.player.x, y: this.player.y, alive: this.player.alive }),
      getSummary: () => this.storage.getSummary(),
    };

    this.engine.start();
  }

  _handleResize() {
    this.renderer.resize();
    this.camera.setViewport(this.renderer.viewW, this.renderer.viewH);
    this.touch.setVisible(this.state === GameState.PLAYING);
  }

  unlockAudio() {
    const ok = this.audio.unlock();
    if (ok) {
      this.applyAudioSettings();
      const theme = this.state === GameState.MENU ? 'menu' : this.currentWorld.key;
      this.music.start(theme);
    }
  }

  applyAudioSettings() {
    const s = this.storage.settings;
    this.audio.setSettings({
      masterVolume: s.masterVolume,
      musicVolume: s.musicVolume,
      sfxVolume: s.sfxVolume,
      muted: s.muted,
    });
  }

  toggleMute() {
    const next = !this.storage.settings.muted;
    this.storage.updateSetting('muted', next);
    this.applyAudioSettings();
    this.ui.syncSettingsUI();
  }

  startLevel(levelId) {
    const idx = Math.max(0, Math.min(this.levels.length - 1, levelId - 1));
    const template = RAW_LEVELS[idx];
    this.levels = buildAllLevels(); // fresh state for checkpoints/relics
    this.currentLevel = this.levels.find((l) => l.id === template.id) || this.levels[0];
    this.currentWorld = getWorldById(this.currentLevel.worldId);
    this.storage.recordLevelPlayed(this.currentLevel.id);

    this.activeCheckpoint = null;
    this.lives = GAME_CONFIG.DEFAULT_LIVES;
    this.deaths = 0;
    this.levelTimer = 0;
    this.respawnTimer = 0;
    this.victoryTimer = 0;
    this.particles.clear();
    this.input.clearAll();

    this.traps.load(this.currentLevel.traps);
    this.player.reset(this.currentLevel.spawn.x, this.currentLevel.spawn.y);
    this.camera.setViewport(this.renderer.viewW, this.renderer.viewH);
    this.camera.setWorldBounds(this.currentLevel.worldW, this.currentLevel.worldH);
    this.camera.snapTo(this.player.cx, this.player.cy);

    this.state = GameState.PLAYING;
    this.ui.showScreen(null);
    this.touch.setVisible(true);
    this.ui.showBanner(this.currentWorld, this.currentLevel);
    this._syncHUD();

    if (this.audio.unlocked) {
      this.music.setTheme(this.currentWorld.key);
    }

    if (!this.storage.settings.reducedMotion) {
      this.transition.startIn('#070b18', 0.34);
    }
  }

  restartLevel() {
    this.startLevel(this.currentLevel.id);
  }

  retryFromCheckpoint() {
    if (!this.activeCheckpoint) {
      this.restartLevel();
      return;
    }
    this.lives = GAME_CONFIG.DEFAULT_LIVES;
    this.respawnTimer = 0;
    this.state = GameState.PLAYING;
    this.ui.showScreen(null);
    this.touch.setVisible(true);
    this._respawnAtCheckpoint();
  }

  nextLevel() {
    const nextId = this.currentLevel.id + 1;
    if (nextId <= this.levels.length) {
      this.startLevel(nextId);
    } else {
      this.state = GameState.GRAND_VICTORY;
      this.touch.setVisible(false);
      this.ui.showGrandVictory(this.storage.getSummary());
    }
  }

  goToMenu() {
    this.state = GameState.MENU;
    this.input.clearAll();
    this.touch.setVisible(false);
    this.ui.showScreen('menu');
    if (this.audio.unlocked) this.music.setTheme('menu');
  }

  handleEscape() {
    if (this.state === GameState.PLAYING) {
      this.pauseGame();
    } else if (this.state === GameState.PAUSED) {
      this.resumeGame();
    } else if (this.state === GameState.MENU) {
      const openModal = document.querySelector('.modal-screen:not(.hidden)');
      if (openModal) {
        this.sfx.uiBack();
        this.ui.showScreen('menu');
      }
    }
  }

  togglePause() {
    if (this.state === GameState.PLAYING) this.pauseGame();
    else if (this.state === GameState.PAUSED) this.resumeGame();
  }

  pauseGame() {
    this.state = GameState.PAUSED;
    this.input.clearAll();
    this.touch.setVisible(false);
    this.sfx.pause();
    this.ui.showPause(this.currentLevel);
  }

  resumeGame() {
    this.state = GameState.PLAYING;
    this.ui.showScreen(null);
    this.touch.setVisible(true);
  }

  _respawnAtCheckpoint() {
    const pos = this.activeCheckpoint
      ? { x: this.activeCheckpoint.x + 3, y: this.activeCheckpoint.y + 10 }
      : this.currentLevel.spawn;
    this.traps.resetAll();
    this.player.reset(pos.x, pos.y);
    this.player.invuln = 0.5;
    this.camera.snapTo(this.player.cx, this.player.cy);
    this.particles.burst(this.player.cx, this.player.cy, 12, '#8dff57', {
      speed: 55,
      life: 0.35,
      gravity: 40,
    });
    this._syncHUD();
  }

  _killPlayer(type = 'spike') {
    if (!this.player.kill(type)) return;
    this.deaths += 1;
    this.storage.addDeath();
    if (!this.storage.settings.infiniteMode) {
      this.lives = Math.max(0, this.lives - 1);
    }

    this.sfx.death(type);
    const { quip } = triggerDeathEffect(
      type,
      this.player.cx,
      this.player.cy,
      this.particles,
      this.storage.settings.reducedMotion
    );
    this.lastDeathQuip = quip;
    this.camera.shake(type === 'crusher' ? 7 : 5, 0.28, this.storage.settings.reducedMotion);
    this.respawnTimer = GAME_CONFIG.DEATH_RESPAWN_DELAY;
    this._syncHUD();
  }

  _triggerGoal() {
    if (this.player.reachedGoal) return;
    this.player.reachedGoal = true;
    this.victoryTimer = GAME_CONFIG.VICTORY_FREEZE;
    this.sfx.victory();
    this.particles.burst(this.player.cx, this.player.cy, 28, '#8dff57', {
      speed: 120,
      life: 0.7,
      gravity: 160,
    });
    this.particles.burst(this.player.cx, this.player.cy, 18, '#ffd447', {
      speed: 100,
      life: 0.65,
      gravity: 130,
    });
  }

  _syncHUD() {
    this.ui.updateHUD({
      level: this.currentLevel,
      lives: this.lives,
      deaths: this.deaths,
      relicsCollected: this.currentLevel.relics.filter((r) => r.collected).length,
      timer: this.levelTimer,
      infiniteMode: this.storage.settings.infiniteMode,
    });
  }

  update(dt) {
    this.globalTime += dt;
    this.backgrounds.update(dt);
    this.transition.update(dt);

    if (this.state === GameState.MENU) {
      this.menuDiorama.update(dt);
      return;
    }

    if (this.state !== GameState.PLAYING) {
      return;
    }

    this.input.beginStep();
    if (this.input.consumeAction('restart')) {
      this.restartLevel();
      return;
    }

    // Handle victory pause before overlay
    if (this.player.reachedGoal) {
      this.player.update(dt, this.input, [], [], {});
      this.particles.update(dt);
      this.victoryTimer -= dt;
      if (this.victoryTimer <= 0) {
        const flags = this.currentLevel.relics.map((r) => r.collected);
        const { isNewBest, record } = this.storage.recordCompletion(
          this.currentLevel.id,
          this.levelTimer,
          this.deaths,
          flags
        );
        this.state = GameState.VICTORY;
        this.touch.setVisible(false);
        this.ui.showVictory({
          level: this.currentLevel,
          time: this.levelTimer,
          bestTime: record.bestTime,
          isNewBest,
          deaths: this.deaths,
          relicsCount: flags.filter(Boolean).length,
          hasNext: this.currentLevel.id < this.levels.length,
        });
      }
      return;
    }

    this.levelTimer += dt;

    // Combined static + dynamic solids
    const dynSolids = this.traps.getDynamicSolids();
    const allSolids = this.currentLevel.solids.concat(dynSolids);

    // Update traps
    this.traps.update(dt, this.player, {
      onPlayerHit: (type) => this._killPlayer(type),
      onSpikePop: (x, y) => {
        this.sfx.spikePop();
        this.particles.burst(x, y, 5, '#ff4f6d', { speed: 45, life: 0.22, gravity: 150 });
      },
      onTrapTrigger: () => this.sfx.trapTrigger(),
      onCrumble: (x, y, w) => {
        this.sfx.crumble();
        this.particles.burst(x, y, Math.min(14, Math.floor(w / 2)), '#c58b4e', {
          speed: 65,
          life: 0.42,
          gravity: 260,
        });
      },
      onSlam: (x, y) => {
        this.sfx.slam();
        this.camera.shake(4.5, 0.2, this.storage.settings.reducedMotion);
        this.particles.dustLand(x, y, '#cbd5e1');
      },
      onBounce: (x, y) => {
        this.sfx.bounce();
        this.particles.burst(x, y, 10, '#8dff57', { speed: 75, life: 0.3, gravity: 60 });
      },
    });

    // Update player
    this.player.update(dt, this.input, allSolids, this.currentLevel.oneWays, {
      onJump: (x, y) => {
        this.sfx.jump();
        this.particles.dustJump(x, y, this.currentWorld.particle);
      },
      onLand: (x, y) => {
        this.sfx.land();
        this.particles.dustLand(x, y, '#d5ebd9');
      },
    });

    // Fall into abyss check
    if (this.player.alive && this.player.y > this.currentLevel.worldH + 28) {
      this._killPlayer('pit');
    }

    // Checkpoints, relics, signs, fake goals & real portal
    updateAndCheckProps(this.currentLevel, this.player, dt, this.globalTime, {
      onCheckpoint: (cp) => {
        this.activeCheckpoint = cp;
        this.sfx.checkpoint();
        this.particles.burst(cp.x + 8, cp.y + 8, 16, '#8dff57', { speed: 75, life: 0.45, gravity: 90 });
        this.ui.showToast('CHECKPOINT SAVED!', 1200);
      },
      onRelic: (rel) => {
        this.sfx.relic();
        this.particles.burst(rel.x, rel.y, 14, '#8dff57', { speed: 80, life: 0.45, gravity: 60 });
        this.particles.floatingText(rel.x, rel.y - 6, '+RELIC', '#8dff57', 0.8);
        this._syncHUD();
      },
      onFakeGoal: (fg) => {
        this.sfx.portalSneak();
        this.particles.burst(fg.x + 8, fg.y + 12, 18, '#ff4f6d', { speed: 95, life: 0.45, gravity: 180 });
        this.particles.floatingText(fg.x + 8, fg.y, 'DECOY!', '#ff4f6d', 1.0);
        this.ui.showToast('HA! THAT PORTAL WAS A DECOY!', 1500);
      },
      onPortalSneak: (g) => {
        this.sfx.portalSneak();
        this.particles.burst(g.x + 8, g.y + 12, 14, '#ffd447', { speed: 80, life: 0.4, gravity: 80 });
        this.particles.floatingText(g.x + 8, g.y - 6, 'NOPE!', '#ffd447', 0.9);
      },
      onGoal: () => this._triggerGoal(),
    });

    // Death respawn timer / Game Over transition
    if (!this.player.alive) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        if (!this.storage.settings.infiniteMode && this.lives <= 0) {
          this.state = GameState.GAMEOVER;
          this.touch.setVisible(false);
          this.ui.showGameOver({
            level: this.currentLevel,
            quip: this.lastDeathQuip,
            deaths: this.deaths,
            timer: this.levelTimer,
            hasCheckpoint: Boolean(this.activeCheckpoint),
          });
          return;
        }
        this._respawnAtCheckpoint();
      }
    }

    this.particles.update(dt);
    this.camera.update(
      dt,
      this.player.cx,
      this.player.cy,
      this.player.facing,
      this.storage.settings.reducedMotion
    );
    this._syncHUD();
  }

  render() {
    if (this.state === GameState.MENU) {
      const ctx = this.renderer.ctx;
      ctx.save();
      ctx.setTransform(this.renderer.renderScale, 0, 0, this.renderer.renderScale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      this.menuDiorama.render(
        ctx,
        this.renderer.viewW,
        this.renderer.viewH,
        this.storage.settings.reducedMotion
      );
      this.renderer.renderVignette(ctx);
      ctx.restore();
      return;
    }

    this.renderer.renderGame({
      level: this.currentLevel,
      world: this.currentWorld,
      player: this.player,
      traps: this.traps,
      particles: this.particles,
      camera: this.camera,
      transition: this.transition,
      time: this.globalTime,
      reducedMotion: this.storage.settings.reducedMotion,
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GameApp();
});
