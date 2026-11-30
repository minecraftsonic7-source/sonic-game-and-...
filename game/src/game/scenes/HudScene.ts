import Phaser from 'phaser';
import { RetroAudio } from '../audio/RetroAudio';
import { SaveManager } from '../save/SaveManager';
import { HudSnapshot } from '../types/GameTypes';
import { InputController } from '../ui/InputController';

interface HudInitData {
  inputCtrl: InputController;
  onPause: () => void;
}

export class HudScene extends Phaser.Scene {
  private inputCtrl!: InputController;
  private onPause!: () => void;

  private scoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private ringsLabel!: Phaser.GameObjects.Text;
  private ringsValue!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private powerupText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;

  private touchContainer!: Phaser.GameObjects.Container;
  private dpadCenter = { x: 90, y: 300 };
  private jumpCenter = { x: 300, y: 300 };
  private dpadVisuals!: {
    left: Phaser.GameObjects.Triangle;
    right: Phaser.GameObjects.Triangle;
    up: Phaser.GameObjects.Triangle;
    down: Phaser.GameObjects.Triangle;
    jumpBg: Phaser.GameObjects.Arc;
  };

  private latestSnap: HudSnapshot = {
    score: 0,
    rings: 0,
    lives: 3,
    elapsedMs: 0,
    hasShield: false,
    speedTimerMs: 0,
    zoneName: 'EMERALD HILL ZONE',
    actNumber: 1,
  };

  constructor() {
    super({ key: 'HudScene' });
  }

  init(data: HudInitData): void {
    this.inputCtrl = data.inputCtrl;
    this.onPause = data.onPause;
  }

  create(): void {
    if (this.input.manager.pointersTotal < 4) {
      this.input.addPointer(4 - this.input.manager.pointersTotal);
    }
    this.buildHud();
    this.buildTouchControls();

    const onUpdate = (snap: HudSnapshot) => {
      this.latestSnap = snap;
      this.renderSnapshot();
    };
    this.game.events.on('hud:update', onUpdate);
    this.game.events.on('touch:refresh', this.refreshTouchVisibility, this);
    this.scale.on('resize', this.handleResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('hud:update', onUpdate);
      this.game.events.off('touch:refresh', this.refreshTouchVisibility, this);
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private getInsets(): { top: number; bottom: number } {
    const raw = (window as unknown as { __SAFE_INSETS__?: { top?: number; bottom?: number } }).__SAFE_INSETS__;
    return {
      top: Math.max(10, raw?.top ?? 12),
      bottom: Math.max(14, raw?.bottom ?? 18),
    };
  }

  private buildHud(): void {
    const w = this.scale.width;
    const { top } = this.getInsets();

    // Backdrop pill for crisp legibility over bright skies
    this.add
      .rectangle(12, top, 198, 76, 0x070b1a, 0.62)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x1e6bff, 0.85);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#FACC15',
      stroke: '#050816',
      strokeThickness: 4,
    };
    const valStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#FFFFFF',
      stroke: '#050816',
      strokeThickness: 4,
    };

    this.add.text(22, top + 8, 'SCORE', labelStyle);
    this.scoreText = this.add.text(104, top + 8, '000000', valStyle);

    this.add.text(22, top + 30, 'TIME', labelStyle);
    this.timeText = this.add.text(104, top + 30, '0:00', valStyle);

    this.ringsLabel = this.add.text(22, top + 52, 'RINGS', labelStyle);
    this.ringsValue = this.add.text(104, top + 52, '0', valStyle);

    // Top-right Pause & Sound buttons (48x48 minimum touch targets)
    const pauseBg = this.add
      .rectangle(w - 36, top + 24, 48, 48, 0x091334, 0.82)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(w - 36, top + 24, 'II', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    pauseBg.on('pointerdown', () => this.onPause());

    const soundBg = this.add
      .rectangle(w - 92, top + 24, 48, 48, 0x091334, 0.82)
      .setStrokeStyle(2, 0x38bdf8)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = this.add
      .text(w - 92, top + 24, RetroAudio.isMuted() ? 'MUTE' : 'SFX', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E0F2FE',
      })
      .setOrigin(0.5);
    soundBg.on('pointerdown', () => {
      RetroAudio.unlock();
      const muted = RetroAudio.toggleMute();
      this.muteBtnText.setText(muted ? 'MUTE' : 'SFX');
    });

