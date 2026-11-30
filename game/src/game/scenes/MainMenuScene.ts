import Phaser from 'phaser';
import { RetroAudio } from '../audio/RetroAudio';
import { SaveManager } from '../save/SaveManager';
import { TouchControlsMode } from '../types/GameTypes';

export class MainMenuScene extends Phaser.Scene {
  private bgSky!: Phaser.GameObjects.TileSprite;
  private bgMtn!: Phaser.GameObjects.TileSprite;
  private bgHills!: Phaser.GameObjects.TileSprite;
  private groundStrip!: Phaser.GameObjects.TileSprite;
  private previewSonic!: Phaser.GameObjects.Sprite;
  private uiContainer!: Phaser.GameObjects.Container;
  private touchBtnText!: Phaser.GameObjects.Text;
  private soundBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.bgSky = this.add.tileSprite(0, 0, w, h, 'bg_sky').setOrigin(0, 0);
    this.bgMtn = this.add.tileSprite(0, h - 250, w, 180, 'bg_mountains').setOrigin(0, 0);
    this.bgHills = this.add.tileSprite(0, h - 180, w, 140, 'bg_hills').setOrigin(0, 0);
    this.groundStrip = this.add.tileSprite(0, h - 64, w, 32, 'gh_tiles', 0).setOrigin(0, 0).setScale(1, 2);

    this.previewSonic = this.add.sprite(w * 0.18, h - 86, 'player_sonic', 0).setScale(2);
    this.previewSonic.play('sonic_run');

    this.uiContainer = this.add.container(0, 0);
    this.buildUi(w, h);

    this.scale.on('resize', this.handleResize, this);

    this.input.once('pointerdown', () => {
      RetroAudio.unlock();
      RetroAudio.startBgm('menu');
    });

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());
  }

  private buildUi(w: number, h: number): void {
    this.uiContainer.removeAll(true);

    const cx = w / 2;
    const compact = w < 520 || h < 420;
    const save = SaveManager.load();

    // Emblem Ring behind title
    const ring = this.add.sprite(cx, compact ? 74 : 96, 'ring', 0).setScale(compact ? 3.2 : 4.2);
    ring.play('ring_spin');
    this.uiContainer.add(ring);

    const title = this.add
      .text(cx, compact ? 74 : 96, 'SONIC SPRINT', {
        fontFamily: 'Courier New, monospace',
        fontSize: compact ? '30px' : '44px',
        fontStyle: 'bold',
        color: '#FACC15',
        stroke: '#0A1A4F',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(cx, compact ? 108 : 138, '16-BIT EMERALD EDITION', {
        fontFamily: 'Courier New, monospace',
        fontSize: compact ? '13px' : '16px',
        fontStyle: 'bold',
        color: '#E0F2FE',
        stroke: '#0A1A4F',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.uiContainer.add([title, subtitle]);

    // Stats Card
    const cardW = Math.min(w - 32, 360);
    const cardY = compact ? 156 : 196;
    const statsBg = this.add
      .rectangle(cx, cardY, cardW, 64, 0x091334, 0.85)
      .setStrokeStyle(2, 0x38bdf8, 0.9);
    const bestTimeStr =
      save.bestTimeMs !== null
        ? `${Math.floor(save.bestTimeMs / 60000)}:${String(Math.floor((save.bestTimeMs % 60000) / 1000)).padStart(2, '0')}`
        : '--:--';
    const statsText = this.add
      .text(
        cx,
        cardY,
        `BEST SCORE: ${String(save.bestScore).padStart(6, '0')}   TIME: ${bestTimeStr}\nMAX RINGS: ${save.maxRings}   ACT 1: ${save.act1Cleared ? 'CLEARED!' : 'OPEN'}`,
        {
          fontFamily: 'Courier New, monospace',
          fontSize: compact ? '12px' : '13px',
          fontStyle: 'bold',
          color: '#F8FAFC',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);
    this.uiContainer.add([statsBg, statsText]);

    // Start Act 1 Primary Button
    const startY = compact ? 226 : 274;
    const btnW = Math.min(w - 36, 300);
    const startBtn = this.add
      .rectangle(cx, startY, btnW, 52, 0x1e6bff)
      .setStrokeStyle(3, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    const startLbl = this.add
      .text(cx, startY, 'PLAY EMERALD HILL ACT 1', {
        fontFamily: 'Courier New, monospace',
        fontSize: compact ? '15px' : '17px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    startBtn.on('pointerdown', () => this.startGame());
    this.uiContainer.add([startBtn, startLbl]);

    // Secondary row: Touch Controls & Sound
    const rowY = startY + 64;
    const halfW = Math.min((btnW - 12) / 2, 144);

    const touchBtn = this.add
      .rectangle(cx - halfW / 2 - 6, rowY, halfW, 48, 0x0f172a, 0.9)
      .setStrokeStyle(2, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.touchBtnText = this.add
      .text(cx - halfW / 2 - 6, rowY, `TOUCH: ${save.touchControlsMode.toUpperCase()}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E2E8F0',
      })
      .setOrigin(0.5);
    touchBtn.on('pointerdown', () => {
      RetroAudio.unlock();
      RetroAudio.playMenuSelect();
      const order: TouchControlsMode[] = ['auto', 'always', 'off'];
      const curr = SaveManager.load().touchControlsMode;
      const next = order[(order.indexOf(curr) + 1) % order.length];
      SaveManager.setTouchControlsMode(next);
      this.touchBtnText.setText(`TOUCH: ${next.toUpperCase()}`);
    });

    const soundBtn = this.add
      .rectangle(cx + halfW / 2 + 6, rowY, halfW, 48, 0x0f172a, 0.9)
      .setStrokeStyle(2, 0x64748b)
      .setInteractive({ useHandCursor: true });
    this.soundBtnText = this.add
      .text(cx + halfW / 2 + 6, rowY, `SOUND: ${RetroAudio.isMuted() ? 'OFF' : 'ON'}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E2E8F0',
      })
      .setOrigin(0.5);
    soundBtn.on('pointerdown', () => {
      RetroAudio.unlock();
      const muted = RetroAudio.toggleMute();
      if (!muted) {
        RetroAudio.playMenuSelect();
        RetroAudio.startBgm('menu');
      }
      this.soundBtnText.setText(`SOUND: ${muted ? 'OFF' : 'ON'}`);
    });

    const hint = this.add
      .text(cx, rowY + 42, 'ARROWS/WASD + SPACE  |  DOWN+JUMP = SPIN DASH', {
        fontFamily: 'Courier New, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#FDE047',
        stroke: '#091334',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.uiContainer.add([touchBtn, this.touchBtnText, soundBtn, this.soundBtnText, hint]);
  }

  private startGame(): void {
    RetroAudio.unlock();
    RetroAudio.playMenuSelect();
    this.scale.off('resize', this.handleResize, this);
    this.scene.start('GameScene', { lives: 3, score: 0 });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = gameSize.width;
    const h = gameSize.height;
    this.bgSky.setSize(w, h);
    this.bgMtn.setSize(w, 180).setPosition(0, h - 250);
    this.bgHills.setSize(w, 140).setPosition(0, h - 180);
    this.groundStrip.setSize(w, 32).setPosition(0, h - 64);
    this.previewSonic.setPosition(w * 0.18, h - 86);
    this.buildUi(w, h);
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.bgSky.tilePositionX += 14 * dt;
    this.bgMtn.tilePositionX += 32 * dt;
    this.bgHills.tilePositionX += 68 * dt;
    this.groundStrip.tilePositionX += 180 * dt;
  }
}
