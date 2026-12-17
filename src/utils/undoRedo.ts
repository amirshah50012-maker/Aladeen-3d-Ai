import type {
  LightingSettings,
  MusicMood,
  SceneActor,
  ScenePropObject,
  StoryScene,
} from '../types/studio';

export interface StudioStateSnapshot {
  actors: SceneActor[];
  propsList: ScenePropObject[];
  scenes: StoryScene[];
  lighting: LightingSettings;
  musicMood: MusicMood;
  storyText: string;
}

export interface UndoRedoHistory {
  past: StudioStateSnapshot[];
  future: StudioStateSnapshot[];
}

const MAX_HISTORY = 30;

export function cloneSnapshot(s: StudioStateSnapshot): StudioStateSnapshot {
  return JSON.parse(JSON.stringify(s)) as StudioStateSnapshot;
}

export function pushHistorySnapshot(
  history: UndoRedoHistory,
  current: StudioStateSnapshot,
): UndoRedoHistory {
  return {
    past: [...history.past.slice(-(MAX_HISTORY - 1)), cloneSnapshot(current)],
    future: [],
  };
}

export function stepUndo(
  history: UndoRedoHistory,
  current: StudioStateSnapshot,
): { history: UndoRedoHistory; restored: StudioStateSnapshot } | null {
  if (history.past.length === 0) return null;
  const restored = history.past[history.past.length - 1];
  return {
    history: {
      past: history.past.slice(0, -1),
      future: [cloneSnapshot(current), ...history.future.slice(0, MAX_HISTORY - 1)],
    },
    restored: cloneSnapshot(restored),
  };
}

export function stepRedo(
  history: UndoRedoHistory,
  current: StudioStateSnapshot,
): { history: UndoRedoHistory; restored: StudioStateSnapshot } | null {
  if (history.future.length === 0) return null;
  const restored = history.future[0];
  return {
    history: {
      past: [...history.past.slice(-(MAX_HISTORY - 1)), cloneSnapshot(current)],
      future: history.future.slice(1),
    },
    restored: cloneSnapshot(restored),
  };
}
