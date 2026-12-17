import type {
  CharacterAppearanceSpec,
  SavedCharacterAsset,
  SavedCharacterPresetEntry,
  StoredProjectMeta,
  StudioSettings,
} from '../types/studio';
import { CHARACTER_PRESETS } from '../three/cartoonCharacterBuilder';
import { detectDefaultGraphicsQuality } from '../three/graphicsProfiles';
import { createPropObjectData } from '../three/propsBuilder';
import { SAMPLE_STORIES, directStoryOffline } from './storySplitter';

const DB_NAME = 'aladeen_3d_story_studio_db';
const DB_VERSION = 2;
const PROJECT_STORE = 'projects';
const ASSET_STORE = 'character_assets';
const CHARACTER_LIBRARY_STORE = 'character_library';

const LAST_PROJECT_KEY = 'aladeen_last_project_id';
const PROJECTS_FALLBACK_KEY = 'aladeen_projects_meta_fallback';
const CHAR_LIB_FALLBACK_KEY = 'aladeen_character_library_fallback';
const SETTINGS_KEY = 'aladeen_studio_settings_v1';

// Keep binary caching conservative for 6GB RAM Android devices (max 45MB per GLB blob in IndexedDB)
export const MAX_LOCAL_GLB_BYTES = 45 * 1024 * 1024;

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  geminiModel: 'gemini-4-hydrogen',
  defaultVoice: 'Puck',
  language: 'auto',
  resolution: '720p',
  fps: 24,
  graphicsQuality: detectDefaultGraphicsQuality(),
  autosave: true,
};

function openStudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROJECT_STORE)) {
        db.createObjectStore(PROJECT_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ASSET_STORE)) {
        db.createObjectStore(ASSET_STORE);
      }
      if (!db.objectStoreNames.contains(CHARACTER_LIBRARY_STORE)) {
        db.createObjectStore(CHARACTER_LIBRARY_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open local studio database.'));
  });
}

