import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Box,
  Film,
  Layers,
  Redo2,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import {
  Viewport3D,
  type SelectedStageTarget,
  type Viewport3DHandle,
} from './components/Viewport3D';
import { LeftAssetSidebar } from './components/LeftAssetSidebar';
import { RightInspectorSidebar } from './components/RightInspectorSidebar';
import { TimelineDock } from './components/TimelineDock';
import { AladeenAssistant, RobotFace } from './components/AladeenAssistant';
import { SettingsModal } from './components/SettingsModal';
import type {
  AladeenDirectorResult,
  CharacterAction,
  CharacterAppearanceSpec,
  CharacterPresetId,
  ClipInfo,
  LeftSidebarSection,
  LightingSettings,
  ModelStats,
  MusicMood,
  PlaybackStatus,
  RightInspectorSection,
  RobotState,
  SavedCharacterAsset,
  SavedCharacterPresetEntry,
  SceneActor,
  SceneObjectType,
  ScenePropObject,
  SfxType,
  StageEnvironment,
  StoredProjectMeta,
  StoryScene,
  StudioSettings,
  TimeOfDay,
  TransformGizmoMode,
  VoiceOption,
} from './types/studio';
import {
  CHARACTER_PRESETS,
  DEFAULT_CHARACTER_SPEC,
  extractOfflineSpecFromImage,
} from './three/cartoonCharacterBuilder';
import { createPropObjectData } from './three/propsBuilder';
import { StudioAudioEngine } from './audio/cartoonMusicSynth';
import {
  SAMPLE_STORIES,
  directStoryOffline,
  splitStoryIntoScenes,
} from './utils/storySplitter';
import {
  detectVideoExportCapabilities,
  exportCartoonVideo,
  type VideoExportCapabilities,
  type VideoExportProgress,
  type VideoExportResult,
} from './utils/videoExporter';
import {
  DEFAULT_STUDIO_SETTINGS,
  clearAllStudioStorage,
  createSampleMotuPatluProject,
  deleteCharacterFromLibrary,
  deleteProjectFromStorage,
  estimateStorageUsage,
  getLastProjectId,
  listCharacterLibrary,
  listProjects,
  loadProjectAsset,
  loadStudioSettings,
  parseImportedProjectJson,
  saveCharacterToLibrary,
  saveProjectToStorage,
  saveStudioSettings,
  serializeProjectToJson,
} from './utils/localStorageDb';
import {
  pushHistorySnapshot,
  stepRedo,
  stepUndo,
  type StudioStateSnapshot,
  type UndoRedoHistory,
} from './utils/undoRedo';

const DEFAULT_LIGHTING: LightingSettings = {
  keyIntensity: 2.1,
  ambientIntensity: 0.85,
  keyColor: '#FFF3E0',
  showGrid: false,
};

