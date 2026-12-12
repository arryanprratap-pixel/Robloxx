import * as THREE from 'three';
import {
  StudioMaterialType,
  StudioPart,
  StudioPartType,
} from '../types/roblox';

export interface PartCatalogPreset {
  type: StudioPartType;
  label: string;
  shortDesc: string;
  defaultScale: [number, number, number];
  defaultColor: string;
  defaultMaterial: StudioMaterialType;
  defaultCanCollide: boolean;
  defaultAnchored: boolean;
}

export const PART_CATALOG: PartCatalogPreset[] = [
  {
    type: 'Block',
    label: 'Block',
    shortDesc: 'Solid building brick',
    defaultScale: [4, 1, 4],
    defaultColor: '#64748b',
    defaultMaterial: 'Plastic',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Sphere',
    label: 'Sphere',
    shortDesc: 'Smooth ball or dome',
    defaultScale: [2.5, 2.5, 2.5],
    defaultColor: '#3b82f6',
    defaultMaterial: 'Plastic',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Wedge',
    label: 'Wedge',
    shortDesc: 'Angled slope prism',
    defaultScale: [4, 2, 4],
    defaultColor: '#00b06f',
    defaultMaterial: 'Plastic',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Ramp',
    label: 'Ramp',
    shortDesc: 'Curbed walkable ramp',
    defaultScale: [4, 1.8, 6],
    defaultColor: '#10b981',
    defaultMaterial: 'Grass',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Cylinder',
    label: 'Cylinder',
    shortDesc: 'Column or pillar',
    defaultScale: [2, 4, 2],
    defaultColor: '#a16207',
    defaultMaterial: 'Wood',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'SpawnLocation',
    label: 'Spawn',
    shortDesc: 'Player start pad',
    defaultScale: [4, 0.36, 4],
    defaultColor: '#2563eb',
    defaultMaterial: 'Plastic',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'KillBrick',
    label: 'KillBrick',
    shortDesc: 'Respawns on touch',
    defaultScale: [4, 0.45, 4],
    defaultColor: '#ef4444',
    defaultMaterial: 'Neon',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Checkpoint',
    label: 'Checkpoint',
    shortDesc: 'Saves respawn flag',
    defaultScale: [3, 2.2, 3],
    defaultColor: '#f59e0b',
    defaultMaterial: 'Plastic',
    defaultCanCollide: true,
    defaultAnchored: true,
  },
  {
    type: 'Coin',
    label: 'Coin',
    shortDesc: '+25 collectible coin',
    defaultScale: [1.2, 1.2, 1.2],
    defaultColor: '#f5b800',
    defaultMaterial: 'Metal',
    defaultCanCollide: false,
    defaultAnchored: true,
  },
];

export const STUDIO_COLORS = [
  '#e4e4e7',
  '#64748b',
  '#27272a',
  '#ef4444',
  '#f97316',
  '#f5b800',
  '#00b06f',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#92400e',
];

export const STUDIO_MATERIALS: StudioMaterialType[] = [
  'Plastic',
  'Neon',
  'Grass',
  'Wood',
  'Metal',
];

export function createPartFromPreset(
  type: StudioPartType,
  position: [number, number, number] = [0, 1, 0],
  indexHint = 1
): StudioPart {
  const preset =
    PART_CATALOG.find((p) => p.type === type) || PART_CATALOG[0];
  const [, sy] = preset.defaultScale;
  const safeY = position[1] <= 0.01 ? Number((sy / 2).toFixed(2)) : position[1];
  return {
    id: `part-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${preset.label} ${indexHint}`,
    type: preset.type,
    position: [
      Number(position[0].toFixed(2)),
      Number(safeY.toFixed(2)),
      Number(position[2].toFixed(2)),
    ],
    scale: [...preset.defaultScale],
    rotation: [0, 0, 0],
    color: preset.defaultColor,
    material: preset.defaultMaterial,
    anchored: preset.defaultAnchored,
    canCollide: preset.defaultCanCollide,
  };
}

