import { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Clapperboard,
  Copy,
  Download,
  Film,
  ImagePlus,
  Mic,
  Music,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AccessoryStyle,
  BodyBuild,
  CameraAngle,
  CameraMotion,
  CharacterAppearanceSpec,
  CharacterMove,
  CharacterPosition,
  CharacterPresetId,
  FaceShape,
  FacialExpression,
  FacialHairStyle,
  HairStyle,
  LightingSettings,
  ModelStats,
  MusicMood,
  OutfitStyle,
  PlaybackStatus,
  RightInspectorSection,
  SceneActor,
  ScenePropObject,
  SfxType,
  StoryScene,
  StudioSettings,
  VoiceOption,
} from '../types/studio';
import { CHARACTER_PRESETS } from '../three/cartoonCharacterBuilder';
import type { SelectedStageTarget } from './Viewport3D';
import type {
  VideoExportCapabilities,
  VideoExportProgress,
  VideoExportResult,
} from '../utils/videoExporter';

interface RightInspectorSidebarProps {
  activeSection: RightInspectorSection;
  selectedTarget: SelectedStageTarget;
  activeActor: SceneActor | null;
  selectedProp: ScenePropObject | null;
  modelStats: ModelStats | null;
  activeScene: StoryScene | null;
  scenes: StoryScene[];
  lighting: LightingSettings;
  settings: StudioSettings;
  aiConfigured: boolean;
  isGeneratingFromPhoto: boolean;
  activeClipName: string | null;
  playbackStatus: PlaybackStatus;
  playbackSpeed: number;
  loopEnabled: boolean;
  currentTime: number;
  clipDuration: number;
  musicMood: MusicMood;
  customMusicName: string | null;
  voiceOption: VoiceOption;
  useBrowserSpeechFallback: boolean;
  isGeneratingNarration: boolean;
  narrationProgress: string | null;
  exportCaps: VideoExportCapabilities | null;
  exportOrientation: 'landscape' | 'portrait';
  isExportingVideo: boolean;
  exportProgress: VideoExportProgress | null;
  exportedVideoUrl: string | null;
  exportedVideoMeta: VideoExportResult | null;
  onSectionChange: (s: RightInspectorSection) => void;
  onUpdateActor: (actorId: string, patch: Partial<SceneActor>) => void;
  onUpdateActorSpec: (actorId: string, patch: Partial<CharacterAppearanceSpec>) => void;
  onApplyPresetToActor: (actorId: string, presetId: CharacterPresetId) => void;
  onSaveCharacterToLibrary: (spec: CharacterAppearanceSpec) => void;
  onDuplicateActor: (actorId: string) => void;
  onDeleteActor: (actorId: string) => void;
  onUpdateProp: (propId: string, patch: Partial<ScenePropObject>) => void;
  onDuplicateProp: (propId: string) => void;
  onDeleteProp: (propId: string) => void;
  onPhotoTo3D: (file: File, mode: 'ai' | 'offline') => void;
  onSelectClip: (clipName: string | null) => void;
  onSpeedChange: (speed: number) => void;
  onToggleLoop: () => void;
  onSeek: (sec: number) => void;
  onUpdateScene: (sceneId: string, patch: Partial<StoryScene>) => void;
  onDeleteScene: (sceneId: string) => void;
  onUpdateLighting: (patch: Partial<LightingSettings>) => void;
  onMusicMoodChange: (mood: MusicMood) => void;
  onUploadCustomMusic: (file: File) => void;
  onClearCustomMusic: () => void;
  onTestSfx: (sfx: SfxType) => void;
  onVoiceOptionChange: (voice: VoiceOption) => void;
  onToggleBrowserSpeech: () => void;
  onGenerateAllNarration: () => void;
  onSaveSceneMicAudio: (sceneId: string, base64: string) => void;
  onOrientationChange: (o: 'landscape' | 'portrait') => void;
  onStartVideoExport: () => void;
  onCancelVideoExport: () => void;
}

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'short_spiky', label: 'Short Spiky' },
  { id: 'curly_afro', label: 'Curly Afro' },
  { id: 'long_flowing', label: 'Long Flowing' },
  { id: 'bob', label: 'Classic Bob' },
  { id: 'hijab', label: 'Headscarf / Hijab' },
  { id: 'cap', label: 'Baseball Cap' },
  { id: 'crown', label: 'Royal Crown' },
  { id: 'bald', label: 'Clean Bald' },
];

