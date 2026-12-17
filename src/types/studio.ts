export type CameraAngle = 'hero' | 'front' | 'closeup' | 'wide' | 'low';

export type CameraMotion = 'static' | 'push_in' | 'orbit' | 'pan_right';

export type TransformGizmoMode = 'select' | 'translate' | 'rotate' | 'scale';

export type StageEnvironment =
  | 'studio'
  | 'village'
  | 'bazaar'
  | 'forest'
  | 'city'
  | 'desert'
  | 'castle'
  | 'space'
  | 'classroom';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type StageBackground = 'midnight' | 'sunset' | 'cyber' | 'daylight' | 'forest';

export type CharacterAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'sit'
  | 'stand'
  | 'talk'
  | 'laugh'
  | 'cry'
  | 'fight'
  | 'dance'
  | 'wave';

export type FacialExpression = 'neutral' | 'happy' | 'surprised' | 'sad' | 'angry';

export type CharacterPosition = 'left' | 'center' | 'right';

export type CharacterMove = 'stay' | 'enter_left' | 'walk_across' | 'hop' | 'chase';

export type MusicMood = 'none' | 'cheerful' | 'adventure' | 'mystery' | 'calm';

export type SfxType = 'none' | 'pop' | 'whoosh' | 'footsteps' | 'horn' | 'cheer';

export type VoiceOption = 'Puck' | 'Kore' | 'Charon' | 'Fenrir' | 'Zephyr';

export type HairStyle =
  | 'short_spiky'
  | 'curly_afro'
  | 'long_flowing'
  | 'bob'
  | 'hijab'
  | 'cap'
  | 'crown'
  | 'bald';

export type OutfitStyle = 'tshirt' | 'jacket' | 'hoodie' | 'robe' | 'dress';

export type FacialHairStyle = 'none' | 'mustache' | 'beard';

export type AccessoryStyle = 'none' | 'cape' | 'backpack' | 'crown';

export type BodyBuild = 'slim' | 'average' | 'fat' | 'heroic' | 'child' | 'elderly';

export type FaceShape = 'round' | 'oval' | 'square';

export type CharacterPresetId =
  | 'hero'
  | 'fat_funny'
  | 'thin_clever'
  | 'child'
  | 'old_man'
  | 'woman'
  | 'villain'
  | 'animal_cat'
  | 'animal_bear';

export type SpeciesType = 'human' | 'cat' | 'bear';

export interface CharacterAppearanceSpec {
  characterName: string;
  presetId?: CharacterPresetId;
  species?: SpeciesType;
  heightScale?: number; // 0.65 - 1.35
  bodyWidth?: number; // 0.75 - 1.55
  headScale?: number; // 0.8 - 1.4
  faceShape?: FaceShape;
  noseSize?: number; // 0.6 - 1.6
  skinTone: string;
  eyeColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHairStyle;
  glasses: boolean;
  glassesColor: string;
  outfitStyle: OutfitStyle;
  topColor: string;
  accentColor: string;
  bottomColor: string;
  shoeColor: string;
  accessory: AccessoryStyle;
  bodyBuild: BodyBuild;
  defaultExpression: FacialExpression;
  summary?: string;
}

export type SceneObjectType =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'tree'
  | 'house'
  | 'bike'
  | 'car'
  | 'lamp'
  | 'chair'
  | 'rock';

export interface ScenePropObject {
  id: string;
  name: string;
  type: SceneObjectType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
  roughness: number;
  metalness: number;
  visible: boolean;
}

export interface SceneActor {
  id: string;
  name: string;
  sourceType: 'custom' | 'uploaded';
  spec: CharacterAppearanceSpec;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  voice: VoiceOption;
  fileName?: string;
  fileSizeBytes?: number;
}

export interface SceneActorTimelineState {
  actorId: string;
  animationClip: string | null;
  expression: FacialExpression;
  position: [number, number, number];
  rotationY: number;
  move: CharacterMove;
}

export interface LightingSettings {
  keyIntensity: number;
  ambientIntensity: number;
  keyColor: string;
  showGrid: boolean;
}

export interface ClipInfo {
  name: string;
  duration: number;
  category: CharacterAction | 'other';
  tracksCount: number;
}

export interface ModelStats {
  name: string;
  sourceType: 'custom' | 'uploaded';
  fileName?: string;
  fileSizeBytes?: number;
  meshCount: number;
  vertexCount: number;
  materialCount: number;
  clips: ClipInfo[];
  supportsExpressions: boolean;
}

export interface StoryScene {
  id: string;
  title: string;
  text: string;
  speakerName?: string;
  duration: number;
  environment: StageEnvironment;
  timeOfDay: TimeOfDay;
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  background: StageBackground;
  animationClip: string | null;
  expression: FacialExpression;
  characterPosition: CharacterPosition;
  characterMove: CharacterMove;
  actorStates?: Record<string, SceneActorTimelineState>;
  sfx?: SfxType;
  voice?: VoiceOption;
  audioWavBase64?: string;
}

export interface SavedCharacterPresetEntry {
  id: string;
  name: string;
  savedAt: number;
  spec: CharacterAppearanceSpec;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface StudioSettings {
  geminiModel: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  defaultVoice: VoiceOption;
  language: 'auto' | 'roman-urdu' | 'english' | 'urdu' | 'hindi';
  resolution: '720p' | '1080p';
  fps: 24 | 30;
  graphicsQuality: GraphicsQuality;
  autosave: boolean;
}

export interface StoredProjectMeta {
  id: string;
  name: string;
  updatedAt: number;
  storyText: string;
  musicMood: MusicMood;
  voiceOption: VoiceOption;
  scenes: StoryScene[];
  actors?: SceneActor[];
  props?: ScenePropObject[];
  lighting?: LightingSettings;
  characterType: 'custom' | 'uploaded';
  characterSpec?: CharacterAppearanceSpec;
  characterFileName?: string;
  characterFileSize?: number;
  hasCharacterBinary: boolean;
}

export interface SavedCharacterAsset {
  fileName: string;
  fileSize: number;
  buffer: ArrayBuffer;
}

export type LeftSidebarSection =
  | 'characters'
  | 'objects'
  | 'environments'
  | 'materials'
  | 'projects'
  | 'assets';

export type RightInspectorSection = 'object' | 'character' | 'animation' | 'camera';

export type RobotState = 'idle' | 'listening' | 'thinking' | 'talking';

export type PlaybackStatus = 'stopped' | 'playing' | 'paused';

export type StudioTab = 'character' | 'story' | 'scenes' | 'video';

export interface AladeenDirectorResult {
  replyMessage: string;
  musicMood: MusicMood;
  cast: Array<{
    name: string;
    presetId: CharacterPresetId;
    voice: VoiceOption;
    roleNote?: string;
  }>;
  props: ScenePropObject[];
  scenes: StoryScene[];
}

