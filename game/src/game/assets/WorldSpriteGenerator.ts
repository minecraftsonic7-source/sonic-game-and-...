import Phaser from 'phaser';

const TILE_SIZE = 32;

function setNearest(scene: Phaser.Scene, key: string): Phaser.Textures.Texture {
  const tex = scene.textures.get(key);
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return tex;
}

/**
 * Generates the 32x32 Green Hill inspired tileset (checkerboard terracotta earth + lush grass).
 * Frames:
 * 0: flat grass top
 * 1: solid checkerboard dirt
 * 2: slope_up_1 (left half, rises 0 -> 16)
 * 3: slope_up_2 (right half, rises 16 -> 32)
 * 4: slope_down_1 (left half, falls 32 -> 16)
 * 5: slope_down_2 (right half, falls 16 -> 0)
 * 6: slope_steep_up (45 deg)
 * 7: slope_steep_down (45 deg)
 * 8: wooden bridge / platform
 * 9: dark underground rock checkerboard
 */
export function generateTileset(scene: Phaser.Scene, key: string): void {
  const frames = 10;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvasTex = scene.textures.createCanvas(key, TILE_SIZE * frames, TILE_SIZE);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  const drawCheckerColumn = (ox: number, x: number, startY: number, dark = false) => {
    for (let y = startY; y < TILE_SIZE; y += 2) {
      const cx = Math.floor(x / 8);
      const cy = Math.floor(y / 8);
      const alt = (cx + cy) % 2 === 0;
      if (dark) {
        ctx.fillStyle = alt ? '#7A340C' : '#522006';
      } else {
        ctx.fillStyle = alt ? '#D97B29' : '#964310';
      }
      ctx.fillRect(ox + x, y, 2, 2);
      // Subtle highlight pixel on checkerboard edge
      if (!dark && alt && x % 8 === 0 && y % 8 === 0) {
        ctx.fillStyle = '#F09D46';
        ctx.fillRect(ox + x, y, 2, 2);
      }
    }
  };

  const drawGrassCap = (ox: number, x: number, topY: number) => {
    const wave = ((x >> 2) % 2 === 0 ? 0 : 2);
    ctx.fillStyle = '#6CF572';
    ctx.fillRect(ox + x, topY, 2, 2);
    ctx.fillStyle = '#24C744';
    ctx.fillRect(ox + x, topY + 2, 2, 4 + wave);
    ctx.fillStyle = '#117D27';
    ctx.fillRect(ox + x, topY + 6 + wave, 2, 2);
  };

  // Frame 0: Flat grass top
  for (let x = 0; x < TILE_SIZE; x += 2) {
    drawCheckerColumn(0, x, 6);
    drawGrassCap(0, x, 0);
  }

  // Frame 1: Solid dirt
  for (let x = 0; x < TILE_SIZE; x += 2) {
    drawCheckerColumn(TILE_SIZE, x, 0);
  }

  // Frame 2: slope_up_1 (topY goes from 30 down to 16)
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.round(32 - x * 0.5) - 2;
    drawCheckerColumn(2 * TILE_SIZE, x, topY + 4);
    drawGrassCap(2 * TILE_SIZE, x, Math.max(0, topY));
  }

  // Frame 3: slope_up_2 (topY goes from 16 down to 0)
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.round(16 - x * 0.5);
    drawCheckerColumn(3 * TILE_SIZE, x, topY + 4);
    drawGrassCap(3 * TILE_SIZE, x, Math.max(0, topY));
  }

  // Frame 4: slope_down_1 (topY goes from 0 down to 16)
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.round(x * 0.5);
    drawCheckerColumn(4 * TILE_SIZE, x, topY + 4);
    drawGrassCap(4 * TILE_SIZE, x, topY);
  }

  // Frame 5: slope_down_2 (topY goes from 16 down to 32)
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.round(16 + x * 0.5) - 2;
    drawCheckerColumn(5 * TILE_SIZE, x, topY + 4);
    drawGrassCap(5 * TILE_SIZE, x, Math.min(24, topY));
  }

  // Frame 6: slope_steep_up
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.max(0, TILE_SIZE - x - 2);
    drawCheckerColumn(6 * TILE_SIZE, x, topY + 4);
    drawGrassCap(6 * TILE_SIZE, x, topY);
  }

  // Frame 7: slope_steep_down
  for (let x = 0; x < TILE_SIZE; x += 2) {
    const topY = Math.min(24, x);
    drawCheckerColumn(7 * TILE_SIZE, x, topY + 4);
    drawGrassCap(7 * TILE_SIZE, x, topY);
  }

  // Frame 8: Wooden bridge / platform
  const px8 = 8 * TILE_SIZE;
  ctx.fillStyle = '#4A250B';
  ctx.fillRect(px8, 0, TILE_SIZE, 14);
  ctx.fillStyle = '#B86A28';
  ctx.fillRect(px8, 2, TILE_SIZE, 8);
  ctx.fillStyle = '#E59A49';
  ctx.fillRect(px8, 2, TILE_SIZE, 2);
  ctx.fillStyle = '#6E3610';
  ctx.fillRect(px8 + 15, 2, 2, 8);
  ctx.fillRect(px8 + 30, 2, 2, 8);
  // Metal bolts
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(px8 + 4, 4, 2, 2);
  ctx.fillRect(px8 + 20, 4, 2, 2);

  // Frame 9: Dark underground rock
  for (let x = 0; x < TILE_SIZE; x += 2) {
    drawCheckerColumn(9 * TILE_SIZE, x, 0, true);
  }

  canvasTex.refresh();
  const tex = setNearest(scene, key);
  for (let i = 0; i < frames; i++) {
    tex.add(i, 0, i * TILE_SIZE, 0, TILE_SIZE, TILE_SIZE);
  }
}