    // Lives & powerup pill below HUD box
    this.add
      .rectangle(12, top + 82, 134, 28, 0x070b1a, 0.62)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, 0x38bdf8, 0.75);
    this.livesText = this.add.text(20, top + 88, 'SONIC x 3', {
      fontFamily: 'Courier New, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#66B8FF',
      stroke: '#050816',
      strokeThickness: 3,
    });

    this.powerupText = this.add.text(154, top + 88, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#7DD3FC',
      stroke: '#050816',
      strokeThickness: 3,
    });
  }

  private buildTouchControls(): void {
    this.touchContainer = this.add.container(0, 0);
    const padColor = 0x0f172a;
    const stroke = 0x94a3b8;

    const ringBase = this.add.circle(0, 0, 62, padColor, 0.42).setStrokeStyle(2.5, stroke, 0.65);
    const left = this.add.triangle(-36, 0, 14, -14, 14, 14, -12, 0, 0xe2e8f0, 0.78);
    const right = this.add.triangle(36, 0, -14, -14, -14, 14, 12, 0, 0xe2e8f0, 0.78);
    const up = this.add.triangle(0, -36, -14, 14, 14, 14, 0, -12, 0xe2e8f0, 0.65);
    const down = this.add.triangle(0, 36, -14, -14, 14, -14, 0, 12, 0xfacc15, 0.85);

    const dpadGroup = this.add.container(0, 0, [ringBase, left, right, up, down]);

    const jumpBg = this.add.circle(0, 0, 44, 0x1e6bff, 0.55).setStrokeStyle(3, 0xfacc15, 0.9);
    const jumpLabel = this.add
      .text(0, 0, 'JUMP', {
        fontFamily: 'Courier New, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    const jumpGroup = this.add.container(0, 0, [jumpBg, jumpLabel]);

    this.touchContainer.add([dpadGroup, jumpGroup]);
    this.dpadVisuals = { left, right, up, down, jumpBg };
    (dpadGroup as unknown as { setName: (n: string) => void }).setName('dpad');
    (jumpGroup as unknown as { setName: (n: string) => void }).setName('jump');

    this.positionTouchControls();
    this.refreshTouchVisibility();
  }

  private positionTouchControls(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const { bottom } = this.getInsets();
    const dpadGroup = this.touchContainer.getByName('dpad') as Phaser.GameObjects.Container | null;
    const jumpGroup = this.touchContainer.getByName('jump') as Phaser.GameObjects.Container | null;

    this.dpadCenter = { x: 86, y: h - bottom - 74 };
    this.jumpCenter = { x: w - 76, y: h - bottom - 70 };

    dpadGroup?.setPosition(this.dpadCenter.x, this.dpadCenter.y);
    jumpGroup?.setPosition(this.jumpCenter.x, this.jumpCenter.y);
  }

  private refreshTouchVisibility(): void {
    const mode = SaveManager.load().touchControlsMode;
    const isTouchCapable = this.sys.game.device.input.touch || window.innerWidth <= 900;
    const visible = mode === 'always' || (mode === 'auto' && isTouchCapable);
    this.touchContainer.setVisible(visible);
  }

  showZoneIntro(zoneName: string, act: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const banner = this.add.container(w + 260, h * 0.42);
    const bg = this.add.rectangle(0, 0, Math.min(w - 40, 340), 76, 0x091334, 0.92).setStrokeStyle(3, 0xfacc15);
    const zText = this.add
      .text(0, -14, zoneName, {
        fontFamily: 'Courier New, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);
    const aText = this.add
      .text(0, 16, `ACT ${act}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FACC15',
      })
      .setOrigin(0.5);

    banner.add([bg, zText, aText]);

    this.tweens.add({
      targets: banner,
      x: w / 2,
      duration: 380,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(1400, () => {
          this.tweens.add({
            targets: banner,
            x: -280,
            alpha: 0,
            duration: 360,
            onComplete: () => banner.destroy(),
          });
        });
      },
    });
  }

  private renderSnapshot(): void {
    const s = this.latestSnap;
    this.scoreText.setText(String(s.score).padStart(6, '0'));
    const totalSec = Math.floor(s.elapsedMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = String(totalSec % 60).padStart(2, '0');
    this.timeText.setText(`${mins}:${secs}`);
    this.ringsValue.setText(String(s.rings));
    this.livesText.setText(`SONIC x ${s.lives}`);

    if (s.rings === 0) {
      const flashRed = Math.floor(performance.now() / 260) % 2 === 0;
      this.ringsLabel.setColor(flashRed ? '#EF4444' : '#FACC15');
    } else {
      this.ringsLabel.setColor('#FACC15');
    }

    const tags: string[] = [];
    if (s.hasShield) tags.push('SHIELD');
    if (s.speedTimerMs > 0) tags.push(`SPEED ${Math.ceil(s.speedTimerMs / 1000)}s`);
    this.powerupText.setText(tags.join('  '));
  }

  private handleResize(): void {
    this.scene.restart({ inputCtrl: this.inputCtrl, onPause: this.onPause });
  }

  update(): void {
    if (!this.touchContainer.visible) {
      this.inputCtrl.setTouchState({ left: false, right: false, up: false, down: false, jump: false });
      return;
    }

    let left = false;
    let right = false;
    let up = false;
    let down = false;
    let jump = false;

    const pointers = this.input.manager.pointers;
    for (const ptr of pointers) {
      if (!ptr.isDown) continue;
      // Ignore top HUD button zone
      if (ptr.y < 95 && ptr.x > this.scale.width - 135) continue;

      const dJump = Math.hypot(ptr.x - this.jumpCenter.x, ptr.y - this.jumpCenter.y);
      if (dJump <= 66) {
        jump = true;
        continue;
      }

      const dx = ptr.x - this.dpadCenter.x;
      const dy = ptr.y - this.dpadCenter.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 95 && dist >= 10) {
        if (dx < -16) left = true;
        else if (dx > 16) right = true;
        if (dy < -22) up = true;
        else if (dy > 18) down = true;
      }
    }

    this.inputCtrl.setTouchState({ left, right, up, down, jump });

    this.dpadVisuals.left.setFillStyle(left ? 0xfacc15 : 0xe2e8f0, left ? 1 : 0.78);
    this.dpadVisuals.right.setFillStyle(right ? 0xfacc15 : 0xe2e8f0, right ? 1 : 0.78);
    this.dpadVisuals.up.setFillStyle(up ? 0xfacc15 : 0xe2e8f0, up ? 1 : 0.65);
    this.dpadVisuals.down.setFillStyle(down ? 0xf59e0b : 0xfacc15, down ? 1 : 0.85);
    this.dpadVisuals.jumpBg.setFillStyle(jump ? 0x38bdf8 : 0x1e6bff, jump ? 0.85 : 0.55);
  }
}
