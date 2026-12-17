import * as THREE from 'three';
import type { SceneObjectType, ScenePropObject } from '../types/studio';

export const PROP_CATALOG: Array<{
  type: SceneObjectType;
  label: string;
  defaultColor: string;
  roughness: number;
  metalness: number;
}> = [
  { type: 'bike', label: 'Motorbike', defaultColor: '#EF4444', roughness: 0.32, metalness: 0.55 },
  { type: 'car', label: 'Cartoon Car', defaultColor: '#3B82F6', roughness: 0.3, metalness: 0.48 },
  { type: 'house', label: 'Village House', defaultColor: '#F59E0B', roughness: 0.8, metalness: 0.05 },
  { type: 'tree', label: 'Tree', defaultColor: '#16A34A', roughness: 0.85, metalness: 0.0 },
  { type: 'lamp', label: 'Street Lamp', defaultColor: '#64748B', roughness: 0.35, metalness: 0.72 },
  { type: 'chair', label: 'Wooden Chair', defaultColor: '#B45309', roughness: 0.75, metalness: 0.05 },
  { type: 'rock', label: 'Boulder', defaultColor: '#64748B', roughness: 0.92, metalness: 0.04 },
  { type: 'box', label: 'Cube', defaultColor: '#38BDF8', roughness: 0.45, metalness: 0.2 },
  { type: 'sphere', label: 'Sphere', defaultColor: '#22C55E', roughness: 0.35, metalness: 0.25 },
  { type: 'cylinder', label: 'Cylinder', defaultColor: '#F97316', roughness: 0.5, metalness: 0.2 },
  { type: 'cone', label: 'Cone', defaultColor: '#A855F7', roughness: 0.45, metalness: 0.15 },
  { type: 'torus', label: 'Ring', defaultColor: '#EAB308', roughness: 0.28, metalness: 0.65 },
];

