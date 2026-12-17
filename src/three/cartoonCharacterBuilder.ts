import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  CharacterAppearanceSpec,
  CharacterPresetId,
  FacialExpression,
} from '../types/studio';

export const DEFAULT_CHARACTER_SPEC: CharacterAppearanceSpec = {
  characterName: 'Aladeen Hero',
  presetId: 'hero',
  species: 'human',
  heightScale: 1.0,
  bodyWidth: 1.0,
  headScale: 1.0,
  faceShape: 'oval',
  noseSize: 1.0,
  skinTone: '#F4C7A1',
  eyeColor: '#0284C7',
  hairStyle: 'short_spiky',
  hairColor: '#1E293B',
  facialHair: 'none',
  glasses: false,
  glassesColor: '#0F172A',
  outfitStyle: 'jacket',
  topColor: '#1E40AF',
  accentColor: '#38BDF8',
  bottomColor: '#0F172A',
  shoeColor: '#0B1324',
  accessory: 'cape',
  bodyBuild: 'average',
  defaultExpression: 'happy',
  summary: 'Original adventure hero in royal blue jacket and sky cape.',
};

export const CHARACTER_PRESETS: Array<{
  id: CharacterPresetId;
  label: string;
  spec: CharacterAppearanceSpec;
}> = [
  {
    id: 'hero',
    label: 'Adventure Hero',
    spec: DEFAULT_CHARACTER_SPEC,
  },
  {
    id: 'fat_funny',
    label: 'Chubby Comic',
    spec: {
      characterName: 'Motu',
      presetId: 'fat_funny',
      species: 'human',
      heightScale: 1.0,
      bodyWidth: 1.38,
      headScale: 1.08,
      faceShape: 'round',
      noseSize: 1.25,
      skinTone: '#E8B692',
      eyeColor: '#1E293B',
      hairStyle: 'bald',
      hairColor: '#1E293B',
      facialHair: 'mustache',
      glasses: false,
      glassesColor: '#0F172A',
      outfitStyle: 'tshirt',
      topColor: '#DC2626',
      accentColor: '#F59E0B',
      bottomColor: '#1E293B',
      shoeColor: '#111827',
      accessory: 'none',
      bodyBuild: 'fat',
      defaultExpression: 'happy',
      summary: 'Jolly chubby comic friend with big mustache and red tunic.',
    },
  },
  {
    id: 'thin_clever',
    label: 'Thin Clever',
    spec: {
      characterName: 'Patlu',
      presetId: 'thin_clever',
      species: 'human',
      heightScale: 1.08,
      bodyWidth: 0.8,
      headScale: 0.96,
      faceShape: 'oval',
      noseSize: 1.15,
      skinTone: '#ECC09B',
      eyeColor: '#0F172A',
      hairStyle: 'short_spiky',
      hairColor: '#111827',
      facialHair: 'none',
      glasses: true,
      glassesColor: '#0F172A',
      outfitStyle: 'jacket',
      topColor: '#EAB308',
      accentColor: '#2563EB',
      bottomColor: '#1E3A8A',
      shoeColor: '#1E293B',
      accessory: 'none',
      bodyBuild: 'slim',
      defaultExpression: 'neutral',
      summary: 'Clever slim strategist with round glasses and bright tunic.',
    },
  },
  {
    id: 'child',
    label: 'Child Character',
    spec: {
      characterName: 'Chotu',
      presetId: 'child',
      species: 'human',
      heightScale: 0.74,
      bodyWidth: 0.88,
      headScale: 1.18,
      faceShape: 'round',
      noseSize: 0.82,
      skinTone: '#F6CCA8',
      eyeColor: '#0284C7',
      hairStyle: 'cap',
      hairColor: '#3B2F2F',
      facialHair: 'none',
      glasses: false,
      glassesColor: '#0F172A',
      outfitStyle: 'hoodie',
      topColor: '#16A34A',
      accentColor: '#FACC15',
      bottomColor: '#1D4ED8',
      shoeColor: '#DC2626',
      accessory: 'backpack',
      bodyBuild: 'child',
      defaultExpression: 'happy',
      summary: 'Energetic kid explorer with cap, hoodie, and school backpack.',
    },
  },
  {
    id: 'old_man',
    label: 'Wise Elder',
    spec: {
      characterName: 'Chacha',
      presetId: 'old_man',
      species: 'human',
      heightScale: 0.94,
      bodyWidth: 0.96,
      headScale: 1.0,
      faceShape: 'square',
      noseSize: 1.2,
      skinTone: '#E6B796',
      eyeColor: '#334155',
      hairStyle: 'bob',
      hairColor: '#E2E8F0',
      facialHair: 'beard',
      glasses: true,
      glassesColor: '#92400E',
      outfitStyle: 'robe',
      topColor: '#475569',
      accentColor: '#D97706',
      bottomColor: '#334155',
      shoeColor: '#451A03',
      accessory: 'none',
      bodyBuild: 'elderly',
      defaultExpression: 'neutral',
      summary: 'Kind neighborhood elder with silver beard, glasses, and long robe.',
    },
  },
  {
    id: 'woman',
    label: 'Story Heroine',
    spec: {
      characterName: 'Sana',
      presetId: 'woman',
      species: 'human',
      heightScale: 0.98,
      bodyWidth: 0.9,
      headScale: 0.98,
      faceShape: 'oval',
      noseSize: 0.85,
      skinTone: '#F1C29D',
      eyeColor: '#0F766E',
      hairStyle: 'long_flowing',
      hairColor: '#291D1A',
      facialHair: 'none',
      glasses: false,
      glassesColor: '#0F172A',
      outfitStyle: 'dress',
      topColor: '#0D9488',
      accentColor: '#F59E0B',
      bottomColor: '#134E4A',
      shoeColor: '#1E293B',
      accessory: 'none',
      bodyBuild: 'slim',
      defaultExpression: 'happy',
      summary: 'Confident adventurer in emerald tunic dress and golden trim.',
    },
  },
  {
    id: 'villain',
    label: 'Sneaky Villain',
    spec: {
      characterName: 'Chor',
      presetId: 'villain',
      species: 'human',
      heightScale: 1.04,
      bodyWidth: 0.98,
      headScale: 1.0,
      faceShape: 'square',
      noseSize: 1.15,
      skinTone: '#D9A784',
      eyeColor: '#DC2626',
      hairStyle: 'short_spiky',
      hairColor: '#090D16',
      facialHair: 'mustache',
      glasses: false,
      glassesColor: '#090D16',
      outfitStyle: 'hoodie',
      topColor: '#312E81',
      accentColor: '#EF4444',
      bottomColor: '#090D16',
      shoeColor: '#090D16',
      accessory: 'cape',
      bodyBuild: 'heroic',
      defaultExpression: 'angry',
      summary: 'Mischievous cartoon villain in dark indigo cloak and crimson trim.',
    },
  },
  {
    id: 'animal_cat',
    label: 'Cartoon Cat',
    spec: {
      characterName: 'Billo Cat',
      presetId: 'animal_cat',
      species: 'cat',
      heightScale: 0.88,
      bodyWidth: 0.92,
      headScale: 1.12,
      faceShape: 'round',
      noseSize: 0.95,
      skinTone: '#F97316',
      eyeColor: '#16A34A',
      hairStyle: 'bald',
      hairColor: '#EA580C',
      facialHair: 'none',
      glasses: false,
      glassesColor: '#0F172A',
      outfitStyle: 'tshirt',
      topColor: '#2563EB',
      accentColor: '#FDE047',
      bottomColor: '#1E293B',
      shoeColor: '#F8FAFC',
      accessory: 'none',
      bodyBuild: 'average',
      defaultExpression: 'happy',
      summary: 'Playful bipedal cartoon cat with pointed ears, whiskers, and tail.',
    },
  },
  {
    id: 'animal_bear',
    label: 'Cartoon Bear',
    spec: {
      characterName: 'Bhalu Bear',
      presetId: 'animal_bear',
      species: 'bear',
      heightScale: 1.1,
      bodyWidth: 1.32,
      headScale: 1.12,
      faceShape: 'round',
      noseSize: 1.25,
      skinTone: '#92400E',
      eyeColor: '#0F172A',
      hairStyle: 'bald',
      hairColor: '#78350F',
      facialHair: 'none',
      glasses: false,
      glassesColor: '#0F172A',
      outfitStyle: 'jacket',
      topColor: '#15803D',
      accentColor: '#F59E0B',
      bottomColor: '#451A03',
      shoeColor: '#1C1917',
      accessory: 'backpack',
      bodyBuild: 'fat',
      defaultExpression: 'happy',
      summary: 'Gentle forest bear wearing a ranger vest and adventure backpack.',
    },
  },
];

