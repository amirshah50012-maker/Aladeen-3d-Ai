import * as THREE from 'three';
import type { StageEnvironment, TimeOfDay } from '../types/studio';

export interface EnvironmentLightingConfig {
  label: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  floorHex: string;
  gridPrimaryHex: string;
  gridSecondaryHex: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

export const ENVIRONMENT_LABELS: Record<StageEnvironment, string> = {
  studio: 'Studio Grid',
  village: 'Village & Homes',
  bazaar: 'Lively Bazaar',
  forest: 'Cartoon Forest',
  city: 'Neon City Street',
  desert: 'Golden Desert',
  castle: 'Royal Castle',
  space: 'Starship Deck',
  classroom: 'School Classroom',
};

export function getEnvironmentConfig(
  env: StageEnvironment,
  timeOfDay: TimeOfDay,
): EnvironmentLightingConfig {
  const baseByEnv: Record<StageEnvironment, EnvironmentLightingConfig> = {
    studio: {
      label: 'Studio Grid',
      skyHex: '#090F1D',
      fogHex: '#090F1D',
      fogDensity: 0.03,
      floorHex: '#0E1729',
      gridPrimaryHex: '#2563EB',
      gridSecondaryHex: '#1E293B',
      keyColor: '#FFF3E0',
      keyIntensity: 2.1,
      hemiSky: '#60A5FA',
      hemiGround: '#1E293B',
      hemiIntensity: 0.85,
      rimColor: '#38BDF8',
      rimIntensity: 1.5,
    },
    village: {
      label: 'Village & Homes',
      skyHex: '#3B82A6',
      fogHex: '#3B82A6',
      fogDensity: 0.025,
      floorHex: '#3F6212',
      gridPrimaryHex: '#84CC16',
      gridSecondaryHex: '#365314',
      keyColor: '#FEF3C7',
      keyIntensity: 2.3,
      hemiSky: '#BAE6FD',
      hemiGround: '#365314',
      hemiIntensity: 0.95,
      rimColor: '#FDE047',
      rimIntensity: 1.2,
    },
    bazaar: {
      label: 'Lively Bazaar',
      skyHex: '#1E293B',
      fogHex: '#1E293B',
      fogDensity: 0.026,
      floorHex: '#475569',
      gridPrimaryHex: '#F59E0B',
      gridSecondaryHex: '#334155',
      keyColor: '#FFEDD5',
      keyIntensity: 2.25,
      hemiSky: '#FDE68A',
      hemiGround: '#1E293B',
      hemiIntensity: 0.9,
      rimColor: '#38BDF8',
      rimIntensity: 1.35,
    },
    forest: {
      label: 'Cartoon Forest',
      skyHex: '#14332C',
      fogHex: '#14332C',
      fogDensity: 0.03,
      floorHex: '#1E462F',
      gridPrimaryHex: '#10B981',
      gridSecondaryHex: '#14532D',
      keyColor: '#FEF3C7',
      keyIntensity: 2.2,
      hemiSky: '#86EFAC',
      hemiGround: '#14532D',
      hemiIntensity: 0.9,
      rimColor: '#34D399',
      rimIntensity: 1.2,
    },
    city: {
      label: 'Neon City Street',
      skyHex: '#0B1326',
      fogHex: '#0B1326',
      fogDensity: 0.028,
      floorHex: '#1E293B',
      gridPrimaryHex: '#38BDF8',
      gridSecondaryHex: '#334155',
      keyColor: '#E0F2FE',
      keyIntensity: 2.0,
      hemiSky: '#60A5FA',
      hemiGround: '#0F172A',
      hemiIntensity: 0.85,
      rimColor: '#F59E0B',
      rimIntensity: 1.4,
    },
    desert: {
      label: 'Golden Desert',
      skyHex: '#3B2316',
      fogHex: '#3B2316',
      fogDensity: 0.026,
      floorHex: '#A1622B',
      gridPrimaryHex: '#F59E0B',
      gridSecondaryHex: '#78350F',
      keyColor: '#FDE68A',
      keyIntensity: 2.4,
      hemiSky: '#FDBA74',
      hemiGround: '#78350F',
      hemiIntensity: 0.9,
      rimColor: '#FB923C',
      rimIntensity: 1.3,
    },
    castle: {
      label: 'Royal Castle',
      skyHex: '#18182E',
      fogHex: '#18182E',
      fogDensity: 0.028,
      floorHex: '#334155',
      gridPrimaryHex: '#A78BFA',
      gridSecondaryHex: '#1E293B',
      keyColor: '#FEF3C7',
      keyIntensity: 2.1,
      hemiSky: '#93C5FD',
      hemiGround: '#1E1B4B',
      hemiIntensity: 0.85,
      rimColor: '#F59E0B',
      rimIntensity: 1.45,
    },
    space: {
      label: 'Starship Deck',
      skyHex: '#050814',
      fogHex: '#050814',
      fogDensity: 0.02,
      floorHex: '#0F172A',
      gridPrimaryHex: '#06B6D4',
      gridSecondaryHex: '#164E63',
      keyColor: '#E0F2FE',
      keyIntensity: 2.0,
      hemiSky: '#38BDF8',
      hemiGround: '#090D16',
      hemiIntensity: 0.8,
      rimColor: '#6366F1',
      rimIntensity: 1.8,
    },
    classroom: {
      label: 'School Classroom',
      skyHex: '#1E2538',
      fogHex: '#1E2538',
      fogDensity: 0.022,
      floorHex: '#7C4A2D',
      gridPrimaryHex: '#D97706',
      gridSecondaryHex: '#451A03',
      keyColor: '#FFFBEB',
      keyIntensity: 2.3,
      hemiSky: '#E2E8F0',
      hemiGround: '#451A03',
      hemiIntensity: 1.0,
      rimColor: '#93C5FD',
      rimIntensity: 1.0,
    },
  };

  const cfg = { ...baseByEnv[env] };

  if (timeOfDay === 'day') {
    if (env === 'forest') {
      cfg.skyHex = '#3B82A6';
      cfg.fogHex = '#3B82A6';
    } else if (env === 'desert') {
      cfg.skyHex = '#60A5FA';
      cfg.fogHex = '#60A5FA';
    } else if (env === 'city' || env === 'castle' || env === 'bazaar') {
      cfg.skyHex = '#335C81';
      cfg.fogHex = '#335C81';
    } else if (env === 'village') {
      cfg.skyHex = '#38BDF8';
      cfg.fogHex = '#38BDF8';
    }
    cfg.keyIntensity = Math.min(2.6, cfg.keyIntensity + 0.35);
    cfg.hemiIntensity = Math.min(1.2, cfg.hemiIntensity + 0.2);
  } else if (timeOfDay === 'sunset') {
    cfg.skyHex = '#3B1D2A';
    cfg.fogHex = '#3B1D2A';
    cfg.keyColor = '#FDBA74';
    cfg.rimColor = '#FB7185';
  } else if (timeOfDay === 'night') {
    cfg.skyHex = '#070B16';
    cfg.fogHex = '#070B16';
    cfg.keyIntensity = Math.max(1.5, cfg.keyIntensity - 0.3);
    cfg.hemiIntensity = Math.max(0.55, cfg.hemiIntensity - 0.2);
  }

  return cfg;
}

/**
 * Creates a smooth zenith-to-horizon gradient sky dome + stylized Sun/Moon and fluffy clouds
 * for outdoor/story environments so the 3D scene feels like a real cartoon film set.
 */
export function buildSkyDomeGroup(
  env: StageEnvironment,
  timeOfDay: TimeOfDay,
): THREE.Group {
  const skyGroup = new THREE.Group();
  skyGroup.name = 'SkyDomeGroup';

  const isStudio = env === 'studio';
  const isSpace = env === 'space';
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';

  let topColor = '#1E6091';
  let horizonColor = '#BAE6FD';

  if (isStudio) {
    topColor = '#070B14';
    horizonColor = '#13203A';
  } else if (isSpace) {
    topColor = '#03050C';
    horizonColor = '#0F172A';
  } else if (isNight) {
    topColor = '#050816';
    horizonColor = '#172554';
  } else if (isSunset) {
    topColor = '#2E1065';
    horizonColor = '#FB923C';
  } else if (env === 'desert') {
    topColor = '#2563EB';
    horizonColor = '#FDE68A';
  } else if (env === 'bazaar') {
    topColor = '#1D4ED8';
    horizonColor = '#FED7AA';
  } else {
    topColor = '#0284C7';
    horizonColor = '#E0F2FE';
  }

  const domeGeo = new THREE.SphereGeometry(34, 18, 12);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(topColor) },
      uHorizonColor: { value: new THREE.Color(horizonColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.45, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.72));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.frustumCulled = false;
  skyGroup.add(dome);