export function createPropObjectData(
  type: SceneObjectType,
  overrides: Partial<ScenePropObject> = {},
): ScenePropObject {
  const catalog = PROP_CATALOG.find((p) => p.type === type) ?? PROP_CATALOG[0];
  return {
    id: overrides.id || `prop-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: overrides.name || catalog.label,
    type,
    position: overrides.position ?? [1.5, 0, 0],
    rotation: overrides.rotation ?? [0, 0, 0],
    scale: overrides.scale ?? [1, 1, 1],
    color: overrides.color || catalog.defaultColor,
    roughness: overrides.roughness ?? catalog.roughness,
    metalness: overrides.metalness ?? catalog.metalness,
    visible: overrides.visible ?? true,
  };
}

/**
 * Builds composite 3-12 part procedural PBR Three.js props grounded at y=0.
 */
export function buildPropMeshGroup(prop: ScenePropObject): THREE.Group {
  const group = new THREE.Group();
  group.name = prop.name;
  group.userData.propId = prop.id;
  group.userData.selectableRoot = true;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: prop.color,
    roughness: prop.roughness,
    metalness: prop.metalness,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.3,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  if (prop.type === 'bike') {
    // 12-part stylized cartoon motorbike grounded cleanly at y=0
    const tireGeo = new THREE.TorusGeometry(0.24, 0.055, 8, 18);
    const rimGeo = new THREE.TorusGeometry(0.16, 0.016, 6, 14);
    const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.11, 10);
    [-0.54, 0.56].forEach((wx, idx) => {
      const tire = new THREE.Mesh(tireGeo, darkMat);
      tire.position.set(wx, 0.295, 0);
      tire.castShadow = true;
      tire.userData.shadowCasterRole = 'primary';
      group.add(tire);

      const rim = new THREE.Mesh(rimGeo, chromeMat);
      rim.position.set(wx, 0.295, 0);
      group.add(rim);

      const hub = new THREE.Mesh(hubGeo, chromeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.295, 0);
      group.add(hub);

      // Curved mudguard fender above wheel
      const fender = new THREE.Mesh(
        new THREE.TorusGeometry(0.29, 0.032, 6, 12, Math.PI * 0.65),
        primaryMat,
      );
      fender.position.set(wx, 0.32, 0);
      fender.rotation.z = idx === 0 ? 0.58 : 0.48;
      group.add(fender);
    });

    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.24), chromeMat);
    engine.position.set(0.02, 0.42, 0);
    group.add(engine);

    const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.72, 4, 10), primaryMat);
    chassis.rotation.z = Math.PI / 2;
    chassis.position.set(0, 0.56, 0);
    chassis.castShadow = true;
    chassis.userData.shadowCasterRole = 'primary';
    group.add(chassis);

    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.26, 4, 10), primaryMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0.22, 0.71, 0);
    tank.castShadow = true;
    tank.userData.shadowCasterRole = 'primary';
    group.add(tank);

    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 4, 8), darkMat);
    seat.rotation.z = Math.PI / 2;
    seat.position.set(-0.24, 0.68, 0);
    group.add(seat);

    // Chrome exhaust pipes
    const pipeGeo = new THREE.CylinderGeometry(0.028, 0.034, 0.62, 8);
    [-0.14, 0.14].forEach((ez) => {
      const pipe = new THREE.Mesh(pipeGeo, chromeMat);
      pipe.rotation.z = Math.PI / 2 - 0.12;
      pipe.position.set(-0.28, 0.32, ez);
      group.add(pipe);
    });

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8), chromeMat);
    fork.position.set(0.47, 0.62, 0);
    fork.rotation.z = 0.3;
    group.add(fork);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 8), chromeMat);
    handlebar.rotation.x = Math.PI / 2;
    handlebar.position.set(0.38, 0.92, 0);
    group.add(handlebar);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.22, 0.26),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.8,
      }),
    );
    visor.position.set(0.5, 0.92, 0);
    visor.rotation.z = 0.35;
    group.add(visor);

    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glowMat);
    headlight.position.set(0.58, 0.77, 0);
    group.add(headlight);

    const taillight = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 }),
    );
    taillight.position.set(-0.62, 0.62, 0);
    group.add(taillight);
  } else if (prop.type === 'car') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.98), primaryMat);
    body.position.set(0, 0.42, 0);
    body.castShadow = true;
    body.userData.shadowCasterRole = 'primary';
    group.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.86), primaryMat);
    cabin.position.set(-0.1, 0.84, 0);
    cabin.castShadow = true;
    cabin.userData.shadowCasterRole = 'primary';
    group.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.28, 0.76), chromeMat);
    windshield.position.set(-0.1, 0.84, 0);
    group.add(windshield);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12);
    [
      [-0.58, 0.52],
      [0.58, 0.52],
      [-0.58, -0.52],
      [0.58, -0.52],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.22, wz);
      group.add(wheel);
    });

    const carLampGeo = new THREE.SphereGeometry(0.08, 8, 6);
    [-0.3, 0.3].forEach((lz) => {
      const lamp = new THREE.Mesh(carLampGeo, glowMat);
      lamp.position.set(0.95, 0.44, lz);
      group.add(lamp);
    });
  } else if (prop.type === 'house') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.35, 1.6), primaryMat);
    wall.position.set(0, 0.675, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.userData.shadowCasterRole = 'primary';
    group.add(wall);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.85, 4),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 }),
    );
    roof.position.set(0, 1.77, 0);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    roof.userData.shadowCasterRole = 'primary';
    group.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.24), darkMat);
    chimney.position.set(0.45, 1.96, -0.32);
    group.add(chimney);

    const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.32), chromeMat);
    step.position.set(0, 0.05, 0.9);
    step.receiveShadow = true;
    group.add(step);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.76, 0.08), darkMat);
    door.position.set(0, 0.42, 0.81);
    group.add(door);

    const winGeo = new THREE.BoxGeometry(0.3, 0.3, 0.08);
    [-0.52, 0.52].forEach((wx) => {
      const win = new THREE.Mesh(winGeo, glowMat);
      win.position.set(wx, 0.84, 0.81);
      group.add(win);
    });
  } else if (prop.type === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }),
    );
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    trunk.userData.shadowCasterRole = 'primary';
    group.add(trunk);

    const canopyA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), primaryMat);
    canopyA.position.y = 1.45;
    canopyA.castShadow = true;
    canopyA.userData.shadowCasterRole = 'primary';
    group.add(canopyA);

    const canopyB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), primaryMat);
    canopyB.position.set(0.28, 1.85, 0.14);
    group.add(canopyB);
  } else if (prop.type === 'lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 10), primaryMat);
    base.position.y = 0.09;
    group.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 8), primaryMat);
    pole.position.y = 1.25;
    pole.castShadow = true;
    pole.userData.shadowCasterRole = 'primary';
    group.add(pole);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glowMat);
    globe.position.y = 2.48;
    group.add(globe);
  } else if (prop.type === 'chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), primaryMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    seat.userData.shadowCasterRole = 'primary';
    group.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.08), primaryMat);
    back.position.set(0, 0.81, -0.235);
    back.castShadow = true;
    back.userData.shadowCasterRole = 'primary';
    group.add(back);

    const legGeo = new THREE.CylinderGeometry(0.04, 0.035, 0.48, 8);
    [
      [-0.22, -0.22],
      [0.22, -0.22],
      [-0.22, 0.22],
      [0.22, 0.22],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, primaryMat);
      leg.position.set(lx, 0.24, lz);
      group.add(leg);
    });
  } else if (prop.type === 'rock') {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), primaryMat);
    rock.position.y = 0.36;
    rock.scale.set(1.25, 0.78, 1.0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    rock.userData.shadowCasterRole = 'primary';
    group.add(rock);
  } else if (prop.type === 'sphere') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), primaryMat);
    m.position.y = 0.42;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.shadowCasterRole = 'primary';
    group.add(m);
  } else if (prop.type === 'cylinder') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.85, 16), primaryMat);
    m.position.y = 0.425;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.shadowCasterRole = 'primary';
    group.add(m);
  } else if (prop.type === 'cone') {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 14), primaryMat);
    m.position.y = 0.45;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.shadowCasterRole = 'primary';
    group.add(m);
  } else if (prop.type === 'torus') {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.13, 10, 20), primaryMat);
    m.position.y = 0.52;
    m.castShadow = true;
    m.userData.shadowCasterRole = 'primary';
    group.add(m);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), primaryMat);
    m.position.y = 0.38;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.shadowCasterRole = 'primary';
    group.add(m);
  }

  for (const child of group.children) {
    child.updateMatrix();
    child.matrixAutoUpdate = false;
  }

  group.position.set(prop.position[0], prop.position[1], prop.position[2]);
  group.rotation.set(prop.rotation[0], prop.rotation[1], prop.rotation[2]);
  group.scale.set(prop.scale[0], prop.scale[1], prop.scale[2]);
  group.visible = prop.visible;
  return group;
}