const OUTFIT_OPTIONS: Array<{ id: OutfitStyle; label: string }> = [
  { id: 'jacket', label: 'Hero Jacket' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tshirt', label: 'T-Shirt / Tunic' },
  { id: 'robe', label: 'Long Robe' },
  { id: 'dress', label: 'Dress' },
];

const EXPRESSIONS: FacialExpression[] = ['neutral', 'happy', 'surprised', 'sad', 'angry'];
const CAMERA_ANGLES: Array<{ id: CameraAngle; label: string }> = [
  { id: 'hero', label: '3/4 Hero' },
  { id: 'front', label: 'Front' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'wide', label: 'Wide' },
  { id: 'low', label: 'Low Angle' },
];
const CAMERA_MOTIONS: Array<{ id: CameraMotion; label: string }> = [
  { id: 'static', label: 'Static' },
  { id: 'push_in', label: 'Push In' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'pan_right', label: 'Pan Right' },
];
const SFX_OPTIONS: Array<{ id: SfxType; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'pop', label: 'Pop' },
  { id: 'whoosh', label: 'Whoosh' },
  { id: 'footsteps', label: 'Footsteps' },
  { id: 'horn', label: 'Bike Horn' },
  { id: 'cheer', label: 'Cheer' },
];

export function RightInspectorSidebar({
  activeSection,
  selectedTarget,
  activeActor,
  selectedProp,
  modelStats,
  activeScene,
  scenes,
  lighting,
  settings,
  aiConfigured,
  isGeneratingFromPhoto,
  activeClipName,
  playbackSpeed,
  loopEnabled,
  currentTime,
  clipDuration,
  musicMood,
  customMusicName,
  voiceOption,
  useBrowserSpeechFallback,
  isGeneratingNarration,
  narrationProgress,
  exportCaps,
  exportOrientation,
  isExportingVideo,
  exportProgress,
  exportedVideoUrl,
  exportedVideoMeta,
  onSectionChange,
  onUpdateActor,
  onUpdateActorSpec,
  onApplyPresetToActor,
  onSaveCharacterToLibrary,
  onDuplicateActor,
  onDeleteActor,
  onUpdateProp,
  onDuplicateProp,
  onDeleteProp,
  onPhotoTo3D,
  onSelectClip,
  onSpeedChange,
  onToggleLoop,
  onSeek,
  onUpdateScene,
  onDeleteScene,
  onUpdateLighting,
  onMusicMoodChange,
  onUploadCustomMusic,
  onClearCustomMusic,
  onTestSfx,
  onVoiceOptionChange,
  onToggleBrowserSpeech,
  onGenerateAllNarration,
  onSaveSceneMicAudio,
  onOrientationChange,
  onStartVideoExport,
  onCancelVideoExport,
}: RightInspectorSidebarProps) {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const [photoMode, setPhotoMode] = useState<'ai' | 'offline'>('offline');
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const toggleMicRecord = async () => {
    if (!activeScene) return;
    if (isRecordingMic && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecordingMic(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicNote('Microphone recording is unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const arr = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
        onSaveSceneMicAudio(activeScene.id, btoa(binary));
        setMicNote(`Saved voice recording to "${activeScene.title}".`);
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecordingMic(true);
      setMicNote('Recording mic audio… click Stop when done.');
    } catch {
      setMicNote('Microphone permission denied or no mic connected.');
    }
  };

  const TABS: Array<{ id: RightInspectorSection; label: string; icon: typeof Sliders }> = [
    { id: 'object', label: 'Object', icon: Sliders },
    { id: 'character', label: 'Char', icon: User },
    { id: 'animation', label: 'Anim', icon: Clapperboard },
    { id: 'camera', label: 'Export', icon: Film },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0B1221] border-l border-white/10">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPhotoTo3D(f, photoMode);
          e.target.value = '';
        }}
      />
      <input
        ref={musicInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadCustomMusic(f);
          e.target.value = '';
        }}
      />

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-[#0F172A] border-b border-white/10 shrink-0">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSectionChange(tab.id)}
              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-4 text-xs">
        {/* OBJECT PROPERTIES TAB */}
        {activeSection === 'object' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Object Transform & Properties
            </h3>
            {selectedTarget?.kind === 'actor' && activeActor && (
              <div className="space-y-3 rounded-xl bg-slate-900/75 border border-white/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-blue-300">Actor: {activeActor.name}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateActor(activeActor.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Duplicate actor"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteActor(activeActor.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                      title="Remove actor"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Position (X / Y / Z)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((axis) => (
                      <input
                        key={axis}
                        type="number"
                        step={0.1}
                        value={activeActor.position[axis]}
                        onChange={(e) => {
                          const next = [...activeActor.position] as [number, number, number];
                          next[axis] = Number(e.target.value) || 0;
                          onUpdateActor(activeActor.id, { position: next });
                        }}
                        className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 font-mono-num text-xs text-slate-100"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Rotation Y (rad)</span>
                    <span className="font-mono-num">{activeActor.rotationY.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-3.14}
                    max={3.14}
                    step={0.05}
                    value={activeActor.rotationY}
                    onChange={(e) =>
                      onUpdateActor(activeActor.id, { rotationY: Number(e.target.value) })
                    }
                    className="w-full accent-blue-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Uniform Scale</span>
                    <span className="font-mono-num">{activeActor.scale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.2}
                    step={0.05}
                    value={activeActor.scale}
                    onChange={(e) =>
                      onUpdateActor(activeActor.id, { scale: Number(e.target.value) })
                    }
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}

            {selectedTarget?.kind === 'prop' && selectedProp && (
              <div className="space-y-3 rounded-xl bg-slate-900/75 border border-white/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={selectedProp.name}
                    onChange={(e) => onUpdateProp(selectedProp.id, { name: e.target.value })}
                    className="flex-1 rounded-lg bg-[#060A13] border border-slate-700 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                  />
                  <button
                    type="button"
                    onClick={() => onDuplicateProp(selectedProp.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Duplicate object"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProp(selectedProp.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-400"
                    title="Delete object"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Position (X / Y / Z)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((axis) => (
                      <input
                        key={axis}
                        type="number"
                        step={0.1}
                        value={selectedProp.position[axis]}
                        onChange={(e) => {
                          const next = [...selectedProp.position] as [number, number, number];
                          next[axis] = Number(e.target.value) || 0;
                          onUpdateProp(selectedProp.id, { position: next });
                        }}
                        className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 font-mono-num text-xs text-slate-100"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Rotation (X / Y / Z)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((axis) => (
                      <input
                        key={axis}
                        type="number"
                        step={0.1}
                        value={selectedProp.rotation[axis]}
                        onChange={(e) => {
                          const next = [...selectedProp.rotation] as [number, number, number];
                          next[axis] = Number(e.target.value) || 0;
                          onUpdateProp(selectedProp.id, { rotation: next });
                        }}
                        className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 font-mono-num text-xs text-slate-100"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Scale (X / Y / Z)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((axis) => (
                      <input
                        key={axis}
                        type="number"
                        step={0.1}
                        min={0.1}
                        value={selectedProp.scale[axis]}
                        onChange={(e) => {
                          const next = [...selectedProp.scale] as [number, number, number];
                          next[axis] = Math.max(0.1, Number(e.target.value) || 1);
                          onUpdateProp(selectedProp.id, { scale: next });
                        }}
                        className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 font-mono-num text-xs text-slate-100"
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[11px] text-slate-400">Prop Color</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedProp.color}
                      onChange={(e) => onUpdateProp(selectedProp.id, { color: e.target.value })}
                      className="w-8 h-6 bg-transparent border border-slate-700 rounded cursor-pointer"
                    />
                    <span className="font-mono-num text-[11px] text-slate-300">{selectedProp.color}</span>
                  </div>
                </div>
              </div>
            )}

            {!selectedTarget && (
              <p className="text-slate-400 bg-slate-900/60 border border-white/5 rounded-xl p-3">
                Tap any character or 3D object on stage to inspect and transform it.
              </p>
            )}
          </div>
        )}

        {/* CHARACTER CREATOR TAB */}
        {activeSection === 'character' && activeActor && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Character Creator
              </h3>
              <button
                type="button"
                onClick={() => onSaveCharacterToLibrary(activeActor.spec)}
                className="min-h-[32px] px-2.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/35 text-blue-200 text-[11px] font-semibold flex items-center gap-1"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save to Library</span>
              </button>
            </div>

            {/* Preset Quick Picker */}
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Apply Original Preset</label>
              <select
                value={activeActor.spec.presetId || 'hero'}
                onChange={(e) =>
                  onApplyPresetToActor(activeActor.id, e.target.value as CharacterPresetId)
                }
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 px-3 py-2 text-slate-100"
              >
                {CHARACTER_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Character Name</label>
              <input
                type="text"
                value={activeActor.spec.characterName}
                onChange={(e) =>
                  onUpdateActorSpec(activeActor.id, { characterName: e.target.value })
                }
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 px-3 py-2 text-slate-100"
              />
            </div>

            {/* Body Proportions */}
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
              <p className="text-[11px] font-semibold text-blue-300">Body & Face Proportions</p>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Height</span>
                  <span className="font-mono-num">{(activeActor.spec.heightScale ?? 1).toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.35}
                  step={0.05}
                  value={activeActor.spec.heightScale ?? 1}
                  onChange={(e) =>
                    onUpdateActorSpec(activeActor.id, { heightScale: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Body Width (Thin ↔ Fat)</span>
                  <span className="font-mono-num">{(activeActor.spec.bodyWidth ?? 1).toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.55}
                  step={0.05}
                  value={activeActor.spec.bodyWidth ?? 1}
                  onChange={(e) => {
                    const bw = Number(e.target.value);
                    const autoBuild: BodyBuild =
                      bw >= 1.25 ? 'fat' : bw <= 0.85 ? 'slim' : 'average';
                    onUpdateActorSpec(activeActor.id, { bodyWidth: bw, bodyBuild: autoBuild });
                  }}
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Head Size</span>
                  <span className="font-mono-num">{(activeActor.spec.headScale ?? 1).toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={activeActor.spec.headScale ?? 1}
                  onChange={(e) =>
                    onUpdateActorSpec(activeActor.id, { headScale: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Face Shape</label>
                  <select
                    value={activeActor.spec.faceShape ?? 'oval'}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, { faceShape: e.target.value as FaceShape })
                    }
                    className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    <option value="oval">Oval</option>
                    <option value="round">Round</option>
                    <option value="square">Square</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Hair / Hat</label>
                  <select
                    value={activeActor.spec.hairStyle}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, { hairStyle: e.target.value as HairStyle })
                    }
                    className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    {HAIR_OPTIONS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Outfit</label>
                  <select
                    value={activeActor.spec.outfitStyle}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, { outfitStyle: e.target.value as OutfitStyle })
                    }
                    className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    {OUTFIT_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Facial Hair</label>
                  <select
                    value={activeActor.spec.facialHair}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, {
                        facialHair: e.target.value as FacialHairStyle,
                      })
                    }
                    className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    <option value="none">Clean</option>
                    <option value="mustache">Mustache</option>
                    <option value="beard">Beard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex items-center gap-2 rounded-lg bg-[#060A13] border border-slate-800 px-2.5 py-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeActor.spec.glasses}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, { glasses: e.target.checked })
                    }
                    className="accent-blue-500"
                  />
                  <span className="text-[11px]">Glasses</span>
                </label>

                <select
                  value={activeActor.spec.accessory}
                  onChange={(e) =>
                    onUpdateActorSpec(activeActor.id, {
                      accessory: e.target.value as AccessoryStyle,
                    })
                  }
                  className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                >
                  <option value="none">No Accessory</option>
                  <option value="cape">Hero Cape</option>
                  <option value="backpack">Backpack</option>
                  <option value="crown">Crown</option>
                </select>
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['skinTone', 'Skin'],
                  ['hairColor', 'Hair'],
                  ['topColor', 'Shirt'],
                  ['bottomColor', 'Pants'],
                  ['shoeColor', 'Shoes'],
                  ['accentColor', 'Accent'],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center justify-between gap-1 rounded-lg bg-slate-900/75 border border-white/10 px-2 py-1.5 text-[10px]"
                >
                  <span>{label}</span>
                  <input
                    type="color"
                    value={activeActor.spec[field]}
                    onChange={(e) =>
                      onUpdateActorSpec(activeActor.id, { [field]: e.target.value })
                    }
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            {/* Photo to 3D */}
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
              <p className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Photo-to-3D Character Generator</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!aiConfigured || isGeneratingFromPhoto}
                  onClick={() => {
                    setPhotoMode('ai');
                    photoInputRef.current?.click();
                  }}
                  className="min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGeneratingFromPhoto ? 'Working…' : 'AI Match'}</span>
                </button>
                <button
                  type="button"
                  disabled={isGeneratingFromPhoto}
                  onClick={() => {
                    setPhotoMode('offline');
                    photoInputRef.current?.click();
                  }}
                  className="min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium"
                >
                  Offline Match
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ANIMATION & SCENE INSPECTOR TAB */}
        {activeSection === 'animation' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Animation & Scene Settings
            </h3>

            {/* 12 Real Animation Clips */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-slate-400">
                  Real Rig Animations ({modelStats?.clips.length ?? 0})
                </span>
                <button
                  type="button"
                  onClick={onToggleLoop}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                    loopEnabled
                      ? 'bg-blue-600/25 border-blue-500 text-blue-200'
                      : 'bg-slate-800 border-white/10 text-slate-400'
                  }`}
                >
                  {loopEnabled ? 'Loop: ON' : 'Loop: Once'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(modelStats?.clips ?? []).map((clip) => (
                  <button
                    key={clip.name}
                    type="button"
                    onClick={() => onSelectClip(clip.name)}
                    className={`min-h-[34px] px-2 rounded-lg text-[11px] font-medium border truncate ${
                      activeClipName === clip.name
                        ? 'bg-blue-600 border-blue-400 text-white'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {clip.name}
                  </button>
                ))}
              </div>
            </div>

            {clipDuration > 0 && (
              <div className="space-y-1.5 rounded-xl bg-slate-900/75 border border-white/10 p-2.5">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Clip Scrubber</span>
                  <span className="font-mono-num">
                    {currentTime.toFixed(2)}s / {clipDuration.toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={clipDuration}
                  step={0.02}
                  value={Math.min(currentTime, clipDuration)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                  <span>Speed</span>
                  <span className="font-mono-num">{playbackSpeed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.25}
                  value={playbackSpeed}
                  onChange={(e) => onSpeedChange(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            )}

            {activeScene && (
              <div className="space-y-2.5 rounded-xl bg-slate-900/75 border border-white/10 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-blue-300">
                    Active Timeline Scene
                  </span>
                  {scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteScene(activeScene.id)}
                      className="text-rose-400 hover:text-rose-300 text-[11px] flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={activeScene.title}
                  onChange={(e) => onUpdateScene(activeScene.id, { title: e.target.value })}
                  className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2.5 py-1.5 text-xs font-medium"
                />

                <textarea
                  value={activeScene.text}
                  dir="auto"
                  rows={3}
                  onChange={(e) => onUpdateScene(activeScene.id, { text: e.target.value })}
                  placeholder="Scene dialogue or narration…"
                  className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2.5 py-1.5 text-xs resize-none"
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Expression</label>
                    <select
                      value={activeScene.expression}
                      onChange={(e) =>
                        onUpdateScene(activeScene.id, {
                          expression: e.target.value as FacialExpression,
                        })
                      }
                      className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px] capitalize"
                    >
                      {EXPRESSIONS.map((exp) => (
                        <option key={exp} value={exp}>
                          {exp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Movement</label>
                    <select
                      value={activeScene.characterMove}
                      onChange={(e) =>
                        onUpdateScene(activeScene.id, {
                          characterMove: e.target.value as CharacterMove,
                        })
                      }
                      className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                    >
                      <option value="stay">Stay</option>
                      <option value="enter_left">Enter Left</option>
                      <option value="walk_across">Walk Across</option>
                      <option value="hop">Hop / Jump</option>
                      <option value="chase">Chase Sequence</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Stage Slot</label>
                    <select
                      value={activeScene.characterPosition}
                      onChange={(e) =>
                        onUpdateScene(activeScene.id, {
                          characterPosition: e.target.value as CharacterPosition,
                        })
                      }
                      className="w-full rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Duration ({activeScene.duration}s)
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={15}
                      step={1}
                      value={activeScene.duration}
                      onChange={(e) =>
                        onUpdateScene(activeScene.id, { duration: Number(e.target.value) })
                      }
                      className="w-full accent-blue-500 mt-2"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* EXPORT, CAMERA, LIGHTING & AUDIO TAB */}
        {activeSection === 'camera' && (
          <div className="space-y-3">
            {/* Video Render & Export (Top for instant discoverability) */}
            <div className="rounded-xl bg-slate-900/85 border border-emerald-500/35 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" />
                  <span>Render & Export Video</span>
                </span>
                <span className="text-[10px] font-mono-num text-slate-400">
                  {settings.resolution} · {settings.fps}fps
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(['landscape', 'portrait'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => onOrientationChange(o)}
                    className={`min-h-[32px] rounded-lg border text-[11px] font-medium capitalize ${
                      exportOrientation === o
                        ? 'bg-blue-600/25 border-blue-500 text-white'
                        : 'bg-[#060A13] border-white/10 text-slate-300'
                    }`}
                  >
                    {o === 'landscape' ? '16:9 Wide' : '9:16 Reels'}
                  </button>
                ))}
              </div>

              <p className="text-[10px] text-slate-400">
                Format: <strong className="text-slate-200">{exportCaps?.formatLabel || 'Checking…'}</strong>
              </p>

              {isExportingVideo ? (
                <div className="space-y-1.5">
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all"
                      style={{ width: `${exportProgress?.percent ?? 5}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-blue-200">
                    <span className="truncate">{exportProgress?.statusText || 'Rendering…'}</span>
                    <button
                      type="button"
                      onClick={onCancelVideoExport}
                      className="text-rose-400 flex items-center gap-0.5 shrink-0 ml-2"
                    >
                      <XCircle className="w-3 h-3" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!exportCaps?.supported || scenes.length === 0}
                  onClick={onStartVideoExport}
                  className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg"
                >
                  <Film className="w-4 h-4" />
                  <span>Render & Export {exportCaps?.extension.toUpperCase() || 'Video'}</span>
                </button>
              )}

              {exportedVideoUrl && exportedVideoMeta && (
                <div className="space-y-2 pt-1">
                  <video
                    src={exportedVideoUrl}
                    controls
                    playsInline
                    className="w-full rounded-lg border border-white/10 bg-black"
                  />
                  <a
                    href={exportedVideoUrl}
                    download={`aladeen-cartoon.${exportedVideoMeta.extension}`}
                    className="w-full min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      Download .{exportedVideoMeta.extension.toUpperCase()} (
                      {(exportedVideoMeta.blob.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </a>
                </div>
              )}
            </div>

            {/* Camera */}
            {activeScene && (
              <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
                <p className="text-[11px] font-semibold text-blue-300 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera & Shot Framing</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={activeScene.cameraAngle}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        cameraAngle: e.target.value as CameraAngle,
                      })
                    }
                    className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    {CAMERA_ANGLES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={activeScene.cameraMotion}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        cameraMotion: e.target.value as CameraMotion,
                      })
                    }
                    className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    {CAMERA_MOTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Lighting */}
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
              <p className="text-[11px] font-semibold text-amber-300">Stage Lighting & Grid</p>
              <div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Key Light Intensity</span>
                  <span className="font-mono-num">{lighting.keyIntensity.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={4.0}
                  step={0.1}
                  value={lighting.keyIntensity}
                  onChange={(e) => onUpdateLighting({ keyIntensity: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Ambient Fill</span>
                  <span className="font-mono-num">{lighting.ambientIntensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.05}
                  value={lighting.ambientIntensity}
                  onChange={(e) => onUpdateLighting({ ambientIntensity: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lighting.showGrid}
                    onChange={(e) => onUpdateLighting({ showGrid: e.target.checked })}
                    className="accent-blue-500"
                  />
                  <span>Show 3D Floor Grid</span>
                </label>
                <input
                  type="color"
                  value={lighting.keyColor}
                  onChange={(e) => onUpdateLighting({ keyColor: e.target.value })}
                  aria-label="Key light color"
                  className="w-7 h-6 bg-transparent border-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Voice, SFX & Background Music */}
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
              <p className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5" />
                <span>Voice, Music & SFX</span>
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={musicMood}
                  onChange={(e) => onMusicMoodChange(e.target.value as MusicMood)}
                  className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                >
                  <option value="cheerful">Cheerful Synth</option>
                  <option value="adventure">Adventure Synth</option>
                  <option value="mystery">Mystery Synth</option>
                  <option value="calm">Calm Synth</option>
                  <option value="none">No Music</option>
                </select>

                <button
                  type="button"
                  onClick={() => musicInputRef.current?.click()}
                  className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1.5 text-[11px] text-slate-200 truncate"
                >
                  {customMusicName ? `Music: ${customMusicName}` : 'Upload Music'}
                </button>
              </div>
              {customMusicName && (
                <button
                  type="button"
                  onClick={onClearCustomMusic}
                  className="text-[10px] text-rose-400 hover:underline"
                >
                  Remove custom music ({customMusicName})
                </button>
              )}

              {activeScene && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={activeScene.sfx || 'none'}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, { sfx: e.target.value as SfxType })
                    }
                    className="flex-1 rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                  >
                    {SFX_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        SFX: {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onTestSfx(activeScene.sfx || 'pop')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-blue-300"
                  >
                    Test SFX
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={voiceOption}
                  onChange={(e) => onVoiceOptionChange(e.target.value as VoiceOption)}
                  className="rounded-lg bg-[#060A13] border border-slate-700 px-2 py-1.5 text-[11px]"
                >
                  <option value="Puck">Voice: Puck</option>
                  <option value="Kore">Voice: Kore</option>
                  <option value="Zephyr">Voice: Zephyr</option>
                  <option value="Charon">Voice: Charon</option>
                  <option value="Fenrir">Voice: Fenrir</option>
                </select>
                <button
                  type="button"
                  disabled={!activeScene}
                  onClick={toggleMicRecord}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-medium flex items-center justify-center gap-1 ${
                    isRecordingMic
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {isRecordingMic ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                  <span>{isRecordingMic ? 'Stop Rec' : 'Record Mic'}</span>
                </button>
              </div>

              {micNote && <p className="text-[10px] text-cyan-300">{micNote}</p>}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!aiConfigured || isGeneratingNarration || scenes.length === 0}
                  onClick={onGenerateAllNarration}
                  className="flex-1 min-h-[34px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{isGeneratingNarration ? 'Generating…' : 'Generate AI Voices'}</span>
                </button>
              </div>
              {narrationProgress && <p className="text-[10px] text-blue-300">{narrationProgress}</p>}

              <label className="flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBrowserSpeechFallback}
                  onChange={onToggleBrowserSpeech}
                  className="accent-blue-500"
                />
                <span>Use browser SpeechSynthesis during live preview</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
