import Phaser from 'phaser';
import { CollisionWorld, MovingPlatformRuntime } from '../level/CollisionWorld';
import { EnemyKind, MonitorKind, SpringKind } from '../types/GameTypes';

export class RingEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  collected = false;
  scattered: boolean;
  private age = 0;
  private readonly maxAge = 6.5;
  private pickupDelay: number;

  constructor(scene: Phaser.Scene, x: number, y: number, scattered = false, vx = 0, vy = 0) {
    this.x = x;
    this.y = y;
    this.scattered = scattered;
    this.vx = vx;
    this.vy = vy;
    this.pickupDelay = scattered ? 0.45 : 0;
    this.sprite = scene.add.sprite(x, y, 'ring', 0).setDepth(14);
    this.sprite.play('ring_spin');
  }

  get canCollect(): boolean {
    return !this.collected && this.pickupDelay <= 0;
  }

  update(dt: number, world: CollisionWorld): boolean {
    if (this.collected) return false;
    if (!this.scattered) return true;

    this.age += dt;
    if (this.pickupDelay > 0) this.pickupDelay -= dt;
    if (this.age >= this.maxAge) {
      this.destroy();
      return false;
    }

    this.vy += 680 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const floorY = world.getSimpleFloorY(this.x, this.y + 8);
    if (floorY !== null && this.vy > 0 && this.y + 8 >= floorY) {
      this.y = floorY - 8;
      this.vy = -Math.abs(this.vy) * 0.72;
      if (Math.abs(this.vy) < 40) this.vy = -120;
    }

    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    if (this.age > this.maxAge - 2.0) {
      this.sprite.setAlpha(Math.floor(this.age * 16) % 2 === 0 ? 0.25 : 1);
    }
    return true;
  }

  collect(): void {
    this.collected = true;
    this.destroy();
  }

  destroy(): void {
    this.sprite.destroy();
  }
}

export class SpringEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly x: number;
  readonly y: number;
  readonly kind: SpringKind;
  private animTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: SpringKind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    const isRed = kind.startsWith('red');
    const baseFrame = isRed ? 2 : 0;
    this.sprite = scene.add.sprite(x, y - 16, 'spring', baseFrame).setDepth(12);
    if (kind.includes('diag')) {
      this.sprite.setRotation(Math.PI / 4);
    }
  }

  trigger(): { vx: number | null; vy: number } {
    const isRed = this.kind.startsWith('red');
    this.sprite.setFrame(isRed ? 3 : 1);
    this.animTimer = 0.22;
    if (this.kind === 'yellow_diag_right') {
      return { vx: 440, vy: -470 };
    }
    if (this.kind === 'red_diag_right') {
      return { vx: 560, vy: -560 };
    }
    return { vx: null, vy: isRed ? -680 : -520 };
  }

  update(dt: number): void {
    if (this.animTimer > 0) {
      this.animTimer -= dt;
      if (this.animTimer <= 0) {
        const isRed = this.kind.startsWith('red');
        this.sprite.setFrame(isRed ? 2 : 0);
      }
    }
  }
}

export class MonitorEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly x: number;
  readonly y: number;
  readonly kind: MonitorKind;
  broken = false;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: MonitorKind) {
    this.x = x;
    this.y = y - 16;
    this.kind = kind;
    const frameMap: Record<MonitorKind, number> = {
      rings10: 0,
      shield: 1,
      speed: 2,
      life: 3,
    };
    this.sprite = scene.add.sprite(this.x, this.y, 'monitor', frameMap[kind]).setDepth(13);
  }

  breakOpen(): MonitorKind {
    this.broken = true;
    this.sprite.setFrame(4);
    return this.kind;
  }
}

export class CheckpointEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly id: number;
  readonly x: number;
  readonly y: number;
  activated = false;

  constructor(scene: Phaser.Scene, id: number, x: number, y: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.sprite = scene.add.sprite(x, y - 24, 'checkpoint', 0).setDepth(11);
  }

  activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.sprite.play('checkpoint_active');
  }
}