export function createStarterSceneParts(): StudioPart[] {
  return [
    {
      id: 'starter-spawn',
      name: 'SpawnLocation',
      type: 'SpawnLocation',
      position: [0, 0.18, 9],
      scale: [4, 0.36, 4],
      rotation: [0, 0, 0],
      color: '#2563eb',
      material: 'Plastic',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-step-1',
      name: 'Start Platform',
      type: 'Block',
      position: [0, 0.5, 3],
      scale: [4.5, 1, 4],
      rotation: [0, 0, 0],
      color: '#475569',
      material: 'Plastic',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-ramp-1',
      name: 'Emerald Ramp',
      type: 'Ramp',
      position: [0, 1.6, -2],
      scale: [4, 1.2, 6],
      rotation: [0, 0, 0],
      color: '#00b06f',
      material: 'Grass',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-plat-2',
      name: 'Upper Deck',
      type: 'Block',
      position: [0, 1.7, -8],
      scale: [5.5, 1, 6],
      rotation: [0, 0, 0],
      color: '#92400e',
      material: 'Wood',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-kill-1',
      name: 'Lava Hazard',
      type: 'KillBrick',
      position: [0, 0.22, -13],
      scale: [6, 0.44, 3.6],
      rotation: [0, 0, 0],
      color: '#ef4444',
      material: 'Neon',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-plat-3',
      name: 'Goal Platform',
      type: 'Block',
      position: [0, 1.7, -18],
      scale: [6, 1, 6],
      rotation: [0, 0, 0],
      color: '#3b82f6',
      material: 'Metal',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-checkpoint',
      name: 'Finish Checkpoint',
      type: 'Checkpoint',
      position: [0, 3.3, -18.5],
      scale: [3, 2.2, 3],
      rotation: [0, 0, 0],
      color: '#f59e0b',
      material: 'Plastic',
      anchored: true,
      canCollide: true,
    },
    {
      id: 'starter-coin-1',
      name: 'Coin 1',
      type: 'Coin',
      position: [0, 1.9, 3],
      scale: [1.2, 1.2, 1.2],
      rotation: [0, 0, 0],
      color: '#f5b800',
      material: 'Metal',
      anchored: true,
      canCollide: false,
    },
    {
      id: 'starter-coin-2',
      name: 'Coin 2',
      type: 'Coin',
      position: [0, 3.1, -8],
      scale: [1.2, 1.2, 1.2],
      rotation: [0, 0, 0],
      color: '#f5b800',
      material: 'Metal',
      anchored: true,
      canCollide: false,
    },
    {
      id: 'starter-coin-3',
      name: 'Coin 3',
      type: 'Coin',
      position: [0, 3.3, -13],
      scale: [1.2, 1.2, 1.2],
      rotation: [0, 0, 0],
      color: '#f5b800',
      material: 'Metal',
      anchored: true,
      canCollide: false,
    },
  ];
}

const VALID_TYPES = new Set<StudioPartType>([
  'Block',
  'Sphere',
  'Wedge',
  'Ramp',
  'Cylinder',
  'SpawnLocation',
  'KillBrick',
  'Checkpoint',
  'Coin',
]);

const VALID_MATERIALS = new Set<StudioMaterialType>([
  'Plastic',
  'Neon',
  'Grass',
  'Wood',
  'Metal',
]);

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function serializeSceneData(parts: StudioPart[]): string {
  const compact = parts.slice(0, 350).map((p) => ({
    id: p.id.slice(0, 48),
    name: p.name.slice(0, 40),
    type: p.type,
    position: [round3(p.position[0]), round3(p.position[1]), round3(p.position[2])],
    scale: [
      round3(Math.max(0.2, p.scale[0])),
      round3(Math.max(0.2, p.scale[1])),
      round3(Math.max(0.2, p.scale[2])),
    ],
    rotation: [round3(p.rotation[0]), round3(p.rotation[1]), round3(p.rotation[2])],
    color: /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : '#64748b',
    material: p.material,
    anchored: Boolean(p.anchored),
    canCollide: Boolean(p.canCollide),
  }));
  return JSON.stringify(compact);
}

