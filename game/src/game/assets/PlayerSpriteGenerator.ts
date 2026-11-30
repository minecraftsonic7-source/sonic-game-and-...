import Phaser from 'phaser';

/**
 * Generates a crisp 48x48 Sonic-inspired 16-bit speedster sprite sheet
 * using integer 2x pixel blocks on a 24x24 logical grid per frame.
 * Zero anti-aliasing or blur — pure nearest-neighbor pixel art.
 */
export function generatePlayerSpriteSheet(scene: Phaser.Scene, key: string): void {
  const frameSize = 48;
  const totalFrames = 30;
  const sheetWidth = frameSize * totalFrames;
  const sheetHeight = frameSize;

  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }

  const canvasTex = scene.textures.createCanvas(key, sheetWidth, sheetHeight);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;

  const P = {
    outline: '#0A1338',
    blue: '#1E6BFF',
    blueLight: '#66B8FF',
    blueDark: '#0E3EA8',
    peach: '#FFD0A0',
    peachDark: '#DF9B64',
    white: '#FFFFFF',
    gloveShade: '#B6C7E8',
    eyeDark: '#0D1122',
    emerald: '#18D166',
    red: '#EC232A',
    redDark: '#9A0F1A',
    gold: '#FFD93B',
    cyan: '#59F0FF',
    orange: '#FF9D2E',
  };

  // Helper to draw scaled 2x2 pixel block on logical 24x24 grid
  const px = (frame: number, gx: number, gy: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(frame * frameSize + gx * 2, gy * 2, w * 2, h * 2);
  };

  const drawHead = (
    f: number,
    ox: number,
    oy: number,
    lookUp = false,
    bored = false,
    victory = false
  ) => {
    // Quills (back spikes)
    px(f, ox + 2, oy + 4, P.outline, 6, 3);
    px(f, ox + 3, oy + 5, P.blueDark, 4, 2);
    px(f, ox + 1, oy + 7, P.outline, 7, 3);
    px(f, ox + 2, oy + 8, P.blue, 5, 2);
    px(f, ox + 3, oy + 10, P.outline, 5, 2);
    px(f, ox + 4, oy + 10, P.blueDark, 3, 1);

    // Head dome
    px(f, ox + 7, oy + 3, P.outline, 8, 9);
    px(f, ox + 8, oy + 4, P.blue, 6, 7);
    px(f, ox + 9, oy + 4, P.blueLight, 4, 2);

    // Ear
    px(f, ox + 9, oy + 1, P.outline, 3, 3);
    px(f, ox + 10, oy + 2, P.blue, 1, 1);
    px(f, ox + 11, oy + 2, P.peach, 1, 1);

    // Eye white
    const eyeY = lookUp ? oy + 4 : oy + 5;
    px(f, ox + 11, eyeY, P.white, 3, 4);
    px(f, ox + 14, eyeY + 1, P.white, 1, 3);

    // Iris / pupil
    if (bored) {
      // Half-lidded impatient glance
      px(f, ox + 11, eyeY, P.blue, 4, 1);
      px(f, ox + 12, eyeY + 2, P.eyeDark, 2, 2);
    } else if (lookUp) {
      px(f, ox + 12, eyeY, P.emerald, 1, 2);
      px(f, ox + 13, eyeY, P.eyeDark, 1, 2);
    } else {
      px(f, ox + 12, eyeY + 1, P.emerald, 1, 2);
      px(f, ox + 13, eyeY + 1, P.eyeDark, 1, 2);
    }

    // Peach muzzle & nose
    px(f, ox + 11, oy + 9, P.peach, 5, 3);
    px(f, ox + 12, oy + 11, P.peachDark, 3, 1);
    px(f, ox + 15, oy + 8, P.outline, 2, 1); // iconic nose
    if (victory) {
      px(f, ox + 13, oy + 10, P.eyeDark, 2, 1); // grin
    }
  };

  const drawTorso = (f: number, ox: number, oy: number, lean = 0) => {
    px(f, ox + 8 + lean, oy + 12, P.outline, 6, 6);
    px(f, ox + 9 + lean, oy + 12, P.blue, 4, 5);
    px(f, ox + 10 + lean, oy + 13, P.peach, 3, 4);
    px(f, ox + 10 + lean, oy + 16, P.peachDark, 2, 1);
  };

  const drawShoe = (f: number, sx: number, sy: number) => {
    px(f, sx, sy, P.outline, 5, 3);
    px(f, sx + 1, sy, P.red, 3, 2);
    px(f, sx + 2, sy, P.white, 1, 2); // white strap
    px(f, sx + 1, sy, P.gold, 1, 1); // gold buckle
    px(f, sx + 1, sy + 2, P.gloveShade, 3, 1); // sole
  };

  const drawGlove = (f: number, gx: number, gy: number) => {
    px(f, gx, gy, P.outline, 3, 3);
    px(f, gx + 1, gy + 1, P.white, 2, 1);
    px(f, gx, gy + 1, P.gloveShade, 1, 1);
  };

  // Frames 0-1: Idle
  for (let i = 0; i < 2; i++) {
    const bob = i === 1 ? 1 : 0;
    drawHead(i, 1, bob);
    drawTorso(i, 1, bob);
    drawShoe(i, 7, 19);
    drawShoe(i, 11, 19);
    drawGlove(i, 6, 14 + bob);
    drawGlove(i, 13, 14 + bob);
  }

  // Frames 2-3: Bored foot tap
  for (let i = 0; i < 2; i++) {
    const f = 2 + i;
    drawHead(f, 1, 0, false, true);
    drawTorso(f, 1, 0);
    drawShoe(f, 7, 19);
    drawShoe(f, 12, i === 0 ? 18 : 19); // foot tapping
    drawGlove(f, 9, 14);
    drawGlove(f, 12, 14);
  }

  // Frame 4: Look Up
  drawHead(4, 1, 0, true);
  drawTorso(4, 1, 0);
  drawShoe(4, 7, 19);
  drawShoe(4, 11, 19);
  drawGlove(4, 7, 14);
  drawGlove(4, 13, 14);

  // Frame 5: Crouch
  drawHead(5, 1, 5);
  px(5, 8, 17, P.outline, 7, 3);
  px(5, 9, 17, P.blue, 5, 2);
  drawShoe(5, 8, 19);
  drawShoe(5, 12, 19);
  drawGlove(5, 12, 17);

  // Frames 6-9: Walk (4 frames)
  const walkLegs = [
    [6, 19, 12, 19],
    [8, 19, 10, 18],
    [12, 19, 6, 19],
    [10, 18, 8, 19],
  ];
  for (let i = 0; i < 4; i++) {
    const f = 6 + i;
    const bob = i % 2 === 1 ? -1 : 0;
    drawHead(f, 1, bob);
    drawTorso(f, 1, bob);
    drawShoe(f, walkLegs[i][0], walkLegs[i][1]);
    drawShoe(f, walkLegs[i][2], walkLegs[i][3]);
    drawGlove(f, i < 2 ? 14 : 6, 14 + bob);
    drawGlove(f, i < 2 ? 6 : 14, 15 + bob);
  }

  // Frames 10-13: Run (4 frames, leaned forward)
  const runLegs = [
    [5, 18, 14, 19],
    [8, 19, 12, 17],
    [14, 18, 5, 19],
    [12, 17, 8, 19],
  ];
  for (let i = 0; i < 4; i++) {
    const f = 10 + i;
    const bob = i % 2 === 0 ? 0 : -1;
    drawHead(f, 3, 1 + bob);
    drawTorso(f, 2, 1 + bob, 1);
    // Trailing quills
    px(f, 1, 8 + bob, P.blue, 4, 2);
    drawShoe(f, runLegs[i][0], runLegs[i][1]);
    drawShoe(f, runLegs[i][2], runLegs[i][3]);
    drawGlove(f, 5, 14 + bob);
    drawGlove(f, 15, 13 + bob);
  }

  // Frames 14-17: Full Dash (figure-8 infinity foot blur!)
  for (let i = 0; i < 4; i++) {
    const f = 14 + i;
    drawHead(f, 4, 2);
    drawTorso(f, 3, 2, 1);
    px(f, 1, 7, P.cyan, 3, 1);
    px(f, 0, 10, P.blueLight, 4, 2);
    // Infinity red/gold wheel blur at feet
    px(f, 6, 17, P.red, 10, 4);
    px(f, 7 + (i % 2) * 2, 18, P.white, 4, 2);
    px(f, 11 - (i % 2) * 2, 19, P.gold, 3, 1);
    px(f, 8, 21, P.redDark, 6, 1);
    drawGlove(f, 4, 14);
  }

  // Frames 18-21: Spin / Jump / Roll ball (4 frames)
  for (let i = 0; i < 4; i++) {
    const f = 18 + i;
    // Outer spinning circle
    px(f, 7, 7, P.outline, 10, 12);
    px(f, 6, 9, P.outline, 12, 8);
    px(f, 7, 8, P.blue, 10, 10);
    px(f, 6, 10, P.blue, 12, 6);
    // Rotating highlight spikes
    const angleShift = i;
    if (angleShift === 0) {
      px(f, 8, 9, P.blueLight, 6, 3);
      px(f, 10, 12, P.cyan, 4, 3);
      px(f, 5, 9, P.blueDark, 2, 2);
      px(f, 16, 14, P.blueDark, 2, 2);
    } else if (angleShift === 1) {
      px(f, 11, 9, P.cyan, 4, 5);
      px(f, 8, 13, P.blueLight, 4, 3);
      px(f, 11, 6, P.blueDark, 2, 2);
      px(f, 10, 18, P.blueDark, 2, 2);
    } else if (angleShift === 2) {
      px(f, 9, 13, P.blueLight, 6, 3);
      px(f, 8, 10, P.cyan, 4, 3);
      px(f, 16, 9, P.blueDark, 2, 2);
      px(f, 5, 14, P.blueDark, 2, 2);
    } else {
      px(f, 7, 10, P.cyan, 4, 5);
      px(f, 12, 9, P.blueLight, 4, 3);
      px(f, 7, 6, P.blueDark, 2, 2);
      px(f, 14, 18, P.blueDark, 2, 2);
    }
  }

  // Frames 22-25: Spin Dash charge (coiled low ball + sparks)
  for (let i = 0; i < 4; i++) {
    const f = 22 + i;
    px(f, 7, 11, P.outline, 11, 10);
    px(f, 6, 13, P.outline, 13, 7);
    px(f, 7, 12, P.blue, 11, 8);
    px(f, 8 + (i % 2) * 2, 13, P.cyan, 5, 3);
    px(f, 10, 16, P.blueLight, 6, 3);
    // Dust/spark streaks behind
    px(f, 2 + (i % 3), 18, P.white, 4, 2);
    px(f, 1 + ((i + 1) % 3), 15, P.orange, 3, 2);
    px(f, 3, 20, P.gold, 3, 1);
  }

  // Frame 26: Skid / Brake
  drawHead(26, 2, 1);
  drawTorso(26, 2, 1, -1);
  drawShoe(26, 11, 19);
  drawShoe(26, 15, 19);
  drawGlove(26, 14, 13);
  drawGlove(26, 6, 14);
  px(26, 16, 20, P.white, 3, 2);

  // Frame 27: Hurt tumble
  drawHead(27, 2, 2);
  drawTorso(27, 2, 2, -1);
  px(27, 12, 8, P.white, 3, 3);
  drawShoe(27, 6, 18);
  drawShoe(27, 14, 17);
  drawGlove(27, 5, 11);
  drawGlove(27, 15, 11);

  // Frames 28-29: Victory pose
  for (let i = 0; i < 2; i++) {
    const f = 28 + i;
    drawHead(f, 1, 0, false, false, true);
    drawTorso(f, 1, 0);
    drawShoe(f, 7, 19);
    drawShoe(f, 11, 19);
    drawGlove(f, 6, 14);
    // Raised triumphant fist / finger!
    px(f, 15, 8 - i, P.outline, 3, 4);
    px(f, 16, 9 - i, P.white, 1, 2);
    px(f, 16, 7 - i, P.white, 1, 2);
  }

  canvasTex.refresh();
  const tex = scene.textures.get(key);
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (let i = 0; i < totalFrames; i++) {
    tex.add(i, 0, i * frameSize, 0, frameSize, frameSize);
  }
}