  if (!isStudio && !isSpace && env !== 'classroom') {
    // Stylized Sun or Moon
    const celestialColor = isNight ? 0xe2e8f0 : isSunset ? 0xfb923c : 0xfef08a;
    const celestialEmissive = isNight ? 0x94a3b8 : isSunset ? 0xf97316 : 0xfacc15;
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 12, 10),
      new THREE.MeshBasicMaterial({ color: celestialEmissive }),
    );
    sun.position.set(8.5, isSunset ? 4.2 : 8.5, -18);
    void celestialColor;
    skyGroup.add(sun);

    // Stylized puffy cartoon clouds sharing one unit sphere geometry
    const cloudColor = isNight ? 0x334155 : isSunset ? 0xfed7aa : 0xffffff;
    const cloudMat = new THREE.MeshStandardMaterial({
      color: cloudColor,
      roughness: 0.9,
      metalness: 0.0,
    });
    const unitCloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
    const cloudClusters: Array<[number, number, number, number]> = [
      [-8.5, 6.4, -14, 1.0],
      [-0.5, 7.6, -16, 1.2],
      [7.2, 5.8, -13, 0.9],
    ];
    cloudClusters.forEach(([cx, cy, cz, sc]) => {
      const cloud = new THREE.Group();
      cloud.position.set(cx, cy, cz);
      cloud.scale.setScalar(sc);
      [
        [0, 0, 0, 0.72],
        [-0.62, -0.1, 0.05, 0.52],
        [0.64, -0.08, -0.04, 0.56],
        [0.18, 0.28, 0, 0.48],
      ].forEach(([px, py, pz, r]) => {
        const puff = new THREE.Mesh(unitCloudPuffGeo, cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(1.2 * r, 0.85 * r, 0.9 * r);
        cloud.add(puff);
      });
      skyGroup.add(cloud);
    });
  }

  return skyGroup;
}

