import Phaser from 'phaser';
import { RetroAudio } from '../audio/RetroAudio';
import { SonicCamera } from '../camera/SonicCamera';
import { Player } from '../entities/Player';
import {
  CheckpointEntity,
  EnemyEntity,
  MonitorEntity,
  MovingPlatformEntity,
  ProjectileRuntime,
  RingEntity,
  SignpostEntity,
  SpikeEntity,
  SpringEntity,
} from '../entities/WorldObjects';
import { CollisionWorld } from '../level/CollisionWorld';
import { createEmeraldHillAct1 } from '../level/GreenHillLevel';
import { SaveManager } from '../save/SaveManager';
import { HudSnapshot, LevelData } from '../types/GameTypes';
import { InputController } from '../ui/InputController';
import { HudScene } from './HudScene';

interface GameInitData {
  lives?: number;
  score?: number;
}

export class GameScene extends Phaser.Scene {
  private level!: LevelData;
  private world!: CollisionWorld;
  private player!: Player;
  private sonicCam!: SonicCamera;
  readonly inputCtrl = new InputController();

  private bgSky!: Phaser.GameObjects.TileSprite;
  private bgMtn!: Phaser.GameObjects.TileSprite;
  private bgHills!: Phaser.GameObjects.TileSprite;

  private rings: RingEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileRuntime[] = [];
  private springs: SpringEntity[] = [];
  private spikes: SpikeEntity[] = [];
  private monitors: MonitorEntity[] = [];
  private checkpoints: CheckpointEntity[] = [];
  private movingPlatforms: MovingPlatformEntity[] = [];
  private signpost!: SignpostEntity;

  private score = 0;
  private ringCount = 0;
  private lives = 3;
  private nextExtraLifeRings = 100;
  private elapsedMs = 0;
  private actCleared = false;
  private respawning = false;

