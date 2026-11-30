import Phaser from 'phaser';
import { RetroAudio } from '../audio/RetroAudio';
import { SaveManager } from '../save/SaveManager';
import { TouchControlsMode } from '../types/GameTypes';

function addMenuButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  label: string,
  fill: number,
  stroke: number,
  onClick: () => void
): Phaser.GameObjects.Text {
  const rect = scene.add
    .rectangle(x, y, w, 48, fill, 0.96)
    .setStrokeStyle(2.5, stroke)
    .setInteractive({ useHandCursor: true });
  const text = scene.add
    .text(x, y, label, {
      fontFamily: 'Courier New, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#FFFFFF',
    })
    .setOrigin(0.5);
  rect.on('pointerdown', () => {
    RetroAudio.playMenuSelect();
    onClick();
  });
  return text;
}

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' });
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const panelW = Math.min(w - 32, 310);

    this.add.rectangle(cx, cy, w, h, 0x050816, 0.72);
    this.add.rectangle(cx, cy, panelW, 330, 0x0a1438, 0.96).setStrokeStyle(3, 0xfacc15);

    this.add
      .text(cx, cy - 126, 'PAUSED', {
        fontFamily: 'Courier New, monospace',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#FACC15',
      })
      .setOrigin(0.5);

    const btnW = panelW - 36;
    addMenuButton(this, cx, cy - 68, btnW, 'RESUME GAME', 0x1e6bff, 0x7dd3fc, () => {
      this.scene.resume('GameScene');
      this.scene.stop();
    });

    addMenuButton(this, cx, cy - 10, btnW, 'RESTART ACT 1', 0x0f172a, 0x64748b, () => {
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('GameScene', { lives: 3, score: 0 });
    });

    const touchTxt = addMenuButton(
      this,
      cx,
      cy + 48,
      btnW,
      `TOUCH: ${SaveManager.load().touchControlsMode.toUpperCase()}`,
      0x0f172a,
      0x64748b,
      () => {
        const order: TouchControlsMode[] = ['auto', 'always', 'off'];
        const curr = SaveManager.load().touchControlsMode;
        const next = order[(order.indexOf(curr) + 1) % order.length];
        SaveManager.setTouchControlsMode(next);
        touchTxt.setText(`TOUCH: ${next.toUpperCase()}`);
        this.game.events.emit('touch:refresh');
      }
    );

    const soundTxt = addMenuButton(
      this,
      cx,
      cy + 106,
      btnW,
      `SOUND: ${RetroAudio.isMuted() ? 'OFF' : 'ON'}`,
      0x0f172a,
      0x64748b,
      () => {
        const muted = RetroAudio.toggleMute();
        soundTxt.setText(`SOUND: ${muted ? 'OFF' : 'ON'}`);
      }
    );

    addMenuButton(this, cx, cy + 164 - 16, btnW, 'MAIN MENU', 0x7f1d1d, 0xf87171, () => {
      RetroAudio.stopBgm();
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('MainMenuScene');
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      this.scene.resume('GameScene');
      this.scene.stop();
    });
  }
}

interface ActClearData {
  zoneName: string;
  act: number;
  baseScore: number;
  ringBonus: number;
  timeBonus: number;
  totalScore: number;
  elapsedMs: number;
}

export class ActClearScene extends Phaser.Scene {
  private clearData!: ActClearData;

  constructor() {
    super({ key: 'ActClearScene' });
  }

  init(data: ActClearData): void {
    this.clearData = data;
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const panelW = Math.min(w - 28, 360);

    this.add.rectangle(cx, cy, w, h, 0x050816, 0.72);
    this.add.rectangle(cx, cy, panelW, 300, 0x091334, 0.96).setStrokeStyle(3, 0xfacc15);

    this.add
      .text(cx, cy - 110, `SONIC GOT THROUGH\n${this.clearData.zoneName} ACT ${this.clearData.act}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FACC15',
        align: 'center',
      })
      .setOrigin(0.5);

    const mins = Math.floor(this.clearData.elapsedMs / 60000);
    const secs = String(Math.floor((this.clearData.elapsedMs % 60000) / 1000)).padStart(2, '0');

    this.add
      .text(
        cx,
        cy - 18,
        `CLEAR TIME    ${mins}:${secs}\nTIME BONUS    ${this.clearData.timeBonus}\nRING BONUS    ${this.clearData.ringBonus}\nTOTAL SCORE   ${this.clearData.totalScore}`,
        {
          fontFamily: 'Courier New, monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#FFFFFF',
          lineSpacing: 8,
        }
      )
      .setOrigin(0.5);

    const btnW = panelW - 44;
    addMenuButton(this, cx, cy + 72, btnW, 'PLAY AGAIN', 0x1e6bff, 0xfacc15, () => {
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('GameScene', { lives: 3, score: 0 });
    });

    addMenuButton(this, cx, cy + 128 - 4, btnW, 'MAIN MENU', 0x0f172a, 0x64748b, () => {
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('MainMenuScene');
    });
  }
}

export class GameOverScene extends Phaser.Scene {
  private finalScore = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: { score?: number }): void {
    this.finalScore = data.score ?? 0;
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const panelW = Math.min(w - 32, 320);

    this.add.rectangle(cx, cy, w, h, 0x050816, 0.82);
    this.add.rectangle(cx, cy, panelW, 250, 0x110c24, 0.96).setStrokeStyle(3, 0xef4444);

    this.add
      .text(cx, cy - 82, 'GAME OVER', {
        fontFamily: 'Courier New, monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#EF4444',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy - 34, `FINAL SCORE: ${this.finalScore}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#FFFFFF',
      })
      .setOrigin(0.5);

    const btnW = panelW - 44;
    addMenuButton(this, cx, cy + 28, btnW, 'TRY AGAIN', 0x1e6bff, 0xfacc15, () => {
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('GameScene', { lives: 3, score: 0 });
    });

    addMenuButton(this, cx, cy + 86, btnW, 'MAIN MENU', 0x0f172a, 0x64748b, () => {
      this.scene.stop('GameScene');
      this.scene.stop('HudScene');
      this.scene.stop();
      this.scene.start('MainMenuScene');
    });
  }
}
