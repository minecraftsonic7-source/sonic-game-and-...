export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  pauseJustPressed: boolean;
}

export type PlayerAnimState =
  | 'idle'
  | 'bored'
  | 'lookup'
  | 'crouch'
  | 'walk'
  | 'run'
  | 'dash'
  | 'spin'
  | 'spindash'
  | 'skid'
  | 'hurt'
  | 'dead'
  | 'victory';

export type MonitorKind = 'rings10' | 'shield' | 'speed' | 'life';

export type SpringKind =
  | 'yellow_up'
  | 'red_up'
  | 'yellow_diag_right'
  | 'red_diag_right';

export type EnemyKind = 'motobug' | 'crabmeat' | 'buzzbomber';

export type TileShape =
  | 'empty'
  | 'solid'
  | 'platform'
  | 'slope_up_1'
  | 'slope_up_2'
  | 'slope_down_1'
  | 'slope_down_2'
  | 'slope_steep_up'
  | 'slope_steep_down';

export interface TileCell {
  shape: TileShape;
  frame: number;
  isTop: boolean;
}

export interface LoopDef {
  id: string;
  centerX: number;
  centerY: number;
  radius: number;
  groundY: number;
}

export interface MovingPlatformDef {
  x: number;
  y: number;
  widthTiles: number;
  moveX: number;
  moveY: number;
  speed: number;
  phase?: number;
}

export interface SpringDef {
  x: number;
  y: number;
  kind: SpringKind;
}

export interface SpikeDef {
  x: number;
  y: number;
  count: number;
}

export interface MonitorDef {
  x: number;
  y: number;
  kind: MonitorKind;
}

export interface EnemyDef {
  x: number;
  y: number;
  kind: EnemyKind;
  patrolWidth?: number;
}

export interface CheckpointDef {
  id: number;
  x: number;
  y: number;
}

export interface SceneryDef {
  x: number;
  y: number;
  kind: 'palm' | 'flower' | 'totem' | 'waterfall';
}

export interface RingDef {
  x: number;
  y: number;
}

export interface LevelData {
  name: string;
  act: number;
  tileSize: number;
  cols: number;
  rows: number;
  spawnX: number;
  spawnY: number;
  deathY: number;
  signpostX: number;
  signpostY: number;
  tiles: (TileCell | null)[][];
  loops: LoopDef[];
  rings: RingDef[];
  springs: SpringDef[];
  spikes: SpikeDef[];
  monitors: MonitorDef[];
  enemies: EnemyDef[];
  movingPlatforms: MovingPlatformDef[];
  checkpoints: CheckpointDef[];
  scenery: SceneryDef[];
}

export type TouchControlsMode = 'auto' | 'always' | 'off';

export interface SaveData {
  bestScore: number;
  bestTimeMs: number | null;
  maxRings: number;
  act1Cleared: boolean;
  muted: boolean;
  touchControlsMode: TouchControlsMode;
}

export interface HudSnapshot {
  score: number;
  rings: number;
  lives: number;
  elapsedMs: number;
  hasShield: boolean;
  speedTimerMs: number;
  zoneName: string;
  actNumber: number;
}