export function parseSceneData(raw?: string | null): StudioPart[] | null {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid: StudioPart[] = [];
    for (let i = 0; i < parsed.length && valid.length < 350; i++) {
      const item = parsed[i];
      if (!item || typeof item !== 'object') continue;
      const type = VALID_TYPES.has(item.type) ? (item.type as StudioPartType) : 'Block';
      const material = VALID_MATERIALS.has(item.material)
        ? (item.material as StudioMaterialType)
        : 'Plastic';
      const pos = Array.isArray(item.position) ? item.position : [0, 1, 0];
      const scl = Array.isArray(item.scale) ? item.scale : [2, 1, 2];
      const rot = Array.isArray(item.rotation) ? item.rotation : [0, 0, 0];
      valid.push({
        id: typeof item.id === 'string' && item.id ? item.id : `part-${i}`,
        name: typeof item.name === 'string' && item.name ? item.name : type,
        type,
        position: [
          Number(pos[0]) || 0,
          Number(pos[1]) || 0,
          Number(pos[2]) || 0,
        ],
        scale: [
          Math.max(0.2, Math.min(80, Number(scl[0]) || 1)),
          Math.max(0.2, Math.min(80, Number(scl[1]) || 1)),
          Math.max(0.2, Math.min(80, Number(scl[2]) || 1)),
        ],
        rotation: [
          Number(rot[0]) || 0,
          Number(rot[1]) || 0,
          Number(rot[2]) || 0,
        ],
        color:
          typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color)
            ? item.color
            : '#64748b',
        material,
        anchored: item.anchored !== undefined ? Boolean(item.anchored) : true,
        canCollide:
          item.canCollide !== undefined
            ? Boolean(item.canCollide)
            : type !== 'Coin',
      });
    }
    return valid;
  } catch {
    return null;
  }
}

/** Procedural CanvasTextures cached by material type (neutral white-base so material.color tints cleanly) */
const proceduralTexCache = new Map<StudioMaterialType, THREE.CanvasTexture>();

export function getMaterialTexture(
  matType: StudioMaterialType,
  maxAniso = 4
): THREE.CanvasTexture | null {
  if (matType === 'Neon') return null;
  const cached = proceduralTexCache.get(matType);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (matType === 'Plastic') {
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = '#e5e7eb';
        ctx.beginPath();
        ctx.arc(x + 32, y + 32, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (matType === 'Grass') {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 139) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(gx, gy, 3, 6);
    }
  } else if (matType === 'Wood') {
    ctx.fillStyle = '#f3efe9';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    for (let y = 8; y < 256; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + 4, 170, y - 4, 256, y);
      ctx.stroke();
    }
  } else if (matType === 'Metal') {
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.strokeRect(1, 1, 254, 254);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.max(1, maxAniso);
  proceduralTexCache.set(matType, tex);
  return tex;
}