  private respawnX = 0;
  private respawnY = 0;
  private physicsAccum = 0;
  private hudEmitAccum = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: GameInitData): void {
    this.lives = data.lives ?? 3;
    this.score = data.score ?? 0;
    this.ringCount = 0;
    this.nextExtraLifeRings = 100;
    this.elapsedMs = 0;
    this.actCleared = false;
    this.respawning = false;
    this.physicsAccum = 0;
    this.hudEmitAccum = 0;
  }

  create(): void {
    this.level = createEmeraldHillAct1();
    this.world = new CollisionWorld(this.level);
    this.respawnX = this.level.spawnX;
    this.respawnY = this.level.spawnY;

    this.rings = [];
    this.enemies = [];
    this.projectiles = [];
    this.springs = [];
    this.spikes = [];
    this.monitors = [];
    this.checkpoints = [];
    this.movingPlatforms = [];

    this.createParallax();
    this.buildTerrain();
    this.spawnEntities();

    this.player = new Player(this, this.world, this.respawnX, this.respawnY, {
      onScatterRings: (x, y, count) => this.scatterRings(x, y, count),
      onDied: () => this.handlePlayerDied(),
      onDust: (x, y, kind) => this.spawnParticle(x, y, kind),
    });

    this.sonicCam = new SonicCamera(
      this.cameras.main,
      this.world.worldWidth,
      this.world.worldHeight,
      this.respawnX,
      this.respawnY
    );
    this.updateCameraZoom();
    this.sonicCam.snapTo(this.respawnX, this.respawnY);

    this.inputCtrl.attachKeyboard(this);
    this.input.once('pointerdown', () => RetroAudio.unlock());
    RetroAudio.startBgm('emerald_hill');

    // Expose Android hardware back / pause hook
    (window as unknown as { __SONIC_PAUSE_HANDLER__?: () => boolean }).__SONIC_PAUSE_HANDLER__ = () => {
      if (this.scene.isPaused('GameScene')) return false;
      this.openPauseMenu();
      return true;
    };

    // Launch parallel HUD + Touch Controls scene
    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    this.scene.launch('HudScene', {
      inputCtrl: this.inputCtrl,
      onPause: () => this.openPauseMenu(),
    });

    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.scene.isActive('HudScene')) {
        this.scene.stop('HudScene');
      }
    });

    this.emitHudSnapshot();
    this.showZoneTitleCard();
  }

  private createParallax(): void {
    this.bgSky = this.add
      .tileSprite(0, 0, 1200, 800, 'bg_sky')
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(-30);
    this.bgMtn = this.add
      .tileSprite(0, 0, 1200, 180, 'bg_mountains')
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(-20);
    this.bgHills = this.add
      .tileSprite(0, 0, 1200, 140, 'bg_hills')
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(-10);
  }

  private buildTerrain(): void {
    const ts = this.level.tileSize;

    // Loops behind foreground tiles
    for (const loop of this.level.loops) {
      this.add.image(loop.centerX, loop.centerY, 'gh_loop_arch').setDepth(2);
    }

    // Scenery props
    for (const sc of this.level.scenery) {
      if (sc.kind === 'palm') {
        this.add.image(sc.x, sc.y - 64, 'scenery_palm').setDepth(3);
      } else if (sc.kind === 'totem') {
        this.add.image(sc.x, sc.y - 48, 'scenery_totem').setDepth(3);
      } else if (sc.kind === 'flower') {
        const fl = this.add.sprite(sc.x, sc.y - 20, 'scenery_flower', 0).setDepth(3);
        fl.play('flower_sway');
      }
    }

    // Static tiles
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.level.tiles[r][c];
        if (!cell) continue;
        this.add
          .image(c * ts + ts / 2, r * ts + ts / 2, 'gh_tiles', cell.frame)
          .setDepth(cell.shape === 'platform' ? 8 : 5);
      }
    }
  }

  private spawnEntities(): void {
    for (const mp of this.level.movingPlatforms) {
      this.movingPlatforms.push(
        new MovingPlatformEntity(this, mp.x, mp.y, mp.widthTiles, mp.moveX, mp.moveY, mp.speed, mp.phase ?? 0)
      );
    }
    this.world.setMovingPlatforms(this.movingPlatforms);

    for (const r of this.level.rings) {
      this.rings.push(new RingEntity(this, r.x, r.y));
    }
    for (const sp of this.level.springs) {
      this.springs.push(new SpringEntity(this, sp.x, sp.y, sp.kind));
    }
    for (const sk of this.level.spikes) {
      this.spikes.push(new SpikeEntity(this, sk.x, sk.y, sk.count));
    }
    for (const m of this.level.monitors) {
      this.monitors.push(new MonitorEntity(this, m.x, m.y, m.kind));
    }
    for (const cp of this.level.checkpoints) {
      this.checkpoints.push(new CheckpointEntity(this, cp.id, cp.x, cp.y));
    }
    for (const e of this.level.enemies) {
      this.enemies.push(new EnemyEntity(this, e.x, e.y, e.kind, e.patrolWidth));
    }

    this.signpost = new SignpostEntity(this, this.level.signpostX, this.level.signpostY);
  }

  private showZoneTitleCard(): void {
    const hud = this.scene.get('HudScene') as HudScene | undefined;
    if (hud && typeof hud.showZoneIntro === 'function') {
      hud.showZoneIntro(this.level.name, this.level.act);
    }
  }

  private updateCameraZoom(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w;
    const zoom = isPortrait
      ? Phaser.Math.Clamp(w / 320, 1.05, 1.8)
      : Phaser.Math.Clamp(h / 260, 1.15, 2.2);
    this.cameras.main.setZoom(zoom);
  }

  private handleResize(): void {
    this.updateCameraZoom();
  }

  update(_time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50) / 1000;
    this.physicsAccum += clampedDelta;

    const FIXED_DT = 1 / 60;
    while (this.physicsAccum >= FIXED_DT) {
      this.fixedUpdate(FIXED_DT);
      this.physicsAccum -= FIXED_DT;
    }

    this.updateParallax();

    this.hudEmitAccum += clampedDelta;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private fixedUpdate(dt: number): void {
    const input = this.inputCtrl.poll();

    if (input.pauseJustPressed && !this.actCleared && !this.respawning) {
      this.openPauseMenu();
      return;
    }

    if (!this.actCleared && !this.player.isDead) {
      this.elapsedMs += dt * 1000;
    }

    // Update moving platforms before player
    for (const mp of this.movingPlatforms) {
      mp.update(dt);
    }

    // Update player physics
    this.player.update(dt, input, this.level.deathY);

    // Smooth camera follow
    if (!this.player.isDead) {
      this.sonicCam.update(dt, this.player);
    }

    // Update scattered & static rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      const alive = ring.update(dt, this.world);
      if (!alive) {
        this.rings.splice(i, 1);
        continue;
      }
      if (
        !this.player.isDead &&
        ring.canCollect &&
        Math.abs(this.player.x - ring.x) < 22 &&
        Math.abs(this.player.y - ring.y) < 24
      ) {
        ring.collect();
        this.rings.splice(i, 1);
        this.addRings(1);
        this.score += 10;
        this.spawnParticle(ring.x, ring.y, 'spark');
        RetroAudio.playRing();
      }
    }

    // Springs
    for (const sp of this.springs) {
      sp.update(dt);
      if (
        !this.player.isDead &&
        Math.abs(this.player.x - sp.x) < 22 &&
        Math.abs(this.player.y + this.player.halfHeight - sp.y) < 24 &&
        this.player.vy >= -40
      ) {
        const launch = sp.trigger();
        this.player.bounceFromSpring(launch.vx, launch.vy);
      }
    }

    // Spikes
    for (const sk of this.spikes) {
      if (
        !this.player.isDead &&
        this.player.x + this.player.halfWidth > sk.x + 2 &&
        this.player.x - this.player.halfWidth < sk.x + sk.width - 2 &&
        this.player.y + this.player.halfHeight > sk.y - sk.height &&
        this.player.y - this.player.halfHeight < sk.y
      ) {
        this.applyPlayerDamage(sk.x + sk.width / 2);
      }
    }

    // Item Monitors
    for (const mon of this.monitors) {
      if (mon.broken || this.player.isDead) continue;
      const dx = Math.abs(this.player.x - mon.x);
      const dy = Math.abs(this.player.y - mon.y);
      if (dx < 24 && dy < 26) {
        if (this.player.isAttacking || this.player.vy > 0) {
          const reward = mon.breakOpen();
          RetroAudio.playMonitorBreak();
          this.spawnParticle(mon.x, mon.y, 'dust');
          if (this.player.vy > 0) this.player.bounceOffEnemy();
          this.score += 50;

          if (reward === 'rings10') {
            this.addRings(10);
            RetroAudio.playRing();
          } else if (reward === 'shield') {
            this.player.grantShield();
          } else if (reward === 'speed') {
            this.player.grantSpeedShoes();
          } else if (reward === 'life') {
            this.lives += 1;
            RetroAudio.playExtraLife();
          }
        }
      }
    }

    // Enemies & projectiles
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.alive) {
        this.enemies.splice(i, 1);
        continue;
      }
      enemy.update(dt, this.player.x, this.player.y, (px, py, vx, vy) => {
        const img = this.add.image(px, py, 'projectile').setDepth(16);
        this.projectiles.push({ sprite: img, x: px, y: py, vx, vy, life: 3.5 });
      });

      if (
        !this.player.isDead &&
        Math.abs(this.player.x - enemy.x) < 26 &&
        Math.abs(this.player.y - enemy.y) < 26
      ) {
        if (this.player.isAttacking) {
          this.spawnParticle(enemy.x, enemy.y, 'dust');
          this.spawnParticle(enemy.x, enemy.y, 'spark');
          enemy.destroy();
          this.enemies.splice(i, 1);
          this.score += 100;
          this.player.bounceOffEnemy();
          RetroAudio.playPop();
        } else {
          this.applyPlayerDamage(enemy.x);
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sprite.setPosition(Math.round(p.x), Math.round(p.y));

      if (p.life <= 0) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      if (
        !this.player.isDead &&
        Math.abs(this.player.x - p.x) < 16 &&
        Math.abs(this.player.y - p.y) < 18
      ) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
        this.applyPlayerDamage(p.x);
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (!cp.activated && !this.player.isDead && Math.abs(this.player.x - cp.x) < 24 && Math.abs(this.player.y - (cp.y - 20)) < 36) {
        cp.activate();
        this.respawnX = cp.x;
        this.respawnY = cp.y - 24;
        RetroAudio.playCheckpoint();
      }
    }

    // Signpost Goal
    this.signpost.update(dt);
    if (!this.actCleared && !this.player.isDead && this.player.x >= this.signpost.x) {
      this.actCleared = true;
      this.signpost.trigger();
      this.player.enterVictory();
      RetroAudio.playActClear();

      const timeBonus = Math.max(500, Math.round(5000 - this.elapsedMs / 40));
      const ringBonus = this.ringCount * 100;
      const totalScore = this.score + timeBonus + ringBonus;
      SaveManager.recordRun(totalScore, this.ringCount, this.elapsedMs);

      this.time.delayedCall(1500, () => {
        this.scene.pause('GameScene');
        this.scene.launch('ActClearScene', {
          zoneName: this.level.name,
          act: this.level.act,
          baseScore: this.score,
          ringBonus,
          timeBonus,
          totalScore,
          elapsedMs: this.elapsedMs,
        });
      });
    }
  }

  private applyPlayerDamage(sourceX: number): void {
    const res = this.player.takeDamage(sourceX, this.ringCount);
    if (res.lostRings > 0) {
      this.ringCount = 0;
    }
  }

  private addRings(amount: number): void {
    this.ringCount += amount;
    if (this.ringCount >= this.nextExtraLifeRings) {
      this.nextExtraLifeRings += 100;
      this.lives += 1;
      RetroAudio.playExtraLife();
    }
  }

  private scatterRings(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 0.15) + (i / Math.max(1, count - 1)) * (Math.PI * 0.7);
      const speed = 130 + (i % 4) * 45;
      const dir = i % 2 === 0 ? 1 : -1;
      const vx = Math.cos(angle) * speed * dir;
      const vy = -Math.sin(angle) * speed - 80;
      this.rings.push(new RingEntity(this, x, y, true, vx, vy));
    }
  }

  private spawnParticle(x: number, y: number, kind: 'dust' | 'spark'): void {
    const key = kind === 'dust' ? 'fx_dust' : 'fx_spark';
    const fx = this.add.image(x, y, key).setDepth(25);
    this.tweens.add({
      targets: fx,
      alpha: 0,
      scale: 1.5,
      y: y - 14,
      duration: 240,
      onComplete: () => fx.destroy(),
    });
  }

  private handlePlayerDied(): void {
    if (this.respawning) return;
    this.respawning = true;
    this.lives -= 1;

    if (this.lives <= 0) {
      RetroAudio.stopBgm();
      SaveManager.recordRun(this.score, this.ringCount, null);
      this.scene.pause('GameScene');
      this.scene.launch('GameOverScene', { score: this.score });
      return;
    }

    this.time.delayedCall(600, () => {
      this.ringCount = 0;
      this.player.resetAt(this.respawnX, this.respawnY);
      this.sonicCam.snapTo(this.respawnX, this.respawnY);
      this.respawning = false;
    });
  }

  private openPauseMenu(): void {
    if (this.scene.isPaused('GameScene') || this.actCleared) return;
    RetroAudio.playMenuSelect();
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene');
  }

  private updateParallax(): void {
    const cam = this.cameras.main;
    const zoom = cam.zoom || 1;
    const vw = this.scale.width / zoom + 64;
    const vh = this.scale.height / zoom + 64;

    this.bgSky
      .setPosition(this.scale.width / 2, this.scale.height / 2)
      .setSize(vw, vh)
      .setTilePosition(cam.scrollX * 0.08, 0);

    this.bgMtn
      .setPosition(this.scale.width / 2, this.scale.height / 2 + vh * 0.36)
      .setSize(vw, 180)
      .setTilePosition(cam.scrollX * 0.22, 0);

    this.bgHills
      .setPosition(this.scale.width / 2, this.scale.height / 2 + vh * 0.5)
      .setSize(vw, 140)
      .setTilePosition(cam.scrollX * 0.44, 0);
  }

  private emitHudSnapshot(): void {
    const snap: HudSnapshot = {
      score: this.score,
      rings: this.ringCount,
      lives: this.lives,
      elapsedMs: this.elapsedMs,
      hasShield: this.player.hasShield,
      speedTimerMs: this.player.speedShoesTimer * 1000,
      zoneName: this.level.name,
      actNumber: this.level.act,
    };
    this.game.events.emit('hud:update', snap);
  }
}
