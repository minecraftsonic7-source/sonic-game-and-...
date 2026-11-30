import Phaser from 'phaser';
import { generatePlayerSpriteSheet } from './PlayerSpriteGenerator';
import { generateLoopTexture, generateTileset, generateWorldSprites } from './WorldSpriteGenerator';

/**
 * Modular asset manifest.
 * Custom sprite sheets or audio can be plugged into `overrides` in public/assets/
 * without modifying any gameplay or physics scenes.
 */
export interface AssetOverrides {
  playerSheetUrl?: string;
  tilesetUrl?: string;
}

export const ASSET_MANIFEST: AssetOverrides = {
  // Drop custom sheets in game/public/assets/ and specify paths here if desired:
  // playerSheetUrl: './assets/player_sonic.png',
};

export class PixelArtFactory {
  private static initialized = false;

  static preloadOverrides(scene: Phaser.Scene): void {
    if (ASSET_MANIFEST.playerSheetUrl) {
      scene.load.spritesheet('player_sonic', ASSET_MANIFEST.playerSheetUrl, {
        frameWidth: 48,
        frameHeight: 48,
      });
    }
    if (ASSET_MANIFEST.tilesetUrl) {
      scene.load.spritesheet('gh_tiles', ASSET_MANIFEST.tilesetUrl, {
        frameWidth: 32,
        frameHeight: 32,
      });
    }
  }

  static ensureTexturesAndAnimations(scene: Phaser.Scene): void {
    if (!scene.textures.exists('player_sonic')) {
      generatePlayerSpriteSheet(scene, 'player_sonic');
    }
    if (!scene.textures.exists('gh_tiles')) {
      generateTileset(scene, 'gh_tiles');
    }
    if (!scene.textures.exists('gh_loop_arch')) {
      generateLoopTexture(scene, 'gh_loop_arch');
    }
    if (!scene.textures.exists('ring')) {
      generateWorldSprites(scene);
    }

    if (this.initialized) return;
    this.initialized = true;

    const anims = scene.anims;

    anims.create({
      key: 'sonic_idle',
      frames: anims.generateFrameNumbers('player_sonic', { start: 0, end: 1 }),
      frameRate: 4,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_bored',
      frames: anims.generateFrameNumbers('player_sonic', { start: 2, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_lookup',
      frames: [{ key: 'player_sonic', frame: 4 }],
      frameRate: 1,
    });
    anims.create({
      key: 'sonic_crouch',
      frames: [{ key: 'player_sonic', frame: 5 }],
      frameRate: 1,
    });
    anims.create({
      key: 'sonic_walk',
      frames: anims.generateFrameNumbers('player_sonic', { start: 6, end: 9 }),
      frameRate: 10,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_run',
      frames: anims.generateFrameNumbers('player_sonic', { start: 10, end: 13 }),
      frameRate: 16,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_dash',
      frames: anims.generateFrameNumbers('player_sonic', { start: 14, end: 17 }),
      frameRate: 24,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_spin',
      frames: anims.generateFrameNumbers('player_sonic', { start: 18, end: 21 }),
      frameRate: 20,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_spindash',
      frames: anims.generateFrameNumbers('player_sonic', { start: 22, end: 25 }),
      frameRate: 24,
      repeat: -1,
    });
    anims.create({
      key: 'sonic_skid',
      frames: [{ key: 'player_sonic', frame: 26 }],
      frameRate: 1,
    });
    anims.create({
      key: 'sonic_hurt',
      frames: [{ key: 'player_sonic', frame: 27 }],
      frameRate: 1,
    });
    anims.create({
      key: 'sonic_victory',
      frames: anims.generateFrameNumbers('player_sonic', { start: 28, end: 29 }),
      frameRate: 5,
      repeat: -1,
    });

    anims.create({
      key: 'ring_spin',
      frames: anims.generateFrameNumbers('ring', { start: 0, end: 7 }),
      frameRate: 14,
      repeat: -1,
    });
    anims.create({
      key: 'motobug_move',
      frames: anims.generateFrameNumbers('motobug', { start: 0, end: 1 }),
      frameRate: 8,
      repeat: -1,
    });
    anims.create({
      key: 'crabmeat_move',
      frames: anims.generateFrameNumbers('crabmeat', { start: 0, end: 1 }),
      frameRate: 6,
      repeat: -1,
    });
    anims.create({
      key: 'buzzbomber_fly',
      frames: anims.generateFrameNumbers('buzzbomber', { start: 0, end: 1 }),
      frameRate: 18,
      repeat: -1,
    });
    anims.create({
      key: 'flower_sway',
      frames: anims.generateFrameNumbers('scenery_flower', { start: 0, end: 1 }),
      frameRate: 2.5,
      repeat: -1,
    });
    anims.create({
      key: 'checkpoint_active',
      frames: anims.generateFrameNumbers('checkpoint', { start: 1, end: 2 }),
      frameRate: 10,
      repeat: -1,
    });
    anims.create({
      key: 'signpost_spin',
      frames: anims.generateFrameNumbers('signpost', { start: 0, end: 2 }),
      frameRate: 18,
      repeat: -1,
    });
  }
}
