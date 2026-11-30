import { LevelData, LoopDef, TileShape } from '../types/GameTypes';

export interface FloorHit {
  groundY: number;
  angle: number; // radians, positive = uphill to the right
  isPlatform: boolean;
  platformDeltaX: number;
}

export interface MovingPlatformRuntime {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  width: number;
  height: number;
}

export class CollisionWorld {
  private readonly data: LevelData;
  private movingPlatforms: MovingPlatformRuntime[] = [];

  constructor(data: LevelData) {
    this.data = data;
  }

  setMovingPlatforms(platforms: MovingPlatformRuntime[]): void {
    this.movingPlatforms = platforms;
  }

  get tileSize(): number {
    return this.data.tileSize;
  }

  get worldWidth(): number {
    return this.data.cols * this.data.tileSize;
  }

  get worldHeight(): number {
    return this.data.rows * this.data.tileSize;
  }

  get loops(): LoopDef[] {
    return this.data.loops;
  }

  private getCell(col: number, row: number) {
    if (col < 0 || col >= this.data.cols || row < 0 || row >= this.data.rows) {
      return null;
    }
    return this.data.tiles[row][col];
  }

  private getSurfaceOffset(shape: TileShape, localX: number): { yOffset: number; angle: number } | null {
    const ts = this.data.tileSize;
    const x = Math.max(0, Math.min(ts - 0.01, localX));
    switch (shape) {
      case 'solid':
      case 'platform':
        return { yOffset: 0, angle: 0 };
      case 'slope_up_1':
        return { yOffset: ts - x * 0.5, angle: Math.atan2(16, 32) };
      case 'slope_up_2':
        return { yOffset: 16 - x * 0.5, angle: Math.atan2(16, 32) };
      case 'slope_down_1':
        return { yOffset: x * 0.5, angle: -Math.atan2(16, 32) };
      case 'slope_down_2':
        return { yOffset: 16 + x * 0.5, angle: -Math.atan2(16, 32) };
      case 'slope_steep_up':
        return { yOffset: ts - x, angle: Math.PI / 4 };
      case 'slope_steep_down':
        return { yOffset: x, angle: -Math.PI / 4 };
      default:
        return null;
    }
  }

  /**
   * Samples the highest valid floor surface under the player's foot sensors.
   */
  sampleFloor(
    x: number,
    footY: number,
    halfWidth: number,
    vy: number,
    wasGrounded: boolean
  ): FloorHit | null {
    const ts = this.data.tileSize;
    const probeXs = [x - halfWidth * 0.65, x, x + halfWidth * 0.65];
    const maxSnapUp = wasGrounded ? 18 : 10;
    const maxSnapDown = wasGrounded ? 20 : 10;

    let best: FloorHit | null = null;

    for (const px of probeXs) {
      const col = Math.floor(px / ts);
      const localX = px - col * ts;
      const baseRow = Math.floor(footY / ts);

      for (let r = baseRow - 1; r <= baseRow + 1; r++) {
        const cell = this.getCell(col, r);
        if (!cell || cell.shape === 'empty') continue;

        const surf = this.getSurfaceOffset(cell.shape, localX);
        if (!surf) continue;

        // If cell above is solid, this tile is buried and not a top surface
        if (cell.shape === 'solid') {
          const above = this.getCell(col, r - 1);
          if (above && above.shape === 'solid') continue;
        }

        const surfaceY = r * ts + surf.yOffset;
        const isPlatform = cell.shape === 'platform';

        if (isPlatform) {
          if (vy < -10) continue;
          if (!wasGrounded && footY > surfaceY + 12) continue;
        }

        const diff = surfaceY - footY;
        if (diff >= -maxSnapUp && diff <= maxSnapDown) {
          if (!best || surfaceY < best.groundY) {
            best = {
              groundY: surfaceY,
              angle: surf.angle,
              isPlatform,
              platformDeltaX: 0,
            };
          }
        }
      }
    }

    // Moving one-way platforms
    if (vy >= -10) {
      for (const mp of this.movingPlatforms) {
        if (x + halfWidth * 0.55 >= mp.x && x - halfWidth * 0.55 <= mp.x + mp.width) {
          const diff = mp.y - footY;
          if (diff >= -maxSnapUp && diff <= maxSnapDown) {
            if (!best || mp.y < best.groundY) {
              best = {
                groundY: mp.y,
                angle: 0,
                isPlatform: true,
                platformDeltaX: mp.x - mp.prevX,
              };
            }
          }
        }
      }
    }

    return best;
  }

  /**
   * Resolves horizontal collision against solid vertical walls (ignoring slopes & one-way platforms).
   */
  resolveWalls(x: number, centerY: number, halfWidth: number, halfHeight: number, vx: number): { x: number; hitWall: boolean } {
    const ts = this.data.tileSize;
    // Check sensor band above the feet so slopes aren't treated as walls
    const topY = centerY - halfHeight + 6;
    const bottomY = centerY + halfHeight - 14;
    const rowStart = Math.floor(topY / ts);
    const rowEnd = Math.floor(bottomY / ts);

    let outX = x;
    let hitWall = false;

    if (vx >= 0) {
      const rightCol = Math.floor((outX + halfWidth) / ts);
      for (let r = rowStart; r <= rowEnd; r++) {
        const cell = this.getCell(rightCol, r);
        if (cell && cell.shape === 'solid') {
          const wallLeft = rightCol * ts;
          if (outX + halfWidth > wallLeft) {
            outX = wallLeft - halfWidth;
            hitWall = true;
          }
        }
      }
    }

    if (vx <= 0) {
      const leftCol = Math.floor((outX - halfWidth) / ts);
      for (let r = rowStart; r <= rowEnd; r++) {
        const cell = this.getCell(leftCol, r);
        if (cell && cell.shape === 'solid') {
          const wallRight = (leftCol + 1) * ts;
          if (outX - halfWidth < wallRight) {
            outX = wallRight + halfWidth;
            hitWall = true;
          }
        }
      }
    }

    // World bounds clamp
    if (outX - halfWidth < 0) {
      outX = halfWidth;
      hitWall = true;
    } else if (outX + halfWidth > this.worldWidth) {
      outX = this.worldWidth - halfWidth;
      hitWall = true;
    }

    return { x: outX, hitWall };
  }

  /**
   * Checks ceiling solid tiles when moving upward.
   */
  resolveCeiling(x: number, centerY: number, halfWidth: number, halfHeight: number): { y: number; hitCeiling: boolean } {
    const ts = this.data.tileSize;
    const headY = centerY - halfHeight;
    const row = Math.floor(headY / ts);
    const leftCol = Math.floor((x - halfWidth * 0.6) / ts);
    const rightCol = Math.floor((x + halfWidth * 0.6) / ts);

    for (let c = leftCol; c <= rightCol; c++) {
      const cell = this.getCell(c, row);
      if (cell && cell.shape === 'solid') {
        const ceilBottom = (row + 1) * ts;
        if (headY < ceilBottom) {
          return { y: ceilBottom + halfHeight, hitCeiling: true };
        }
      }
    }

    return { y: centerY, hitCeiling: false };
  }

  /**
   * Used by scattered rings & badniks for simple floor height lookups.
   */
  getSimpleFloorY(x: number, y: number): number | null {
    const hit = this.sampleFloor(x, y, 6, 10, false);
    return hit ? hit.groundY : null;
  }
}
