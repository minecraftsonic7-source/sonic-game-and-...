import Phaser from 'phaser';
import { InputState } from '../types/GameTypes';

export class InputController {
  private keys: {
    left: Phaser.Input.Keyboard.Key[];
    right: Phaser.Input.Keyboard.Key[];
    up: Phaser.Input.Keyboard.Key[];
    down: Phaser.Input.Keyboard.Key[];
    jump: Phaser.Input.Keyboard.Key[];
    pause: Phaser.Input.Keyboard.Key[];
  } | null = null;

  private touchState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  };

  private prevJump = false;
  private prevPause = false;
  private externalPauseQueued = false;

  attachKeyboard(scene: Phaser.Scene): void {
    const kb = scene.input.keyboard;
    if (!kb) return;
    this.keys = {
      left: [kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT), kb.addKey(Phaser.Input.Keyboard.KeyCodes.A)],
      right: [kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT), kb.addKey(Phaser.Input.Keyboard.KeyCodes.D)],
      up: [kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP), kb.addKey(Phaser.Input.Keyboard.KeyCodes.W)],
      down: [kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN), kb.addKey(Phaser.Input.Keyboard.KeyCodes.S)],
      jump: [
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.X),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      ],
      pause: [kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC), kb.addKey(Phaser.Input.Keyboard.KeyCodes.P)],
    };
  }

  setTouchState(partial: Partial<typeof this.touchState>): void {
    Object.assign(this.touchState, partial);
  }

  queueExternalPause(): void {
    this.externalPauseQueued = true;
  }

  poll(): InputState {
    const anyDown = (arr?: Phaser.Input.Keyboard.Key[]) => Boolean(arr && arr.some((k) => k.isDown));

    const left = anyDown(this.keys?.left) || this.touchState.left;
    const right = anyDown(this.keys?.right) || this.touchState.right;
    const up = anyDown(this.keys?.up) || this.touchState.up;
    const down = anyDown(this.keys?.down) || this.touchState.down;
    const jump = anyDown(this.keys?.jump) || this.touchState.jump;
    const pauseDown = anyDown(this.keys?.pause);

    const jumpJustPressed = jump && !this.prevJump;
    const jumpJustReleased = !jump && this.prevJump;
    const pauseJustPressed = (pauseDown && !this.prevPause) || this.externalPauseQueued;

    this.prevJump = jump;
    this.prevPause = pauseDown;
    this.externalPauseQueued = false;

    return {
      left,
      right,
      up,
      down,
      jump,
      jumpJustPressed,
      jumpJustReleased,
      pauseJustPressed,
    };
  }
}