function parseSafeHex(hex: string, fallback: number): number {
  if (typeof hex !== 'string') return fallback;
  const cleaned = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  return parseInt(cleaned, 16);
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export async function extractOfflineSpecFromImage(
  file: File,
  baseSpec: CharacterAppearanceSpec = DEFAULT_CHARACTER_SPEC,
): Promise<CharacterAppearanceSpec> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode uploaded image.'));
      el.src = imgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return baseSpec;

    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;

    const sampleRegion = (x0: number, y0: number, x1: number, y1: number) => {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * 64 + x) * 4;
          if (data[i + 3] < 40) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
      }
      if (count === 0) return null;
      return rgbToHex(r / count, g / count, b / count);
    };

    const hairColor = sampleRegion(20, 4, 44, 16) ?? baseSpec.hairColor;
    const skinTone = sampleRegion(22, 16, 42, 30) ?? baseSpec.skinTone;
    const topColor = sampleRegion(18, 32, 46, 48) ?? baseSpec.topColor;
    const bottomColor = sampleRegion(20, 48, 44, 60) ?? baseSpec.bottomColor;

    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Hero';

    return {
      ...baseSpec,
      characterName: cleanName.slice(0, 24),
      hairColor,
      skinTone,
      topColor,
      bottomColor,
      summary: 'Offline palette extracted from uploaded photo.',
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

function makeQuatTrack(
  nodeName: string,
  times: number[],
  eulers: Array<[number, number, number]>,
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [rx, ry, rz] of eulers) {
    e.set(rx, ry, rz, 'XYZ');
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

interface GeometryPartSpec {
  geo: THREE.BufferGeometry;
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number];
}

const _partMatrix = new THREE.Matrix4();
const _partPos = new THREE.Vector3();
const _partEuler = new THREE.Euler();
const _partQuat = new THREE.Quaternion();
const _partScale = new THREE.Vector3();

function mergeBakedParts(parts: GeometryPartSpec[]): THREE.BufferGeometry {
  if (parts.length === 1 && !parts[0].pos && !parts[0].rot && !parts[0].scale) {
    parts[0].geo.computeBoundingSphere();
    return parts[0].geo;
  }

  const normalized: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (g !== part.geo) part.geo.dispose();
    if (part.pos || part.rot || part.scale) {
      _partPos.set(part.pos?.[0] ?? 0, part.pos?.[1] ?? 0, part.pos?.[2] ?? 0);
      _partEuler.set(part.rot?.[0] ?? 0, part.rot?.[1] ?? 0, part.rot?.[2] ?? 0, 'XYZ');
      _partQuat.setFromEuler(_partEuler);
      _partScale.set(part.scale?.[0] ?? 1, part.scale?.[1] ?? 1, part.scale?.[2] ?? 1);
      _partMatrix.compose(_partPos, _partQuat, _partScale);
      g.applyMatrix4(_partMatrix);
    }
    normalized.push(g);
  }

  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  merged.computeBoundingSphere();
  return merged;
}

function createStaticMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  shadowRole?: 'primary',
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  if (shadowRole === 'primary') {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.shadowCasterRole = 'primary';
  } else {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
  }
  return mesh;
}

