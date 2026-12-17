import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  Eye,
  EyeOff,
  Gauge,
  Maximize2,
  MousePointer,
  Move,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scale,
  Square,
  Upload,
} from 'lucide-react';
import type {
  CameraAngle,
  CameraMotion,
  CharacterMove,
  CharacterPosition,
  ClipInfo,
  FacialExpression,
  GraphicsQuality,
  LightingSettings,
  ModelStats,
  PlaybackStatus,
  SceneActor,
  ScenePropObject,
  StageEnvironment,
  StoryScene,
  TimeOfDay,
  TransformGizmoMode,
} from '../types/studio';
import {
  applyFacialExpression,
  createCartoonCharacterFromSpec,
} from '../three/cartoonCharacterBuilder';
import {
  buildEnvironmentPropGroup,
  getEnvironmentConfig,
} from '../three/environmentBuilder';
import {
  GRAPHICS_PROFILES,
  clampDeltaTime,
  dampAngle,
  dampScalar,
  getNextGraphicsQuality,
} from '../three/graphicsProfiles';
import { buildPropMeshGroup } from '../three/propsBuilder';
import { CAMERA_PRESETS } from '../three/stageThemes';
import { categorizeClipName } from '../utils/storySplitter';

export type SelectedStageTarget =
  | { kind: 'actor'; id: string }
  | { kind: 'prop'; id: string }
  | null;

export interface Viewport3DHandle {
  loadUploadedBuffer: (
    buffer: ArrayBuffer,
    fileName: string,
    fileSize: number,
    targetActorId: string,
  ) => Promise<void>;
  exportGlb: (scope: 'selected' | 'scene') => Promise<{ buffer: ArrayBuffer; fileName: string }>;
  resetCamera: () => void;
  seekTo: (seconds: number) => void;
  getCanvasElement: () => HTMLCanvasElement | null;
  prepareSceneFrameForExport: (scene: StoryScene, sceneElapsedSec: number, dtSec: number) => void;
}

interface Viewport3DProps {
  actors: SceneActor[];
  propsList: ScenePropObject[];
  selectedTarget: SelectedStageTarget;
  gizmoMode: TransformGizmoMode;
  lighting: LightingSettings;
  environment: StageEnvironment;
  timeOfDay: TimeOfDay;
  cameraAngle: CameraAngle;
  cameraMotion: CameraMotion;
  expression: FacialExpression;
  characterPosition: CharacterPosition;
  characterMove: CharacterMove;
  activeClipName: string | null;
  playbackStatus: PlaybackStatus;
  playbackSpeed: number;
  loopEnabled: boolean;
  subtitleText: string | null;
  activeSceneLabel: string | null;
  activeSpeakerName?: string | null;
  isStoryPlaying: boolean;
  sceneDurationSec: number;
  modelStats: ModelStats | null;
  graphicsQuality: GraphicsQuality;
  onGraphicsQualityChange: (quality: GraphicsQuality) => void;
  onSelectTarget: (target: SelectedStageTarget) => void;
  onGizmoModeChange: (mode: TransformGizmoMode) => void;
  onActorTransformCommit: (
    actorId: string,
    position: [number, number, number],
    rotationY: number,
    scale: number,
  ) => void;
  onPropTransformCommit: (
    propId: string,
    position: [number, number, number],
    rotation: [number, number, number],
    scale: [number, number, number],
  ) => void;
  onModelLoaded: (stats: ModelStats) => void;
  onModelError: (message: string) => void;
  onPlaybackStatusChange: (status: PlaybackStatus) => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onUploadClick: () => void;
  onToggleStoryPlay: () => void;
  canPlayStory: boolean;
  onDropGlbFile: (file: File) => void;
}

interface ResolvedActorRole {
  clipName: string | null;
  expr: FacialExpression;
  isTalking: boolean;
}

interface ActorRuntime {
  actorId: string;
  specHash: string;
  sourceType: 'custom' | 'uploaded';
  holder: THREE.Group;
  modelRoot: THREE.Object3D;
  shadowMesh: THREE.Mesh;
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationClip>;
  clipsList: THREE.AnimationClip[];
  activeAction: THREE.AnimationAction | null;
  resolvedRole: ResolvedActorRole;
  lastFaceUpdateMs: number;
  lastAppliedExpr: FacialExpression | null;
  lastAppliedBlink: boolean | null;
  lastAppliedTalking: boolean | null;
  height: number;
  name: string;
  fileName?: string;
  fileSizeBytes?: number;
}

interface PropRuntime {
  propId: string;
  type: string;
  group: THREE.Group;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _tempBox = new THREE.Box3();
const _tempSize = new THREE.Vector3();

function applyShadowQualityToObject(root: THREE.Object3D, quality: GraphicsQuality) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const role = mesh.userData?.shadowCasterRole as 'primary' | 'secondary' | undefined;
    if (quality === 'low') {
      mesh.castShadow = false;
    } else if (quality === 'medium') {
      mesh.castShadow = role === 'primary';
    } else {
      mesh.castShadow = role === 'primary' || role === 'secondary';
    }
  });
}

function optimizeUploadedModelForMobile(root: THREE.Object3D) {
  const candidates: Array<{ mesh: THREE.Mesh; volume: number }> = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    }
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      skinned.frustumCulled = true;
    }
    const box = mesh.geometry?.boundingBox;
    let vol = 0;
    if (box && !box.isEmpty()) {
      box.getSize(_tempSize);
      vol = _tempSize.x * _tempSize.y * _tempSize.z;
    }
    candidates.push({ mesh, volume: vol });
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  });

  candidates.sort((a, b) => b.volume - a.volume);
  candidates.forEach((item, idx) => {
    if (idx < 3) {
      item.mesh.userData.shadowCasterRole = 'primary';
    } else if (idx < 12) {
      item.mesh.userData.shadowCasterRole = 'secondary';
    }
  });
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skinned.skeleton.dispose();
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const materials = Array.isArray(mat) ? mat : [mat];
      for (const m of materials) {
        const record = m as unknown as Record<string, unknown>;
        for (const key of Object.keys(record)) {
          const val = record[key];
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

function collectModelStats(
  root: THREE.Object3D,
  clips: THREE.AnimationClip[],
  sourceType: 'custom' | 'uploaded',
  customName?: string,
  fileName?: string,
  fileSizeBytes?: number,
): ModelStats {
  let meshCount = 0;
  let vertexCount = 0;
  const materialSet = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      meshCount += 1;
      const posAttr = mesh.geometry?.getAttribute('position');
      if (posAttr) vertexCount += posAttr.count;
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materialSet.add(m));
      } else if (mesh.material) {
        materialSet.add(mesh.material);
      }
    }
  });

  const clipInfos: ClipInfo[] = clips.map((c, idx) => {
    const clipName = c.name?.trim() || `Clip ${idx + 1}`;
    return {
      name: clipName,
      duration: Math.max(0.01, c.duration),
      category: categorizeClipName(clipName),
      tracksCount: c.tracks.length,
    };
  });

  return {
    name: customName || (fileName ? fileName.replace(/\.(glb|gltf)$/i, '') : 'Aladeen'),
    sourceType,
    fileName,
    fileSizeBytes,
    meshCount,
    vertexCount,
    materialCount: materialSet.size,
    clips: clipInfos,
    supportsExpressions: Boolean(root.userData?.isCartoonRig),
  };
}