export class SignpostEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly x: number;
  readonly y: number;
  triggered = false;
  private spinTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.x = x;
    this.y = y;
    this.sprite = scene.add.sprite(x, y - 28, 'signpost', 2).setDepth(12);
  }

  trigger(): void {
    if (this.triggered) return;
    this.triggered = true;
    this.spinTimer = 1.4;
    this.sprite.play('signpost_spin');
  }

  update(dt: number): void {
    if (this.triggered && this.spinTimer > 0) {
      this.spinTimer -= dt;
      if (this.spinTimer <= 0) {
        this.sprite.stop();
        this.sprite.setFrame(0); // Sonic Blue Emblem!
      }
    }
  }
}

export class SpikeEntity {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height = 20;

  constructor(scene: Phaser.Scene, x: number, y: number, count: number) {
    this.x = x;
    this.y = y;
    this.width = count * 32;
    for (let i = 0; i < count; i++) {
      const img = scene.add.image(x + i * 32 + 16, y - 12, 'spikes').setDepth(12);
      this.sprites.push(img);
    }
  }
}

export class MovingPlatformEntity implements MovingPlatformRuntime {
  private readonly tiles: Phaser.GameObjects.Image[] = [];
  readonly startX: number;
  readonly startY: number;
  readonly moveX: number;
  readonly moveY: number;
  readonly speed: number;
  readonly width: number;
  readonly height = 16;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  private time: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    widthTiles: number,
    moveX: number,
    moveY: number,
    speed: number,
    phase = 0
  ) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.moveX = moveX;
    this.moveY = moveY;
    this.speed = speed;
    this.width = widthTiles * 32;
    this.time = phase;

    for (let i = 0; i < widthTiles; i++) {
      const img = scene.add.image(x + i * 32 + 16, y + 16, 'gh_tiles', 8).setDepth(10);
      this.tiles.push(img);
    }
  }

  update(dt: number): void {
    this.prevX = this.x;
    this.prevY = this.y;
    this.time += dt * this.speed;
    this.x = this.startX + Math.sin(this.time) * this.moveX;
    this.y = this.startY + Math.sin(this.time) * this.moveY;
    for (let i = 0; i < this.tiles.length; i++) {
      this.tiles[i].setPosition(Math.round(this.x + i * 32 + 16), Math.round(this.y + 16));
    }
  }
}

export interface ProjectileRuntime {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class EnemyEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly kind: EnemyKind;
  readonly originX: number;
  readonly originY: number;
  readonly patrolWidth: number;
  x: number;
  y: number;
  dir: 1 | -1 = -1;
  alive = true;
  private fireCooldown = 1.8;
  private hoverPhase = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: EnemyKind, patrolWidth = 140) {
    this.kind = kind;
    this.originX = x;
    this.originY = y;
    this.patrolWidth = patrolWidth;
    this.x = x;
    this.y = kind === 'buzzbomber' ? y : y - 16;

    const texMap: Record<EnemyKind, string> = {
      motobug: 'motobug',
      crabmeat: 'crabmeat',
      buzzbomber: 'buzzbomber',
    };
    const animMap: Record<EnemyKind, string> = {
      motobug: 'motobug_move',
      crabmeat: 'crabmeat_move',
      buzzbomber: 'buzzbomber_fly',
    };

    this.sprite = scene.add.sprite(this.x, this.y, texMap[kind], 0).setDepth(15);
    this.sprite.play(animMap[kind]);
  }

  update(
    dt: number,
    playerX: number,
    playerY: number,
    onFire: (x: number, y: number, vx: number, vy: number) => void
  ): void {
    if (!this.alive) return;

    const speed = this.kind === 'motobug' ? 76 : this.kind === 'crabmeat' ? 52 : 92;
    this.x += this.dir * speed * dt;

    if (this.x < this.originX - this.patrolWidth * 0.5) {
      this.x = this.originX - this.patrolWidth * 0.5;
      this.dir = 1;
    } else if (this.x > this.originX + this.patrolWidth * 0.5) {
      this.x = this.originX + this.patrolWidth * 0.5;
      this.dir = -1;
    }

    if (this.kind === 'buzzbomber') {
      this.hoverPhase += dt * 4;
      this.y = this.originY + Math.sin(this.hoverPhase) * 8;
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0 && Math.abs(playerX - this.x) < 280 && playerY > this.y) {
        this.fireCooldown = 2.6;
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        onFire(this.x + this.dir * 10, this.y + 8, (dx / len) * 190, (dy / len) * 190);
      }
    }

    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setFlipX(this.dir === 1);
  }

  destroy(): void {
    this.alive = false;
    this.sprite.destroy();
  }
}
