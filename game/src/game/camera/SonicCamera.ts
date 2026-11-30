import Phaser from 'phaser';
import { Player } from '../entities/Player';

export class SonicCamera {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly worldWidth: number;
  private readonly worldHeight: number;
  private focusX: number;
  private focusY: number;
  private lookAheadX = 0;
  private lookOffsetY = 0;

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    worldWidth: number,
    worldHeight: number,
    startX: number,
    startY: number
  ) {
    this.camera = camera;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.focusX = startX;
    this.focusY = startY;
    this.camera.setBounds(0, 0, worldWidth, worldHeight);
  }

  snapTo(x: number, y: number): void {
    this.focusX = x;
    this.focusY = y;
    this.lookAheadX = 0;
    this.lookOffsetY = 0;
    this.camera.centerOn(x, y);
  }

  update(dt: number, player: Player): void {
    // Horizontal look-ahead at high speeds
    const speedRatio = Phaser.Math.Clamp(player.vx / 430, -1, 1);
    const targetAhead = Math.abs(player.vx) > 120 ? speedRatio * 56 : player.facing * 16;
    this.lookAheadX = Phaser.Math.Linear(this.lookAheadX, targetAhead, Math.min(1, dt * 4.5));

    const targetX = player.x + this.lookAheadX;
    this.focusX = Phaser.Math.Linear(this.focusX, targetX, Math.min(1, dt * 11));

    // Vertical deadzone + look up/down pan
    const targetLookY = player.lookOffset * 58;
    this.lookOffsetY = Phaser.Math.Linear(this.lookOffsetY, targetLookY, Math.min(1, dt * 5));

    const desiredY = player.y - 14 + this.lookOffsetY;
    const dy = desiredY - this.focusY;
    const deadzone = player.grounded ? 16 : 42;
    if (Math.abs(dy) > deadzone) {
      const excess = dy - Math.sign(dy) * deadzone;
      this.focusY += excess * Math.min(1, dt * 9);
    } else if (player.lookOffset !== 0) {
      this.focusY = Phaser.Math.Linear(this.focusY, desiredY, Math.min(1, dt * 5));
    }

    const clampedX = Phaser.Math.Clamp(this.focusX, 0, this.worldWidth);
    const clampedY = Phaser.Math.Clamp(this.focusY, 0, this.worldHeight);
    this.camera.centerOn(Math.round(clampedX), Math.round(clampedY));
  }
}