/** Unit 1x1x1 right-triangle wedge sloping UP from +Z (y=-0.5) to -Z (y=+0.5) */
export function createWedgeUnitGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Side profile in XY, extruded along X then rotated so slope climbs toward -Z
  // Easier: define exact non-indexed triangle coordinates in unit [-0.5, 0.5]^3
  const geo = new THREE.BufferGeometry();
  const x0 = -0.5;
  const x1 = 0.5;
  const y0 = -0.5;
  const y1 = 0.5;
  const zBack = -0.5; // high end
  const zFront = 0.5; // low end

  const verts = new Float32Array([
    // Bottom face (y = -0.5, normal -Y)
    x0, y0, zBack,  x1, y0, zBack,  x1, y0, zFront,
    x0, y0, zBack,  x1, y0, zFront, x0, y0, zFront,

    // Back vertical face (z = -0.5, normal -Z)
    x0, y0, zBack,  x0, y1, zBack,  x1, y1, zBack,
    x0, y0, zBack,  x1, y1, zBack,  x1, y0, zBack,

    // Sloped top face (+Z bottom to -Z top)
    x0, y0, zFront, x1, y0, zFront, x1, y1, zBack,
    x0, y0, zFront, x1, y1, zBack,  x0, y1, zBack,

    // Left triangle (x = -0.5, normal -X)
    x0, y0, zFront, x0, y1, zBack,  x0, y0, zBack,

    // Right triangle (x = +0.5, normal +X)
    x1, y0, zBack,  x1, y1, zBack,  x1, y0, zFront,
  ]);

  const uvs = new Float32Array([
    // Bottom
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    // Back
    0, 0, 0, 1, 1, 1,
    0, 0, 1, 1, 1, 0,
    // Slope
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    // Left
    1, 0, 0, 1, 0, 0,
    // Right
    0, 0, 0, 1, 1, 0,
  ]);

  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function createStudioMaterial(
  colorHex: string,
  matType: StudioMaterialType,
  maxAniso = 4,
  bucket?: THREE.Material[]
): THREE.MeshStandardMaterial {
  const color = new THREE.Color(colorHex);
  const map = getMaterialTexture(matType, maxAniso);

  let roughness = 0.45;
  let metalness = 0.08;
  let emissive = new THREE.Color(0x000000);
  let emissiveIntensity = 0;

  if (matType === 'Neon') {
    roughness = 0.18;
    metalness = 0.05;
    emissive = color.clone();
    emissiveIntensity = 0.85;
  } else if (matType === 'Grass') {
    roughness = 0.88;
    metalness = 0.02;
  } else if (matType === 'Wood') {
    roughness = 0.74;
    metalness = 0.04;
  } else if (matType === 'Metal') {
    roughness = 0.24;
    metalness = 0.86;
  }

  const mat = new THREE.MeshStandardMaterial({
    color,
    map: map || undefined,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
  if (bucket) bucket.push(mat);
  return mat;
}

export interface StudioBuildBuckets {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
}

export interface BuiltPartResult {
  root: THREE.Object3D;
  checkpointFlagMat?: THREE.MeshStandardMaterial;
  checkpointOrbMat?: THREE.MeshStandardMaterial;
}

function tagTreePartId(obj: THREE.Object3D, partId: string) {
  obj.userData.partId = partId;
  obj.traverse((child) => {
    child.userData.partId = partId;
  });
}

/** Build a unit-normalized (1x1x1 local bounds) 3D object so position/scale/rotation match 1:1 */
export function buildStudioPartObject(
  part: StudioPart,
  buckets: StudioBuildBuckets,
  maxAniso = 4,
  castShadow = true
): BuiltPartResult {
  const primaryMat = createStudioMaterial(
    part.color,
    part.material,
    maxAniso,
    buckets.mats
  );

  let root: THREE.Object3D;
  let checkpointFlagMat: THREE.MeshStandardMaterial | undefined;
  let checkpointOrbMat: THREE.MeshStandardMaterial | undefined;

  if (part.type === 'Block') {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    buckets.geos.push(geo);
    const mesh = new THREE.Mesh(geo, primaryMat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root = mesh;
  } else if (part.type === 'Sphere') {
    const geo = new THREE.SphereGeometry(0.5, 24, 18);
    buckets.geos.push(geo);
    const mesh = new THREE.Mesh(geo, primaryMat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root = mesh;
  } else if (part.type === 'Cylinder') {
    const geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
    buckets.geos.push(geo);
    const mesh = new THREE.Mesh(geo, primaryMat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root = mesh;
  } else if (part.type === 'Wedge') {
    const geo = createWedgeUnitGeometry();
    buckets.geos.push(geo);
    const mesh = new THREE.Mesh(geo, primaryMat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    root = mesh;
  } else if (part.type === 'Ramp') {
    const group = new THREE.Group();
    const wedgeGeo = createWedgeUnitGeometry();
    const railGeo = new THREE.BoxGeometry(0.06, 0.14, 1);
    buckets.geos.push(wedgeGeo, railGeo);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.55,
    });
    buckets.mats.push(trimMat);

    const body = new THREE.Mesh(wedgeGeo, primaryMat);
    body.castShadow = castShadow;
    body.receiveShadow = true;
    group.add(body);

    const leftRail = new THREE.Mesh(railGeo, trimMat);
    leftRail.position.set(-0.47, 0, 0);
    leftRail.rotation.x = Math.PI / 4;
    leftRail.scale.z = 1.15;
    leftRail.castShadow = castShadow;

    const rightRail = leftRail.clone();
    rightRail.position.set(0.47, 0, 0);
    group.add(leftRail, rightRail);
    root = group;
  } else if (part.type === 'SpawnLocation') {
    const group = new THREE.Group();
    const baseGeo = new THREE.BoxGeometry(1, 0.72, 1);
    const rimGeo = new THREE.BoxGeometry(0.84, 0.28, 0.84);
    const ringGeo = new THREE.RingGeometry(0.22, 0.34, 24);
    const coreGeo = new THREE.CircleGeometry(0.16, 16);
    buckets.geos.push(baseGeo, rimGeo, ringGeo, coreGeo);

    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.4,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    buckets.mats.push(rimMat, glowMat);

    const base = new THREE.Mesh(baseGeo, primaryMat);
    base.position.y = -0.14;
    base.castShadow = castShadow;
    base.receiveShadow = true;

    const topPlate = new THREE.Mesh(rimGeo, rimMat);
    topPlate.position.y = 0.24;
    topPlate.receiveShadow = true;

    const ring = new THREE.Mesh(ringGeo, glowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.4;

    const core = new THREE.Mesh(coreGeo, glowMat);
    core.rotation.x = -Math.PI / 2;
    core.position.y = 0.41;

    group.add(base, topPlate, ring, core);
    root = group;
  } else if (part.type === 'KillBrick') {
    const group = new THREE.Group();
    const coreGeo = new THREE.BoxGeometry(0.96, 0.9, 0.96);
    const frameGeo = new THREE.BoxGeometry(1, 0.55, 1);
    buckets.geos.push(coreGeo, frameGeo);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.4,
      metalness: 0.6,
    });
    buckets.mats.push(frameMat);

    const core = new THREE.Mesh(coreGeo, primaryMat);
    core.position.y = 0.05;
    core.castShadow = castShadow;
    core.receiveShadow = true;

    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.y = -0.22;
    frame.receiveShadow = true;

    group.add(core, frame);
    root = group;
  } else if (part.type === 'Checkpoint') {
    const group = new THREE.Group();
    const padGeo = new THREE.BoxGeometry(1, 0.2, 1);
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.78, 12);
    const orbGeo = new THREE.SphereGeometry(0.09, 14, 12);
    const flagGeo = new THREE.BoxGeometry(0.36, 0.22, 0.04);
    buckets.geos.push(padGeo, poleGeo, orbGeo, flagGeo);

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      metalness: 0.85,
      roughness: 0.25,
    });
    checkpointFlagMat = new THREE.MeshStandardMaterial({
      color: part.color,
      emissive: part.color,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    checkpointOrbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    buckets.mats.push(poleMat, checkpointFlagMat, checkpointOrbMat);

    const pad = new THREE.Mesh(padGeo, primaryMat);
    pad.position.y = -0.4;
    pad.castShadow = castShadow;
    pad.receiveShadow = true;

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(-0.22, 0.08, 0);
    pole.castShadow = castShadow;

    const orb = new THREE.Mesh(orbGeo, checkpointOrbMat);
    orb.position.set(-0.22, 0.46, 0);

    const flag = new THREE.Mesh(flagGeo, checkpointFlagMat);
    flag.position.set(-0.02, 0.33, 0);
    flag.castShadow = castShadow;

    group.add(pad, pole, orb, flag);
    root = group;
  } else {
    // Coin collectible (3-part beveled coin + star core)
    const group = new THREE.Group();
    const rimGeo = new THREE.TorusGeometry(0.38, 0.09, 12, 24);
    const discGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 20);
    const gemGeo = new THREE.OctahedronGeometry(0.16, 0);
    buckets.geos.push(rimGeo, discGeo, gemGeo);

    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: part.color,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.7,
    });
    buckets.mats.push(gemMat);

    const rim = new THREE.Mesh(rimGeo, primaryMat);
    rim.castShadow = castShadow;

    const disc = new THREE.Mesh(discGeo, primaryMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = castShadow;

    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.scale.set(1, 1, 1.4);

    group.add(rim, disc, gem);
    root = group;
  }

  root.position.set(...part.position);
  root.rotation.set(...part.rotation);
  root.scale.set(...part.scale);
  tagTreePartId(root, part.id);

  return { root, checkpointFlagMat, checkpointOrbMat };
}
