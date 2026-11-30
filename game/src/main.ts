import Phaser from 'phaser';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { HudScene } from './game/scenes/HudScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { ActClearScene, GameOverScene, PauseScene } from './game/scenes/OverlayScenes';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#070b1a',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth || 800,
    height: window.innerHeight || 450,
  },
  input: {
    activePointers: 4,
  },
  scene: [
    BootScene,
    MainMenuScene,
    GameScene,
    HudScene,
    PauseScene,
    ActClearScene,
    GameOverScene,
  ],
};

new Phaser.Game(config);
