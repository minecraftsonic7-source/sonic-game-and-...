import Phaser from 'phaser';
import { RetroAudio } from '../audio/RetroAudio';
import { CollisionWorld } from '../level/CollisionWorld';
import { InputState, LoopDef, PlayerAnimState } from '../types/GameTypes';

export interface PlayerCallbacks {
  onScatterRings: (x: number, y: number, count: number) => void;
  onDied: () => void;
  onDust: (x: number, y: number, kind: 'dust' | 'spark') => void;
}

export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  private shieldSprite: Phaser.GameObjects.Arc;
  private readonly world: CollisionWorld;
  private readonly callbacks: PlayerCallbacks;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  gsp = 0;
  groundAngle = 0;
  facing: 1 | -1 = 1;

  grounded = false;
  rolling = false;
  jumping = false;
  skidding = false;
  hurting = false;
  isDead = false;
  victoryMode = false;

  spinDashCharging = false;
  spinDashCharge = 0;

  hasShield = false;
  speedShoesTimer = 0;
  invulnTimer = 0;
  hurtStunTimer = 0;
  idleTimer = 0;
  lookOffset = 0; // -1 looking up, +1 crouching

  private activeLoop: LoopDef | null = null;
  private loopTheta = 0;
  private animState: PlayerAnimState = 'idle';
  private dustAccum = 0;

  readonly halfWidth = 11;
  readonly standHalfHeight = 20;
  readonly rollHalfHeight = 15;

  constructor(
    scene: Phaser.Scene,
    world: CollisionWorld,
    spawnX: number,
    spawnY: number,
    callbacks: PlayerCallbacks
  ) {
    this.world = world;
    this.callbacks = callbacks;
    this.x = spawnX;
    this.y = spawnY;

    this.sprite = scene.add.sprite(spawnX, spawnY, 'player_sonic', 0).setDepth(20);
    this.shieldSprite = scene.add
      .circle(spawnX, spawnY, 26, 0x38bdf8, 0.22)
      .setStrokeStyle(2, 0x7dd3fc, 0.85)
      .setDepth(21)
      .setVisible(false);
  }

  get halfHeight(): number {
    return this.rolling || this.spinDashCharging ? this.rollHalfHeight : this.standHalfHeight;
  }

  get isAttacking(): boolean {
    return this.rolling || this.jumping || this.spinDashCharging;
  }

  resetAt(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.gsp = 0;
    this.groundAngle = 0;
    this.facing = 1;
    this.grounded = false;
    this.rolling = false;
    this.jumping = false;
    this.skidding = false;
    this.hurting = false;
    this.isDead = false;
    this.victoryMode = false;
    this.spinDashCharging = false;
    this.spinDashCharge = 0;
    this.invulnTimer = 0.8;
    this.hurtStunTimer = 0;
    this.activeLoop = null;
    this.sprite.setRotation(0);
    this.sprite.setAlpha(1);
    this.sprite.setFlipX(false);
  }

  grantShield(): void {
    this.hasShield = true;
    RetroAudio.playShield();
  }

  grantSpeedShoes(): void {
    this.speedShoesTimer = 12;
  }

  bounceFromSpring(vxOverride: number | null, vySpring: number): void {
    this.grounded = false;
    this.activeLoop = null;
    this.rolling = false;
    this.jumping = false;
    this.spinDashCharging = false;
    this.groundAngle = 0;
    this.sprite.setRotation(0);
    if (vxOverride !== null) {
      this.vx = vxOverride;
      this.facing = vxOverride >= 0 ? 1 : -1;
    }
    this.vy = vySpring;
    RetroAudio.playSpring();
  }

  bounceOffEnemy(): void {
    if (this.vy > 0) {
      this.vy = -340;
    } else {
      this.vy = Math.min(this.vy, -240);
    }
  }

  takeDamage(sourceX: number, currentRings: number): { lostRings: number; died: boolean } {
    if (this.invulnTimer > 0 || this.isDead || this.victoryMode) {
      return { lostRings: 0, died: false };
    }

    this.activeLoop = null;
    this.spinDashCharging = false;
    this.rolling = false;
    this.jumping = false;
    this.grounded = false;
    this.groundAngle = 0;
    this.sprite.setRotation(0);

    if (this.hasShield) {
      this.hasShield = false;
      this.hurting = true;
      this.hurtStunTimer = 0.35;
      this.invulnTimer = 1.8;
      this.vx = this.x < sourceX ? -170 : 170;
      this.vy = -250;
      RetroAudio.playHurt();
      return { lostRings: 0, died: false };
    }

    if (currentRings > 0) {
      const scatterCount = Math.min(currentRings, 32);
      this.hurting = true;
      this.hurtStunTimer = 0.45;
      this.invulnTimer = 2.0;
      this.vx = this.x < sourceX ? -190 : 190;
      this.vy = -280;
      RetroAudio.playRingLoss();
      this.callbacks.onScatterRings(this.x, this.y - 10, scatterCount);
      return { lostRings: currentRings, died: false };
    }

    this.die();
    return { lostRings: 0, died: true };
  }

  die(): void {
    if (this.isDead) return;
    this.isDead = true;
    this.activeLoop = null;
    this.grounded = false;
    this.rolling = false;
    this.spinDashCharging = false;
    this.hasShield = false;
    this.vx = 0;
    this.vy = -420;
    this.sprite.setRotation(0);
    this.sprite.setAlpha(1);
    RetroAudio.playHurt();
  }

  enterVictory(): void {
    this.victoryMode = true;
    this.activeLoop = null;
    this.spinDashCharging = false;
    this.rolling = false;
    this.vx = 0;
    this.gsp = 0;
  }

  update(dt: number, input: InputState, deathY: number): void {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.speedShoesTimer > 0) {
      this.speedShoesTimer = Math.max(0, this.speedShoesTimer - dt);
    }
    if (this.hurtStunTimer > 0) {
      this.hurtStunTimer = Math.max(0, this.hurtStunTimer - dt);
    }

    if (this.isDead) {
      this.vy += 980 * dt;
      this.y += this.vy * dt;
      this.updateVisuals(dt);
      if (this.y > deathY + 120) {
        this.callbacks.onDied();
      }
      return;
    }

    if (this.victoryMode) {
      this.vy = Math.min(this.vy + 960 * dt, 620);
      this.y += this.vy * dt;
      const hit = this.world.sampleFloor(this.x, this.y + this.halfHeight, this.halfWidth, this.vy, this.grounded);
      if (hit) {
        this.y = hit.groundY - this.halfHeight;
        this.vy = 0;
        this.grounded = true;
      }
      this.sprite.setRotation(0);
      this.updateVisuals(dt);
      return;
    }

    const boostMult = this.speedShoesTimer > 0 ? 1.38 : 1.0;
    const ACCEL = 340 * boostMult;
    const DECEL = 1150;
    const FRICTION = 270;
    const TOP_SPEED = 430 * boostMult;
    const MAX_GSP = 780;
    const ROLL_FRICTION = 95;
    const AIR_ACCEL = 430 * boostMult;
    const GRAVITY = 960;
    const JUMP_FORCE = -445;

    this.skidding = false;
    this.lookOffset = 0;

    // === 360-DEGREE LOOP MOTION ===
    if (this.activeLoop) {
      const loop = this.activeLoop;
      const r = loop.radius - this.halfHeight;

      if (input.jumpJustPressed) {
        // Jump tangentially off loop
        this.activeLoop = null;
        this.grounded = false;
        this.jumping = true;
        this.rolling = true;
        this.vx = this.gsp * Math.cos(this.loopTheta) - Math.sin(this.loopTheta) * 260;
        this.vy = -this.gsp * Math.sin(this.loopTheta) - Math.cos(this.loopTheta) * 260;
        this.sprite.setRotation(0);
        RetroAudio.playJump();
      } else {
        // Slope gravity inside loop
        this.gsp -= Math.sin(this.loopTheta) * 210 * dt;
        if (input.right && this.gsp > 0) this.gsp += ACCEL * 0.65 * dt;
        if (input.left && this.gsp < 0) this.gsp -= ACCEL * 0.65 * dt;
        this.gsp = Phaser.Math.Clamp(this.gsp, -MAX_GSP, MAX_GSP);

        this.loopTheta += (this.gsp / r) * dt;
        this.x = loop.centerX + Math.sin(this.loopTheta) * r;
        this.y = loop.centerY + Math.cos(this.loopTheta) * r;
        this.vx = this.gsp * Math.cos(this.loopTheta);
        this.vy = -this.gsp * Math.sin(this.loopTheta);
        this.sprite.setRotation(-this.loopTheta);

        if (this.loopTheta >= Math.PI * 2 || this.loopTheta <= 0) {
          this.activeLoop = null;
          this.grounded = true;
          this.groundAngle = 0;
          this.y = loop.groundY - this.halfHeight;
          this.vy = 0;
          this.sprite.setRotation(0);
        } else if (Math.cos(this.loopTheta) < -0.25 && Math.abs(this.gsp) < 165) {
          // Too slow on ceiling -> detach!
          this.activeLoop = null;
          this.grounded = false;
          this.sprite.setRotation(0);
        }
      }

      this.updateVisuals(dt);
      return;
    }

    // === GROUNDED STATE ===
    if (this.grounded) {
      // Spin Dash Handling
      if (this.spinDashCharging) {
        this.gsp = 0;
        this.vx = 0;
        if (input.jumpJustPressed) {
          this.spinDashCharge = Math.min(6, this.spinDashCharge + 1);
          RetroAudio.playSpinDashRev(this.spinDashCharge);
          this.callbacks.onDust(this.x - this.facing * 14, this.y + 10, 'spark');
        } else {
          this.spinDashCharge = Math.max(0, this.spinDashCharge - dt * 1.4);
        }

        this.dustAccum += dt;
        if (this.dustAccum > 0.08) {
          this.dustAccum = 0;
          this.callbacks.onDust(this.x - this.facing * 12, this.y + 12, 'dust');
        }

        if (!input.down) {
          // Launch Spin Dash!
          this.spinDashCharging = false;
          this.rolling = true;
          this.gsp = this.facing * (480 + this.spinDashCharge * 52);
          this.spinDashCharge = 0;
          RetroAudio.playSpinDashRelease();
        }
      } else {
        // Slope factor
        const slopeFactor = this.rolling
          ? Math.sin(this.groundAngle) * (Math.sign(this.gsp) === Math.sign(-Math.sin(this.groundAngle)) ? 540 : 210)
          : Math.sin(this.groundAngle) * 280;
        this.gsp -= slopeFactor * dt;

        // Rolling toggle
        if (!this.rolling && input.down && Math.abs(this.gsp) > 95) {
          this.rolling = true;
          this.y += this.standHalfHeight - this.rollHalfHeight;
        }

        // Start Spin Dash from standstill crouch
        if (!this.rolling && input.down && Math.abs(this.gsp) <= 70 && input.jumpJustPressed) {
          this.spinDashCharging = true;
          this.spinDashCharge = 1;
          RetroAudio.playSpinDashRev(1);
        } else if (this.rolling) {
          // Rolling friction & opposite braking
          if (input.left && this.gsp > 0) this.gsp -= DECEL * 0.45 * dt;
          else if (input.right && this.gsp < 0) this.gsp += DECEL * 0.45 * dt;
          else {
            const drop = ROLL_FRICTION * dt;
            if (Math.abs(this.gsp) <= drop) this.gsp = 0;
            else this.gsp -= Math.sign(this.gsp) * drop;
          }
          if (Math.abs(this.gsp) < 42) {
            this.rolling = false;
            this.y -= this.standHalfHeight - this.rollHalfHeight;
          }
        } else {
          // Normal running acceleration / braking / friction
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          if (moveDir !== 0 && this.hurtStunTimer <= 0) {
            if (moveDir === -1) {
              if (this.gsp > 40) {
                this.gsp -= DECEL * dt;
                this.skidding = Math.abs(this.gsp) > 150;
              } else {
                this.facing = -1;
                if (this.gsp > -TOP_SPEED) {
                  this.gsp = Math.max(-TOP_SPEED, this.gsp - ACCEL * dt);
                }
              }
            } else {
              if (this.gsp < -40) {
                this.gsp += DECEL * dt;
                this.skidding = Math.abs(this.gsp) > 150;
              } else {
                this.facing = 1;
                if (this.gsp < TOP_SPEED) {
                  this.gsp = Math.min(TOP_SPEED, this.gsp + ACCEL * dt);
                }
              }
            }
          } else {
            const drop = FRICTION * dt;
            if (Math.abs(this.gsp) <= drop) this.gsp = 0;
            else this.gsp -= Math.sign(this.gsp) * drop;

            if (Math.abs(this.gsp) < 10) {
              if (input.up) this.lookOffset = -1;
              else if (input.down) this.lookOffset = 1;
            }
          }
        }

        if (this.skidding) {
          this.dustAccum += dt;
          if (this.dustAccum > 0.09) {
            this.dustAccum = 0;
            RetroAudio.playSkid();
            this.callbacks.onDust(this.x, this.y + this.halfHeight - 2, 'dust');
          }
        }

        this.gsp = Phaser.Math.Clamp(this.gsp, -MAX_GSP, MAX_GSP);

        // Jump from ground (unless starting a spindash)
        if (!this.spinDashCharging && input.jumpJustPressed) {
          this.grounded = false;
          this.jumping = true;
          this.rolling = true;
          this.vx = this.gsp * Math.cos(this.groundAngle) - Math.sin(this.groundAngle) * JUMP_FORCE;
          this.vy = -this.gsp * Math.sin(this.groundAngle) + Math.cos(this.groundAngle) * JUMP_FORCE;
          this.groundAngle = 0;
          this.sprite.setRotation(0);
          RetroAudio.playJump();
        }
      }

      if (this.grounded) {
        this.vx = this.gsp * Math.cos(this.groundAngle);
        this.vy = -this.gsp * Math.sin(this.groundAngle);
      }
    } else {
      // === AIRBORNE STATE ===
      if (this.hurtStunTimer <= 0) {
        if (input.left) {
          this.facing = -1;
          if (this.vx > -TOP_SPEED) {
            this.vx = Math.max(-TOP_SPEED, this.vx - AIR_ACCEL * dt);
          }
        } else if (input.right) {
          this.facing = 1;
          if (this.vx < TOP_SPEED) {
            this.vx = Math.min(TOP_SPEED, this.vx + AIR_ACCEL * dt);
          }
        }
      }

      // Variable jump height
      if (this.jumping && input.jumpJustReleased && this.vy < -185) {
        this.vy = -185;
      }

      this.vy = Math.min(this.vy + GRAVITY * dt, 720);
      this.groundAngle = Phaser.Math.Linear(this.groundAngle, 0, Math.min(1, dt * 10));
    }

    // === INTEGRATE & RESOLVE COLLISIONS ===
    this.x += this.vx * dt;
    const wallRes = this.world.resolveWalls(this.x, this.y, this.halfWidth, this.halfHeight, this.vx);
    this.x = wallRes.x;
    if (wallRes.hitWall) {
      this.vx = 0;
      this.gsp = 0;
    }

    this.y += this.vy * dt;

    if (this.vy < 0) {
      const ceilRes = this.world.resolveCeiling(this.x, this.y, this.halfWidth, this.halfHeight);
      if (ceilRes.hitCeiling) {
        this.y = ceilRes.y;
        this.vy = 0;
      }
    }

    const floorHit = this.world.sampleFloor(
      this.x,
      this.y + this.halfHeight,
      this.halfWidth,
      this.vy,
      this.grounded
    );

    if (floorHit && (this.grounded || this.vy >= 0)) {
      const wasAir = !this.grounded;
      this.y = floorHit.groundY - this.halfHeight;
      this.x += floorHit.platformDeltaX;
      this.groundAngle = floorHit.angle;
      this.grounded = true;
      this.hurting = false;

      if (wasAir) {
        this.jumping = false;
        this.rolling = false;
        // Convert landing velocity into ground speed along slope!
        this.gsp = this.vx * Math.cos(this.groundAngle) - this.vy * Math.sin(this.groundAngle) * 0.5;
        this.vy = 0;
      }
    } else {
      if (this.grounded) {
        this.grounded = false;
        this.groundAngle = 0;
      }
    }

    // Check 360 Loop Entry
    if (this.grounded && Math.abs(this.gsp) > 210) {
      for (const loop of this.world.loops) {
        if (
          Math.abs(this.x - loop.centerX) < 26 &&
          Math.abs(this.y + this.halfHeight - loop.groundY) < 18
        ) {
          this.activeLoop = loop;
          this.loopTheta = this.gsp > 0 ? 0.08 : Math.PI * 2 - 0.08;
          break;
        }
      }
    }

    if (this.y > deathY) {
      this.die();
      return;
    }

    // Idle bored timer
    if (this.grounded && Math.abs(this.gsp) < 5 && !input.left && !input.right && !input.up && !input.down) {
      this.idleTimer += dt;
    } else {
      this.idleTimer = 0;
    }

    this.updateVisuals(dt);
  }

  private updateVisuals(dt: number): void {
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y - 3));
    this.sprite.setFlipX(this.facing === -1);

    if (!this.activeLoop) {
      const targetRot = this.grounded && !this.rolling ? -this.groundAngle : 0;
      this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, targetRot, Math.min(1, dt * 16)));
    }

    // Invulnerability flicker
    if (this.invulnTimer > 0 && !this.isDead) {
      this.sprite.setAlpha(Math.floor(this.invulnTimer * 18) % 2 === 0 ? 0.35 : 1);
    } else {
      this.sprite.setAlpha(1);
    }

    // Shield bubble aura
    if (this.hasShield && !this.isDead) {
      this.shieldSprite.setVisible(true);
      this.shieldSprite.setPosition(this.sprite.x, this.sprite.y + 2);
      const pulse = 1 + Math.sin(performance.now() * 0.012) * 0.06;
      this.shieldSprite.setScale(pulse);
    } else {
      this.shieldSprite.setVisible(false);
    }

    // Select animation
    let nextAnim: PlayerAnimState = 'idle';
    if (this.isDead || this.hurting) nextAnim = 'hurt';
    else if (this.victoryMode) nextAnim = 'victory';
    else if (this.spinDashCharging) nextAnim = 'spindash';
    else if (this.rolling || this.jumping) nextAnim = 'spin';
    else if (!this.grounded) nextAnim = Math.abs(this.vx) > 250 ? 'run' : 'walk';
    else if (this.skidding) nextAnim = 'skid';
    else if (this.lookOffset < 0) nextAnim = 'lookup';
    else if (this.lookOffset > 0) nextAnim = 'crouch';
    else if (Math.abs(this.gsp) >= 360) nextAnim = 'dash';
    else if (Math.abs(this.gsp) >= 210) nextAnim = 'run';
    else if (Math.abs(this.gsp) >= 16) nextAnim = 'walk';
    else if (this.idleTimer > 2.8) nextAnim = 'bored';

    if (nextAnim !== this.animState) {
      this.animState = nextAnim;
      this.sprite.play(`sonic_${nextAnim}`, true);
    }
  }
}