function normalizeAndGroundModel(root: THREE.Object3D): number {
  root.updateMatrixWorld(true);
  _tempBox.setFromObject(root);
  if (_tempBox.isEmpty()) return 1.75;

  _tempBox.getSize(_tempSize);
  const maxDim = Math.max(_tempSize.x, _tempSize.y, _tempSize.z, 0.001);
  const scaleFactor = 1.75 / maxDim;

  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const scaledBox = _tempBox.setFromObject(root);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;
  root.updateMatrixWorld(true);

  _tempBox.setFromObject(root).getSize(_tempSize);
  return Math.max(0.8, _tempSize.y);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function posToWorldX(pos: CharacterPosition): number {
  if (pos === 'left') return -0.95;
  if (pos === 'right') return 0.95;
  return 0;
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(function Viewport3D(
  {
    actors,
    propsList,
    selectedTarget,
    gizmoMode,
    lighting,
    environment,
    timeOfDay,
    cameraAngle,
    cameraMotion,
    expression,
    characterPosition,
    characterMove,
    activeClipName,
    playbackStatus,
    playbackSpeed,
    loopEnabled,
    subtitleText,
    activeSceneLabel,
    activeSpeakerName = null,
    isStoryPlaying,
    sceneDurationSec,
    modelStats,
    graphicsQuality,
    onGraphicsQualityChange,
    onSelectTarget,
    onGizmoModeChange,
    onActorTransformCommit,
    onPropTransformCommit,
    onModelLoaded,
    onModelError,
    onPlaybackStatusChange,
    onTimeUpdate,
    onUploadClick,
    onToggleStoryPlay,
    canPlayStory,
    onDropGlbFile,
  },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [zenMode, setZenMode] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);

  const actorsContainerRef = useRef<THREE.Group | null>(null);
  const propsContainerRef = useRef<THREE.Group | null>(null);
  const envPropsGroupRef = useRef<THREE.Group | null>(null);
  const shadowTexRef = useRef<THREE.CanvasTexture | null>(null);

  const actorRuntimesRef = useRef<Map<string, ActorRuntime>>(new Map());
  const propRuntimesRef = useRef<Map<string, PropRuntime>>(new Map());
  const uploadedCacheRef = useRef<
    Map<
      string,
      {
        scene: THREE.Group;
        animations: THREE.AnimationClip[];
        fileName: string;
        fileSize: number;
      }
    >
  >(new Map());

  const sceneElapsedRef = useRef<number>(0);
  const currentEnvKeyRef = useRef<string>('');
  const primaryHeightRef = useRef<number>(1.75);

  const stageRefs = useRef<{
    floorMat: THREE.MeshStandardMaterial | null;
    grid: THREE.GridHelper | null;
    keyLight: THREE.DirectionalLight | null;
    hemiLight: THREE.HemisphereLight | null;
    rimLight: THREE.DirectionalLight | null;
  }>({
    floorMat: null,
    grid: null,
    keyLight: null,
    hemiLight: null,
    rimLight: null,
  });

  const cameraTransitionRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(2.2, 1.65, 3.6),
    targetLook: new THREE.Vector3(0, 0.78, 0),
  });

  const livePropsRef = useRef({
    status: playbackStatus,
    speed: playbackSpeed,
    loop: loopEnabled,
    expression,
    activeClipName,
    cameraAngle,
    cameraMotion,
    characterPosition,
    characterMove,
    activeSpeakerName,
    isStoryPlaying,
    sceneDurationSec,
    actors,
    selectedTarget,
    gizmoMode,
    graphicsQuality,
  });
  livePropsRef.current = {
    status: playbackStatus,
    speed: playbackSpeed,
    loop: loopEnabled,
    expression,
    activeClipName,
    cameraAngle,
    cameraMotion,
    characterPosition,
    characterMove,
    activeSpeakerName,
    isStoryPlaying,
    sceneDurationSec,
    actors,
    selectedTarget,
    gizmoMode,
    graphicsQuality,
  };

  const callbacksRef = useRef({
    onModelLoaded,
    onModelError,
    onPlaybackStatusChange,
    onTimeUpdate,
    onSelectTarget,
    onActorTransformCommit,
    onPropTransformCommit,
  });
  callbacksRef.current = {
    onModelLoaded,
    onModelError,
    onPlaybackStatusChange,
    onTimeUpdate,
    onSelectTarget,
    onActorTransformCommit,
    onPropTransformCommit,
  };

  const requestRenderRef = useRef<() => void>(() => {});

  const getPrimaryActorRuntime = (): ActorRuntime | null => {
    const sel = livePropsRef.current.selectedTarget;
    if (sel?.kind === 'actor' && actorRuntimesRef.current.has(sel.id)) {
      return actorRuntimesRef.current.get(sel.id) ?? null;
    }
    const first = livePropsRef.current.actors[0];
    if (first && actorRuntimesRef.current.has(first.id)) {
      return actorRuntimesRef.current.get(first.id) ?? null;
    }
    const iter = actorRuntimesRef.current.values().next();
    return iter.done ? null : iter.value;
  };

  const computePresetVectors = (
    angle: CameraAngle,
    charX: number,
    motion: CameraMotion,
    progress01: number,
  ) => {
    const preset = CAMERA_PRESETS[angle];
    const h = primaryHeightRef.current;
    const scale = h / 1.75;

    let ox = preset.positionOffset[0] * scale;
    let oy = preset.positionOffset[1] * scale;
    let oz = preset.positionOffset[2] * scale;

    if (motion === 'push_in') {
      const zoomFactor = 1 - progress01 * 0.24;
      ox *= zoomFactor;
      oz *= zoomFactor;
    } else if (motion === 'orbit') {
      const angleRad = (progress01 - 0.5) * 0.55;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      const rx = ox * cos - oz * sin;
      const rz = ox * sin + oz * cos;
      ox = rx;
      oz = rz;
    } else if (motion === 'pan_right') {
      ox += (progress01 - 0.5) * 0.85;
    }

    _targetPos.set(charX + ox, oy, oz);
    _targetLook.set(charX, h * preset.targetYRatio, 0);
  };

  const applyCameraPreset = (angle: CameraAngle, instant = false) => {
    const primary = getPrimaryActorRuntime();
    let charX = primary?.holder.position.x ?? 0;
    if ((angle === 'hero' || angle === 'wide') && actorRuntimesRef.current.size > 1) {
      let sum = 0;
      actorRuntimesRef.current.forEach((rt) => {
        sum += rt.holder.position.x;
      });
      charX = sum / actorRuntimesRef.current.size;
    }
    computePresetVectors(angle, charX, 'static', 0);

    if (instant && cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(_targetPos);
      controlsRef.current.target.copy(_targetLook);
      controlsRef.current.update();
      cameraTransitionRef.current.active = false;
      requestRenderRef.current();
      return;
    }

    cameraTransitionRef.current.targetPos.copy(_targetPos);
    cameraTransitionRef.current.targetLook.copy(_targetLook);
    cameraTransitionRef.current.active = true;
    requestRenderRef.current();
  };

  const applyActorsStoryPlacement = (
    pos: CharacterPosition,
    move: CharacterMove,
    elapsedSec: number,
    durationSec: number,
    dtSec = 0.016,
    instant = false,
  ) => {
    const list = livePropsRef.current.actors;
    const baseTargetX = posToWorldX(pos);
    const t = durationSec > 0 ? Math.min(1, Math.max(0, elapsedSec / durationSec)) : 0;
    const dt = clampDeltaTime(dtSec);

    list.forEach((actor, idx) => {
      const rt = actorRuntimesRef.current.get(actor.id);
      if (!rt) return;

      const laneOffset = list.length === 1 ? 0 : (idx - (list.length - 1) / 2) * 1.1;
      let targetX = actor.position[0];
      let targetY = actor.position[1];
      let targetZ = actor.position[2];
      let targetYaw = actor.rotationY;

      if (livePropsRef.current.isStoryPlaying || elapsedSec > 0) {
        if (move === 'enter_left') {
          const destX = baseTargetX + laneOffset;
          const moveAlpha = Math.min(1, t * 1.35);
          targetX = THREE.MathUtils.lerp(-2.4 + laneOffset, destX, moveAlpha);
          targetYaw = moveAlpha < 0.94 ? Math.PI * 0.42 : actor.rotationY;
        } else if (move === 'walk_across') {
          targetX = THREE.MathUtils.lerp(-1.5 + laneOffset * 0.6, 1.5 + laneOffset * 0.6, t);
          targetYaw = Math.PI * 0.44;
        } else if (move === 'chase') {
          const isVillain = /chor|villain|thief/i.test(actor.name);
          const lead = isVillain ? 0.95 : -0.45 * idx;
          targetX = THREE.MathUtils.lerp(-2.0 + lead, 1.85 + lead, t);
          targetZ = Math.sin(t * Math.PI * 2 + idx) * 0.28;
          targetYaw = Math.PI * 0.46 + Math.cos(t * Math.PI * 2 + idx) * 0.14;
        } else if (move === 'hop') {
          targetX = baseTargetX + laneOffset;
          targetY = Math.abs(Math.sin(elapsedSec * 4.2 + idx * 0.6)) * 0.28;
        } else {
          targetX = list.length === 1 ? baseTargetX : actor.position[0];
          targetY = actor.position[1];
        }
      }

      if (instant || dt <= 0) {
        rt.holder.position.set(targetX, targetY, targetZ);
        rt.holder.rotation.y = targetYaw;
      } else {
        const nextX = dampScalar(rt.holder.position.x, targetX, 14, dt);
        const nextY = dampScalar(rt.holder.position.y, targetY, 18, dt);
        const nextZ = dampScalar(rt.holder.position.z, targetZ, 14, dt);
        const nextYaw = dampAngle(rt.holder.rotation.y, targetYaw, 10, dt);
        rt.holder.position.set(nextX, nextY, nextZ);
        rt.holder.rotation.y = nextYaw;
      }

      rt.holder.scale.setScalar(actor.scale);
      rt.shadowMesh.position.set(rt.holder.position.x, 0.004, rt.holder.position.z);
      rt.shadowMesh.scale.setScalar(
        Math.max(0.55, 1 - rt.holder.position.y * 0.9) * actor.scale,
      );
    });
  };

  const applyGraphicsQualityToStage = (quality: GraphicsQuality) => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const container = mountRef.current;
    const refs = stageRefs.current;
    if (!renderer || !scene) return;

    const profile = GRAPHICS_PROFILES[quality];
    const isSoft = isSoftwareGlRef.current;
    const nextDpr = isSoft ? 1 : Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
    renderer.setPixelRatio(nextDpr);
    if (container) {
      const w = Math.max(container.clientWidth, 100);
      const h = Math.max(container.clientHeight, 100);
      renderer.setSize(w, h, false);
    }

    const shadowsActive = !isSoft && profile.shadowsEnabled;
    const nextShadowType = profile.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.enabled !== shadowsActive || renderer.shadowMap.type !== nextShadowType) {
      renderer.shadowMap.enabled = shadowsActive;
      renderer.shadowMap.type = nextShadowType;
      renderer.shadowMap.needsUpdate = true;
    }

    if (refs.keyLight) {
      refs.keyLight.castShadow = shadowsActive;
      if (refs.keyLight.shadow.mapSize.x !== profile.shadowMapSize) {
        refs.keyLight.shadow.map?.dispose();
        refs.keyLight.shadow.map = null;
        refs.keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (refs.rimLight) {
      refs.rimLight.visible = profile.rimLightEnabled;
    }
    scene.environmentIntensity = profile.envIntensity;

    actorRuntimesRef.current.forEach((rt) => applyShadowQualityToObject(rt.modelRoot, quality));
    propRuntimesRef.current.forEach((pr) => applyShadowQualityToObject(pr.group, quality));
    requestRenderRef.current();
  };

  const applyEnvironmentToScene = (
    env: StageEnvironment,
    tod: TimeOfDay,
    lightSettings: LightingSettings,
  ) => {
    const scene = sceneRef.current;
    const refs = stageRefs.current;
    if (!scene) return;

    const envKey = `${env}_${tod}`;
    const envChanged = currentEnvKeyRef.current !== envKey;
    const cfg = getEnvironmentConfig(env, tod);

    if (scene.background instanceof THREE.Color) {
      scene.background.set(cfg.skyHex);
    } else {
      scene.background = new THREE.Color(cfg.skyHex);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.set(cfg.fogHex);
      scene.fog.density = cfg.fogDensity;
    } else {
      scene.fog = new THREE.FogExp2(cfg.fogHex, cfg.fogDensity);
    }

    if (refs.floorMat) refs.floorMat.color.set(cfg.floorHex);
    if (refs.keyLight) {
      refs.keyLight.color.set(lightSettings.keyColor || cfg.keyColor);
      refs.keyLight.intensity = cfg.keyIntensity * (lightSettings.keyIntensity / 2.1);
    }
    if (refs.hemiLight) {
      refs.hemiLight.color.set(cfg.hemiSky);
      refs.hemiLight.groundColor.set(cfg.hemiGround);
      refs.hemiLight.intensity = cfg.hemiIntensity * (lightSettings.ambientIntensity / 0.85);
    }
    if (refs.rimLight) {
      refs.rimLight.color.set(cfg.rimColor);
      refs.rimLight.intensity = cfg.rimIntensity;
    }

    if (refs.grid) {
      if (envChanged) {
        scene.remove(refs.grid);
        refs.grid.geometry.dispose();
        const mats = Array.isArray(refs.grid.material) ? refs.grid.material : [refs.grid.material];
        mats.forEach((m) => m.dispose());

        const nextGrid = new THREE.GridHelper(18, 24, cfg.gridPrimaryHex, cfg.gridSecondaryHex);
        nextGrid.position.y = 0.001;
        nextGrid.visible = lightSettings.showGrid;
        const nextMats = Array.isArray(nextGrid.material) ? nextGrid.material : [nextGrid.material];
        nextMats.forEach((m) => {
          m.transparent = true;
          m.opacity = env === 'studio' ? 0.45 : 0.16;
        });
        scene.add(nextGrid);
        refs.grid = nextGrid;
      } else {
        refs.grid.visible = lightSettings.showGrid;
      }
    }

    if (envChanged) {
      if (envPropsGroupRef.current) {
        scene.remove(envPropsGroupRef.current);
        disposeObject3D(envPropsGroupRef.current);
        envPropsGroupRef.current = null;
      }

      const nextProps = buildEnvironmentPropGroup(env, tod);
      scene.add(nextProps);
      envPropsGroupRef.current = nextProps;
      currentEnvKeyRef.current = envKey;
    }

    requestRenderRef.current();
  };

  const resolveActorSceneRole = (
    actorName: string,
    requestedClip: string | null,
    requestedExpr: FacialExpression,
    move: CharacterMove,
    speakerName: string | null | undefined,
    storyPlaying: boolean,
  ): ResolvedActorRole => {
    const baseTalk = /talk|speak|chat|laugh/i.test(requestedClip ?? '');
    if (!storyPlaying) {
      return { clipName: requestedClip, expr: requestedExpr, isTalking: baseTalk };
    }

    const isVillain = /chor|villain|thief|robber/i.test(actorName);
    if (move === 'chase') {
      return {
        clipName: 'Run',
        expr: isVillain ? 'surprised' : requestedExpr,
        isTalking: false,
      };
    }

    if (speakerName && speakerName.trim()) {
      const normalizedActor = actorName.toLowerCase();
      const normalizedSpeaker = speakerName.toLowerCase();
      const isSpeaker =
        normalizedActor.includes(normalizedSpeaker) || normalizedSpeaker.includes(normalizedActor);
      if (isSpeaker) {
        return { clipName: requestedClip, expr: requestedExpr, isTalking: baseTalk || true };
      }
      return {
        clipName: 'Idle',
        expr: requestedExpr === 'angry' ? 'surprised' : 'neutral',
        isTalking: false,
      };
    }

    return { clipName: requestedClip, expr: requestedExpr, isTalking: baseTalk };
  };

  const syncTransformGizmo = () => {
    const tc = transformControlsRef.current;
    if (!tc) return;
    const mode = livePropsRef.current.gizmoMode;
    const sel = livePropsRef.current.selectedTarget;
    const hideForStory = livePropsRef.current.isStoryPlaying;

    if (mode === 'select' || !sel || hideForStory) {
      tc.detach();
      tc.getHelper().visible = false;
      requestRenderRef.current();
      return;
    }

    tc.getHelper().visible = true;
    tc.setMode(mode);
    if (sel.kind === 'actor') {
      const rt = actorRuntimesRef.current.get(sel.id);
      if (rt) {
        tc.attach(rt.holder);
      } else {
        tc.detach();
        tc.getHelper().visible = false;
      }
    } else if (sel.kind === 'prop') {
      const pr = propRuntimesRef.current.get(sel.id);
      if (pr) {
        tc.attach(pr.group);
      } else {
        tc.detach();
        tc.getHelper().visible = false;
      }
    }
    requestRenderRef.current();
  };

  const syncActorsToScene = (actorsList: SceneActor[]) => {
    const container = actorsContainerRef.current;
    if (!container) return;

    const incomingIds = new Set(actorsList.map((a) => a.id));
    for (const [id, rt] of actorRuntimesRef.current.entries()) {
      if (!incomingIds.has(id)) {
        rt.mixer.stopAllAction();
        rt.clipsList.forEach((c) => rt.mixer.uncacheClip(c));
        rt.mixer.uncacheRoot(rt.modelRoot);
        container.remove(rt.holder);
        container.remove(rt.shadowMesh);
        disposeObject3D(rt.modelRoot);
        rt.shadowMesh.geometry.dispose();
        (rt.shadowMesh.material as THREE.Material).dispose();
        actorRuntimesRef.current.delete(id);
      }
    }

    let primaryUpdatedStats: ModelStats | null = null;
    const selId = livePropsRef.current.selectedTarget?.kind === 'actor'
      ? livePropsRef.current.selectedTarget.id
      : actorsList[0]?.id;
    const currentQuality = livePropsRef.current.graphicsQuality;

    actorsList.forEach((actor) => {
      const specHash =
        actor.sourceType === 'uploaded'
          ? `uploaded:${actor.fileName}:${actor.fileSizeBytes}`
          : `custom:${JSON.stringify(actor.spec)}`;

      const existing = actorRuntimesRef.current.get(actor.id);
      if (!existing || existing.specHash !== specHash) {
        if (existing) {
          existing.mixer.stopAllAction();
          existing.clipsList.forEach((c) => existing.mixer.uncacheClip(c));
          existing.mixer.uncacheRoot(existing.modelRoot);
          container.remove(existing.holder);
          container.remove(existing.shadowMesh);
          disposeObject3D(existing.modelRoot);
          existing.shadowMesh.geometry.dispose();
          (existing.shadowMesh.material as THREE.Material).dispose();
          actorRuntimesRef.current.delete(actor.id);
        }

        let modelRoot: THREE.Object3D;
        let clips: THREE.AnimationClip[];
        if (actor.sourceType === 'uploaded' && uploadedCacheRef.current.has(actor.id)) {
          const cached = uploadedCacheRef.current.get(actor.id)!;
          modelRoot = cached.scene;
          clips = cached.animations;
          optimizeUploadedModelForMobile(modelRoot);
        } else {
          const built = createCartoonCharacterFromSpec(actor.spec);
          modelRoot = built.root;
          clips = built.clips;
        }

        modelRoot.traverse((child) => {
          child.userData.actorId = actor.id;
        });
        applyShadowQualityToObject(modelRoot, currentQuality);

        const height = normalizeAndGroundModel(modelRoot);
        const holder = new THREE.Group();
        holder.name = actor.name;
        holder.userData.actorId = actor.id;
        holder.add(modelRoot);
        holder.position.set(actor.position[0], actor.position[1], actor.position[2]);
        holder.rotation.y = actor.rotationY;
        holder.scale.setScalar(actor.scale);

        const shadowMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.35, 1.35),
          new THREE.MeshBasicMaterial({
            map: shadowTexRef.current ?? undefined,
            transparent: true,
            depthWrite: false,
            opacity: 0.52,
          }),
        );
        shadowMesh.rotation.x = -Math.PI / 2;
        shadowMesh.position.set(actor.position[0], 0.004, actor.position[2]);

        container.add(holder);
        container.add(shadowMesh);

        const mixer = new THREE.AnimationMixer(modelRoot);
        const clipMap = new Map<string, THREE.AnimationClip>();
        const clipArr: THREE.AnimationClip[] = [];
        clips.forEach((c, idx) => {
          const cName = c.name?.trim() || `Clip ${idx + 1}`;
          c.name = cName;
          clipMap.set(cName, c);
          clipArr.push(c);
        });

        const lp = livePropsRef.current;
        const runtime: ActorRuntime = {
          actorId: actor.id,
          specHash,
          sourceType: actor.sourceType,
          holder,
          modelRoot,
          shadowMesh,
          mixer,
          clips: clipMap,
          clipsList: clipArr,
          activeAction: null,
          resolvedRole: resolveActorSceneRole(
            actor.name,
            lp.activeClipName,
            lp.expression,
            lp.characterMove,
            lp.activeSpeakerName,
            lp.isStoryPlaying,
          ),
          lastFaceUpdateMs: 0,
          lastAppliedExpr: null,
          lastAppliedBlink: null,
          lastAppliedTalking: null,
          height,
          name: actor.name,
          fileName: actor.fileName,
          fileSizeBytes: actor.fileSizeBytes,
        };
        actorRuntimesRef.current.set(actor.id, runtime);

        if (actor.id === selId) {
          primaryHeightRef.current = height;
          primaryUpdatedStats = collectModelStats(
            modelRoot,
            clipArr,
            actor.sourceType,
            actor.name,
            actor.fileName,
            actor.fileSizeBytes,
          );
        }
      } else {
        existing.holder.name = actor.name;
        existing.name = actor.name;
        if (!transformControlsRef.current?.dragging && !livePropsRef.current.isStoryPlaying) {
          existing.holder.position.set(actor.position[0], actor.position[1], actor.position[2]);
          existing.holder.rotation.y = actor.rotationY;
          existing.holder.scale.setScalar(actor.scale);
          existing.shadowMesh.position.set(actor.position[0], 0.004, actor.position[2]);
          existing.shadowMesh.scale.setScalar(actor.scale);
        }
      }
    });

    if (primaryUpdatedStats) {
      callbacksRef.current.onModelLoaded(primaryUpdatedStats);
    }
    syncTransformGizmo();
    requestRenderRef.current();
  };

  const syncPropsToScene = (items: ScenePropObject[]) => {
    const container = propsContainerRef.current;
    if (!container) return;

    const incomingIds = new Set(items.map((p) => p.id));
    for (const [id, rt] of propRuntimesRef.current.entries()) {
      if (!incomingIds.has(id)) {
        container.remove(rt.group);
        disposeObject3D(rt.group);
        propRuntimesRef.current.delete(id);
      }
    }

    items.forEach((prop) => {
      const existing = propRuntimesRef.current.get(prop.id);
      if (!existing || existing.type !== prop.type) {
        if (existing) {
          container.remove(existing.group);
          disposeObject3D(existing.group);
        }
        const group = buildPropMeshGroup(prop);
        group.traverse((c) => {
          c.userData.propId = prop.id;
        });
        applyShadowQualityToObject(group, livePropsRef.current.graphicsQuality);
        container.add(group);
        propRuntimesRef.current.set(prop.id, { propId: prop.id, type: prop.type, group });
      } else {
        const g = existing.group;
        g.name = prop.name;
        g.visible = prop.visible;
        if (!transformControlsRef.current?.dragging) {
          g.position.set(prop.position[0], prop.position[1], prop.position[2]);
          g.rotation.set(prop.rotation[0], prop.rotation[1], prop.rotation[2]);
          g.scale.set(prop.scale[0], prop.scale[1], prop.scale[2]);
        }
        const firstMesh = g.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined;
        if (firstMesh && firstMesh.material instanceof THREE.MeshStandardMaterial) {
          firstMesh.material.color.set(prop.color);
          firstMesh.material.roughness = prop.roughness;
          firstMesh.material.metalness = prop.metalness;
        }
      }
    });

    syncTransformGizmo();
    requestRenderRef.current();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    isSoftwareGlRef.current = isSoftwareGl;
    const initProfile = GRAPHICS_PROFILES[livePropsRef.current.graphicsQuality];

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 240);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, initProfile.maxPixelRatio),
    );
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl && initProfile.shadowsEnabled;
    renderer.shadowMap.type = initProfile.softShadows
      ? THREE.PCFSoftShadowMap
      : THREE.PCFShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = initProfile.envIntensity;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(2.2, 1.65, 3.6);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 0.7;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0.78, 0);
    controls.update();
    controlsRef.current = controls;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.82);
    scene.add(tc.getHelper());
    transformControlsRef.current = tc;

    const onTcDraggingChanged = (event: { value: unknown }) => {
      controls.enabled = !event.value;
    };
    const onTcMouseUp = () => {
      const sel = livePropsRef.current.selectedTarget;
      if (!sel) return;
      if (sel.kind === 'actor') {
        const rt = actorRuntimesRef.current.get(sel.id);
        if (rt) {
          callbacksRef.current.onActorTransformCommit(
            sel.id,
            [
              Number(rt.holder.position.x.toFixed(2)),
              Number(Math.max(0, rt.holder.position.y).toFixed(2)),
              Number(rt.holder.position.z.toFixed(2)),
            ],
            Number(rt.holder.rotation.y.toFixed(2)),
            Number(Math.max(0.3, Math.min(3, rt.holder.scale.x)).toFixed(2)),
          );
        }
      } else if (sel.kind === 'prop') {
        const pr = propRuntimesRef.current.get(sel.id);
        if (pr) {
          callbacksRef.current.onPropTransformCommit(
            sel.id,
            [
              Number(pr.group.position.x.toFixed(2)),
              Number(Math.max(0, pr.group.position.y).toFixed(2)),
              Number(pr.group.position.z.toFixed(2)),
            ],
            [
              Number(pr.group.rotation.x.toFixed(2)),
              Number(pr.group.rotation.y.toFixed(2)),
              Number(pr.group.rotation.z.toFixed(2)),
            ],
            [
              Number(Math.max(0.2, pr.group.scale.x).toFixed(2)),
              Number(Math.max(0.2, pr.group.scale.y).toFixed(2)),
              Number(Math.max(0.2, pr.group.scale.z).toFixed(2)),
            ],
          );
        }
      }
    };
    const onTcChange = () => requestRenderRef.current();
    tc.addEventListener('dragging-changed', onTcDraggingChanged);
    tc.addEventListener('mouseUp', onTcMouseUp);
    tc.addEventListener('change', onTcChange);

    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.1);
    keyLight.position.set(3.2, 5.4, 3.6);
    keyLight.castShadow = !isSoftwareGl && initProfile.shadowsEnabled;
    keyLight.shadow.mapSize.set(initProfile.shadowMapSize, initProfile.shadowMapSize);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-3.0, 2.6, -3.2);
    rimLight.visible = initProfile.rimLightEnabled;
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(16, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e1729,
      roughness: 0.88,
      metalness: 0.06,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.002;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(18, 24, 0x2563eb, 0x1e293b);
    grid.position.y = 0.001;
    scene.add(grid);

    shadowTexRef.current = createContactShadowTexture();

    const actorsContainer = new THREE.Group();
    actorsContainer.name = 'StageActorsContainer';
    scene.add(actorsContainer);
    actorsContainerRef.current = actorsContainer;

    const propsContainer = new THREE.Group();
    propsContainer.name = 'StagePropsContainer';
    scene.add(propsContainer);
    propsContainerRef.current = propsContainer;

    stageRefs.current = { floorMat, grid, keyLight, hemiLight, rimLight };
    applyEnvironmentToScene(environment, timeOfDay, lighting);

    // Raycaster click-to-select actor or prop
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (tc.dragging) return;
      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pickables: THREE.Object3D[] = [];
      actorRuntimesRef.current.forEach((rt) => pickables.push(rt.holder));
      propRuntimesRef.current.forEach((pr) => {
        if (pr.group.visible) pickables.push(pr.group);
      });

      const hits = raycaster.intersectObjects(pickables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj) {
          if (typeof obj.userData.actorId === 'string') {
            callbacksRef.current.onSelectTarget({ kind: 'actor', id: obj.userData.actorId });
            return;
          }
          if (typeof obj.userData.propId === 'string') {
            callbacksRef.current.onSelectTarget({ kind: 'prop', id: obj.userData.propId });
            return;
          }
          obj = obj.parent;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRenderRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTickTime = performance.now();
    let lastUiReport = 0;
    let isLoopActive = false;
    let isStepping = false;
    let extraRenderRequested = false;

    const clearScheduledFrame = () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      frameId = 0;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || isPageHidden) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const scheduleNext = (cb: () => void) => {
      if (disposed || isPageHidden) return;
      clearScheduledFrame();
      if (isSoftwareGl) afterDraw(cb);
      else frameId = requestAnimationFrame(cb);
    };

    const stepFrame = () => {
      if (disposed || isPageHidden) {
        isLoopActive = false;
        isStepping = false;
        return;
      }
      isStepping = true;
      extraRenderRequested = false;
      isLoopActive = false;

      const now = performance.now();
      const rawDelta = Math.min((now - lastTickTime) / 1000, 0.1);
      lastTickTime = now;
      const dt = clampDeltaTime(rawDelta, 0.05);

      let needsMoreFrames = false;
      const lp = livePropsRef.current;
      const profile = GRAPHICS_PROFILES[lp.graphicsQuality];

      if (lp.isStoryPlaying) {
        sceneElapsedRef.current += dt;
        applyActorsStoryPlacement(
          lp.characterPosition,
          lp.characterMove,
          sceneElapsedRef.current,
          lp.sceneDurationSec,
          dt,
          false,
        );

        if (lp.cameraMotion !== 'static') {
          const prog = Math.min(1, sceneElapsedRef.current / Math.max(1, lp.sceneDurationSec));
          const primary = getPrimaryActorRuntime();
          computePresetVectors(
            lp.cameraAngle,
            primary?.holder.position.x ?? 0,
            lp.cameraMotion,
            prog,
          );
          cameraTransitionRef.current.targetPos.copy(_targetPos);
          cameraTransitionRef.current.targetLook.copy(_targetLook);
          cameraTransitionRef.current.active = true;
        }
        needsMoreFrames = true;
      }

      const primary = getPrimaryActorRuntime();
      const elapsedSecNow = now * 0.001;
      const isPlayingAnim = lp.status === 'playing';
      const blinkNow = elapsedSecNow % 3.4 > 3.24;

      actorRuntimesRef.current.forEach((rt) => {
        const role = rt.resolvedRole;
        if (isPlayingAnim) {
          rt.mixer.update(dt * lp.speed);
          needsMoreFrames = true;
        }

        const talkingActive = isPlayingAnim && role.isTalking;
        if (
          talkingActive ||
          (now - rt.lastFaceUpdateMs >= profile.facialUpdateIntervalMs &&
            (rt.lastAppliedExpr !== role.expr ||
              rt.lastAppliedBlink !== blinkNow ||
              rt.lastAppliedTalking !== talkingActive))
        ) {
          applyFacialExpression(rt.modelRoot, role.expr, talkingActive, elapsedSecNow);
          rt.lastFaceUpdateMs = now;
          rt.lastAppliedExpr = role.expr;
          rt.lastAppliedBlink = blinkNow;
          rt.lastAppliedTalking = talkingActive;
        }
      });

      if (primary?.activeAction && isPlayingAnim && now - lastUiReport > 90) {
        lastUiReport = now;
        const clip = primary.activeAction.getClip();
        callbacksRef.current.onTimeUpdate(primary.activeAction.time, clip.duration);
      }

      if (cameraTransitionRef.current.active) {
        const lambda = 7.0;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraTransitionRef.current.targetPos.x,
          lambda,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraTransitionRef.current.targetPos.y,
          lambda,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraTransitionRef.current.targetPos.z,
          lambda,
          dt,
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraTransitionRef.current.targetLook.x,
          lambda,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraTransitionRef.current.targetLook.y,
          lambda,
          dt,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraTransitionRef.current.targetLook.z,
          lambda,
          dt,
        );

        const posDist = camera.position.distanceToSquared(cameraTransitionRef.current.targetPos);
        const tgtDist = controls.target.distanceToSquared(cameraTransitionRef.current.targetLook);
        if (posDist < 0.0002 && tgtDist < 0.0002) {
          camera.position.copy(cameraTransitionRef.current.targetPos);
          controls.target.copy(cameraTransitionRef.current.targetLook);
          cameraTransitionRef.current.active = false;
        } else {
          needsMoreFrames = true;
        }
      }

      const controlsChanged = controls.update();
      if (controlsChanged && controls.enableDamping) {
        needsMoreFrames = true;
      }

      renderer.render(scene, camera);
      isStepping = false;

      if (needsMoreFrames || extraRenderRequested) {
        isLoopActive = true;
        scheduleNext(stepFrame);
      }
    };

    const requestRender = () => {
      if (disposed || isPageHidden) return;
      if (isStepping) {
        extraRenderRequested = true;
        return;
      }
      if (isLoopActive) return;
      isLoopActive = true;
      lastTickTime = performance.now();
      scheduleNext(stepFrame);
    };
    requestRenderRef.current = requestRender;

    const onVisibilityChange = () => {
      isPageHidden = document.hidden;
      if (isPageHidden) {
        isLoopActive = false;
        clearScheduledFrame();
      } else {
        lastTickTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onControlsStart = () => {
      cameraTransitionRef.current.active = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 100);
      const h = Math.max(entry.contentRect.height, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    syncActorsToScene(actors);
    syncPropsToScene(propsList);

    if (!isSoftwareGl) renderer.compile(scene, camera);
    renderer.render(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      isLoopActive = false;
      clearScheduledFrame();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      tc.removeEventListener('dragging-changed', onTcDraggingChanged);
      tc.removeEventListener('mouseUp', onTcMouseUp);
      tc.removeEventListener('change', onTcChange);
      tc.dispose();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      actorRuntimesRef.current.forEach((rt) => {
        rt.mixer.stopAllAction();
        rt.clipsList.forEach((c) => rt.mixer.uncacheClip(c));
        rt.mixer.uncacheRoot(rt.modelRoot);
        disposeObject3D(rt.modelRoot);
        rt.shadowMesh.geometry.dispose();
        (rt.shadowMesh.material as THREE.Material).dispose();
      });
      actorRuntimesRef.current.clear();

      propRuntimesRef.current.forEach((pr) => disposeObject3D(pr.group));
      propRuntimesRef.current.clear();

      uploadedCacheRef.current.forEach((cached) => disposeObject3D(cached.scene));
      uploadedCacheRef.current.clear();

      if (envPropsGroupRef.current) disposeObject3D(envPropsGroupRef.current);
      floorGeo.dispose();
      floorMat.dispose();
      shadowTexRef.current?.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    syncActorsToScene(actors);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actors]);

  useEffect(() => {
    syncPropsToScene(propsList);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propsList]);

  useEffect(() => {
    syncTransformGizmo();
    const sel = selectedTarget;
    if (sel?.kind === 'actor') {
      const rt = actorRuntimesRef.current.get(sel.id);
      if (rt) {
        primaryHeightRef.current = rt.height;
        callbacksRef.current.onModelLoaded(
          collectModelStats(
            rt.modelRoot,
            rt.clipsList,
            rt.sourceType,
            rt.name,
            rt.fileName,
            rt.fileSizeBytes,
          ),
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTarget, gizmoMode, isStoryPlaying]);

  useEffect(() => {
    applyEnvironmentToScene(environment, timeOfDay, lighting);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [environment, timeOfDay, lighting]);

  useEffect(() => {
    applyGraphicsQualityToStage(graphicsQuality);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphicsQuality]);

  useEffect(() => {
    sceneElapsedRef.current = 0;
    if (!isStoryPlaying) {
      applyActorsStoryPlacement(characterPosition, 'stay', 0, sceneDurationSec, 0, true);
    } else {
      applyActorsStoryPlacement(characterPosition, characterMove, 0, sceneDurationSec, 0, true);
    }
    applyCameraPreset(cameraAngle, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraAngle, characterPosition, characterMove, isStoryPlaying, activeSceneLabel]);

  useEffect(() => {
    const nowSec = performance.now() / 1000;
    actorRuntimesRef.current.forEach((rt) => {
      const role = resolveActorSceneRole(
        rt.name,
        activeClipName,
        expression,
        characterMove,
        activeSpeakerName,
        isStoryPlaying,
      );
      rt.resolvedRole = role;
      const talkingNow = playbackStatus === 'playing' && role.isTalking;
      applyFacialExpression(rt.modelRoot, role.expr, talkingNow, nowSec);
      rt.lastAppliedExpr = role.expr;
      rt.lastAppliedTalking = talkingNow;
    });
    requestRenderRef.current();
  }, [expression, playbackStatus, activeClipName, characterMove, activeSpeakerName, isStoryPlaying, actors]);

  useEffect(() => {
    actorRuntimesRef.current.forEach((rt) => {
      const role = resolveActorSceneRole(
        rt.name,
        activeClipName,
        expression,
        characterMove,
        activeSpeakerName,
        isStoryPlaying,
      );
      rt.resolvedRole = role;
      const targetClipName =
        role.clipName && rt.clips.has(role.clipName)
          ? role.clipName
          : activeClipName && rt.clips.has(activeClipName)
            ? activeClipName
            : null;

      if (!targetClipName) {
        if (rt.activeAction) {
          rt.activeAction.stop();
          rt.activeAction = null;
        }
        return;
      }

      const clip = rt.clips.get(targetClipName)!;
      const prevAction = rt.activeAction;
      const nextAction = rt.mixer.clipAction(clip);

      nextAction.loop = loopEnabled ? THREE.LoopRepeat : THREE.LoopOnce;
      nextAction.clampWhenFinished = !loopEnabled;

      if (prevAction && prevAction !== nextAction) {
        prevAction.fadeOut(0.18);
        nextAction.reset().fadeIn(0.18);
      }

      if (playbackStatus === 'stopped') {
        nextAction.stop();
        nextAction.reset();
        nextAction.play();
        nextAction.paused = true;
        rt.mixer.update(0);
        nextAction.stop();
      } else if (playbackStatus === 'paused') {
        nextAction.play();
        nextAction.paused = true;
        rt.mixer.update(0);
      } else {
        nextAction.paused = false;
        nextAction.play();
      }

      rt.activeAction = nextAction;
    });

    const primary = getPrimaryActorRuntime();
    if (!activeClipName || !primary?.clips.has(activeClipName)) {
      callbacksRef.current.onTimeUpdate(0, 0);
    } else {
      const clip = primary.clips.get(activeClipName)!;
      callbacksRef.current.onTimeUpdate(primary.activeAction?.time ?? 0, clip.duration);
    }
    requestRenderRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClipName, playbackStatus, loopEnabled, actors, isStoryPlaying, characterMove, activeSpeakerName]);

  useImperativeHandle(ref, () => ({
    loadUploadedBuffer: async (
      buffer: ArrayBuffer,
      fileName: string,
      fileSize: number,
      targetActorId: string,
    ) => {
      setIsLoadingModel(true);
      try {
        const loader = new GLTFLoader();
        const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
          (resolve, reject) => {
            loader.parse(
              buffer,
              '',
              (parsed) => resolve({ scene: parsed.scene, animations: parsed.animations }),
              (err) => reject(err),
            );
          },
        );
        const animations = gltf.animations ?? [];
        for (const clip of animations) {
          clip.optimize();
        }
        uploadedCacheRef.current.set(targetActorId, {
          scene: gltf.scene,
          animations,
          fileName,
          fileSize,
        });
        syncActorsToScene(livePropsRef.current.actors);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to parse GLB/GLTF file. For .gltf with external bins, export as single .glb.';
        callbacksRef.current.onModelError(message);
      } finally {
        setIsLoadingModel(false);
      }
    },
    exportGlb: async (scope: 'selected' | 'scene') => {
      const exporter = new GLTFExporter();
      let exportTarget: THREE.Object3D | null = null;
      let exportClips: THREE.AnimationClip[] = [];
      let baseName = 'aladeen_scene';

      if (scope === 'selected') {
        const primary = getPrimaryActorRuntime();
        if (!primary) throw new Error('No character selected for GLB export.');
        exportTarget = primary.modelRoot;
        exportClips = primary.clipsList;
        baseName = primary.name;
      } else {
        const group = new THREE.Group();
        group.name = 'Aladeen3DScene';
        actorRuntimesRef.current.forEach((rt) => {
          group.add(rt.holder.clone(true));
        });
        propRuntimesRef.current.forEach((pr) => {
          if (pr.group.visible) group.add(pr.group.clone(true));
        });
        exportTarget = group;
        baseName = 'aladeen_full_scene';
      }

      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        exporter.parse(
          exportTarget!,
          (result) => {
            if (result instanceof ArrayBuffer) {
              resolve(result);
            } else {
              resolve(new TextEncoder().encode(JSON.stringify(result)).buffer);
            }
          },
          (error) => reject(error instanceof Error ? error : new Error('GLB export failed')),
          { binary: true, animations: exportClips },
        );
      });

      const safeName =
        (baseName || 'model').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase() + '.glb';
      return { buffer, fileName: safeName };
    },
    resetCamera: () => applyCameraPreset(cameraAngle, false),
    seekTo: (seconds: number) => {
      actorRuntimesRef.current.forEach((rt) => {
        if (!rt.activeAction) return;
        rt.activeAction.play();
        rt.activeAction.time = Math.max(0, Math.min(seconds, rt.activeAction.getClip().duration));
        rt.mixer.update(0);
        if (livePropsRef.current.status !== 'playing') rt.activeAction.paused = true;
      });
      const primary = getPrimaryActorRuntime();
      if (primary?.activeAction) {
        callbacksRef.current.onTimeUpdate(
          primary.activeAction.time,
          primary.activeAction.getClip().duration,
        );
      }
      requestRenderRef.current();
    },
    getCanvasElement: () => rendererRef.current?.domElement ?? null,
    prepareSceneFrameForExport: (sceneObj: StoryScene, sceneElapsedSec: number, dtSec: number) => {
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      const renderer = rendererRef.current;
      if (!scene || !camera || !controls || !renderer) return;

      const tc = transformControlsRef.current;
      const prevTcVisible = tc?.getHelper().visible ?? true;
      if (tc) tc.getHelper().visible = false;

      const desiredEnvKey = `${sceneObj.environment}_${sceneObj.timeOfDay}`;
      if (currentEnvKeyRef.current !== desiredEnvKey) {
        applyEnvironmentToScene(sceneObj.environment, sceneObj.timeOfDay, lighting);
      }

      applyActorsStoryPlacement(
        sceneObj.characterPosition,
        sceneObj.characterMove,
        sceneElapsedSec,
        sceneObj.duration,
        dtSec,
        sceneElapsedSec === 0,
      );

      const primary = getPrimaryActorRuntime();
      const prog = Math.min(1, sceneElapsedSec / Math.max(1, sceneObj.duration));
      computePresetVectors(
        sceneObj.cameraAngle,
        primary?.holder.position.x ?? 0,
        sceneObj.cameraMotion,
        prog,
      );
      camera.position.copy(_targetPos);
      controls.target.copy(_targetLook);
      controls.update();

      actorRuntimesRef.current.forEach((rt) => {
        const role = resolveActorSceneRole(
          rt.name,
          sceneObj.animationClip,
          sceneObj.expression,
          sceneObj.characterMove,
          sceneObj.speakerName,
          true,
        );
        const clipToPlay =
          role.clipName && rt.clips.has(role.clipName)
            ? role.clipName
            : sceneObj.animationClip && rt.clips.has(sceneObj.animationClip)
              ? sceneObj.animationClip
              : null;

        if (clipToPlay) {
          const clip = rt.clips.get(clipToPlay)!;
          const action = rt.mixer.clipAction(clip);
          if (rt.activeAction !== action) {
            rt.activeAction?.stop();
            action.reset().play();
            rt.activeAction = action;
          }
          action.paused = false;
          rt.mixer.update(dtSec);
        }
        applyFacialExpression(rt.modelRoot, role.expr, role.isTalking, sceneElapsedSec);
      });

      renderer.render(scene, camera);
      if (tc) tc.getHelper().visible = prevTcVisible;
    },
  }));

  const hasClips = (modelStats?.clips.length ?? 0) > 0;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#070B14] select-none"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onDropGlbFile(file);
      }}
    >
      <div ref={mountRef} className="w-full h-full" />

      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-blue-950/75 border-2 border-dashed border-blue-400">
          <div className="text-center px-6">
            <Upload className="w-10 h-10 text-blue-300 mx-auto mb-2" />
            <p className="text-base font-semibold text-white">Drop GLB or GLTF 3D file</p>
            <p className="text-xs text-blue-200 mt-1">Original model textures and clips preserved</p>
          </div>
        </div>
      )}

      {isLoadingModel && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070B14]/85">
          <div className="text-center px-5 py-4 rounded-xl bg-[#0F172A] border border-blue-500/30">
            <p className="text-sm font-medium text-blue-200">Loading 3D model…</p>
            <p className="text-xs text-slate-400 mt-1">Parsing geometry, materials, and animation clips</p>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070B14]/95 p-6 text-center">
          <div className="max-w-sm">
            <p className="text-base font-semibold text-white">3D graphics context paused</p>
            <p className="text-xs text-slate-400 mt-1">
              Mobile GPU memory was reclaimed. Reload to restore the 3D stage.
            </p>
          </div>
        </div>
      )}

      {!zenMode && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-start justify-between gap-2">
          {/* Prisma3D Transform Gizmo Bar */}
          <div className="pointer-events-auto flex items-center gap-1 bg-[#0A1120]/92 border border-white/10 rounded-xl p-1 shadow-lg">
            {(
              [
                { id: 'select', label: 'Select', icon: MousePointer },
                { id: 'translate', label: 'Move', icon: Move },
                { id: 'rotate', label: 'Rotate', icon: RotateCw },
                { id: 'scale', label: 'Scale', icon: Scale },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              const active = gizmoMode === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onGizmoModeChange(tool.id)}
                  title={tool.label}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-300 hover:bg-slate-800/90'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="hidden sm:block bg-[#0A1120]/90 border border-white/10 rounded-xl px-3 py-1.5">
              <div className="flex items-center gap-2 text-xs text-slate-200 font-medium">
                <span className="truncate max-w-[140px]">{modelStats?.name ?? 'Stage'}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-num text-blue-300">
                  {actors.length} actor{actors.length === 1 ? '' : 's'} · {propsList.length} prop
                  {propsList.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate max-w-[260px]">
                {activeSceneLabel || 'Tap any 3D object to move, rotate, or scale'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onGraphicsQualityChange(getNextGraphicsQuality(graphicsQuality))}
              title={`Graphics: ${GRAPHICS_PROFILES[graphicsQuality].label} (tap to switch)`}
              aria-label={`Graphics mode ${GRAPHICS_PROFILES[graphicsQuality].shortLabel}`}
              className="pointer-events-auto shrink-0 min-h-[42px] px-2.5 rounded-xl bg-[#0A1120]/92 hover:bg-slate-800 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 border border-cyan-500/35 shadow-lg transition-colors whitespace-nowrap"
            >
              <Gauge className="w-3.5 h-3.5 text-cyan-400" />
              <span>{GRAPHICS_PROFILES[graphicsQuality].shortLabel}</span>
            </button>

            <button
              type="button"
              onClick={onUploadClick}
              className="pointer-events-auto shrink-0 min-h-[42px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-semibold flex items-center gap-1.5 border border-blue-400/40 shadow-lg transition-all whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Import GLB</span>
            </button>
          </div>
        </div>
      )}

      {zenMode && (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          aria-label="Show stage controls"
          className="absolute bottom-4 right-4 z-20 min-h-[44px] px-3.5 rounded-xl bg-[#0B1221]/92 border border-blue-500/35 text-xs font-medium text-blue-200 flex items-center gap-2 shadow-lg"
        >
          <Eye className="w-4 h-4" />
          <span>Show HUD</span>
        </button>
      )}

      {subtitleText && (
        <div
          className={`pointer-events-none absolute left-3 right-3 z-10 flex justify-center transition-all ${
            zenMode ? 'bottom-16' : 'bottom-[68px]'
          }`}
        >
          <div
            dir="auto"
            className="max-w-xl bg-[#050912]/90 border border-blue-500/25 rounded-xl px-4 py-2 text-center text-sm sm:text-base font-medium text-slate-100 leading-snug shadow-xl"
          >
            {subtitleText}
          </div>
        </div>
      )}

      {!zenMode && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-10 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 rounded-2xl bg-[#0B1221]/94 border border-blue-500/25 shadow-xl max-w-full overflow-x-auto">
            <button
              type="button"
              disabled={!hasClips || !activeClipName}
              onClick={() =>
                onPlaybackStatusChange(playbackStatus === 'playing' ? 'paused' : 'playing')
              }
              className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {playbackStatus === 'playing' ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!hasClips || !activeClipName || playbackStatus === 'stopped'}
              onClick={() => onPlaybackStatusChange('stopped')}
              aria-label="Stop animation"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center transition-colors shrink-0"
            >
              <Square className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-5 bg-slate-700/70 shrink-0" aria-hidden="true" />

            <button
              type="button"
              disabled={!canPlayStory}
              onClick={onToggleStoryPlay}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isStoryPlaying
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  : 'bg-slate-800/90 hover:bg-slate-700 text-blue-300 disabled:opacity-40'
              }`}
            >
              {isStoryPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop Story</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>Preview Story</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => applyCameraPreset(cameraAngle, false)}
              aria-label="Reset camera view"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setZenMode(true)}
              aria-label="Hide stage HUD"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hidden sm:flex items-center justify-center transition-colors shrink-0"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setZenMode(true)}
              aria-label="Fullscreen preview"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 sm:hidden flex items-center justify-center transition-colors shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