const DEFAULT_RIG_CLIPS: ClipInfo[] = [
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

async function fileToResizedJpegBase64(
  file: File,
  maxDim = 1024,
): Promise<{ base64: string; mimeType: string }> {
  const objUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode uploaded image.'));
      el.src = objUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const commaIdx = dataUrl.indexOf(',');
    return {
      base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
      mimeType: 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

function matchClipForAction(action: CharacterAction, clips: ClipInfo[]): string | null {
  if (clips.length === 0) return null;
  const exact = clips.find((c) => c.category === action);
  if (exact) return exact.name;
  return clips.find((c) => c.category === 'idle')?.name ?? clips[0].name;
}

export default function App() {
  const viewportRef = useRef<Viewport3DHandle | null>(null);
  const glbFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const audioEngineRef = useRef<StudioAudioEngine | null>(null);
  const uploadedAssetRef = useRef<SavedCharacterAsset | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  if (!audioEngineRef.current && typeof window !== 'undefined') {
    audioEngineRef.current = new StudioAudioEngine();
  }

  const initialSample = useRef(createSampleMotuPatluProject());

  // Studio UI Layout & Navigation
  const [leftSection, setLeftSection] = useState<LeftSidebarSection>('characters');
  const [rightSection, setRightSection] = useState<RightInspectorSection>('character');
  const [mobilePane, setMobilePane] = useState<'ai' | 'assets' | 'inspector'>('ai');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Settings & AI Status
  const [settings, setSettings] = useState<StudioSettings>(() => loadStudioSettings());
  const [aiConfigured, setAiConfigured] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Core 3D Stage State (Actors, Props, Lighting, Selection, Gizmo)
  const [actors, setActors] = useState<SceneActor[]>(
    () =>
      initialSample.current.actors ?? [
        {
          id: 'actor-default',
          name: 'Aladeen Hero',
          sourceType: 'custom',
          spec: DEFAULT_CHARACTER_SPEC,
          position: [0, 0, 0],
          rotationY: 0,
          scale: 1,
          voice: 'Puck',
        },
      ],
  );
  const [propsList, setPropsList] = useState<ScenePropObject[]>(
    () => initialSample.current.props ?? [],
  );
  const [selectedTarget, setSelectedTarget] = useState<SelectedStageTarget>(() => ({
    kind: 'actor',
    id: initialSample.current.actors?.[0]?.id ?? 'actor-default',
  }));
  const [gizmoMode, setGizmoMode] = useState<TransformGizmoMode>('select');
  const [lighting, setLighting] = useState<LightingSettings>(
    () => initialSample.current.lighting ?? DEFAULT_LIGHTING,
  );
  const [manualEnv, setManualEnv] = useState<StageEnvironment | null>(null);
  const [manualTod, setManualTod] = useState<TimeOfDay | null>(null);

  // Model & Playback
  const [modelStats, setModelStats] = useState<ModelStats | null>(null);
  const [activeClipName, setActiveClipName] = useState<string | null>('Idle');
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>('playing');
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [clipDuration, setClipDuration] = useState(0);

  // Story & Timeline
  const [storyText, setStoryText] = useState(initialSample.current.storyText);
  const [scenes, setScenes] = useState<StoryScene[]>(initialSample.current.scenes);
  const [selectedSceneId, setSelectedSceneId] = useState(
    initialSample.current.scenes[0]?.id ?? '',
  );
  const [musicMood, setMusicMood] = useState<MusicMood>(initialSample.current.musicMood);
  const [customMusicName, setCustomMusicName] = useState<string | null>(null);
  const [voiceOption, setVoiceOption] = useState<VoiceOption>(settings.defaultVoice);
  const [useBrowserSpeechFallback, setUseBrowserSpeechFallback] = useState(true);
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [storyPlayheadSec, setStoryPlayheadSec] = useState(0);

  // AI Robot Aladeen State
  const [robotState, setRobotState] = useState<RobotState>('idle');
  const [robotPrompt, setRobotPrompt] = useState(SAMPLE_STORIES[0].text);
  const [robotReply, setRobotReply] = useState<string | null>(null);
  const [robotTasks, setRobotTasks] = useState<string[]>([]);
  const [isAiDirecting, setIsAiDirecting] = useState(false);

  // Photo, Audio, GLB, Video Export
  const [isGeneratingFromPhoto, setIsGeneratingFromPhoto] = useState(false);
  const [isGeneratingNarration, setIsGeneratingNarration] = useState(false);
  const [narrationProgress, setNarrationProgress] = useState<string | null>(null);
  const [isExportingGlb, setIsExportingGlb] = useState(false);
  const [exportCaps, setExportCaps] = useState<VideoExportCapabilities | null>(null);
  const [exportOrientation, setExportOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState<VideoExportProgress | null>(null);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedVideoMeta, setExportedVideoMeta] = useState<VideoExportResult | null>(null);

  // Projects & Character Library
  const [currentProjectId, setCurrentProjectId] = useState(initialSample.current.id);
  const [projectName, setProjectName] = useState(initialSample.current.name);
  const [projects, setProjects] = useState<StoredProjectMeta[]>([]);
  const [characterLibrary, setCharacterLibrary] = useState<SavedCharacterPresetEntry[]>([]);
  const [storageInfo, setStorageInfo] = useState<{ usedMB: number; quotaMB: number } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Undo / Redo Stack
  const [history, setHistory] = useState<UndoRedoHistory>({ past: [], future: [] });

  const getCurrentSnapshot = useCallback(
    (): StudioStateSnapshot => ({
      actors,
      propsList,
      scenes,
      lighting,
      musicMood,
      storyText,
    }),
    [actors, propsList, scenes, lighting, musicMood, storyText],
  );

  const recordHistory = useCallback(() => {
    setHistory((prev) => pushHistorySnapshot(prev, getCurrentSnapshot()));
  }, [getCurrentSnapshot]);

  const applySnapshot = useCallback((snap: StudioStateSnapshot) => {
    setActors(snap.actors);
    setPropsList(snap.propsList);
    setScenes(snap.scenes);
    setLighting(snap.lighting);
    setMusicMood(snap.musicMood);
    setStoryText(snap.storyText);
    if (snap.scenes[0]) setSelectedSceneId(snap.scenes[0].id);
  }, []);

  const handleUndo = useCallback(() => {
    const res = stepUndo(history, getCurrentSnapshot());
    if (!res) return;
    setHistory(res.history);
    applySnapshot(res.restored);
  }, [history, getCurrentSnapshot, applySnapshot]);

  const handleRedo = useCallback(() => {
    const res = stepRedo(history, getCurrentSnapshot());
    if (!res) return;
    setHistory(res.history);
    applySnapshot(res.restored);
  }, [history, getCurrentSnapshot, applySnapshot]);

  // Derived active references
  const activeActor =
    (selectedTarget?.kind === 'actor'
      ? actors.find((a) => a.id === selectedTarget.id)
      : undefined) ??
    actors[0] ??
    null;

  const selectedProp =
    selectedTarget?.kind === 'prop'
      ? propsList.find((p) => p.id === selectedTarget.id) ?? null
      : null;

  const activeScene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null;

  const refreshStorageStats = useCallback(async () => {
    const [projs, lib, usage] = await Promise.all([
      listProjects(),
      listCharacterLibrary(),
      estimateStorageUsage(),
    ]);
    setProjects(projs);
    setCharacterLibrary(lib);
    setStorageInfo(usage);
  }, []);

  // Init health, capabilities, and IndexedDB restore
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d?.aiConfigured)))
      .catch(() => setAiConfigured(false));

    detectVideoExportCapabilities().then(setExportCaps);

    (async () => {
      await refreshStorageStats();
      const projs = await listProjects();
      const lastId = getLastProjectId();
      const toRestore = projs.find((p) => p.id === lastId) ?? projs[0];
      if (toRestore) {
        await handleLoadProject(toRestore, true);
      }
    })();

    return () => {
      audioEngineRef.current?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts Undo/Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Revoke exported blob URL on replace
  useEffect(() => {
    return () => {
      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
    };
  }, [exportedVideoUrl]);

  // Sync active clip when active scene changes
  useEffect(() => {
    if (!activeScene) return;
    setManualEnv(null);
    setManualTod(null);
    if (activeScene.animationClip) {
      setActiveClipName(activeScene.animationClip);
    }
  }, [selectedSceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Story Playback Sequencer
  useEffect(() => {
    if (!isStoryPlaying || scenes.length === 0) return;

    const currentIdx = scenes.findIndex((s) => s.id === selectedSceneId);
    const idx = currentIdx >= 0 ? currentIdx : 0;
    const scene = scenes[idx];
    const durationMs = Math.max(1500, scene.duration * 1000);

    if (scene.animationClip) {
      setActiveClipName(scene.animationClip);
      setPlaybackStatus('playing');
    }

    if (scene.sfx && scene.sfx !== 'none') {
      audioEngineRef.current?.playSfx(scene.sfx);
    }

    if (scene.audioWavBase64) {
      void audioEngineRef.current?.playWavBase64(scene.audioWavBase64);
    } else if (
      useBrowserSpeechFallback &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      scene.text.trim()
    ) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(scene.text);
        utt.rate = 1.0;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore unavailable TTS
      }
    }

    const prefixSec = scenes.slice(0, idx).reduce((acc, s) => acc + Math.max(1, s.duration), 0);
    const startedAt = performance.now();
    const tickId = window.setInterval(() => {
      setStoryPlayheadSec(prefixSec + (performance.now() - startedAt) / 1000);
    }, 100);

    const timer = window.setTimeout(() => {
      if (idx + 1 < scenes.length) {
        setSelectedSceneId(scenes[idx + 1].id);
      } else {
        setIsStoryPlaying(false);
        setStoryPlayheadSec(0);
        audioEngineRef.current?.stopAll();
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(tickId);
    };
  }, [isStoryPlaying, selectedSceneId, scenes, useBrowserSpeechFallback]);

  // Autosave
  useEffect(() => {
    if (!settings.autosave) return;
    const id = window.setTimeout(() => {
      void handleSaveProject(true);
    }, 12000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actors, propsList, scenes, lighting, projectName, settings.autosave]);

  // --- Handlers ---
  const handleModelLoaded = useCallback((stats: ModelStats) => {
    setModelStats(stats);
    setBannerError(null);
  }, []);

  const handleLoadGlbFile = useCallback(
    async (file: File) => {
      if (!/\.(glb|gltf)$/i.test(file.name)) {
        setBannerError('Please choose a valid .glb or .gltf 3D file.');
        return;
      }
      try {
        const buffer = await file.arrayBuffer();
        const targetId = activeActor?.id ?? 'actor-uploaded-1';
        uploadedAssetRef.current = { fileName: file.name, fileSize: file.size, buffer };

        setActors((prev) => {
          const exists = prev.some((a) => a.id === targetId);
          if (!exists) {
            return [
              ...prev,
              {
                id: targetId,
                name: file.name.replace(/\.(glb|gltf)$/i, ''),
                sourceType: 'uploaded',
                spec: DEFAULT_CHARACTER_SPEC,
                position: [0, 0, 0],
                rotationY: 0,
                scale: 1,
                voice: settings.defaultVoice,
                fileName: file.name,
                fileSizeBytes: file.size,
              },
            ];
          }
          return prev.map((a) =>
            a.id === targetId
              ? {
                  ...a,
                  name: file.name.replace(/\.(glb|gltf)$/i, ''),
                  sourceType: 'uploaded',
                  fileName: file.name,
                  fileSizeBytes: file.size,
                }
              : a,
          );
        });

        await viewportRef.current?.loadUploadedBuffer(buffer, file.name, file.size, targetId);
        setSelectedTarget({ kind: 'actor', id: targetId });
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed to load 3D file.');
      }
    },
    [activeActor?.id, settings.defaultVoice],
  );

  const handleExportGlb = useCallback(async (scope: 'selected' | 'scene') => {
    if (!viewportRef.current) return;
    setIsExportingGlb(true);
    setBannerError(null);
    try {
      const { buffer, fileName } = await viewportRef.current.exportGlb(scope);
      const blob = new Blob([buffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'GLB export failed.');
    } finally {
      setIsExportingGlb(false);
    }
  }, []);

  // Actor & Prop CRUD
  const handleAddActorFromPreset = useCallback(
    (presetId: CharacterPresetId) => {
      recordHistory();
      const preset = CHARACTER_PRESETS.find((p) => p.id === presetId) ?? CHARACTER_PRESETS[0];
      const offsetX = (actors.length % 4 - 1.5) * 0.95;
      const newActor: SceneActor = {
        id: `actor-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: preset.spec.characterName,
        sourceType: 'custom',
        spec: { ...preset.spec },
        position: [Number(offsetX.toFixed(2)), 0, 0],
        rotationY: 0,
        scale: 1,
        voice: settings.defaultVoice,
      };
      setActors((prev) => [...prev, newActor]);
      setSelectedTarget({ kind: 'actor', id: newActor.id });
    },
    [actors.length, recordHistory, settings.defaultVoice],
  );

  const handleAddActorFromLibrary = useCallback(
    (entry: SavedCharacterPresetEntry) => {
      recordHistory();
      const offsetX = (actors.length % 4 - 1.5) * 0.95;
      const newActor: SceneActor = {
        id: `actor-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: entry.name,
        sourceType: 'custom',
        spec: { ...entry.spec },
        position: [Number(offsetX.toFixed(2)), 0, 0],
        rotationY: 0,
        scale: 1,
        voice: settings.defaultVoice,
      };
      setActors((prev) => [...prev, newActor]);
      setSelectedTarget({ kind: 'actor', id: newActor.id });
    },
    [actors.length, recordHistory, settings.defaultVoice],
  );

  const handleDuplicateActor = useCallback(
    (actorId: string) => {
      const src = actors.find((a) => a.id === actorId);
      if (!src) return;
      recordHistory();
      const copy: SceneActor = {
        ...src,
        id: `actor-${Date.now()}`,
        name: `${src.name} Copy`,
        spec: { ...src.spec, characterName: `${src.spec.characterName} Copy` },
        position: [Number((src.position[0] + 0.9).toFixed(2)), src.position[1], src.position[2]],
      };
      setActors((prev) => [...prev, copy]);
      setSelectedTarget({ kind: 'actor', id: copy.id });
    },
    [actors, recordHistory],
  );

  const handleDeleteActor = useCallback(
    (actorId: string) => {
      if (actors.length <= 1) return;
      recordHistory();
      const remaining = actors.filter((a) => a.id !== actorId);
      setActors(remaining);
      if (selectedTarget?.kind === 'actor' && selectedTarget.id === actorId) {
        setSelectedTarget(remaining[0] ? { kind: 'actor', id: remaining[0].id } : null);
      }
    },
    [actors, recordHistory, selectedTarget],
  );

  const handleAddProp = useCallback(
    (type: SceneObjectType) => {
      recordHistory();
      const idx = propsList.length;
      const prop = createPropObjectData(type, {
        position: [Number(((idx % 5) - 2) * 0.9), 0, Number((Math.floor(idx / 5) - 0.5) * 0.9)],
      });
      setPropsList((prev) => [...prev, prop]);
      setSelectedTarget({ kind: 'prop', id: prop.id });
      setRightSection('object');
    },
    [propsList.length, recordHistory],
  );

  const handleDuplicateProp = useCallback(
    (propId: string) => {
      const src = propsList.find((p) => p.id === propId);
      if (!src) return;
      recordHistory();
      const copy: ScenePropObject = {
        ...src,
        id: `prop-${Date.now()}`,
        name: `${src.name} Copy`,
        position: [Number((src.position[0] + 0.8).toFixed(2)), src.position[1], src.position[2]],
      };
      setPropsList((prev) => [...prev, copy]);
      setSelectedTarget({ kind: 'prop', id: copy.id });
    },
    [propsList, recordHistory],
  );

  const handleDeleteProp = useCallback(
    (propId: string) => {
      recordHistory();
      setPropsList((prev) => prev.filter((p) => p.id !== propId));
      if (selectedTarget?.kind === 'prop' && selectedTarget.id === propId) {
        setSelectedTarget(actors[0] ? { kind: 'actor', id: actors[0].id } : null);
      }
    },
    [actors, recordHistory, selectedTarget],
  );

  // Photo-to-3D
  const handlePhotoTo3D = useCallback(
    async (file: File, mode: 'ai' | 'offline') => {
      if (!activeActor) return;
      setIsGeneratingFromPhoto(true);
      setBannerError(null);
      try {
        if (mode === 'offline') {
          const patch = await extractOfflineSpecFromImage(file, activeActor.spec);
          recordHistory();
          setActors((prev) =>
            prev.map((a) =>
              a.id === activeActor.id
                ? {
                    ...a,
                    sourceType: 'custom',
                    name: patch.characterName || a.name,
                    spec: { ...a.spec, ...patch },
                  }
                : a,
            ),
          );
          return;
        }
        const { base64, mimeType } = await fileToResizedJpegBase64(file);
        const resp = await fetch('/api/character-from-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            characterNameHint: activeActor.spec.characterName,
            model: settings.geminiModel,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || 'AI photo analysis failed.');
        if (data?.spec) {
          recordHistory();
          setActors((prev) =>
            prev.map((a) =>
              a.id === activeActor.id
                ? {
                    ...a,
                    sourceType: 'custom',
                    name: data.spec.characterName || a.name,
                    spec: { ...a.spec, ...data.spec },
                  }
                : a,
            ),
          );
        }
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Photo-to-3D conversion failed.');
      } finally {
        setIsGeneratingFromPhoto(false);
      }
    },
    [activeActor, recordHistory, settings.geminiModel],
  );

  // Aladeen AI Director Pipeline
  const applyDirectorOutput = useCallback(
    (
      result: AladeenDirectorResult,
      options: { updateCast: boolean; updateScenes: boolean },
    ) => {
      recordHistory();
      const tasks: string[] = [];

      if (options.updateCast && result.cast.length > 0) {
        const builtActors: SceneActor[] = result.cast.map((member, idx) => {
          const preset =
            CHARACTER_PRESETS.find((p) => p.id === member.presetId) ?? CHARACTER_PRESETS[0];
          const spacing = result.cast.length === 1 ? 0 : (idx - (result.cast.length - 1) / 2) * 1.15;
          return {
            id: `actor-ai-${Date.now()}-${idx}`,
            name: member.name,
            sourceType: 'custom',
            spec: { ...preset.spec, characterName: member.name },
            position: [Number(spacing.toFixed(2)), 0, idx % 2 === 1 ? 0.25 : 0],
            rotationY: idx % 2 === 0 ? 0.15 : -0.15,
            scale: 1,
            voice: member.voice || settings.defaultVoice,
          };
        });
        setActors(builtActors);
        setSelectedTarget({ kind: 'actor', id: builtActors[0].id });
        tasks.push(`Cast: ${builtActors.map((a) => a.name).join(', ')}`);
      }

      if (result.props.length > 0 && options.updateScenes) {
        setPropsList(result.props);
        tasks.push(`Props: ${result.props.map((p) => p.name).join(', ')}`);
      }

      if (options.updateScenes && result.scenes.length > 0) {
        setScenes(result.scenes);
        setSelectedSceneId(result.scenes[0].id);
        setMusicMood(result.musicMood);
        tasks.push(`${result.scenes.length} 3D Scenes Built`);
        tasks.push(`Music: ${result.musicMood}`);
      }

      setRobotReply(result.replyMessage);
      setRobotTasks(tasks);
    },
    [recordHistory, settings.defaultVoice],
  );

  const runAladeenDirector = useCallback(
    async (
      prompt: string,
      options: { updateCast: boolean; updateScenes: boolean },
    ) => {
      const cleaned = prompt.trim();
      if (!cleaned) return;
      setStoryText(cleaned);
      setIsAiDirecting(true);
      setRobotState('thinking');
      setBannerError(null);

      try {
        if (aiConfigured) {
          const resp = await fetch('/api/aladeen-direct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: cleaned,
              model: settings.geminiModel,
              language: settings.language,
              existingActorNames: actors.map((a) => a.name),
            }),
          });
          const data = await resp.json();
          if (resp.ok && Array.isArray(data?.scenes)) {
            const clips = modelStats?.clips ?? DEFAULT_RIG_CLIPS;
            const mappedProps: ScenePropObject[] = ((data.propTypes as SceneObjectType[]) ?? []).map(
              (pt, idx) =>
                createPropObjectData(pt, {
                  position:
                    pt === 'house'
                      ? [-2.6, 0, -2.2]
                      : pt === 'tree'
                        ? [2.5, 0, -1.9]
                        : [idx % 2 === 0 ? 1.45 : -1.55, 0, 0.45],
                }),
            );
            const mappedScenes: StoryScene[] = (data.scenes as Array<Record<string, unknown>>).map(
              (s, idx) => ({
                id: `scene-ai-${Date.now()}-${idx + 1}`,
                title: String(s.title || `Scene ${idx + 1}`),
                text: String(s.text || ''),
                speakerName: typeof s.speakerName === 'string' ? s.speakerName : undefined,
                duration: Math.max(2, Math.min(14, Number(s.duration) || 4)),
                environment: (s.environment as StageEnvironment) || 'village',
                timeOfDay: (s.timeOfDay as TimeOfDay) || 'day',
                cameraAngle: (s.cameraAngle as StoryScene['cameraAngle']) || 'hero',
                cameraMotion: (s.cameraMotion as StoryScene['cameraMotion']) || 'push_in',
                background: 'midnight',
                animationClip: matchClipForAction(
                  (s.action as CharacterAction) || 'idle',
                  clips,
                ),
                expression: (s.expression as StoryScene['expression']) || 'happy',
                characterPosition:
                  (s.characterPosition as StoryScene['characterPosition']) || 'center',
                characterMove: (s.characterMove as StoryScene['characterMove']) || 'stay',
                sfx: (s.sfx as SfxType) || 'none',
              }),
            );
            applyDirectorOutput(
              {
                replyMessage: String(data.replyMessage || 'Aladeen built your 3D story scenes!'),
                musicMood: (data.musicMood as MusicMood) || 'adventure',
                cast: Array.isArray(data.cast)
                  ? data.cast
                  : [{ name: 'Aladeen Hero', presetId: 'hero', voice: settings.defaultVoice }],
                props: mappedProps,
                scenes: mappedScenes,
              },
              options,
            );
            setRobotState('talking');
            window.setTimeout(() => setRobotState('idle'), 2600);
            return;
          }
        }

        // Offline Roman Urdu & English fallback engine
        const offline = directStoryOffline(
          cleaned,
          modelStats?.clips ?? DEFAULT_RIG_CLIPS,
          actors,
        );
        applyDirectorOutput(offline, options);
        setRobotState('talking');
        window.setTimeout(() => setRobotState('idle'), 2400);
      } catch {
        const offline = directStoryOffline(
          cleaned,
          modelStats?.clips ?? DEFAULT_RIG_CLIPS,
          actors,
        );
        applyDirectorOutput(offline, options);
        setRobotState('talking');
        window.setTimeout(() => setRobotState('idle'), 2400);
      } finally {
        setIsAiDirecting(false);
      }
    },
    [
      actors,
      aiConfigured,
      applyDirectorOutput,
      modelStats?.clips,
      settings.defaultVoice,
      settings.geminiModel,
      settings.language,
    ],
  );

  // Voice Narration Generation
  const handleGenerateAllNarration = useCallback(async () => {
    if (scenes.length === 0) return;
    setIsGeneratingNarration(true);
    setBannerError(null);

    try {
      const updated = [...scenes];
      for (let i = 0; i < updated.length; i++) {
        setNarrationProgress(`Synthesizing scene ${i + 1} / ${updated.length}…`);
        const sc = updated[i];
        const chosenVoice = sc.voice || voiceOption;
        const resp = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: sc.text,
            voice: chosenVoice,
            language: 'en-US',
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || 'Voice generation failed.');
        if (data?.audioBase64) {
          updated[i] = { ...sc, audioWavBase64: data.audioBase64 };
        }
      }
      setScenes(updated);
      setNarrationProgress(`Ready: ${updated.length} scene voiceovers attached.`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not generate AI voiceovers.');
      setNarrationProgress(null);
    } finally {
      setIsGeneratingNarration(false);
    }
  }, [scenes, voiceOption]);

  // Story Playback Toggle
  const handleToggleStoryPlay = useCallback(() => {
    if (scenes.length === 0) return;
    if (isStoryPlaying) {
      setIsStoryPlaying(false);
      setStoryPlayheadSec(0);
      audioEngineRef.current?.stopAll();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      setSelectedSceneId(scenes[0].id);
      setStoryPlayheadSec(0);
      audioEngineRef.current?.startMusic(musicMood);
      setIsStoryPlaying(true);
    }
  }, [isStoryPlaying, musicMood, scenes]);

  // Video Render & Export
  const handleStartVideoExport = useCallback(async () => {
    if (!viewportRef.current || !audioEngineRef.current) return;
    if (isStoryPlaying) setIsStoryPlaying(false);

    setIsExportingVideo(true);
    setBannerError(null);
    setExportProgress({
      percent: 1,
      sceneIndex: 0,
      totalScenes: scenes.length,
      statusText: 'Starting video exporter…',
    });

    const controller = new AbortController();
    exportAbortRef.current = controller;

    const baseWidth = settings.resolution === '1080p' ? 1920 : 1280;
    const baseHeight = settings.resolution === '1080p' ? 1080 : 720;
    const width = exportOrientation === 'landscape' ? baseWidth : baseHeight;
    const height = exportOrientation === 'landscape' ? baseHeight : baseWidth;

    try {
      const result = await exportCartoonVideo({
        scenes,
        musicMood,
        width,
        height,
        fps: settings.fps,
        getSourceCanvas: () => viewportRef.current?.getCanvasElement() ?? null,
        prepareSceneForExport: (sc, elapsed, dt) =>
          viewportRef.current?.prepareSceneFrameForExport(sc, elapsed, dt),
        audioEngine: audioEngineRef.current,
        signal: controller.signal,
        onProgress: setExportProgress,
      });

      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
      const url = URL.createObjectURL(result.blob);
      setExportedVideoMeta(result);
      setExportedVideoUrl(url);
      setExportProgress(null);
    } catch (err) {
      if ((err as Error)?.message !== 'Export cancelled by user.') {
        setBannerError(err instanceof Error ? err.message : 'Video export failed.');
      }
      setExportProgress(null);
    } finally {
      setIsExportingVideo(false);
      exportAbortRef.current = null;
    }
  }, [
    exportOrientation,
    exportedVideoUrl,
    isStoryPlaying,
    musicMood,
    scenes,
    settings.fps,
    settings.resolution,
  ]);

  // Save / Load / Export / Import Projects
  const handleSaveProject = useCallback(
    async (silent = false) => {
      if (!silent) setIsSaving(true);
      try {
        const meta: StoredProjectMeta = {
          id: currentProjectId,
          name: projectName.trim() || 'Untitled Cartoon',
          updatedAt: Date.now(),
          storyText,
          musicMood,
          voiceOption,
          scenes,
          actors,
          props: propsList,
          lighting,
          characterType: activeActor?.sourceType ?? 'custom',
          characterSpec: activeActor?.spec ?? DEFAULT_CHARACTER_SPEC,
          characterFileName: activeActor?.fileName,
          characterFileSize: activeActor?.fileSizeBytes,
          hasCharacterBinary: Boolean(uploadedAssetRef.current),
        };
        const res = await saveProjectToStorage(meta, uploadedAssetRef.current);
        await refreshStorageStats();
        if (!silent) {
          setSaveFeedback(res.warning || 'Project saved offline in browser storage.');
        }
      } catch (err) {
        if (!silent) {
          setBannerError(err instanceof Error ? err.message : 'Save failed.');
        }
      } finally {
        if (!silent) setIsSaving(false);
      }
    },
    [
      activeActor,
      actors,
      currentProjectId,
      lighting,
      musicMood,
      projectName,
      propsList,
      refreshStorageStats,
      scenes,
      storyText,
      voiceOption,
    ],
  );

  const handleLoadProject = useCallback(async (proj: StoredProjectMeta, silent = false) => {
    setIsStoryPlaying(false);
    setCurrentProjectId(proj.id);
    setProjectName(proj.name);
    setStoryText(proj.storyText);
    setMusicMood(proj.musicMood);
    setVoiceOption(proj.voiceOption);
    setScenes(proj.scenes.length > 0 ? proj.scenes : splitStoryIntoScenes(proj.storyText, DEFAULT_RIG_CLIPS));
    setSelectedSceneId(proj.scenes[0]?.id ?? '');
    setLighting(proj.lighting ?? DEFAULT_LIGHTING);
    setPropsList(proj.props ?? []);

    if (proj.actors && proj.actors.length > 0) {
      setActors(proj.actors);
      setSelectedTarget({ kind: 'actor', id: proj.actors[0].id });
    } else if (proj.characterSpec) {
      const a: SceneActor = {
        id: 'actor-restored-1',
        name: proj.characterSpec.characterName,
        sourceType: proj.characterType === 'uploaded' ? 'uploaded' : 'custom',
        spec: proj.characterSpec,
        position: [0, 0, 0],
        rotationY: 0,
        scale: 1,
        voice: proj.voiceOption,
        fileName: proj.characterFileName,
        fileSizeBytes: proj.characterFileSize,
      };
      setActors([a]);
      setSelectedTarget({ kind: 'actor', id: a.id });
    }

    if (proj.characterType === 'uploaded' && proj.hasCharacterBinary) {
      const asset = await loadProjectAsset(proj.id);
      if (asset) {
        uploadedAssetRef.current = asset;
        await viewportRef.current?.loadUploadedBuffer(
          asset.buffer,
          asset.fileName,
          asset.fileSize,
          proj.actors?.[0]?.id ?? 'actor-restored-1',
        );
      }
    }

    if (!silent) {
      setSaveFeedback(`Loaded "${proj.name}"`);
    }
  }, []);

  const handleNewProject = useCallback(() => {
    recordHistory();
    const id = `proj-${Date.now()}`;
    const starter: SceneActor = {
      id: `actor-${Date.now()}`,
      name: 'Aladeen Hero',
      sourceType: 'custom',
      spec: { ...DEFAULT_CHARACTER_SPEC },
      position: [0, 0, 0],
      rotationY: 0,
      scale: 1,
      voice: settings.defaultVoice,
    };
    const starterScene = splitStoryIntoScenes(
      'Aladeen Hero walked into the sunny village.',
      DEFAULT_RIG_CLIPS,
    )[0];
    setCurrentProjectId(id);
    setProjectName('New 3D Story');
    setStoryText('Aladeen Hero walked into the sunny village.');
    setActors([starter]);
    setPropsList([]);
    setScenes(starterScene ? [starterScene] : []);
    setSelectedSceneId(starterScene?.id ?? '');
    setSelectedTarget({ kind: 'actor', id: starter.id });
    setSaveFeedback('Created new blank project.');
  }, [recordHistory, settings.defaultVoice]);

  const handleExportProjectJson = useCallback(() => {
    const meta: StoredProjectMeta = {
      id: currentProjectId,
      name: projectName,
      updatedAt: Date.now(),
      storyText,
      musicMood,
      voiceOption,
      scenes,
      actors,
      props: propsList,
      lighting,
      characterType: 'custom',
      characterSpec: activeActor?.spec,
      hasCharacterBinary: false,
    };
    const json = serializeProjectToJson(meta);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.aladeen3d.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [
    activeActor?.spec,
    actors,
    currentProjectId,
    lighting,
    musicMood,
    projectName,
    propsList,
    scenes,
    storyText,
    voiceOption,
  ]);

  const currentStageEnv: StageEnvironment = manualEnv ?? activeScene?.environment ?? 'village';
  const currentStageTod: TimeOfDay = manualTod ?? activeScene?.timeOfDay ?? 'day';

  const leftSidebarEl = (
    <LeftAssetSidebar
      activeSection={leftSection}
      actors={actors}
      propsList={propsList}
      selectedTarget={selectedTarget}
      characterLibrary={characterLibrary}
      environment={currentStageEnv}
      timeOfDay={currentStageTod}
      projectName={projectName}
      projects={projects}
      currentProjectId={currentProjectId}
      isSaving={isSaving}
      saveFeedback={saveFeedback}
      storageInfo={storageInfo}
      isExportingGlb={isExportingGlb}
      onSectionChange={setLeftSection}
      onSelectTarget={(t) => {
        setSelectedTarget(t);
        if (t?.kind === 'prop') setRightSection('object');
        else if (t?.kind === 'actor') setRightSection('character');
      }}
      onAddActorFromPreset={handleAddActorFromPreset}
      onAddActorFromLibrary={handleAddActorFromLibrary}
      onDeleteLibraryEntry={async (id) => {
        await deleteCharacterFromLibrary(id);
        await refreshStorageStats();
      }}
      onDuplicateActor={handleDuplicateActor}
      onDeleteActor={handleDeleteActor}
      onAddProp={handleAddProp}
      onDuplicateProp={handleDuplicateProp}
      onDeleteProp={handleDeleteProp}
      onTogglePropVisible={(propId) => {
        recordHistory();
        setPropsList((prev) =>
          prev.map((p) => (p.id === propId ? { ...p, visible: !p.visible } : p)),
        );
      }}
      onUpdatePropMaterial={(propId, patch) => {
        setPropsList((prev) => prev.map((p) => (p.id === propId ? { ...p, ...patch } : p)));
      }}
      onEnvironmentChange={(env) => {
        setManualEnv(env);
        if (activeScene) {
          setScenes((prev) =>
            prev.map((s) => (s.id === activeScene.id ? { ...s, environment: env } : s)),
          );
        }
      }}
      onTimeOfDayChange={(tod) => {
        setManualTod(tod);
        if (activeScene) {
          setScenes((prev) =>
            prev.map((s) => (s.id === activeScene.id ? { ...s, timeOfDay: tod } : s)),
          );
        }
      }}
      onProjectNameChange={setProjectName}
      onSaveProject={() => void handleSaveProject(false)}
      onNewProject={handleNewProject}
      onLoadSampleProject={() => {
        void handleLoadProject(createSampleMotuPatluProject());
      }}
      onLoadProject={(p) => void handleLoadProject(p)}
      onDuplicateProject={async (p) => {
        const copy: StoredProjectMeta = {
          ...p,
          id: `proj-${Date.now()}`,
          name: `${p.name} (Copy)`,
          updatedAt: Date.now(),
        };
        await saveProjectToStorage(copy);
        await refreshStorageStats();
      }}
      onDeleteProject={async (id) => {
        await deleteProjectFromStorage(id);
        await refreshStorageStats();
      }}
      onExportProjectJson={handleExportProjectJson}
      onImportProjectJsonClick={() => jsonFileInputRef.current?.click()}
      onImportGlbClick={() => glbFileInputRef.current?.click()}
      onExportGlb={(scope) => void handleExportGlb(scope)}
    />
  );

  const rightInspectorEl = (
    <RightInspectorSidebar
      activeSection={rightSection}
      selectedTarget={selectedTarget}
      activeActor={activeActor}
      selectedProp={selectedProp}
      modelStats={modelStats}
      activeScene={activeScene}
      scenes={scenes}
      lighting={lighting}
      settings={settings}
      aiConfigured={aiConfigured}
      isGeneratingFromPhoto={isGeneratingFromPhoto}
      activeClipName={activeClipName}
      playbackStatus={playbackStatus}
      playbackSpeed={playbackSpeed}
      loopEnabled={loopEnabled}
      currentTime={currentTime}
      clipDuration={clipDuration}
      musicMood={musicMood}
      customMusicName={customMusicName}
      voiceOption={voiceOption}
      useBrowserSpeechFallback={useBrowserSpeechFallback}
      isGeneratingNarration={isGeneratingNarration}
      narrationProgress={narrationProgress}
      exportCaps={exportCaps}
      exportOrientation={exportOrientation}
      isExportingVideo={isExportingVideo}
      exportProgress={exportProgress}
      exportedVideoUrl={exportedVideoUrl}
      exportedVideoMeta={exportedVideoMeta}
      onSectionChange={setRightSection}
      onUpdateActor={(actorId, patch) => {
        setActors((prev) => prev.map((a) => (a.id === actorId ? { ...a, ...patch } : a)));
      }}
      onUpdateActorSpec={(actorId, patch) => {
        setActors((prev) =>
          prev.map((a) =>
            a.id === actorId
              ? {
                  ...a,
                  sourceType: 'custom',
                  name: patch.characterName ?? a.name,
                  spec: { ...a.spec, ...patch },
                }
              : a,
          ),
        );
      }}
      onApplyPresetToActor={(actorId, presetId) => {
        recordHistory();
        const preset = CHARACTER_PRESETS.find((p) => p.id === presetId) ?? CHARACTER_PRESETS[0];
        setActors((prev) =>
          prev.map((a) =>
            a.id === actorId
              ? { ...a, sourceType: 'custom', name: preset.spec.characterName, spec: { ...preset.spec } }
              : a,
          ),
        );
      }}
      onSaveCharacterToLibrary={async (spec) => {
        await saveCharacterToLibrary(spec);
        await refreshStorageStats();
        setSaveFeedback(`Saved "${spec.characterName}" to your Character Library.`);
      }}
      onDuplicateActor={handleDuplicateActor}
      onDeleteActor={handleDeleteActor}
      onUpdateProp={(propId, patch) => {
        setPropsList((prev) => prev.map((p) => (p.id === propId ? { ...p, ...patch } : p)));
      }}
      onDuplicateProp={handleDuplicateProp}
      onDeleteProp={handleDeleteProp}
      onPhotoTo3D={(f, mode) => void handlePhotoTo3D(f, mode)}
      onSelectClip={(clip) => {
        setActiveClipName(clip);
        setPlaybackStatus('playing');
        if (activeScene) {
          setScenes((prev) =>
            prev.map((s) => (s.id === activeScene.id ? { ...s, animationClip: clip } : s)),
          );
        }
      }}
      onSpeedChange={setPlaybackSpeed}
      onToggleLoop={() => setLoopEnabled((v) => !v)}
      onSeek={(sec) => viewportRef.current?.seekTo(sec)}
      onUpdateScene={(sceneId, patch) => {
        setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)));
      }}
      onDeleteScene={(sceneId) => {
        if (scenes.length <= 1) return;
        recordHistory();
        const filtered = scenes.filter((s) => s.id !== sceneId);
        setScenes(filtered);
        if (selectedSceneId === sceneId && filtered[0]) {
          setSelectedSceneId(filtered[0].id);
        }
      }}
      onUpdateLighting={(patch) => setLighting((prev) => ({ ...prev, ...patch }))}
      onMusicMoodChange={setMusicMood}
      onUploadCustomMusic={async (file) => {
        try {
          const name = await audioEngineRef.current?.loadCustomMusicFile(file);
          if (name) {
            setCustomMusicName(name);
            if (musicMood === 'none') setMusicMood('cheerful');
          }
        } catch {
          setBannerError('Could not decode uploaded audio file. Try MP3 or WAV.');
        }
      }}
      onClearCustomMusic={() => {
        audioEngineRef.current?.clearCustomMusic();
        setCustomMusicName(null);
      }}
      onTestSfx={(sfx) => audioEngineRef.current?.playSfx(sfx)}
      onVoiceOptionChange={setVoiceOption}
      onToggleBrowserSpeech={() => setUseBrowserSpeechFallback((v) => !v)}
      onGenerateAllNarration={() => void handleGenerateAllNarration()}
      onSaveSceneMicAudio={(sceneId, base64) => {
        setScenes((prev) =>
          prev.map((s) => (s.id === sceneId ? { ...s, audioWavBase64: base64 } : s)),
        );
      }}
      onOrientationChange={setExportOrientation}
      onStartVideoExport={() => void handleStartVideoExport()}
      onCancelVideoExport={() => exportAbortRef.current?.abort()}
    />
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#070B14] text-slate-100 overflow-hidden">
      <input
        ref={glbFileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleLoadGlbFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) {
            try {
              const imported = parseImportedProjectJson(await f.text());
              await handleLoadProject(imported);
              await saveProjectToStorage(imported);
              await refreshStorageStats();
            } catch (err) {
              setBannerError(err instanceof Error ? err.message : 'Invalid project JSON.');
            }
          }
          e.target.value = '';
        }}
      />

      {/* Top Studio Header */}
      <header className="h-12 shrink-0 px-2.5 sm:px-4 bg-[#0A1120] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-950/60 shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xs sm:text-sm font-bold tracking-tight text-white truncate">
              ALADEEN 3D STUDIO
            </h1>
            <p className="hidden sm:block text-[10px] text-slate-400 truncate max-w-[200px]">
              {projectName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            disabled={history.past.length === 0}
            onClick={handleUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-35 text-slate-200 flex items-center justify-center gap-1 text-xs"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Undo</span>
          </button>

          <button
            type="button"
            disabled={history.future.length === 0}
            onClick={handleRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-35 text-slate-200 flex items-center justify-center gap-1 text-xs"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Redo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setMobilePane('ai');
              } else {
                setAssistantOpen((v) => !v);
              }
            }}
            className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
              assistantOpen
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'bg-blue-600/20 hover:bg-blue-600/30 text-blue-200 border-blue-500/40'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Aladeen AI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRightSection('camera');
              setMobilePane('inspector');
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Video</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveProject(false)}
            aria-label="Save project"
            className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">{isSaving ? 'Saving…' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open studio settings"
            className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {bannerError && (
        <div className="shrink-0 bg-amber-950/90 border-b border-amber-500/40 px-3 py-2 flex items-center justify-between gap-2 text-xs text-amber-100">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">{bannerError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            aria-label="Dismiss alert"
            className="p-1 hover:bg-amber-900 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workstation Area */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:block w-[275px] xl:w-[295px] shrink-0 h-full overflow-hidden">
          {leftSidebarEl}
        </aside>

        {/* Center 3D Stage + Timeline */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <div className="relative flex-1 min-h-[230px] lg:min-h-0">
            <Viewport3D
              ref={viewportRef}
              actors={actors}
              propsList={propsList}
              selectedTarget={selectedTarget}
              gizmoMode={gizmoMode}
              lighting={lighting}
              environment={currentStageEnv}
              timeOfDay={currentStageTod}
              cameraAngle={activeScene?.cameraAngle ?? 'hero'}
              cameraMotion={activeScene?.cameraMotion ?? 'static'}
              expression={activeScene?.expression ?? activeActor?.spec.defaultExpression ?? 'happy'}
              characterPosition={activeScene?.characterPosition ?? 'center'}
              characterMove={activeScene?.characterMove ?? 'stay'}
              activeClipName={activeClipName}
              playbackStatus={playbackStatus}
              playbackSpeed={playbackSpeed}
              loopEnabled={loopEnabled}
              subtitleText={isStoryPlaying ? activeScene?.text ?? null : null}
              activeSceneLabel={activeScene?.title ?? null}
              activeSpeakerName={activeScene?.speakerName ?? null}
              isStoryPlaying={isStoryPlaying}
              sceneDurationSec={activeScene?.duration ?? 5}
              modelStats={modelStats}
              graphicsQuality={settings.graphicsQuality}
              onGraphicsQualityChange={(quality) => {
                const next = { ...settings, graphicsQuality: quality };
                setSettings(next);
                saveStudioSettings(next);
              }}
              onSelectTarget={(t) => {
                setSelectedTarget(t);
                if (t?.kind === 'prop') setRightSection('object');
              }}
              onGizmoModeChange={setGizmoMode}
              onActorTransformCommit={(actorId, pos, rotY, scale) => {
                recordHistory();
                setActors((prev) =>
                  prev.map((a) =>
                    a.id === actorId ? { ...a, position: pos, rotationY: rotY, scale } : a,
                  ),
                );
              }}
              onPropTransformCommit={(propId, pos, rot, scale) => {
                recordHistory();
                setPropsList((prev) =>
                  prev.map((p) =>
                    p.id === propId ? { ...p, position: pos, rotation: rot, scale } : p,
                  ),
                );
              }}
              onModelLoaded={handleModelLoaded}
              onModelError={setBannerError}
              onPlaybackStatusChange={setPlaybackStatus}
              onTimeUpdate={(t, dur) => {
                setCurrentTime(t);
                setClipDuration(dur);
              }}
              onUploadClick={() => glbFileInputRef.current?.click()}
              onToggleStoryPlay={handleToggleStoryPlay}
              canPlayStory={scenes.length > 0}
              onDropGlbFile={(f) => void handleLoadGlbFile(f)}
            />
          </div>

          {/* Desktop Inline Aladeen AI Story Director Bar */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-[#0C1426] border-t border-blue-500/25 shrink-0">
            <RobotFace state={robotState} compact />
            <input
              type="text"
              value={robotPrompt}
              dir="auto"
              onChange={(e) => setRobotPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isAiDirecting && robotPrompt.trim()) {
                  void runAladeenDirector(robotPrompt, { updateCast: true, updateScenes: true });
                }
              }}
              placeholder="Aladeen, meri story ki 3D animation bana do (Roman Urdu or English)…"
              className="flex-1 min-w-0 rounded-xl bg-[#060A13] border border-slate-700 focus:border-blue-500 focus:outline-none px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="button"
              disabled={isAiDirecting || !robotPrompt.trim()}
              onClick={() =>
                void runAladeenDirector(robotPrompt, { updateCast: true, updateScenes: true })
              }
              className="min-h-[34px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAiDirecting ? 'Directing…' : 'Create 3D Story'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAssistantOpen((v) => !v)}
              className="min-h-[34px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-200 text-xs font-medium whitespace-nowrap shrink-0 border border-white/10"
            >
              Full AI Panel
            </button>
          </div>

          <TimelineDock
            scenes={scenes}
            selectedSceneId={activeScene?.id ?? ''}
            isStoryPlaying={isStoryPlaying}
            storyPlayheadSec={storyPlayheadSec}
            onSelectScene={(id) => {
              setSelectedSceneId(id);
              setIsStoryPlaying(false);
            }}
            onAddScene={() => {
              recordHistory();
              const next: StoryScene = {
                id: `scene-${Date.now()}`,
                title: `Scene ${scenes.length + 1}`,
                text: 'Characters talk and plan their next adventure.',
                duration: 4,
                environment: currentStageEnv,
                timeOfDay: currentStageTod,
                cameraAngle: 'hero',
                cameraMotion: 'push_in',
                background: 'midnight',
                animationClip: matchClipForAction('talk', modelStats?.clips ?? DEFAULT_RIG_CLIPS),
                expression: 'happy',
                characterPosition: 'center',
                characterMove: 'stay',
                sfx: 'none',
              };
              setScenes((prev) => [...prev, next]);
              setSelectedSceneId(next.id);
            }}
            onToggleStoryPlay={handleToggleStoryPlay}
            onStopStory={() => {
              setIsStoryPlaying(false);
              setStoryPlayheadSec(0);
              audioEngineRef.current?.stopAll();
            }}
          />

          {/* Mobile Drawer Body (Aladeen AI / Library / Inspector & Export) */}
          <div className="lg:hidden h-[36vh] min-h-[225px] overflow-hidden border-t border-white/10">
            {mobilePane === 'ai' ? (
              <AladeenAssistant
                open={true}
                embedded={true}
                robotState={robotState}
                promptText={robotPrompt}
                replyMessage={robotReply}
                taskSteps={robotTasks}
                aiConfigured={aiConfigured}
                isBusy={isAiDirecting}
                canPreview={scenes.length > 0}
                onToggleOpen={() => setMobilePane('inspector')}
                onPromptChange={setRobotPrompt}
                onGenerateStory={(p) =>
                  void runAladeenDirector(p, { updateCast: true, updateScenes: true })
                }
                onCreateCharacters={(p) =>
                  void runAladeenDirector(p, { updateCast: true, updateScenes: false })
                }
                onBuildScenes={(p) =>
                  void runAladeenDirector(p, { updateCast: false, updateScenes: true })
                }
                onAnimateStory={() => {
                  if (scenes[0]) {
                    setSelectedSceneId(scenes[0].id);
                    setPlaybackStatus('playing');
                    setRobotReply('Animations synced across all scenes and characters!');
                  }
                }}
                onPreviewStory={handleToggleStoryPlay}
                onRenderVideo={() => {
                  setRightSection('camera');
                  setMobilePane('inspector');
                  void handleStartVideoExport();
                }}
              />
            ) : mobilePane === 'assets' ? (
              leftSidebarEl
            ) : (
              rightInspectorEl
            )}
          </div>
        </main>

        {/* Desktop Right Inspector */}
        <aside className="hidden lg:block w-[305px] xl:w-[330px] shrink-0 h-full overflow-hidden">
          {rightInspectorEl}
        </aside>
      </div>

      {/* Mobile Bottom Thumb Switcher */}
      <nav
        aria-label="Mobile Studio Controls"
        className="lg:hidden shrink-0 h-12 pb-safe bg-[#0A1120] border-t border-white/10 grid grid-cols-3 gap-1 px-2 py-1"
      >
        <button
          type="button"
          onClick={() => setMobilePane('ai')}
          className={`rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
            mobilePane === 'ai' ? 'bg-blue-600 text-white' : 'text-cyan-300'
          }`}
        >
          <Bot className="w-4 h-4 shrink-0" />
          <span>Aladeen AI</span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane('assets')}
          className={`rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
            mobilePane === 'assets' ? 'bg-blue-600 text-white' : 'text-slate-300'
          }`}
        >
          <Box className="w-4 h-4 shrink-0" />
          <span>Library</span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane('inspector')}
          className={`rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
            mobilePane === 'inspector' ? 'bg-blue-600 text-white' : 'text-slate-300'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span>Edit & Export</span>
        </button>
      </nav>

      {/* Desktop Floating Aladeen AI Robot Assistant */}
      <div className="hidden lg:block">
        <AladeenAssistant
          open={assistantOpen}
          robotState={robotState}
          promptText={robotPrompt}
          replyMessage={robotReply}
          taskSteps={robotTasks}
          aiConfigured={aiConfigured}
          isBusy={isAiDirecting}
          canPreview={scenes.length > 0}
          onToggleOpen={() => setAssistantOpen((v) => !v)}
          onPromptChange={setRobotPrompt}
          onGenerateStory={(p) =>
            void runAladeenDirector(p, { updateCast: true, updateScenes: true })
          }
          onCreateCharacters={(p) =>
            void runAladeenDirector(p, { updateCast: true, updateScenes: false })
          }
          onBuildScenes={(p) =>
            void runAladeenDirector(p, { updateCast: false, updateScenes: true })
          }
          onAnimateStory={() => {
            if (scenes[0]) {
              setSelectedSceneId(scenes[0].id);
              setPlaybackStatus('playing');
              setRobotReply('Animations synced across all scenes and characters!');
            }
          }}
          onPreviewStory={() => {
            setAssistantOpen(false);
            handleToggleStoryPlay();
          }}
          onRenderVideo={() => {
            setAssistantOpen(false);
            setRightSection('camera');
            void handleStartVideoExport();
          }}
        />
      </div>

      {/* Settings Dialog */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        aiConfigured={aiConfigured}
        storageInfo={storageInfo}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={(patch) => {
          const next = { ...settings, ...patch };
          setSettings(next);
          saveStudioSettings(next);
          if (patch.defaultVoice) setVoiceOption(patch.defaultVoice);
        }}
        onClearStorage={async () => {
          await clearAllStudioStorage();
          await refreshStorageStats();
          setSaveFeedback('Cleared all local cached projects & character library.');
        }}
      />
    </div>
  );
}