function freezeStaticTransform(obj: THREE.Object3D) {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

export interface CartoonFaceRefs {
  leftBrow: THREE.Object3D;
  rightBrow: THREE.Object3D;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  mouthBar: THREE.Object3D;
  smileCurve: THREE.Object3D;
}

export interface BuiltCartoonCharacter {
  root: THREE.Group;
  clips: THREE.AnimationClip[];
}

export function createCartoonCharacterFromSpec(
  spec: CharacterAppearanceSpec,
): BuiltCartoonCharacter {
  const root = new THREE.Group();
  root.name = spec.characterName || 'CartoonCharacter';
  root.userData.isCartoonRig = true;

  const skinMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.skinTone, 0xf4c7a1),
    roughness: 0.72,
    metalness: 0.02,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.28,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.hairColor, 0x1e293b),
    roughness: 0.78,
    metalness: 0.06,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.topColor, 0x1e40af),
    roughness: 0.6,
    metalness: 0.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.accentColor, 0x38bdf8),
    emissive: parseSafeHex(spec.accentColor, 0x0284c7),
    emissiveIntensity: 0.2,
    roughness: 0.3,
    metalness: 0.45,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.bottomColor, 0x0f172a),
    roughness: 0.7,
    metalness: 0.08,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.shoeColor, 0x0b1324),
    roughness: 0.45,
    metalness: 0.22,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.eyeColor, 0x0284c7),
    roughness: 0.2,
    metalness: 0.1,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.1,
    metalness: 0.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.85,
  });
  const glassesMat = new THREE.MeshStandardMaterial({
    color: parseSafeHex(spec.glassesColor, 0x0f172a),
    roughness: 0.25,
    metalness: 0.7,
  });

  const buildMul =
    spec.bodyBuild === 'fat'
      ? 1.32
      : spec.bodyBuild === 'heroic'
        ? 1.15
        : spec.bodyBuild === 'slim'
          ? 0.86
          : spec.bodyBuild === 'child'
            ? 0.9
            : 1.0;

  const widthMul = (spec.bodyWidth ?? 1.0) * (spec.bodyBuild === 'fat' ? 1.05 : buildMul);
  const heightScale = Math.max(0.65, Math.min(1.35, spec.heightScale ?? 1.0));
  const headScale = Math.max(0.8, Math.min(1.4, spec.headScale ?? 1.0));
  const noseScale = Math.max(0.6, Math.min(1.6, spec.noseSize ?? 1.0));

  root.scale.set(1, heightScale, 1);

  // Torso Group (hip pivot at y = 0.82)
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'TorsoGroup';
  torsoGroup.position.set(0, 0.82, 0);
  root.add(torsoGroup);

  const beltMesh = createStaticMesh(
    new THREE.CylinderGeometry(0.205 * widthMul, 0.2 * widthMul, 0.1, 14),
    bottomMat,
  );
  beltMesh.position.y = 0.04;
  freezeStaticTransform(beltMesh);
  torsoGroup.add(beltMesh);

  const buckleMesh = createStaticMesh(new THREE.BoxGeometry(0.1, 0.072, 0.045), goldMat);
  buckleMesh.position.set(0, 0.04, 0.195 * widthMul);
  freezeStaticTransform(buckleMesh);
  torsoGroup.add(buckleMesh);

  const topRadius = spec.outfitStyle === 'jacket' || spec.outfitStyle === 'hoodie' ? 0.245 : 0.228;
  const torsoTopParts: GeometryPartSpec[] = [
    {
      geo: new THREE.CapsuleGeometry(topRadius * widthMul * 0.9, 0.24, 6, 14),
      pos: [0, 0.295, 0],
      scale: [1.06, 1.0, 0.84],
    },
  ];

  // Smooth rounded belly silhouette for chubby builds
  if (spec.bodyBuild === 'fat' || (spec.bodyWidth ?? 1) > 1.18) {
    torsoTopParts.push({
      geo: new THREE.SphereGeometry(0.242 * widthMul, 14, 12),
      pos: [0, 0.21, 0.042 * widthMul],
      scale: [1.04, 0.94, 0.9],
    });
  }

  const torsoAccentParts: GeometryPartSpec[] = [];

  if (spec.outfitStyle === 'jacket') {
    [-0.085, 0.085].forEach((lx) => {
      torsoAccentParts.push({
        geo: new THREE.BoxGeometry(0.055, 0.34, 0.045),
        pos: [lx * widthMul, 0.3, 0.2 * widthMul],
        rot: [0, 0, lx < 0 ? 0.06 : -0.06],
      });
    });
    torsoAccentParts.push({
      geo: new THREE.TorusGeometry(0.145 * widthMul, 0.028, 6, 14, Math.PI * 1.35),
      pos: [0, 0.51, 0.02],
      rot: [Math.PI / 2, 0, -Math.PI * 0.18],
    });
  } else if (spec.outfitStyle === 'hoodie') {
    torsoAccentParts.push({
      geo: new THREE.TorusGeometry(0.165 * widthMul, 0.048, 8, 14),
      pos: [0, 0.5, -0.04],
      rot: [Math.PI / 2 + 0.25, 0, 0],
    });
    torsoAccentParts.push({
      geo: new THREE.BoxGeometry(0.24 * widthMul, 0.12, 0.045),
      pos: [0, 0.18, 0.195 * widthMul],
    });
  } else if (spec.outfitStyle === 'dress' || spec.outfitStyle === 'robe') {
    const skirtSpec: GeometryPartSpec = {
      geo: new THREE.CylinderGeometry(0.205 * widthMul, 0.34 * widthMul, 0.44, 14),
      pos: [0, -0.14, 0],
    };
    if (spec.outfitStyle === 'dress') {
      torsoTopParts.push(skirtSpec);
    } else {
      torsoAccentParts.push(skirtSpec);
    }
  } else if (spec.bodyBuild !== 'fat' && (spec.bodyWidth ?? 1) <= 1.18) {
    torsoAccentParts.push({
      geo: new THREE.CylinderGeometry(0.214 * widthMul, 0.212 * widthMul, 0.075, 14),
      pos: [0, 0.31, 0],
      scale: [1.06, 1.0, 0.85],
    });
  }

  const torsoBodyMesh = createStaticMesh(mergeBakedParts(torsoTopParts), topMat, 'primary');
  freezeStaticTransform(torsoBodyMesh);
  torsoGroup.add(torsoBodyMesh);

  if (torsoAccentParts.length > 0) {
    const torsoAccentMesh = createStaticMesh(mergeBakedParts(torsoAccentParts), accentMat);
    freezeStaticTransform(torsoAccentMesh);
    torsoGroup.add(torsoAccentMesh);
  }

  // Animal tail if cat or bear
  if (spec.species === 'cat' || spec.species === 'bear') {
    const tail = createStaticMesh(
      spec.species === 'cat'
        ? new THREE.CylinderGeometry(0.032, 0.025, 0.55, 8)
        : new THREE.SphereGeometry(0.09, 10, 8),
      skinMat,
    );
    tail.position.set(0, spec.species === 'cat' ? 0.14 : 0.06, -0.26 * widthMul);
    if (spec.species === 'cat') tail.rotation.x = -0.9;
    freezeStaticTransform(tail);
    torsoGroup.add(tail);
  }

  // Accessories: Cape / Backpack
  const hasBackAttachment = spec.accessory === 'cape' || spec.accessory === 'backpack';
  if (spec.accessory === 'cape') {
    const capeGroup = new THREE.Group();
    capeGroup.name = 'CapeGroup';
    capeGroup.position.set(0, 0.51, -0.2 * widthMul);
    torsoGroup.add(capeGroup);

    const capeGeo = new THREE.BoxGeometry(0.44 * widthMul, 0.64, 0.03);
    capeGeo.translate(0, -0.32, 0);
    const capeMesh = createStaticMesh(capeGeo, accentMat, 'primary');
    capeMesh.rotation.x = 0.14;
    freezeStaticTransform(capeMesh);
    capeGroup.add(capeMesh);
  } else if (spec.accessory === 'backpack') {
    const packGroup = new THREE.Group();
    packGroup.name = 'CapeGroup';
    packGroup.position.set(0, 0.32, -0.25 * widthMul);
    torsoGroup.add(packGroup);

    const pack = createStaticMesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), accentMat, 'primary');
    freezeStaticTransform(pack);
    packGroup.add(pack);
  }

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.6, 0);
  headGroup.scale.setScalar(headScale);
  torsoGroup.add(headGroup);

  const headSkinParts: GeometryPartSpec[] = [
    {
      geo: new THREE.CylinderGeometry(0.08, 0.09, 0.12, 10),
      pos: [0, 0.03, 0],
    },
    {
      geo: new THREE.SphereGeometry(0.245, 18, 14),
      pos: [0, 0.255, 0],
      scale:
        spec.faceShape === 'round'
          ? [1.08, 0.98, 1.02]
          : spec.faceShape === 'square'
            ? [1.04, 1.02, 0.92]
            : [0.96, 1.08, 0.96],
    },
  ];

  // Ears (human vs cat vs bear)
  [-0.24, 0.24].forEach((ex, idx) => {
    if (spec.species === 'cat') {
      headSkinParts.push({
        geo: new THREE.ConeGeometry(0.075, 0.17, 6),
        pos: [ex * 0.62, 0.49, 0.02],
        rot: [0, 0, idx === 0 ? 0.32 : -0.32],
      });
    } else if (spec.species === 'bear') {
      headSkinParts.push({
        geo: new THREE.SphereGeometry(0.082, 10, 8),
        pos: [ex * 0.72, 0.47, 0.0],
      });
    } else {
      headSkinParts.push({
        geo: new THREE.SphereGeometry(0.052, 8, 8),
        pos: [ex, 0.25, 0.0],
        scale: [0.65, 1.0, 0.8],
      });
    }
  });

  const isAnimal = spec.species === 'cat' || spec.species === 'bear';
  if (!isAnimal) {
    headSkinParts.push({
      geo: new THREE.SphereGeometry(0.031 * noseScale, 10, 8),
      pos: [0, 0.22, 0.242 + (noseScale - 1) * 0.015],
      scale: [0.95, 0.82, 1.05],
    });
  } else {
    const nose = createStaticMesh(new THREE.SphereGeometry(0.031 * noseScale, 10, 8), pupilMat);
    nose.position.set(0, 0.22, 0.242 + (noseScale - 1) * 0.015);
    nose.scale.set(0.95, 0.82, 1.05);
    freezeStaticTransform(nose);
    headGroup.add(nose);
  }

  const headSkinMesh = createStaticMesh(mergeBakedParts(headSkinParts), skinMat, 'primary');
  freezeStaticTransform(headSkinMesh);
  headGroup.add(headSkinMesh);

  // Merged cheeks + optional snout
  const blushParts: GeometryPartSpec[] = [
    {
      geo: new THREE.SphereGeometry(0.04, 8, 6),
      pos: [-0.125, 0.195, 0.2],
      scale: [1.2, 0.7, 0.4],
    },
    {
      geo: new THREE.SphereGeometry(0.04, 8, 6),
      pos: [0.125, 0.195, 0.2],
      scale: [1.2, 0.7, 0.4],
    },
  ];
  if (isAnimal) {
    blushParts.push({
      geo: new THREE.SphereGeometry(0.095, 10, 8),
      pos: [0, 0.19, 0.22],
      scale: [1.15, 0.82, 0.8],
    });
  }
  const blushMesh = createStaticMesh(mergeBakedParts(blushParts), blushMat);
  freezeStaticTransform(blushMesh);
  headGroup.add(blushMesh);

  // Shared optimized eye geometries across left & right eye
  const eyeWhiteGeo = mergeBakedParts([
    { geo: new THREE.SphereGeometry(0.05, 10, 8), scale: [0.95, 1.15, 0.55] },
    { geo: new THREE.SphereGeometry(0.008, 6, 6), pos: [0.011, 0.014, 0.036] },
  ]);
  const irisGeo = new THREE.SphereGeometry(0.03, 8, 8);
  const pupilGeo = new THREE.SphereGeometry(0.017, 8, 6);

  const buildEye = (name: string, xPos: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = name;
    eyeGroup.position.set(xPos, 0.275, 0.205);

    const eyeWhite = createStaticMesh(eyeWhiteGeo, eyeWhiteMat);
    freezeStaticTransform(eyeWhite);
    eyeGroup.add(eyeWhite);

    const iris = createStaticMesh(irisGeo, irisMat);
    iris.position.set(0, 0, 0.02);
    iris.scale.set(1, 1.1, 0.55);
    freezeStaticTransform(iris);
    eyeGroup.add(iris);

    const pupil = createStaticMesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0, 0.03);
    freezeStaticTransform(pupil);
    eyeGroup.add(pupil);

    headGroup.add(eyeGroup);
    return eyeGroup;
  };

  const leftEye = buildEye('LeftEyeGroup', 0.088);
  const rightEye = buildEye('RightEyeGroup', -0.088);

  const browGeo = new THREE.BoxGeometry(0.082, 0.018, 0.024);
  const buildBrow = (name: string, xPos: number) => {
    const browGroup = new THREE.Group();
    browGroup.name = name;
    browGroup.position.set(xPos, 0.348, 0.215);
    const browMesh = createStaticMesh(browGeo, hairMat);
    freezeStaticTransform(browMesh);
    browGroup.add(browMesh);
    headGroup.add(browGroup);
    return browGroup;
  };
  const leftBrow = buildBrow('LeftBrowGroup', 0.088);
  const rightBrow = buildBrow('RightBrowGroup', -0.088);

  if (spec.glasses) {
    const glassesMesh = createStaticMesh(
      mergeBakedParts([
        { geo: new THREE.TorusGeometry(0.06, 0.009, 6, 14), pos: [-0.088, 0.275, 0.238] },
        { geo: new THREE.TorusGeometry(0.06, 0.009, 6, 14), pos: [0.088, 0.275, 0.238] },
        { geo: new THREE.BoxGeometry(0.06, 0.012, 0.012), pos: [0, 0.275, 0.238] },
      ]),
      glassesMat,
    );
    glassesMesh.name = 'GlassesGroup';
    freezeStaticTransform(glassesMesh);
    headGroup.add(glassesMesh);
  }

  const jawGroup = new THREE.Group();
  jawGroup.name = 'JawGroup';
  jawGroup.position.set(0, 0.135, 0.215);
  headGroup.add(jawGroup);

  const mouthBar = createStaticMesh(new THREE.BoxGeometry(0.09, 0.022, 0.03), pupilMat);
  mouthBar.position.set(0, 0, 0.008);
  jawGroup.add(mouthBar);

  const smileCurve = createStaticMesh(
    new THREE.TorusGeometry(0.048, 0.01, 6, 12, Math.PI),
    pupilMat,
  );
  smileCurve.rotation.z = Math.PI;
  smileCurve.position.set(0, 0.016, 0.01);
  jawGroup.add(smileCurve);

  // Merge all static hair + facial hair parts matching hairMat into 1 draw call
  const hairMatParts: GeometryPartSpec[] = [];
  const headAccentParts: GeometryPartSpec[] = [];

  if (spec.facialHair === 'mustache' || spec.facialHair === 'beard') {
    hairMatParts.push({
      geo: new THREE.BoxGeometry(0.15, 0.03, 0.042),
      pos: [0, 0.17, 0.232],
    });
  }
  if (spec.facialHair === 'beard') {
    hairMatParts.push({
      geo: new THREE.SphereGeometry(0.225, 14, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      pos: [0, 0.22, 0.028],
      scale: [1.02, 1.0, 0.96],
    });
  }

  if (spec.hairStyle !== 'bald' && spec.species === 'human') {
    if (spec.hairStyle === 'hijab') {
      headAccentParts.push(
        {
          geo: new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72),
          pos: [0, 0.26, -0.02],
          rot: [-0.22, 0, 0],
        },
        {
          geo: new THREE.CylinderGeometry(0.22, 0.27, 0.24, 14),
          pos: [0, 0.05, -0.02],
        },
      );
    } else {
      hairMatParts.push({
        geo: new THREE.SphereGeometry(0.258, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        pos: [0, 0.27, -0.015],
        rot: [-0.2, 0, 0],
      });

      if (spec.hairStyle === 'short_spiky') {
        for (let i = -2; i <= 2; i++) {
          hairMatParts.push({
            geo: new THREE.ConeGeometry(0.065, 0.16, 7),
            pos: [i * 0.065, 0.5, 0.06 - Math.abs(i) * 0.02],
            rot: [0.45, 0, -i * 0.18],
          });
        }
      } else if (spec.hairStyle === 'curly_afro') {
        [
          [0, 0.5, 0],
          [-0.17, 0.44, 0.02],
          [0.17, 0.44, 0.02],
          [-0.22, 0.32, -0.04],
          [0.22, 0.32, -0.04],
          [0, 0.44, -0.17],
        ].forEach(([px, py, pz]) => {
          hairMatParts.push({
            geo: new THREE.SphereGeometry(0.125, 10, 8),
            pos: [px, py, pz],
          });
        });
      } else if (spec.hairStyle === 'long_flowing') {
        hairMatParts.push({
          geo: new THREE.BoxGeometry(0.46, 0.48, 0.18),
          pos: [0, 0.14, -0.16],
        });
        [-0.21, 0.21].forEach((sx) => {
          hairMatParts.push({
            geo: new THREE.CylinderGeometry(0.055, 0.04, 0.38, 8),
            pos: [sx, 0.16, 0.04],
          });
        });
      } else if (spec.hairStyle === 'bob') {
        hairMatParts.push({
          geo: new THREE.CylinderGeometry(0.26, 0.28, 0.24, 14),
          pos: [0, 0.2, -0.05],
        });
      } else if (spec.hairStyle === 'cap') {
        headAccentParts.push(
          {
            geo: new THREE.SphereGeometry(0.265, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
            pos: [0, 0.29, 0],
          },
          {
            geo: new THREE.CylinderGeometry(0.22, 0.24, 0.03, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
            pos: [0, 0.35, 0.14],
            rot: [0.18, 0, 0],
          },
        );
      }
    }
  }

  if (hairMatParts.length > 0) {
    const hairMesh = createStaticMesh(mergeBakedParts(hairMatParts), hairMat);
    hairMesh.name = 'HairGroup';
    freezeStaticTransform(hairMesh);
    headGroup.add(hairMesh);
  }
  if (headAccentParts.length > 0) {
    const headwearMesh = createStaticMesh(mergeBakedParts(headAccentParts), accentMat);
    headwearMesh.name = 'HeadwearMesh';
    freezeStaticTransform(headwearMesh);
    headGroup.add(headwearMesh);
  }

  if (spec.hairStyle === 'crown' || spec.accessory === 'crown') {
    const crownParts: GeometryPartSpec[] = [
      { geo: new THREE.CylinderGeometry(0.16, 0.15, 0.08, 12), pos: [0, 0.51, 0] },
    ];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      crownParts.push({
        geo: new THREE.ConeGeometry(0.035, 0.08, 6),
        pos: [Math.cos(a) * 0.13, 0.57, Math.sin(a) * 0.13],
      });
    }
    const crownMesh = createStaticMesh(mergeBakedParts(crownParts), goldMat);
    freezeStaticTransform(crownMesh);
    headGroup.add(crownMesh);
  }

  const buildArm = (name: string, side: 1 | -1) => {
    const armGroup = new THREE.Group();
    armGroup.name = name;
    armGroup.position.set(side * (0.265 * widthMul), 0.48, 0);

    const upperArmMesh = createStaticMesh(
      mergeBakedParts([
        { geo: new THREE.SphereGeometry(0.075, 10, 8) },
        { geo: new THREE.CapsuleGeometry(0.066, 0.18, 4, 10), pos: [0, -0.13, 0] },
      ]),
      topMat,
      'primary',
    );
    freezeStaticTransform(upperArmMesh);
    armGroup.add(upperArmMesh);

    if (spec.outfitStyle === 'tshirt') {
      const forearmHandMesh = createStaticMesh(
        mergeBakedParts([
          { geo: new THREE.CylinderGeometry(0.056, 0.048, 0.18, 10), pos: [0, -0.32, 0] },
          { geo: new THREE.SphereGeometry(0.062, 10, 8), pos: [0, -0.44, 0] },
        ]),
        skinMat,
      );
      freezeStaticTransform(forearmHandMesh);
      armGroup.add(forearmHandMesh);
    } else {
      const forearm = createStaticMesh(
        new THREE.CylinderGeometry(0.056, 0.048, 0.18, 10),
        accentMat,
      );
      forearm.position.y = -0.32;
      freezeStaticTransform(forearm);
      armGroup.add(forearm);

      const hand = createStaticMesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat);
      hand.position.y = -0.44;
      freezeStaticTransform(hand);
      armGroup.add(hand);
    }

    return armGroup;
  };

  const leftArm = buildArm('LeftArmGroup', 1);
  const rightArm = buildArm('RightArmGroup', -1);
  torsoGroup.add(leftArm, rightArm);

  const legThickMul = Math.max(0.84, Math.min(1.24, 0.92 + (widthMul - 1) * 0.26));

  const buildLeg = (name: string, side: 1 | -1) => {
    const legGroup = new THREE.Group();
    legGroup.name = name;
    legGroup.position.set(side * (0.115 * Math.min(1.2, widthMul)), 0.82, 0);

    const legMainMesh = createStaticMesh(
      mergeBakedParts([
        { geo: new THREE.CapsuleGeometry(0.078 * legThickMul, 0.24, 4, 10), pos: [0, -0.22, 0] },
        { geo: new THREE.CylinderGeometry(0.072 * legThickMul, 0.064 * legThickMul, 0.26, 10), pos: [0, -0.52, 0] },
      ]),
      bottomMat,
      'primary',
    );
    freezeStaticTransform(legMainMesh);
    legGroup.add(legMainMesh);

    const boot = createStaticMesh(
      new THREE.CapsuleGeometry(0.068 * legThickMul, 0.11, 4, 10),
      shoeMat,
    );
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.75, 0.045);
    freezeStaticTransform(boot);
    legGroup.add(boot);

    const sole = createStaticMesh(
      new THREE.CylinderGeometry(0.072 * legThickMul, 0.076 * legThickMul, 0.03, 10),
      accentMat,
    );
    sole.scale.set(1.0, 1.0, 1.55);
    sole.position.set(0, -0.805, 0.045);
    freezeStaticTransform(sole);
    legGroup.add(sole);

    return legGroup;
  };

  const legX = 0.115 * Math.min(1.2, widthMul);
  const leftLeg = buildLeg('LeftLegGroup', 1);
  const rightLeg = buildLeg('RightLegGroup', -1);
  root.add(leftLeg, rightLeg);

  const faceRefs: CartoonFaceRefs = {
    leftBrow,
    rightBrow,
    leftEye,
    rightEye,
    mouthBar,
    smileCurve,
  };
  root.userData.faceRefs = faceRefs;

  const capeTrack = (times: number[], eulers: Array<[number, number, number]>) =>
    hasBackAttachment ? [makeQuatTrack('CapeGroup', times, eulers)] : [];

  // --- 12 REAL KEYFRAME ANIMATION CLIPS ---
  const idleClip = new THREE.AnimationClip('Idle', 2.4, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 1.2, 2.4], [0, 0.82, 0, 0, 0.845, 0, 0, 0.82, 0]),
    makeQuatTrack('HeadGroup', [0, 0.8, 1.6, 2.4], [[0, 0, 0], [0.03, 0.1, 0], [-0.02, -0.09, 0], [0, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 1.2, 2.4], [[0.04, 0, 0.12], [-0.02, 0, 0.16], [0.04, 0, 0.12]]),
    makeQuatTrack('RightArmGroup', [0, 1.2, 2.4], [[0.04, 0, -0.12], [-0.02, 0, -0.16], [0.04, 0, -0.12]]),
    ...capeTrack([0, 1.2, 2.4], [[0.05, 0, 0], [0.14, 0, 0], [0.05, 0, 0]]),
  ]);

  const walkClip = new THREE.AnimationClip('Walk', 1.0, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.25, 0.5, 0.75, 1.0], [0, 0.81, 0, 0, 0.85, 0, 0, 0.81, 0, 0, 0.85, 0, 0, 0.81, 0]),
    makeQuatTrack('LeftLegGroup', [0, 0.25, 0.5, 0.75, 1.0], [[0.52, 0, 0], [0, 0, 0], [-0.52, 0, 0], [0, 0, 0], [0.52, 0, 0]]),
    makeQuatTrack('RightLegGroup', [0, 0.25, 0.5, 0.75, 1.0], [[-0.52, 0, 0], [0, 0, 0], [0.52, 0, 0], [0, 0, 0], [-0.52, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.25, 0.5, 0.75, 1.0], [[-0.45, 0, 0.14], [0, 0, 0.14], [0.45, 0, 0.14], [0, 0, 0.14], [-0.45, 0, 0.14]]),
    makeQuatTrack('RightArmGroup', [0, 0.25, 0.5, 0.75, 1.0], [[0.45, 0, -0.14], [0, 0, -0.14], [-0.45, 0, -0.14], [0, 0, -0.14], [0.45, 0, -0.14]]),
    ...capeTrack([0, 0.5, 1.0], [[0.24, 0, 0], [0.36, 0, 0], [0.24, 0, 0]]),
  ]);

  const runClip = new THREE.AnimationClip('Run', 0.6, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.15, 0.3, 0.45, 0.6], [0, 0.79, 0, 0, 0.87, 0, 0, 0.79, 0, 0, 0.87, 0, 0, 0.79, 0]),
    makeQuatTrack('TorsoGroup', [0, 0.3, 0.6], [[0.18, 0.06, 0], [0.18, -0.06, 0], [0.18, 0.06, 0]]),
    makeQuatTrack('LeftLegGroup', [0, 0.15, 0.3, 0.45, 0.6], [[0.88, 0, 0], [0, 0, 0], [-0.85, 0, 0], [0, 0, 0], [0.88, 0, 0]]),
    makeQuatTrack('RightLegGroup', [0, 0.15, 0.3, 0.45, 0.6], [[-0.85, 0, 0], [0, 0, 0], [0.88, 0, 0], [0, 0, 0], [-0.85, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.3, 0.6], [[-0.85, 0, 0.2], [0.85, 0, 0.2], [-0.85, 0, 0.2]]),
    makeQuatTrack('RightArmGroup', [0, 0.3, 0.6], [[0.85, 0, -0.2], [-0.85, 0, -0.2], [0.85, 0, -0.2]]),
    ...capeTrack([0, 0.3, 0.6], [[0.58, 0, 0], [0.72, 0, 0], [0.58, 0, 0]]),
  ]);

  const jumpClip = new THREE.AnimationClip('Jump', 1.1, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.18, 0.5, 0.85, 1.1], [0, 0.82, 0, 0, 0.72, 0, 0, 1.24, 0, 0, 0.76, 0, 0, 0.82, 0]),
    new THREE.VectorKeyframeTrack('LeftLegGroup.position', [0, 0.18, 0.5, 0.85, 1.1], [legX, 0.82, 0, legX, 0.72, 0, legX, 1.24, 0, legX, 0.76, 0, legX, 0.82, 0]),
    new THREE.VectorKeyframeTrack('RightLegGroup.position', [0, 0.18, 0.5, 0.85, 1.1], [-legX, 0.82, 0, -legX, 0.72, 0, -legX, 1.24, 0, -legX, 0.76, 0, -legX, 0.82, 0]),
    makeQuatTrack('LeftLegGroup', [0, 0.18, 0.5, 0.85, 1.1], [[0, 0, 0], [-0.35, 0, 0], [0.42, 0, 0], [-0.22, 0, 0], [0, 0, 0]]),
    makeQuatTrack('RightLegGroup', [0, 0.18, 0.5, 0.85, 1.1], [[0, 0, 0], [-0.35, 0, 0], [-0.32, 0, 0], [-0.22, 0, 0], [0, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.18, 0.5, 0.85, 1.1], [[0, 0, 0.12], [0.35, 0, 0.2], [-2.3, 0, 0.4], [-0.4, 0, 0.25], [0, 0, 0.12]]),
    makeQuatTrack('RightArmGroup', [0, 0.18, 0.5, 0.85, 1.1], [[0, 0, -0.12], [0.35, 0, -0.2], [-2.3, 0, -0.4], [-0.4, 0, -0.25], [0, 0, -0.12]]),
  ]);

  const sitClip = new THREE.AnimationClip('Sit', 2.0, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 1.0, 2.0], [0, 0.46, -0.05, 0, 0.48, -0.05, 0, 0.46, -0.05]),
    new THREE.VectorKeyframeTrack('LeftLegGroup.position', [0, 2.0], [legX, 0.46, 0.05, legX, 0.46, 0.05]),
    new THREE.VectorKeyframeTrack('RightLegGroup.position', [0, 2.0], [-legX, 0.46, 0.05, -legX, 0.46, 0.05]),
    makeQuatTrack('LeftLegGroup', [0, 2.0], [[-1.42, 0, 0.06], [-1.42, 0, 0.06]]),
    makeQuatTrack('RightLegGroup', [0, 2.0], [[-1.42, 0, -0.06], [-1.42, 0, -0.06]]),
    makeQuatTrack('LeftArmGroup', [0, 1.0, 2.0], [[-0.4, 0, 0.15], [-0.48, 0, 0.18], [-0.4, 0, 0.15]]),
    makeQuatTrack('RightArmGroup', [0, 1.0, 2.0], [[-0.4, 0, -0.15], [-0.48, 0, -0.18], [-0.4, 0, -0.15]]),
  ]);

  const standClip = new THREE.AnimationClip('Stand', 1.6, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.8, 1.6], [0, 0.82, 0, 0, 0.835, 0, 0, 0.82, 0]),
    makeQuatTrack('TorsoGroup', [0, 0.8, 1.6], [[0, 0, 0], [0, 0.04, 0], [0, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 1.6], [[0.02, 0, 0.1], [0.02, 0, 0.1]]),
    makeQuatTrack('RightArmGroup', [0, 1.6], [[0.02, 0, -0.1], [0.02, 0, -0.1]]),
  ]);

  const talkClip = new THREE.AnimationClip('Talk', 1.6, [
    new THREE.VectorKeyframeTrack('JawGroup.position', [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.25, 1.45, 1.6], [
      0, 0.135, 0.215, 0, 0.1, 0.215, 0, 0.135, 0.215, 0, 0.095, 0.215, 0, 0.13, 0.215, 0, 0.098, 0.215, 0, 0.135, 0.215, 0, 0.105, 0.215, 0, 0.135, 0.215,
    ]),
    makeQuatTrack('HeadGroup', [0, 0.4, 0.8, 1.2, 1.6], [[0, 0, 0], [0.08, 0.12, 0.04], [-0.04, -0.1, -0.04], [0.07, 0.06, 0], [0, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.4, 0.8, 1.2, 1.6], [[-0.35, 0, 0.25], [-0.72, -0.2, 0.35], [-0.4, 0, 0.2], [-0.65, -0.15, 0.32], [-0.35, 0, 0.25]]),
    makeQuatTrack('RightArmGroup', [0, 0.4, 0.8, 1.2, 1.6], [[-0.3, 0, -0.22], [-0.5, 0.15, -0.28], [-0.75, 0.22, -0.36], [-0.4, 0.08, -0.24], [-0.3, 0, -0.22]]),
  ]);

  const laughClip = new THREE.AnimationClip('Laugh', 1.2, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2], [0, 0.82, 0, 0, 0.87, 0, 0, 0.8, 0, 0, 0.87, 0, 0, 0.8, 0, 0, 0.87, 0, 0, 0.82, 0]),
    makeQuatTrack('HeadGroup', [0, 0.3, 0.6, 0.9, 1.2], [[-0.2, 0, 0], [-0.32, 0.08, 0.06], [-0.18, -0.08, -0.06], [-0.32, 0.08, 0.05], [-0.2, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.3, 0.6, 0.9, 1.2], [[-0.75, 0, 0.45], [-0.95, 0, 0.6], [-0.72, 0, 0.42], [-0.95, 0, 0.6], [-0.75, 0, 0.45]]),
    makeQuatTrack('RightArmGroup', [0, 0.3, 0.6, 0.9, 1.2], [[-0.75, 0, -0.45], [-0.95, 0, -0.6], [-0.72, 0, -0.42], [-0.95, 0, -0.6], [-0.75, 0, -0.45]]),
  ]);

  const cryClip = new THREE.AnimationClip('Cry', 1.6, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.4, 0.8, 1.2, 1.6], [0, 0.78, 0, 0, 0.75, 0, 0, 0.78, 0, 0, 0.75, 0, 0, 0.78, 0]),
    makeQuatTrack('TorsoGroup', [0, 0.8, 1.6], [[0.14, 0, 0], [0.22, 0, 0], [0.14, 0, 0]]),
    makeQuatTrack('HeadGroup', [0, 0.4, 0.8, 1.2, 1.6], [[0.25, 0, 0.06], [0.3, -0.08, -0.06], [0.25, 0.08, 0.06], [0.3, -0.08, -0.06], [0.25, 0, 0.06]]),
    makeQuatTrack('LeftArmGroup', [0, 0.8, 1.6], [[-1.65, -0.35, 0.15], [-1.78, -0.35, 0.2], [-1.65, -0.35, 0.15]]),
    makeQuatTrack('RightArmGroup', [0, 0.8, 1.6], [[-1.65, 0.35, -0.15], [-1.78, 0.35, -0.2], [-1.65, 0.35, -0.15]]),
  ]);

  const fightClip = new THREE.AnimationClip('Fight', 0.9, [
    makeQuatTrack('TorsoGroup', [0, 0.22, 0.45, 0.68, 0.9], [[0.1, 0.35, 0], [0.15, -0.45, 0], [0.1, 0.42, 0], [0.15, -0.35, 0], [0.1, 0.35, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.22, 0.45, 0.68, 0.9], [[-1.4, 0, 0.2], [-0.9, 0, 0.3], [-1.65, -0.2, 0.15], [-0.85, 0, 0.25], [-1.4, 0, 0.2]]),
    makeQuatTrack('RightArmGroup', [0, 0.22, 0.45, 0.68, 0.9], [[-0.85, 0, -0.25], [-1.65, 0.2, -0.15], [-0.9, 0, -0.3], [-1.55, 0.15, -0.18], [-0.85, 0, -0.25]]),
    makeQuatTrack('LeftLegGroup', [0, 0.45, 0.9], [[0.35, 0, 0.08], [-0.25, 0, 0.08], [0.35, 0, 0.08]]),
    makeQuatTrack('RightLegGroup', [0, 0.45, 0.9], [[-0.3, 0, -0.08], [0.35, 0, -0.08], [-0.3, 0, -0.08]]),
  ]);

  const danceClip = new THREE.AnimationClip('Dance', 1.2, [
    new THREE.VectorKeyframeTrack('TorsoGroup.position', [0, 0.3, 0.6, 0.9, 1.2], [0, 0.82, 0, 0.08, 0.88, 0, 0, 0.8, 0, -0.08, 0.88, 0, 0, 0.82, 0]),
    makeQuatTrack('TorsoGroup', [0, 0.3, 0.6, 0.9, 1.2], [[0, 0, 0], [0, 0.22, 0.08], [0, 0, 0], [0, -0.22, -0.08], [0, 0, 0]]),
    makeQuatTrack('LeftArmGroup', [0, 0.3, 0.6, 0.9, 1.2], [[0, 0, 1.8], [0, 0, 2.6], [-0.8, 0, 1.2], [0, 0, 2.4], [0, 0, 1.8]]),
    makeQuatTrack('RightArmGroup', [0, 0.3, 0.6, 0.9, 1.2], [[-0.8, 0, -1.2], [0, 0, -2.4], [0, 0, -1.8], [0, 0, -2.6], [-0.8, 0, -1.2]]),
    makeQuatTrack('LeftLegGroup', [0, 0.3, 0.6, 0.9, 1.2], [[0.25, 0, 0.12], [0, 0, 0], [-0.25, 0, 0.15], [0, 0, 0], [0.25, 0, 0.12]]),
    makeQuatTrack('RightLegGroup', [0, 0.3, 0.6, 0.9, 1.2], [[-0.25, 0, -0.12], [0, 0, 0], [0.25, 0, -0.15], [0, 0, 0], [-0.25, 0, -0.12]]),
  ]);

  const waveClip = new THREE.AnimationClip('Wave', 1.4, [
    makeQuatTrack('HeadGroup', [0, 0.7, 1.4], [[0, 0, 0.05], [-0.04, 0.08, -0.05], [0, 0, 0.05]]),
    makeQuatTrack('LeftArmGroup', [0, 0.35, 0.7, 1.05, 1.4], [[0, 0, 2.35], [0, 0, 2.75], [0, 0, 2.2], [0, 0, 2.75], [0, 0, 2.35]]),
    makeQuatTrack('RightArmGroup', [0, 0.7, 1.4], [[0.05, 0, -0.16], [0.02, 0, -0.2], [0.05, 0, -0.16]]),
  ]);

  const clips = [
    idleClip,
    walkClip,
    runClip,
    jumpClip,
    sitClip,
    standClip,
    talkClip,
    laughClip,
    cryClip,
    fightClip,
    danceClip,
    waveClip,
  ];
  for (const clip of clips) {
    clip.optimize();
  }

  return {
    root,
    clips,
  };
}

