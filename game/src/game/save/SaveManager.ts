import { SaveData, TouchControlsMode } from '../types/GameTypes';

const STORAGE_KEY = 'sonic_sprint_save_v1';

const DEFAULT_SAVE: SaveData = {
  bestScore: 0,
  bestTimeMs: null,
  maxRings: 0,
  act1Cleared: false,
  muted: false,
  touchControlsMode: 'auto',
};

export class SaveManager {
  private static cache: SaveData | null = null;

  static load(): SaveData {
    if (this.cache) return { ...this.cache };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.cache = { ...DEFAULT_SAVE };
        return { ...this.cache };
      }
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      this.cache = {
        bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
        bestTimeMs: typeof parsed.bestTimeMs === 'number' ? parsed.bestTimeMs : null,
        maxRings: typeof parsed.maxRings === 'number' ? parsed.maxRings : 0,
        act1Cleared: Boolean(parsed.act1Cleared),
        muted: Boolean(parsed.muted),
        touchControlsMode:
          parsed.touchControlsMode === 'always' || parsed.touchControlsMode === 'off'
            ? parsed.touchControlsMode
            : 'auto',
      };
      return { ...this.cache };
    } catch {
      this.cache = { ...DEFAULT_SAVE };
      return { ...this.cache };
    }
  }

  static save(data: SaveData): void {
    this.cache = { ...data };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cache));
    } catch {
      // Ignore storage quota errors in restricted webviews
    }
  }

  static recordRun(score: number, rings: number, clearTimeMs: number | null): SaveData {
    const current = this.load();
    const updated: SaveData = {
      ...current,
      bestScore: Math.max(current.bestScore, score),
      maxRings: Math.max(current.maxRings, rings),
      act1Cleared: current.act1Cleared || clearTimeMs !== null,
      bestTimeMs:
        clearTimeMs !== null
          ? current.bestTimeMs === null
            ? clearTimeMs
            : Math.min(current.bestTimeMs, clearTimeMs)
          : current.bestTimeMs,
    };
    this.save(updated);
    return updated;
  }

  static setMuted(muted: boolean): SaveData {
    const current = this.load();
    const updated = { ...current, muted };
    this.save(updated);
    return updated;
  }

  static setTouchControlsMode(mode: TouchControlsMode): SaveData {
    const current = this.load();
    const updated = { ...current, touchControlsMode: mode };
    this.save(updated);
    return updated;
  }
}
