import Phaser from 'phaser';
import { PixelArtFactory } from '../assets/PixelArtFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    PixelArtFactory.preloadOverrides(this);
  }

  create(): void {
    PixelArtFactory.ensureTexturesAndAnimations(this);
    this.scene.start('MainMenuScene');
  }
}