/**
 * Generates crisp pixel-art 360-degree Loop-de-Loop arch texture (320x320).
 */
export function generateLoopTexture(scene: Phaser.Scene, key: string): void {
  const size = 320;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvasTex = scene.textures.createCanvas(key, size, size);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  const cx = size / 2;
  const cy = size / 2;
  const innerR = 124;
  const outerR = 156;

  // Draw pixel-snapped ring of checkerboard dirt + inner grass rim
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d >= innerR && d <= outerR) {
        if (d < innerR + 8) {
          ctx.fillStyle = d < innerR + 3 ? '#6CF572' : '#24C744';
        } else if (d > outerR - 4) {
          ctx.fillStyle = '#522006';
        } else {
          const alt = (Math.floor(x / 10) + Math.floor(y / 10)) % 2 === 0;
          ctx.fillStyle = alt ? '#D97B29' : '#964310';
        }
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Inner loop support shadow struts
  ctx.fillStyle = '#117D27';
  ctx.fillRect(cx - 128, cy + 122, 256, 4);

  canvasTex.refresh();
  setNearest(scene, key);
}

/**
 * Generates rings, monitors, springs, spikes, checkpoints, signpost, badniks, scenery, and backgrounds.
 */
export function generateWorldSprites(scene: Phaser.Scene): void {
  // 1. Ring (24x24, 8 frames)
  {
    const key = 'ring';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 24 * 8, 24);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      const widths = [14, 12, 8, 4, 2, 4, 8, 12];
      for (let f = 0; f < 8; f++) {
        const ox = f * 24 + 12;
        const oy = 12;
        const rx = widths[f] / 2;
        const ry = 8;
        for (let y = -ry; y <= ry; y += 2) {
          for (let x = -8; x <= 8; x += 2) {
            const norm = (x * x) / Math.max(1, rx * rx) + (y * y) / (ry * ry);
            if (norm <= 1.15 && norm >= 0.35) {
              ctx.fillStyle = y < 0 ? '#FFF176' : '#F59E0B';
              if (norm > 0.9) ctx.fillStyle = '#92400E';
              ctx.fillRect(ox + x, oy + y, 2, 2);
            }
          }
        }
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      for (let f = 0; f < 8; f++) t.add(f, 0, f * 24, 0, 24, 24);
    }
  }

  // 2. Monitors (32x32, 5 frames: rings10, shield, speed, life, broken)
  {
    const key = 'monitor';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 32 * 5, 32);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      const icons = ['#FACC15', '#38BDF8', '#FB7185', '#3B82F6', '#334155'];
      for (let f = 0; f < 5; f++) {
        const ox = f * 32;
        if (f === 4) {
          // Broken base
          ctx.fillStyle = '#334155';
          ctx.fillRect(ox + 2, 20, 28, 12);
          ctx.fillStyle = '#64748B';
          ctx.fillRect(ox + 4, 22, 24, 4);
        } else {
          // Retro CRT monitor casing
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(ox + 2, 2, 28, 28);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(ox + 4, 4, 24, 22);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(ox + 6, 6, 20, 16);
          // Screen icon
          ctx.fillStyle = icons[f];
          ctx.fillRect(ox + 10, 8, 12, 12);
          ctx.fillStyle = '#FFFFFF';
          if (f === 0) {
            ctx.fillRect(ox + 12, 10, 8, 8);
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(ox + 14, 12, 4, 4);
          } else if (f === 1) {
            ctx.fillRect(ox + 12, 10, 4, 4);
          } else if (f === 2) {
            ctx.fillRect(ox + 10, 14, 12, 4);
          } else if (f === 3) {
            ctx.fillRect(ox + 13, 10, 6, 6);
          }
          // Base stand
          ctx.fillStyle = '#475569';
          ctx.fillRect(ox + 6, 28, 20, 4);
        }
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      for (let f = 0; f < 5; f++) t.add(f, 0, f * 32, 0, 32, 32);
    }
  }

  // 3. Springs (32x32, 4 frames: yellow idle, yellow bounce, red idle, red bounce)
  {
    const key = 'spring';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 32 * 4, 32);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 4; f++) {
        const ox = f * 32;
        const isRed = f >= 2;
        const extended = f % 2 === 1;
        const padY = extended ? 4 : 14;
        // Metal base
        ctx.fillStyle = '#334155';
        ctx.fillRect(ox + 4, 26, 24, 6);
        // Coil shaft
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ox + 12, padY + 6, 8, 26 - (padY + 6));
        ctx.fillStyle = '#64748B';
        ctx.fillRect(ox + 10, padY + 10, 12, 2);
        // Pad top
        ctx.fillStyle = isRed ? '#EF4444' : '#FACC15';
        ctx.fillRect(ox + 2, padY, 28, 8);
        ctx.fillStyle = isRed ? '#FCA5A5' : '#FEF08A';
        ctx.fillRect(ox + 4, padY, 24, 2);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ox + 12, padY + 4, 8, 2);
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      for (let f = 0; f < 4; f++) t.add(f, 0, f * 32, 0, 32, 32);
    }
  }

  // 4. Spikes (32x24)
  {
    const key = 'spikes';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 32, 24);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let s = 0; s < 4; s++) {
        const sx = s * 8;
        ctx.fillStyle = '#475569';
        ctx.fillRect(sx + 1, 16, 6, 8);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(sx + 2, 8, 4, 12);
        ctx.fillRect(sx + 3, 2, 2, 8);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(sx + 4, 6, 2, 14);
      }
      texCanvas.refresh();
      setNearest(scene, key);
    }
  }

  // 5. Checkpoint (24x48, 3 frames)
  {
    const key = 'checkpoint';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 24 * 3, 48);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      const orbColors = ['#EF4444', '#22C55E', '#FACC15'];
      for (let f = 0; f < 3; f++) {
        const ox = f * 24;
        ctx.fillStyle = '#64748B';
        ctx.fillRect(ox + 10, 16, 4, 30);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ox + 6, 42, 12, 6);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ox + 5, 4, 14, 14);
        ctx.fillStyle = orbColors[f];
        ctx.fillRect(ox + 7, 6, 10, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ox + 9, 8, 4, 4);
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      for (let f = 0; f < 3; f++) t.add(f, 0, f * 24, 0, 24, 48);
    }
  }

  // 6. Goal Signpost (48x56, 3 frames)
  {
    const key = 'signpost';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 48 * 3, 56);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 3; f++) {
        const ox = f * 48;
        // Post
        ctx.fillStyle = '#64748B';
        ctx.fillRect(ox + 21, 32, 6, 24);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ox + 16, 50, 16, 6);
        if (f === 1) {
          // Spinning thin edge
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(ox + 21, 4, 6, 28);
        } else {
          // Signboard plate
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(ox + 6, 4, 36, 28);
          ctx.fillStyle = f === 0 ? '#1E6BFF' : '#DC2626';
          ctx.fillRect(ox + 10, 8, 28, 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(ox + 18, 12, 12, 12);
          ctx.fillStyle = f === 0 ? '#66B8FF' : '#FCA5A5';
          ctx.fillRect(ox + 20, 14, 8, 8);
        }
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      for (let f = 0; f < 3; f++) t.add(f, 0, f * 48, 0, 48, 56);
    }
  }

  // 7. Motobug (40x32, 2 frames)
  {
    const key = 'motobug';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 80, 32);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 2; f++) {
        const ox = f * 40;
        // Red shell
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(ox + 6, 6, 26, 16);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(ox + 8, 8, 22, 12);
        ctx.fillStyle = '#FCA5A5';
        ctx.fillRect(ox + 12, 8, 8, 4);
        // Eye & face
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ox + 4, 14, 8, 10);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(ox + 6, 16, 4, 4);
        // Antenna & exhaust
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ox + 10, 2, 2, 4);
        ctx.fillRect(ox + 32, 16, 6, 4);
        // Wheel
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(ox + 12, 20, 14, 12);
        ctx.fillStyle = f === 0 ? '#CBD5E1' : '#64748B';
        ctx.fillRect(ox + 16, 24, 6, 4);
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      t.add(0, 0, 0, 0, 40, 32);
      t.add(1, 0, 40, 0, 40, 32);
    }
  }

  // 8. Crabmeat (44x36, 2 frames)
  {
    const key = 'crabmeat';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 88, 36);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 2; f++) {
        const ox = f * 44;
        const clawY = f === 0 ? 4 : 8;
        // Claws
        ctx.fillStyle = '#F97316';
        ctx.fillRect(ox + 2, clawY, 10, 10);
        ctx.fillRect(ox + 32, clawY, 10, 10);
        // Body
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(ox + 10, 12, 24, 14);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(ox + 16, 10, 4, 4);
        ctx.fillRect(ox + 24, 10, 4, 4);
        // Legs
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(ox + 8, 26 + (f === 0 ? 0 : 2), 6, 8);
        ctx.fillRect(ox + 30, 26 + (f === 1 ? 0 : 2), 6, 8);
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      t.add(0, 0, 0, 0, 44, 36);
      t.add(1, 0, 44, 0, 44, 36);
    }
  }

  // 9. Buzz Bomber (44x32, 2 frames)
  {
    const key = 'buzzbomber';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texCanvas = scene.textures.createCanvas(key, 88, 32);
    if (texCanvas) {
      const ctx = texCanvas.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 2; f++) {
        const ox = f * 44;
        // Translucent wings
        ctx.fillStyle = f === 0 ? '#E0F2FE' : '#7DD3FC';
        ctx.fillRect(ox + 16, f === 0 ? 2 : 5, 16, 8);
        // Wasp body
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(ox + 10, 12, 24, 10);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ox + 18, 12, 4, 10);
        ctx.fillRect(ox + 26, 12, 4, 10);
        // Head & eyes
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(ox + 4, 10, 10, 10);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(ox + 6, 12, 4, 4);
        // Stinger
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(ox + 34, 18, 6, 4);
      }
      texCanvas.refresh();
      const t = setNearest(scene, key);
      t.add(0, 0, 0, 0, 44, 32);
      t.add(1, 0, 44, 0, 44, 32);
    }
  }

  // 10. Projectile, FX particles, Scenery
  {
    const proj = scene.textures.createCanvas('projectile', 12, 12);
    if (proj) {
      const ctx = proj.getContext();
      ctx.fillStyle = '#F97316';
      ctx.fillRect(2, 2, 8, 8);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(4, 4, 4, 4);
      proj.refresh();
      setNearest(scene, 'projectile');
    }

    const dust = scene.textures.createCanvas('fx_dust', 16, 16);
    if (dust) {
      const ctx = dust.getContext();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(2, 6, 12, 4);
      dust.refresh();
      setNearest(scene, 'fx_dust');
    }

    const spark = scene.textures.createCanvas('fx_spark', 16, 16);
    if (spark) {
      const ctx = spark.getContext();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(6, 2, 4, 12);
      ctx.fillRect(2, 6, 12, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(6, 6, 4, 4);
      spark.refresh();
      setNearest(scene, 'fx_spark');
    }

    // Palm Tree (64x128)
    const palm = scene.textures.createCanvas('scenery_palm', 64, 128);
    if (palm) {
      const ctx = palm.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let y = 32; y < 128; y += 6) {
        const sway = Math.round(Math.sin((y - 32) * 0.04) * 3);
        ctx.fillStyle = (y / 6) % 2 === 0 ? '#A16207' : '#713F12';
        ctx.fillRect(28 + sway, y, 8, 6);
      }
      // Fronds
      ctx.fillStyle = '#15803D';
      ctx.fillRect(6, 18, 52, 12);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(10, 12, 44, 10);
      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(18, 10, 28, 6);
      ctx.fillRect(4, 24, 12, 8);
      ctx.fillRect(48, 24, 12, 8);
      palm.refresh();
      setNearest(scene, 'scenery_palm');
    }

    // Sunflower (32x40, 2 frames)
    const flower = scene.textures.createCanvas('scenery_flower', 64, 40);
    if (flower) {
      const ctx = flower.getContext();
      ctx.imageSmoothingEnabled = false;
      for (let f = 0; f < 2; f++) {
        const ox = f * 32;
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(ox + 14, 18, 4, 22);
        ctx.fillRect(ox + 8, 28, 6, 4);
        ctx.fillRect(ox + 18, 24, 6, 4);
        ctx.fillStyle = f === 0 ? '#FACC15' : '#FB923C';
        ctx.fillRect(ox + 8, 4, 16, 16);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(ox + 12, 8, 8, 8);
      }
      flower.refresh();
      const t = setNearest(scene, 'scenery_flower');
      t.add(0, 0, 0, 0, 32, 40);
      t.add(1, 0, 32, 0, 32, 40);
    }

    // Coastal Totem (32x96)
    const totem = scene.textures.createCanvas('scenery_totem', 32, 96);
    if (totem) {
      const ctx = totem.getContext();
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(6, 0, 20, 96);
      ctx.fillStyle = '#C2410C';
      ctx.fillRect(8, 6, 16, 22);
      ctx.fillRect(8, 36, 16, 22);
      ctx.fillRect(8, 66, 16, 22);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(10, 12, 4, 4);
      ctx.fillRect(18, 12, 4, 4);
      ctx.fillRect(10, 42, 4, 4);
      ctx.fillRect(18, 42, 4, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(12, 72, 8, 6);
      totem.refresh();
      setNearest(scene, 'scenery_totem');
    }
  }

  // 11. Parallax Sky, Mountains, Hills
  {
    const sky = scene.textures.createCanvas('bg_sky', 512, 320);
    if (sky) {
      const ctx = sky.getContext();
      const bands = ['#0A2E7A', '#1346A8', '#1F66D1', '#388BFF', '#67B7FF', '#9BE0FF'];
      const bandH = Math.ceil(320 / bands.length);
      bands.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, idx * bandH, 512, bandH);
      });
      // Pixel clouds
      const drawCloud = (cx: number, cy: number, w: number) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx, cy, w, 12);
        ctx.fillRect(cx + 12, cy - 10, w - 24, 12);
        ctx.fillStyle = '#CFE9FF';
        ctx.fillRect(cx + 4, cy + 10, w - 8, 4);
      };
      drawCloud(40, 56, 92);
      drawCloud(210, 34, 120);
      drawCloud(380, 74, 84);
      sky.refresh();
      setNearest(scene, 'bg_sky');
    }

    const mtn = scene.textures.createCanvas('bg_mountains', 512, 180);
    if (mtn) {
      const ctx = mtn.getContext();
      // Distant stepped peaks
      const peaks = [
        { x: 0, w: 170, h: 120 },
        { x: 140, w: 200, h: 150 },
        { x: 310, w: 202, h: 110 },
      ];
      peaks.forEach((p) => {
        for (let row = 0; row < p.h; row += 4) {
          const ratio = row / p.h;
          const rw = Math.max(16, Math.floor(p.w * ratio));
          ctx.fillStyle = row < 32 ? '#2B5BA8' : '#1E4380';
          ctx.fillRect(p.x + Math.floor((p.w - rw) / 2), 180 - p.h + row, rw, 4);
        }
      });
      // Shimmering waterfall ribbons
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(234, 70, 12, 110);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(238, 70, 4, 110);
      // Sparkling ocean strip at base
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, 152, 512, 28);
      ctx.fillStyle = '#38BDF8';
      for (let x = 0; x < 512; x += 32) {
        ctx.fillRect(x + 4, 158, 12, 2);
        ctx.fillRect(x + 18, 166, 10, 2);
      }
      mtn.refresh();
      setNearest(scene, 'bg_mountains');
    }

    const hills = scene.textures.createCanvas('bg_hills', 512, 140);
    if (hills) {
      const ctx = hills.getContext();
      for (let x = 0; x < 512; x += 4) {
        const h = Math.floor(48 + Math.sin((x / 512) * Math.PI * 4) * 24 + Math.cos((x / 512) * Math.PI * 2) * 12);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(x, 140 - h, 4, h);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(x, 140 - h, 4, 8);
      }
      hills.refresh();
      setNearest(scene, 'bg_hills');
    }
  }
}