export async function listProjects(): Promise<StoredProjectMeta[]> {
  try {
    const db = await openStudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readonly');
      const store = tx.objectStore(PROJECT_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredProjectMeta[]) ?? [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(PROJECTS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as StoredProjectMeta[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveProjectToStorage(
  meta: StoredProjectMeta,
  characterAsset?: SavedCharacterAsset | null,
): Promise<{ savedBinary: boolean; warning?: string }> {
  let savedBinary = false;
  let warning: string | undefined;

  const metaToSave: StoredProjectMeta = {
    ...meta,
    hasCharacterBinary: false,
  };

  try {
    const db = await openStudioDb();

    if (characterAsset) {
      if (characterAsset.buffer.byteLength <= MAX_LOCAL_GLB_BYTES) {
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(ASSET_STORE, 'readwrite');
            tx.objectStore(ASSET_STORE).put(characterAsset, meta.id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
          metaToSave.hasCharacterBinary = true;
          savedBinary = true;
        } catch {
          warning =
            'Project scenes saved locally, but browser storage quota prevented caching the 3D GLB file.';
        }
      } else {
        warning =
          'Project scenes saved locally. GLB exceeds 45 MB offline cache limit for mobile RAM safety, so re-upload it next session.';
      }
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readwrite');
      tx.objectStore(PROJECT_STORE).put(metaToSave);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    try {
      localStorage.setItem(LAST_PROJECT_KEY, metaToSave.id);
    } catch {
      // Ignore localStorage quota failures
    }

    return { savedBinary, warning };
  } catch {
    try {
      const existingRaw = localStorage.getItem(PROJECTS_FALLBACK_KEY);
      const existing: StoredProjectMeta[] = existingRaw ? JSON.parse(existingRaw) : [];
      const filtered = existing.filter((p) => p.id !== metaToSave.id);
      filtered.unshift(metaToSave);
      localStorage.setItem(PROJECTS_FALLBACK_KEY, JSON.stringify(filtered.slice(0, 10)));
      localStorage.setItem(LAST_PROJECT_KEY, metaToSave.id);
      return {
        savedBinary: false,
        warning: 'Saved scenes to browser storage (3D binary caching unavailable).',
      };
    } catch {
      throw new Error('Could not save project. Browser storage may be full or disabled.');
    }
  }
}

export async function loadProjectAsset(projectId: string): Promise<SavedCharacterAsset | null> {
  try {
    const db = await openStudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE, 'readonly');
      const req = tx.objectStore(ASSET_STORE).get(projectId);
      req.onsuccess = () => resolve((req.result as SavedCharacterAsset | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteProjectFromStorage(projectId: string): Promise<void> {
  try {
    const db = await openStudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PROJECT_STORE, ASSET_STORE], 'readwrite');
      tx.objectStore(PROJECT_STORE).delete(projectId);
      tx.objectStore(ASSET_STORE).delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback cleanup
  }

  try {
    const existingRaw = localStorage.getItem(PROJECTS_FALLBACK_KEY);
    if (existingRaw) {
      const existing: StoredProjectMeta[] = JSON.parse(existingRaw);
      localStorage.setItem(
        PROJECTS_FALLBACK_KEY,
        JSON.stringify(existing.filter((p) => p.id !== projectId)),
      );
    }
    if (localStorage.getItem(LAST_PROJECT_KEY) === projectId) {
      localStorage.removeItem(LAST_PROJECT_KEY);
    }
  } catch {
    // Ignore
  }
}

// --- Personal Character Library ---
export async function listCharacterLibrary(): Promise<SavedCharacterPresetEntry[]> {
  try {
    const db = await openStudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(CHARACTER_LIBRARY_STORE, 'readonly');
      const req = tx.objectStore(CHARACTER_LIBRARY_STORE).getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedCharacterPresetEntry[]) ?? [];
        items.sort((a, b) => b.savedAt - a.savedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(CHAR_LIB_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as SavedCharacterPresetEntry[]) : [];
    } catch {
      return [];
    }
  }
}

export async function saveCharacterToLibrary(
  spec: CharacterAppearanceSpec,
  existingId?: string,
): Promise<SavedCharacterPresetEntry> {
  const entry: SavedCharacterPresetEntry = {
    id: existingId || `char-lib-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: spec.characterName.trim() || 'Custom Character',
    savedAt: Date.now(),
    spec: { ...spec },
  };
  try {
    const db = await openStudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CHARACTER_LIBRARY_STORE, 'readwrite');
      tx.objectStore(CHARACTER_LIBRARY_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existingRaw = localStorage.getItem(CHAR_LIB_FALLBACK_KEY);
    const existing: SavedCharacterPresetEntry[] = existingRaw ? JSON.parse(existingRaw) : [];
    const next = [entry, ...existing.filter((c) => c.id !== entry.id)].slice(0, 30);
    localStorage.setItem(CHAR_LIB_FALLBACK_KEY, JSON.stringify(next));
  }
  return entry;
}

export async function deleteCharacterFromLibrary(id: string): Promise<void> {
  try {
    const db = await openStudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CHARACTER_LIBRARY_STORE, 'readwrite');
      tx.objectStore(CHARACTER_LIBRARY_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existingRaw = localStorage.getItem(CHAR_LIB_FALLBACK_KEY);
    if (existingRaw) {
      const existing: SavedCharacterPresetEntry[] = JSON.parse(existingRaw);
      localStorage.setItem(
        CHAR_LIB_FALLBACK_KEY,
        JSON.stringify(existing.filter((c) => c.id !== id)),
      );
    }
  }
}

// --- Settings ---
export function loadStudioSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_STUDIO_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    const validQuality =
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : DEFAULT_STUDIO_SETTINGS.graphicsQuality;
    return { ...DEFAULT_STUDIO_SETTINGS, ...parsed, graphicsQuality: validQuality };
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

export function saveStudioSettings(settings: StudioSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLastProjectId(): string | null {
  try {
    return localStorage.getItem(LAST_PROJECT_KEY);
  } catch {
    return null;
  }
}

export async function estimateStorageUsage(): Promise<{ usedMB: number; quotaMB: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return null;
  }
  try {
    const est = await navigator.storage.estimate();
    const used = (est.usage ?? 0) / (1024 * 1024);
    const quota = (est.quota ?? 0) / (1024 * 1024);
    return {
      usedMB: Math.round(used * 10) / 10,
      quotaMB: Math.round(quota),
    };
  } catch {
    return null;
  }
}

export async function clearAllStudioStorage(): Promise<void> {
  try {
    const db = await openStudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PROJECT_STORE, ASSET_STORE, CHARACTER_LIBRARY_STORE], 'readwrite');
      tx.objectStore(PROJECT_STORE).clear();
      tx.objectStore(ASSET_STORE).clear();
      tx.objectStore(CHARACTER_LIBRARY_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(PROJECTS_FALLBACK_KEY);
    localStorage.removeItem(CHAR_LIB_FALLBACK_KEY);
    localStorage.removeItem(LAST_PROJECT_KEY);
  } catch {
    // Ignore
  }
}

// --- JSON Project Export / Import ---
export function serializeProjectToJson(project: StoredProjectMeta): string {
  return JSON.stringify(
    {
      format: 'aladeen-3d-studio-project',
      version: 2,
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2,
  );
}

export function parseImportedProjectJson(rawText: string): StoredProjectMeta {
  const parsed = JSON.parse(rawText) as {
    format?: string;
    project?: StoredProjectMeta;
  } & Partial<StoredProjectMeta>;

  const proj = parsed.project ?? parsed;
  if (!proj || typeof proj !== 'object' || !Array.isArray(proj.scenes)) {
    throw new Error('Invalid project JSON file. Expected an Aladeen 3D Studio project.');
  }

  return {
    id: `proj-imp-${Date.now()}`,
    name: typeof proj.name === 'string' && proj.name.trim() ? `${proj.name} (Imported)` : 'Imported Project',
    updatedAt: Date.now(),
    storyText: typeof proj.storyText === 'string' ? proj.storyText : '',
    musicMood: proj.musicMood || 'adventure',
    voiceOption: proj.voiceOption || 'Puck',
    scenes: proj.scenes,
    actors: Array.isArray(proj.actors) ? proj.actors : undefined,
    props: Array.isArray(proj.props) ? proj.props : undefined,
    lighting: proj.lighting,
    characterType: 'custom',
    characterSpec: proj.characterSpec ?? CHARACTER_PRESETS[0].spec,
    hasCharacterBinary: false,
  };
}

export function createSampleMotuPatluProject(): StoredProjectMeta {
  const sampleStory = SAMPLE_STORIES[0].text;
  const directed = directStoryOffline(sampleStory, [
    { name: 'Idle', duration: 2.4, category: 'idle', tracksCount: 5 },
    { name: 'Walk', duration: 1.0, category: 'walk', tracksCount: 5 },
    { name: 'Run', duration: 0.6, category: 'run', tracksCount: 6 },
    { name: 'Jump', duration: 1.1, category: 'jump', tracksCount: 7 },
    { name: 'Talk', duration: 1.6, category: 'talk', tracksCount: 4 },
    { name: 'Wave', duration: 1.4, category: 'wave', tracksCount: 3 },
  ]);

  const motuSpec = CHARACTER_PRESETS.find((p) => p.id === 'fat_funny')!.spec;
  const patluSpec = CHARACTER_PRESETS.find((p) => p.id === 'thin_clever')!.spec;
  const chorSpec = CHARACTER_PRESETS.find((p) => p.id === 'villain')!.spec;

  return {
    id: 'sample-motu-patlu-chase',
    name: 'Motu & Patlu Bazaar Chase (Sample)',
    updatedAt: Date.now(),
    storyText: sampleStory,
    musicMood: directed.musicMood,
    voiceOption: 'Puck',
    scenes: directed.scenes,
    actors: [
      {
        id: 'actor-motu',
        name: 'Motu',
        sourceType: 'custom',
        spec: motuSpec,
        position: [-0.85, 0, 0.12],
        rotationY: 0.22,
        scale: 1,
        voice: 'Charon',
      },
      {
        id: 'actor-patlu',
        name: 'Patlu',
        sourceType: 'custom',
        spec: patluSpec,
        position: [0.08, 0, 0.22],
        rotationY: -0.14,
        scale: 1,
        voice: 'Puck',
      },
      {
        id: 'actor-chor',
        name: 'Chor',
        sourceType: 'custom',
        spec: chorSpec,
        position: [1.22, 0, -0.52],
        rotationY: -0.45,
        scale: 1,
        voice: 'Fenrir',
      },
    ],
    props: [
      createPropObjectData('bike', {
        id: 'prop-sample-bike',
        name: 'Story Bike',
        position: [0.88, 0, 0.92],
        rotation: [0, -0.46, 0],
        scale: [0.82, 0.82, 0.82],
      }),
      createPropObjectData('house', {
        id: 'prop-sample-house',
        name: 'Village Home',
        position: [-2.8, 0, -2.2],
        rotation: [0, 0.28, 0],
      }),
    ],
    lighting: {
      keyIntensity: 2.2,
      ambientIntensity: 0.9,
      keyColor: '#FFF3E0',
      showGrid: false,
    },
    characterType: 'custom',
    characterSpec: motuSpec,
    hasCharacterBinary: false,
  };
}