export function applyFacialExpression(
  root: THREE.Object3D | null,
  expression: FacialExpression,
  isTalking: boolean,
  elapsedSec: number,
) {
  if (!root || !root.userData?.isCartoonRig) return;
  const refs = root.userData.faceRefs as CartoonFaceRefs | undefined;
  if (!refs) return;

  const blinkPhase = elapsedSec % 3.4;
  const isBlinking = blinkPhase > 3.24;
  const baseEyeScaleY = expression === 'surprised' ? 1.22 : expression === 'angry' ? 0.85 : 1.0;
  const eyeScaleY = isBlinking ? 0.12 : baseEyeScaleY;
  refs.leftEye.scale.y = eyeScaleY;
  refs.rightEye.scale.y = eyeScaleY;

  if (expression === 'happy') {
    refs.leftBrow.position.y = 0.36;
    refs.rightBrow.position.y = 0.36;
    refs.leftBrow.rotation.z = -0.08;
    refs.rightBrow.rotation.z = 0.08;
  } else if (expression === 'surprised') {
    refs.leftBrow.position.y = 0.378;
    refs.rightBrow.position.y = 0.378;
    refs.leftBrow.rotation.z = 0.08;
    refs.rightBrow.rotation.z = -0.08;
  } else if (expression === 'sad') {
    refs.leftBrow.position.y = 0.348;
    refs.rightBrow.position.y = 0.348;
    refs.leftBrow.rotation.z = 0.24;
    refs.rightBrow.rotation.z = -0.24;
  } else if (expression === 'angry') {
    refs.leftBrow.position.y = 0.338;
    refs.rightBrow.position.y = 0.338;
    refs.leftBrow.rotation.z = -0.28;
    refs.rightBrow.rotation.z = 0.28;
  } else {
    refs.leftBrow.position.y = 0.348;
    refs.rightBrow.position.y = 0.348;
    refs.leftBrow.rotation.z = 0;
    refs.rightBrow.rotation.z = 0;
  }

  if (isTalking) {
    refs.mouthBar.visible = true;
    refs.mouthBar.scale.set(1.0, 1.8 + Math.abs(Math.sin(elapsedSec * 12)) * 1.4, 1);
    refs.smileCurve.visible = false;
  } else if (expression === 'happy') {
    refs.mouthBar.visible = false;
    refs.smileCurve.visible = true;
    refs.smileCurve.rotation.z = Math.PI;
    refs.smileCurve.position.y = 0.016;
  } else if (expression === 'sad') {
    refs.mouthBar.visible = false;
    refs.smileCurve.visible = true;
    refs.smileCurve.rotation.z = 0;
    refs.smileCurve.position.y = -0.014;
  } else if (expression === 'surprised') {
    refs.mouthBar.visible = true;
    refs.mouthBar.scale.set(0.65, 2.4, 1.2);
    refs.smileCurve.visible = false;
  } else {
    refs.mouthBar.visible = true;
    refs.mouthBar.scale.set(1, 1, 1);
    refs.smileCurve.visible = false;
  }
}

export function exportCharacterToGLB(
  root: THREE.Object3D,
  clips: THREE.AnimationClip[],
): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          const json = JSON.stringify(result);
          resolve(new TextEncoder().encode(json).buffer);
        }
      },
      (error) => reject(error instanceof Error ? error : new Error('GLB export failed')),
      {
        binary: true,
        animations: clips,
      },
    );
  });
}
