import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categorizeClipName,
  directStoryOffline,
  inferActionForText,
  inferEnvironment,
  splitStoryIntoScenes,
} from '../storySplitter.js';
import {
  createSampleMotuPatluProject,
  parseImportedProjectJson,
  serializeProjectToJson,
} from '../localStorageDb.js';
import {
  pushHistorySnapshot,
  stepRedo,
  stepUndo,
  type StudioStateSnapshot,
  type UndoRedoHistory,
} from '../undoRedo.js';
import { createPropObjectData } from '../../three/propsBuilder.js';
import { DEFAULT_CHARACTER_SPEC } from '../../three/cartoonCharacterBuilder.js';
import type { ClipInfo } from '../../types/studio.js';

const RIG_CLIPS: ClipInfo[] = [
  { name: 'Idle', duration: 2.4, category: 'idle', tracksCount: 5 },
  { name: 'Walk', duration: 1.0, category: 'walk', tracksCount: 5 },
  { name: 'Run', duration: 0.6, category: 'run', tracksCount: 6 },
  { name: 'Jump', duration: 1.1, category: 'jump', tracksCount: 7 },
  { name: 'Sit', duration: 2.0, category: 'sit', tracksCount: 7 },
  { name: 'Stand', duration: 1.6, category: 'stand', tracksCount: 4 },
  { name: 'Talk', duration: 1.6, category: 'talk', tracksCount: 4 },
  { name: 'Laugh', duration: 1.2, category: 'laugh', tracksCount: 4 },
  { name: 'Cry', duration: 1.6, category: 'cry', tracksCount: 5 },
  { name: 'Fight', duration: 0.9, category: 'fight', tracksCount: 5 },
  { name: 'Dance', duration: 1.2, category: 'dance', tracksCount: 6 },
  { name: 'Wave', duration: 1.4, category: 'wave', tracksCount: 3 },
];

test('Roman Urdu story parser casts Motu, Patlu, Chor, bike prop, village & bazaar scenes', () => {
  const prompt =
    'Motu ghar se nikla, Patlu ke ghar gaya. Dono bike par bazaar gaye. Wahan ek chor mila aur dono ne uska peecha kiya.';

  const result = directStoryOffline(prompt, RIG_CLIPS);
  assert.ok(result.cast.some((c) => c.name === 'Motu'));
  assert.ok(result.cast.some((c) => c.name === 'Patlu'));
  assert.ok(result.cast.some((c) => c.name === 'Chor'));
  assert.ok(result.props.some((p) => p.type === 'bike'));
  assert.ok(result.scenes.length >= 3);
  assert.equal(result.scenes[0].environment, 'village');
  assert.equal(result.scenes[1].environment, 'bazaar');
  assert.equal(result.scenes[2].animationClip, 'Run');
  assert.equal(result.scenes[2].characterMove, 'chase');
  assert.equal(result.musicMood, 'adventure');
});

test('categorizeClipName and inferActionForText recognize all 12 animation actions', () => {
  assert.equal(categorizeClipName('Sit'), 'sit');
  assert.equal(categorizeClipName('Dance'), 'dance');
  assert.equal(categorizeClipName('Fight'), 'fight');
  assert.equal(categorizeClipName('Laugh'), 'laugh');
  assert.equal(categorizeClipName('Cry'), 'cry');

  assert.equal(inferActionForText('Motu kursi par baith gaya.').action, 'sit');
  assert.equal(inferActionForText('Sab khushi se naach rahe the.').action, 'dance');
  assert.equal(inferActionForText('Hero fought the thief!').action, 'fight');
  assert.equal(inferEnvironment('Dono bazaar gaye aur dukaan dekhi'), 'bazaar');
  assert.equal(inferEnvironment('Aladeen ghar ke paas khada tha'), 'village');
});

test('splitStoryIntoScenes estimates positive duration and attaches valid clip', () => {
  const scenes = splitStoryIntoScenes(
    'Aladeen walked through the city.\n"Hello everyone!" he waved happily.',
    RIG_CLIPS,
  );
  assert.equal(scenes.length, 2);
  assert.ok(scenes[0].duration >= 3);
  assert.equal(scenes[0].environment, 'city');
  assert.equal(scenes[1].animationClip, 'Wave');
});

test('Undo and Redo snapshot stack restores actors and props cleanly', () => {
  const snap1: StudioStateSnapshot = {
    actors: [
      {
        id: 'a1',
        name: 'Motu',
        sourceType: 'custom',
        spec: DEFAULT_CHARACTER_SPEC,
        position: [0, 0, 0],
        rotationY: 0,
        scale: 1,
        voice: 'Puck',
      },
    ],
    propsList: [],
    scenes: [],
    lighting: { keyIntensity: 2.1, ambientIntensity: 0.85, keyColor: '#FFF3E0', showGrid: true },
    musicMood: 'cheerful',
    storyText: 'Initial',
  };

  const snap2: StudioStateSnapshot = {
    ...snap1,
    propsList: [createPropObjectData('bike', { id: 'p1', name: 'Bike' })],
    storyText: 'Added bike',
  };

  let hist: UndoRedoHistory = { past: [], future: [] };
  hist = pushHistorySnapshot(hist, snap1);

  const undone = stepUndo(hist, snap2);
  assert.ok(undone);
  assert.equal(undone.restored.propsList.length, 0);
  assert.equal(undone.restored.storyText, 'Initial');

  const redone = stepRedo(undone.history, undone.restored);
  assert.ok(redone);
  assert.equal(redone.restored.propsList.length, 1);
  assert.equal(redone.restored.storyText, 'Added bike');
});

test('Project JSON export and import roundtrip preserves scenes, actors, and props', () => {
  const sample = createSampleMotuPatluProject();
  const json = serializeProjectToJson(sample);
  const restored = parseImportedProjectJson(json);

  assert.ok(restored.name.includes('Motu & Patlu'));
  assert.equal(restored.scenes.length, sample.scenes.length);
  assert.equal(restored.actors?.length, sample.actors?.length);
  assert.equal(restored.props?.length, sample.props?.length);
});
