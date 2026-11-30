import {
  CheckpointDef,
  EnemyDef,
  LevelData,
  LoopDef,
  MonitorDef,
  MovingPlatformDef,
  RingDef,
  SceneryDef,
  SpikeDef,
  SpringDef,
  TileCell,
  TileShape,
} from '../types/GameTypes';

const TILE_SIZE = 32;

const SHAPE_TO_FRAME: Record<Exclude<TileShape, 'empty'>, number> = {
  solid: 0,
  slope_up_1: 2,
  slope_up_2: 3,
  slope_down_1: 4,
  slope_down_2: 5,
  slope_steep_up: 6,
  slope_steep_down: 7,
  platform: 8,
};

export function createEmeraldHillAct1(): LevelData {
  const cols = 216;
  const rows = 34;

  const tiles: (TileCell | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );

  const setTile = (col: number, row: number, shape: TileShape, frameOverride?: number) => {
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    if (shape === 'empty') {
      tiles[row][col] = null;
      return;
    }
    const frame = frameOverride ?? SHAPE_TO_FRAME[shape];
    tiles[row][col] = {
      shape,
      frame,
      isTop: shape !== 'solid' || frame === 0,
    };
  };

  const fillGround = (startCol: number, endCol: number, topRow: number) => {
    for (let c = startCol; c <= endCol; c++) {
      setTile(c, topRow, 'solid', 0);
      for (let r = topRow + 1; r < rows; r++) {
        setTile(c, r, 'solid', r > topRow + 3 ? 9 : 1);
      }
    }
  };

  const fillColumnBelow = (col: number, fromRow: number) => {
    for (let r = fromRow; r < rows; r++) {
      setTile(col, r, 'solid', r > fromRow + 2 ? 9 : 1);
    }
  };

  const addPlatform = (startCol: number, endCol: number, row: number) => {
    for (let c = startCol; c <= endCol; c++) {
      setTile(c, row, 'platform', 8);
    }
  };

  const addGentleUp = (startCol: number, baseTopRow: number, steps: number) => {
    let r = baseTopRow;
    let c = startCol;
    for (let s = 0; s < steps; s++) {
      setTile(c, r, 'slope_up_1', 2);
      fillColumnBelow(c, r + 1);
      setTile(c + 1, r, 'slope_up_2', 3);
      fillColumnBelow(c + 1, r + 1);
      c += 2;
      r -= 1;
    }
  };

  const addGentleDown = (startCol: number, topRow: number, steps: number) => {
    let r = topRow;
    let c = startCol;
    for (let s = 0; s < steps; s++) {
      setTile(c, r, 'slope_down_1', 4);
      fillColumnBelow(c, r + 1);
      setTile(c + 1, r, 'slope_down_2', 5);
      fillColumnBelow(c + 1, r + 1);
      c += 2;
      r += 1;
    }
  };

  const addSteepDown = (startCol: number, topRow: number, steps: number) => {
    for (let s = 0; s < steps; s++) {
      const c = startCol + s;
      const r = topRow + s;
      setTile(c, r, 'slope_steep_down', 7);
      fillColumnBelow(c, r + 1);
    }
  };

  // === SECTION 1: Coastal Meadow Start (cols 0..48) ===
  fillGround(0, 13, 24);
  // Gentle rolling hill
  addGentleUp(14, 23, 2); // rises to row 21 at col 18
  fillGround(18, 25, 22);
  addGentleDown(26, 22, 2); // descends back to row 24 at col 30
  fillGround(30, 34, 24);
  // Wooden bridge across coastal inlet (cols 35..41)
  addPlatform(35, 41, 24);
  fillGround(42, 60, 24);

  // Secret early high ledge with 10-Ring Monitor
  addPlatform(20, 25, 16);

  // === SECTION 2: 360 Loop-de-Loop & Split High/Low Routes (cols 61..115) ===
  // Flat runway into the loop! Loop centered around col 72 (x = 72*32 = 2304)
  fillGround(61, 90, 24);

  // Upper sky route above the loop (cols 62..106)
  addPlatform(60, 65, 17);
  addPlatform(78, 86, 15);
  addPlatform(92, 102, 14);

  // Post-loop canyon & climb (cols 91..116)
  // Gap from col 91..95 bridged by moving platform!
  fillGround(96, 106, 24);
  addGentleUp(107, 23, 3); // rises to row 21 at col 113
  fillGround(113, 125, 21);

  // === SECTION 3: Waterfall Canyon & Steep Roll Ramp (cols 126..170) ===
  // Gap 126..135 with two moving platforms & upper bonus ledge
  addPlatform(128, 133, 14);
  fillGround(136, 148, 22);
  // Steep 45-degree downhill speed ramp!
  addSteepDown(149, 22, 5); // descends from row 22 to row 27
  fillGround(154, 164, 27);
  // Jump gap 165..168 (spring or fast ramp jump!)
  fillGround(169, 186, 25);

  // === SECTION 4: Finale & Signpost (cols 187..215) ===
  addGentleUp(187, 24, 2); // up to row 23
  fillGround(191, 196, 23);
  addSteepDown(197, 23, 3); // fast downhill dash!
  fillGround(200, 215, 26);

  // Secret 1-UP high platform above finale
  addPlatform(174, 180, 14);

  // === OBJECTS ===
  const loops: LoopDef[] = [
    {
      id: 'emerald_loop_1',
      centerX: 73 * TILE_SIZE,
      centerY: 24 * TILE_SIZE - 128,
      radius: 128,
      groundY: 24 * TILE_SIZE,
    },
  ];

  const rings: RingDef[] = [];
  const addRingLine = (startX: number, y: number, count: number, stepX = 34) => {
    for (let i = 0; i < count; i++) rings.push({ x: startX + i * stepX, y });
  };
  const addRingArc = (cx: number, cy: number, rx: number, ry: number, count: number, startAngle = Math.PI, endAngle = 0) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const a = startAngle + (endAngle - startAngle) * t;
      rings.push({ x: cx + Math.cos(a) * rx, y: cy - Math.sin(a) * ry });
    }
  };

  // Start meadow rings
  addRingLine(8 * TILE_SIZE, 24 * TILE_SIZE - 26, 4);
  addRingArc(16 * TILE_SIZE, 22 * TILE_SIZE, 70, 52, 5, Math.PI * 0.9, Math.PI * 0.1);
  addRingLine(36 * TILE_SIZE, 24 * TILE_SIZE - 28, 5, 36);
  // Upper early ledge rings
  addRingLine(21 * TILE_SIZE, 16 * TILE_SIZE - 24, 4, 34);

  // Rings lining the inside of the 360° Loop!
  for (let i = 0; i < 8; i++) {
    const theta = (Math.PI * 0.3) + (i / 7) * (Math.PI * 1.4);
    rings.push({
      x: loops[0].centerX + Math.sin(theta) * 102,
      y: loops[0].centerY + Math.cos(theta) * 102,
    });
  }

  // Upper sky route rings
  addRingLine(79 * TILE_SIZE, 15 * TILE_SIZE - 26, 5, 36);
  addRingLine(93 * TILE_SIZE, 14 * TILE_SIZE - 26, 6, 36);

  // Canyon jump rings
  addRingArc(130.5 * TILE_SIZE, 19 * TILE_SIZE, 86, 68, 5, Math.PI * 0.85, Math.PI * 0.15);
  // Steep ramp cascade
  for (let i = 0; i < 5; i++) {
    rings.push({ x: (149 + i) * TILE_SIZE + 16, y: (22 + i) * TILE_SIZE - 26 });
  }
  addRingArc(166.5 * TILE_SIZE, 24 * TILE_SIZE, 72, 64, 5, Math.PI * 0.9, Math.PI * 0.1);
  // Finale sprint rings
  addRingLine(176 * TILE_SIZE, 25 * TILE_SIZE - 26, 5, 36);
  addRingLine(201 * TILE_SIZE, 26 * TILE_SIZE - 26, 4, 36);

  const springs: SpringDef[] = [
    { x: 18.5 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'yellow_up' },
    { x: 58 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'yellow_up' },
    { x: 88 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'red_up' },
    { x: 163.5 * TILE_SIZE, y: 27 * TILE_SIZE, kind: 'yellow_diag_right' },
    { x: 171 * TILE_SIZE, y: 25 * TILE_SIZE, kind: 'red_up' },
  ];

  const spikes: SpikeDef[] = [
    { x: 52 * TILE_SIZE, y: 24 * TILE_SIZE, count: 2 },
    { x: 120 * TILE_SIZE, y: 21 * TILE_SIZE, count: 2 },
    { x: 144 * TILE_SIZE, y: 22 * TILE_SIZE, count: 2 },
  ];

  const monitors: MonitorDef[] = [
    { x: 23 * TILE_SIZE, y: 16 * TILE_SIZE, kind: 'rings10' },
    { x: 46 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'shield' },
    { x: 82 * TILE_SIZE, y: 15 * TILE_SIZE, kind: 'speed' },
    { x: 115 * TILE_SIZE, y: 21 * TILE_SIZE, kind: 'rings10' },
    { x: 177 * TILE_SIZE, y: 14 * TILE_SIZE, kind: 'life' },
  ];

  const enemies: EnemyDef[] = [
    { x: 22 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'motobug', patrolWidth: 160 },
    { x: 49 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'crabmeat', patrolWidth: 140 },
    { x: 64 * TILE_SIZE, y: 14 * TILE_SIZE, kind: 'buzzbomber', patrolWidth: 200 },
    { x: 96 * TILE_SIZE, y: 11 * TILE_SIZE, kind: 'buzzbomber', patrolWidth: 220 },
    { x: 101 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'motobug', patrolWidth: 180 },
    { x: 140 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'crabmeat', patrolWidth: 140 },
    { x: 158 * TILE_SIZE, y: 27 * TILE_SIZE, kind: 'motobug', patrolWidth: 180 },
    { x: 182 * TILE_SIZE, y: 25 * TILE_SIZE, kind: 'crabmeat', patrolWidth: 160 },
  ];

  const movingPlatforms: MovingPlatformDef[] = [
    {
      x: 91.5 * TILE_SIZE,
      y: 23 * TILE_SIZE,
      widthTiles: 3,
      moveX: 52,
      moveY: 0,
      speed: 1.8,
    },
    {
      x: 127 * TILE_SIZE,
      y: 22 * TILE_SIZE,
      widthTiles: 3,
      moveX: 0,
      moveY: 56,
      speed: 1.6,
    },
    {
      x: 131.5 * TILE_SIZE,
      y: 20 * TILE_SIZE,
      widthTiles: 3,
      moveX: 48,
      moveY: 0,
      speed: 1.9,
      phase: Math.PI,
    },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 98 * TILE_SIZE, y: 24 * TILE_SIZE },
    { id: 2, x: 170 * TILE_SIZE, y: 25 * TILE_SIZE },
  ];

  const scenery: SceneryDef[] = [
    { x: 5 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'palm' },
    { x: 11 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'flower' },
    { x: 20 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'totem' },
    { x: 24 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'flower' },
    { x: 43 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'palm' },
    { x: 56 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'flower' },
    { x: 65 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'palm' },
    { x: 84 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'totem' },
    { x: 103 * TILE_SIZE, y: 24 * TILE_SIZE, kind: 'palm' },
    { x: 117 * TILE_SIZE, y: 21 * TILE_SIZE, kind: 'flower' },
    { x: 138 * TILE_SIZE, y: 22 * TILE_SIZE, kind: 'palm' },
    { x: 156 * TILE_SIZE, y: 27 * TILE_SIZE, kind: 'flower' },
    { x: 175 * TILE_SIZE, y: 25 * TILE_SIZE, kind: 'palm' },
    { x: 193 * TILE_SIZE, y: 23 * TILE_SIZE, kind: 'totem' },
    { x: 204 * TILE_SIZE, y: 26 * TILE_SIZE, kind: 'palm' },
  ];

  return {
    name: 'EMERALD HILL ZONE',
    act: 1,
    tileSize: TILE_SIZE,
    cols,
    rows,
    spawnX: 4 * TILE_SIZE,
    spawnY: 24 * TILE_SIZE - 22,
    deathY: (rows + 2) * TILE_SIZE,
    signpostX: 208 * TILE_SIZE,
    signpostY: 26 * TILE_SIZE,
    tiles,
    loops,
    rings,
    springs,
    spikes,
    monitors,
    enemies,
    movingPlatforms,
    checkpoints,
    scenery,
  };
}