/**
 * Builds stylized multi-part 3D cartoon environments around the stage perimeter
 * so the central character track remains completely clear for camera choreography.
 */
export function buildEnvironmentPropGroup(
  env: StageEnvironment,
  timeOfDay: TimeOfDay,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Env_${env}`;

  // Attach procedural sky dome & clouds behind all scenes
  group.add(buildSkyDomeGroup(env, timeOfDay));

  if (env === 'studio') {
    return group;
  }

  const isNight = timeOfDay === 'night';

  if (env === 'village') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const wallAltMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.94 });
    const treeLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.92 });
    const winGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: isNight ? 0xf59e0b : 0x38bdf8,
      emissiveIntensity: isNight ? 0.85 : 0.15,
      roughness: 0.25,
    });

    const hillGeo = new THREE.SphereGeometry(1, 14, 10);
    [
      [-7.5, -10.5, 4.6, 1.8],
      [0.5, -12.0, 6.2, 2.2],
      [8.0, -10.2, 4.8, 1.9],
    ].forEach(([hx, hz, rad, sy]) => {
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hx, -rad * 0.45 + sy * 0.35, hz);
      hill.scale.set(1.3 * rad, 0.55 * rad, 0.8 * rad);
      group.add(hill);
    });

    const lane = new THREE.Mesh(new THREE.BoxGeometry(15, 0.025, 1.9), roadMat);
    lane.position.set(0, 0.012, 0.2);
    lane.receiveShadow = true;
    group.add(lane);

    const cottageBodyGeo = new THREE.BoxGeometry(2.1, 1.45, 1.8);
    const cottageRoofGeo = new THREE.ConeGeometry(1.75, 0.95, 4);
    const cottageChimneyGeo = new THREE.BoxGeometry(0.28, 0.55, 0.28);
    const cottageDoorGeo = new THREE.BoxGeometry(0.45, 0.82, 0.08);
    const cottageWinGeo = new THREE.BoxGeometry(0.32, 0.34, 0.08);

    [
      [-3.5, -3.7, 0.16, wallMat],
      [3.3, -3.8, -0.18, wallAltMat],
    ].forEach(([hx, hz, rot, wMat]) => {
      const cottage = new THREE.Group();
      cottage.position.set(hx as number, 0, hz as number);
      cottage.rotation.y = rot as number;

      const body = new THREE.Mesh(cottageBodyGeo, wMat as THREE.Material);
      body.position.y = 0.725;
      body.receiveShadow = true;
      cottage.add(body);

      const roof = new THREE.Mesh(cottageRoofGeo, roofMat);
      roof.position.y = 1.9;
      roof.rotation.y = Math.PI / 4;
      cottage.add(roof);

      const chimney = new THREE.Mesh(cottageChimneyGeo, doorMat);
      chimney.position.set(0.55, 2.08, -0.35);
      cottage.add(chimney);

      const door = new THREE.Mesh(cottageDoorGeo, doorMat);
      door.position.set(0, 0.41, 0.91);
      cottage.add(door);

      [-0.58, 0.58].forEach((wx) => {
        const win = new THREE.Mesh(cottageWinGeo, winGlowMat);
        win.position.set(wx, 0.86, 0.91);
        cottage.add(win);
      });

      group.add(cottage);
    });

    const treeTrunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.2, 8);
    const treeLeafGeo = new THREE.DodecahedronGeometry(0.75, 1);
    [-5.2, 0.0, 5.3].forEach((tx) => {
      const trunk = new THREE.Mesh(treeTrunkGeo, doorMat);
      trunk.position.set(tx, 0.6, -4.7);
      group.add(trunk);
      const leaves = new THREE.Mesh(treeLeafGeo, treeLeafMat);
      leaves.position.set(tx, 1.65, -4.7);
      group.add(leaves);
    });
  } else if (env === 'bazaar') {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: isNight ? 1.1 : 0.45,
      roughness: 0.2,
    });
    const awningMats = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }),
    );
    const crateMats = [0xf59e0b, 0xef4444, 0x22c55e, 0xa855f7].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }),
    );

    const cobble = new THREE.Mesh(new THREE.BoxGeometry(15, 0.025, 2.4), roadMat);
    cobble.position.set(0, 0.012, 0.1);
    cobble.receiveShadow = true;
    group.add(cobble);

    const counterGeo = new THREE.BoxGeometry(1.75, 0.72, 0.95);
    const goodsGeo = new THREE.BoxGeometry(0.32, 0.22, 0.32);
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8);
    const awningGeo = new THREE.BoxGeometry(1.9, 0.14, 1.25);
    const lanternGeo = new THREE.SphereGeometry(0.12, 8, 6);

    [-3.6, -1.2, 1.2, 3.6].forEach((sx, idx) => {
      const stall = new THREE.Group();
      stall.position.set(sx, 0, -3.2);

      const counter = new THREE.Mesh(counterGeo, woodMat);
      counter.position.y = 0.36;
      counter.receiveShadow = true;
      stall.add(counter);

      [-0.45, 0, 0.45].forEach((gx, gIdx) => {
        const goods = new THREE.Mesh(goodsGeo, crateMats[(idx + gIdx) % crateMats.length]);
        goods.position.set(gx, 0.83, 0.08);
        stall.add(goods);
      });

      [-0.78, 0.78].forEach((px) => {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(px, 0.85, 0.38);
        stall.add(post);
      });

      const awning = new THREE.Mesh(awningGeo, awningMats[idx % awningMats.length]);
      awning.position.set(0, 1.72, 0.1);
      awning.rotation.x = 0.22;
      stall.add(awning);

      const lantern = new THREE.Mesh(lanternGeo, lanternMat);
      lantern.position.set(0, 1.48, 0.56);
      stall.add(lantern);

      group.add(stall);
    });
  } else if (env === 'forest') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.9 });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    const leafBright = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 });

    const treePositions: Array<[number, number, number]> = [
      [-3.4, -3.0, 1.1],
      [-2.2, -4.4, 0.95],
      [0.2, -5.2, 1.2],
      [2.6, -4.2, 1.05],
      [3.6, -2.6, 0.9],
      [-4.2, -0.5, 1.0],
      [4.2, -0.2, 1.15],
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.35, 8);
    const cone1Geo = new THREE.ConeGeometry(0.95, 1.4, 8);
    const cone2Geo = new THREE.ConeGeometry(0.72, 1.15, 8);

    treePositions.forEach(([x, z, sc], idx) => {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(sc);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.675;
      tree.add(trunk);

      const tierMat = idx % 2 === 0 ? leafDark : leafBright;
      const cone1 = new THREE.Mesh(cone1Geo, tierMat);
      cone1.position.y = 1.6;
      tree.add(cone1);

      const cone2 = new THREE.Mesh(cone2Geo, leafBright);
      cone2.position.y = 2.35;
      tree.add(cone2);

      group.add(tree);
    });

    const stoneGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.04, 10);
    for (let i = -2; i <= 2; i++) {
      const stone = new THREE.Mesh(stoneGeo, pathMat);
      stone.position.set(i * 0.85, 0.02, 0.75 + Math.sin(i) * 0.15);
      stone.receiveShadow = true;
      group.add(stone);
    }

    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    [
      [-2.5, -1.8, 0.45],
      [2.8, -2.1, 0.55],
    ].forEach(([rx, rz, r]) => {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(rx, r * 0.45, rz);
      rock.scale.set(1.2 * r, 0.75 * r, r);
      group.add(rock);
    });
  } else if (env === 'city') {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0xfef08a : 0xbae6fd,
      emissive: isNight ? 0xf59e0b : 0x0284c7,
      emissiveIntensity: isNight ? 0.85 : 0.2,
      roughness: 0.25,
    });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const buildingMats = [0x334155, 0x1e3a8a, 0x475569, 0x0f766e, 0x3b0764].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }),
    );

    const road = new THREE.Mesh(new THREE.BoxGeometry(14, 0.02, 2.2), roadMat);
    road.position.set(0, 0.01, 0.2);
    road.receiveShadow = true;
    group.add(road);

    const dashGeo = new THREE.BoxGeometry(0.9, 0.025, 0.14);
    for (let i = -5; i <= 5; i += 2) {
      const dash = new THREE.Mesh(dashGeo, stripeMat);
      dash.position.set(i, 0.018, 0.2);
      group.add(dash);
    }

    const buildings: Array<[number, number, number, number, number]> = [
      [-4.2, -3.4, 1.8, 3.8, 1.6],
      [-2.1, -4.0, 1.7, 5.2, 1.8],
      [0.1, -4.3, 1.9, 4.4, 1.7],
      [2.3, -3.9, 1.8, 5.6, 1.8],
      [4.3, -3.2, 1.6, 3.6, 1.5],
    ];

    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const winGeo = new THREE.BoxGeometry(0.32, 0.36, 0.05);

    buildings.forEach(([bx, bz, bw, bh, bd], idx) => {
      const b = new THREE.Mesh(unitBoxGeo, buildingMats[idx % buildingMats.length]);
      b.position.set(bx, bh / 2, bz);
      b.scale.set(bw, bh, bd);
      b.receiveShadow = true;
      group.add(b);

      for (let row = 0; row < 3; row++) {
        for (let col = -1; col <= 1; col += 2) {
          const win = new THREE.Mesh(winGeo, windowMat);
          win.position.set(bx + col * 0.38, 1.0 + row * 0.95, bz + bd / 2 + 0.01);
          group.add(win);
        }
      }
    });

    const poleGeo = new THREE.CylinderGeometry(0.04, 0.05, 2.5, 8);
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    [-2.4, 2.4].forEach((lx) => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(lx, 1.25, -1.5);
      group.add(pole);

      const bulb = new THREE.Mesh(bulbGeo, windowMat);
      bulb.position.set(lx, 2.55, -1.5);
      group.add(bulb);
    });
  } else if (env === 'desert') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95 });
    const pyramidMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.88 });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });

    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.8, 4), pyramidMat);
    pyramid.position.set(-2.5, 1.4, -4.5);
    pyramid.rotation.y = Math.PI / 4;
    group.add(pyramid);

    const dune = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 10), sandMat);
    dune.position.set(2.8, -1.2, -4.2);
    dune.scale.set(1.5, 0.7, 1.0);
    group.add(dune);

    const stemGeo = new THREE.CapsuleGeometry(0.14, 1.0, 4, 8);
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.4, 4, 8);
    [
      [-2.8, -1.9, 1.0],
      [2.5, -2.2, 0.85],
    ].forEach(([cx, cz, sc]) => {
      const cactus = new THREE.Group();
      cactus.position.set(cx, 0, cz);
      cactus.scale.setScalar(sc);
      const stem = new THREE.Mesh(stemGeo, cactusMat);
      stem.position.y = 0.65;
      cactus.add(stem);

      const arm = new THREE.Mesh(armGeo, cactusMat);
      arm.position.set(0.22, 0.75, 0);
      arm.rotation.z = -0.5;
      cactus.add(arm);
      group.add(cactus);
    });
  } else if (env === 'castle') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });

    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 0.8), stoneMat);
    wall.position.set(0, 1.3, -3.6);
    wall.receiveShadow = true;
    group.add(wall);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.7, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }),
    );
    door.position.set(0, 0.85, -3.58);
    group.add(door);

    const towerGeo = new THREE.CylinderGeometry(0.75, 0.85, 4.0, 10);
    const towerRoofGeo = new THREE.ConeGeometry(0.95, 1.3, 10);
    const bannerGeo = new THREE.BoxGeometry(0.35, 1.1, 0.05);
    [-2.9, 2.9].forEach((tx) => {
      const tower = new THREE.Mesh(towerGeo, stoneMat);
      tower.position.set(tx, 2.0, -3.4);
      group.add(tower);

      const roof = new THREE.Mesh(towerRoofGeo, roofMat);
      roof.position.set(tx, 4.65, -3.4);
      group.add(roof);

      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(tx, 2.3, -2.55);
      group.add(banner);
    });
  } else if (env === 'space') {
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.3,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 28), crystalMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    const pillarGeo = new THREE.BoxGeometry(0.55, 2.2, 0.55);
    const orbGeo = new THREE.OctahedronGeometry(0.28, 0);
    [-2.8, 2.8].forEach((px, idx) => {
      const pillar = new THREE.Mesh(pillarGeo, deckMat);
      pillar.position.set(px, 1.1, -2.8);
      pillar.rotation.y = idx === 0 ? 0.3 : -0.3;
      group.add(pillar);

      const orb = new THREE.Mesh(orbGeo, crystalMat);
      orb.position.set(px, 2.55, -2.8);
      group.add(orb);
    });

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.6 }),
    );
    planet.position.set(2.4, 3.3, -7.5);
    group.add(planet);

    const pRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.09, 6, 22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
    );
    pRing.position.copy(planet.position);
    pRing.rotation.set(1.2, 0.3, 0.2);
    group.add(pRing);

    const starPositions = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      starPositions[i * 3] = (Math.sin(i * 19.3) * 0.5) * 26;
      starPositions[i * 3 + 1] = 1.5 + Math.abs(Math.cos(i * 7.1)) * 10;
      starPositions[i * 3 + 2] = -3 - Math.abs(Math.sin(i * 11.7)) * 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.09 }),
    );
    group.add(stars);
  } else if (env === 'classroom') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 0.2), wallMat);
    backWall.position.set(0, 1.8, -3.2);
    backWall.receiveShadow = true;
    group.add(backWall);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.6, 0.08), frameMat);
    frame.position.set(0, 2.0, -3.08);
    group.add(frame);

    const board = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.38, 0.1), boardMat);
    board.position.set(0, 2.0, -3.05);
    group.add(board);

    const deskGeo = new THREE.BoxGeometry(1.0, 0.65, 0.65);
    [-2.2, 2.2].forEach((dx) => {
      const desk = new THREE.Mesh(deskGeo, deskMat);
      desk.position.set(dx, 0.325, -2.1);
      group.add(desk);
    });
  }

  group.traverse((obj) => {
    if (obj !== group) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
  });

  return group;
}
