import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowUp,
  Camera,
  LogOut,
  Menu,
  Play,
  RotateCcw,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AvatarConfig, Experience, StudioPartType } from '../types/roblox';
import { buildStudioPartObject, parseSceneData } from '../utils/studioScene';
import {
  buildAvatarRig,
  BuiltAvatarRig,
  disposeAvatarRig,
} from '../utils/avatarMeshBuilder';
import { RobloxLogoMark } from './RobloxIcons';

interface ExperiencePlayViewportProps {
  experience: Experience;
  avatarConfig: AvatarConfig;
  username: string;
  onExit: () => void;
}

interface ColliderVolume {
  type: StudioPartType;
  posVec: THREE.Vector3;
  scale: [number, number, number];
  quat: THREE.Quaternion;
  invQuat: THREE.Quaternion;
}

interface KillZoneVolume {
  posVec: THREE.Vector3;
  scale: [number, number, number];
  invQuat: THREE.Quaternion;
}

interface CheckpointNode {
  id: string;
  posVec: THREE.Vector3;
  scale: [number, number, number];
  invQuat: THREE.Quaternion;
  respawnPoint: [number, number, number];
  flagMat?: THREE.MeshStandardMaterial;
  orbMat?: THREE.MeshStandardMaterial;
  activated: boolean;
}

interface CollectibleNode {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  radius: number;
  respawnAt: number;
  points: number;
}

interface TycoonButtonNode {
  id: string;
  label: string;
  cost: number;
  x: number;
  z: number;
  purchased: boolean;
  padMesh: THREE.Mesh;
  padMat: THREE.MeshStandardMaterial;
  rewardGroup: THREE.Group;
  incomeBoost: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

let sharedAudioCtx: AudioContext | null = null;

function playSfx(kind: 'coin' | 'checkpoint' | 'kill' | 'jump' | 'buy') {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1320, now + 0.07);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (kind === 'buy') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      osc.frequency.setValueAtTime(1174.66, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (kind === 'checkpoint') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (kind === 'kill') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.24);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.27);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export const ExperiencePlayViewport: React.FC<ExperiencePlayViewportProps> = ({
  experience,
  avatarConfig,
  username,
  onExit,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef(avatarConfig);
  avatarRef.current = avatarConfig;

  const [score, setScore] = useState(0);
  const [statusLabel, setStatusLabel] = useState('Spawned');
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [firstPerson, setFirstPerson] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const firstPersonRef = useRef(false);
  firstPersonRef.current = firstPerson;
  const menuOpenRef = useRef(false);
  menuOpenRef.current = menuOpen;

  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef({ x: 0, y: 0 });
  const jumpRequestRef = useRef(false);
  const respawnRequestRef = useRef(false);
  const camOrbitRef = useRef({ yaw: 0, pitch: 0.42, dist: 9.2 });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Space') {
        jumpRequestRef.current = true;
        e.preventDefault();
      } else if (e.code === 'KeyV') {
        setFirstPerson((prev) => !prev);
      } else if (e.code === 'Escape') {
        setMenuOpen((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isTycoon =
      experience.genre.toLowerCase() === 'tycoon' &&
      !parseSceneData(experience.sceneData)?.length;
    setScore(isTycoon ? 60 : 0);
    setStatusLabel(isTycoon ? 'Step on green pads to build!' : 'Spawned');

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const accentHex = /^#[0-9a-fA-F]{6}$/.test(experience.accentColor)
      ? experience.accentColor
      : '#00b06f';
    const accentColor = new THREE.Color(accentHex);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x13161c);
    scene.fog = new THREE.FogExp2(0x13161c, 0.011);

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 200);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e2024, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    sunLight.position.set(18, 28, 20);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    const sd = 34;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTexs: THREE.Texture[] = [];

    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = 256;
    gridCanvas.height = 256;
    const gctx = gridCanvas.getContext('2d')!;
    gctx.fillStyle = '#24272d';
    gctx.fillRect(0, 0, 256, 256);
    gctx.strokeStyle = 'rgba(255,255,255,0.08)';
    gctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      gctx.beginPath();
      gctx.moveTo(i, 0);
      gctx.lineTo(i, 256);
      gctx.moveTo(0, i);
      gctx.lineTo(256, i);
      gctx.stroke();
    }
    const gridTex = new THREE.CanvasTexture(gridCanvas);
    gridTex.colorSpace = THREE.SRGBColorSpace;
    gridTex.wrapS = THREE.RepeatWrapping;
    gridTex.wrapT = THREE.RepeatWrapping;
    gridTex.repeat.set(18, 18);
    disposableTexs.push(gridTex);

    const floorMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.72,
      metalness: 0.1,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.35,
      metalness: 0.25,
      emissive: accentColor,
      emissiveIntensity: 0.2,
    });
    const darkBlockMat = new THREE.MeshStandardMaterial({
      color: 0x2c3038,
      roughness: 0.55,
      metalness: 0.15,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5b800,
      roughness: 0.25,
      metalness: 0.8,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.25,
      metalness: 0.15,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x00b06f,
      roughness: 0.25,
      emissive: 0x00b06f,
      emissiveIntensity: 0.5,
    });
    disposableMats.push(
      floorMat,
      accentMat,
      darkBlockMat,
      goldMat,
      hazardMat,
      emeraldMat
    );

    const colliders: ColliderVolume[] = [];
    const killZones: KillZoneVolume[] = [];
    const checkpoints: CheckpointNode[] = [];
    const collectibles: CollectibleNode[] = [];
    const tycoonButtons: TycoonButtonNode[] = [];
    const tycoonDrops: { mesh: THREE.Mesh; x: number }[] = [];

    const addCollider = (
      type: StudioPartType,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      rx = 0,
      ry = 0,
      rz = 0
    ) => {
      const quat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rx, ry, rz)
      );
      colliders.push({
        type,
        posVec: new THREE.Vector3(x, y, z),
        scale: [sx, sy, sz],
        quat,
        invQuat: quat.clone().invert(),
      });
    };

    const addArenaBox = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      parent: THREE.Object3D = scene
    ): THREE.Mesh => {
      const geo = new THREE.BoxGeometry(w, h, d);
      disposableGeos.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      mesh.castShadow = y > 0;
      parent.add(mesh);
      if (parent === scene) {
        addCollider('Block', x, y, z, w, h, d);
      }
      return mesh;
    };

    const addLegacyCollectible = (
      x: number,
      y: number,
      z: number,
      points: number,
      mat: THREE.Material
    ) => {
      const geo = new THREE.OctahedronGeometry(0.46, 0);
      disposableGeos.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      scene.add(mesh);
      collectibles.push({
        mesh,
        x,
        y,
        z,
        radius: 1.25,
        respawnAt: 0,
        points,
      });
    };

    const spinners: {
      mesh: THREE.Mesh;
      cx: number;
      cy: number;
      cz: number;
      halfLen: number;
      speed: number;
    }[] = [];
    let goalBeacon: THREE.Mesh | null = null;
    const movingTargets: {
      mesh: THREE.Mesh;
      baseX: number;
      baseZ: number;
      phase: number;
    }[] = [];

    const customParts = parseSceneData(experience.sceneData);
    const hasCustomScene = Boolean(customParts && customParts.length > 0);
    const worldLimit = hasCustomScene ? 34.5 : 28.5;

    let initialSpawnPos: [number, number, number] = [0, 0.2, 6];
    let foundSpawn = false;
    let activeCheckpointId: string | null = null;
    let tycoonCashPerDrop = 15;
    let localScore = isTycoon ? 60 : 0;
    let tycoonDropTimer = 0;

    if (customParts && customParts.length > 0) {
      addArenaBox(0, -0.5, 0, 72, 1, 72, floorMat);

      customParts.forEach((part) => {
        const built = buildStudioPartObject(
          part,
          { geos: disposableGeos, mats: disposableMats },
          maxAniso,
          !isSoftwareGl
        );
        scene.add(built.root);

        const posVec = new THREE.Vector3(...part.position);
        const quat = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(...part.rotation)
        );
        const invQuat = quat.clone().invert();

        if (part.type === 'SpawnLocation' && !foundSpawn) {
          foundSpawn = true;
          initialSpawnPos = [
            part.position[0],
            part.position[1] + part.scale[1] / 2 + 0.12,
            part.position[2],
          ];
        }

        if (part.type === 'Coin') {
          collectibles.push({
            mesh: built.root,
            x: part.position[0],
            y: part.position[1],
            z: part.position[2],
            radius: Math.max(
              1.05,
              Math.max(part.scale[0], part.scale[2]) * 0.65
            ),
            respawnAt: 0,
            points: 25,
          });
        } else if (part.type === 'KillBrick') {
          killZones.push({
            posVec,
            scale: part.scale,
            invQuat,
          });
          if (part.canCollide) {
            addCollider(
              'Block',
              part.position[0],
              part.position[1],
              part.position[2],
              part.scale[0],
              part.scale[1],
              part.scale[2],
              part.rotation[0],
              part.rotation[1],
              part.rotation[2]
            );
          }
        } else if (part.type === 'Checkpoint') {
          checkpoints.push({
            id: part.id,
            posVec,
            scale: part.scale,
            invQuat,
            respawnPoint: [
              part.position[0],
              part.position[1] + part.scale[1] / 2 + 0.12,
              part.position[2],
            ],
            flagMat: built.checkpointFlagMat,
            orbMat: built.checkpointOrbMat,
            activated: false,
          });
          if (part.canCollide) {
            addCollider(
              'Block',
              part.position[0],
              part.position[1],
              part.position[2],
              part.scale[0],
              part.scale[1] * 0.25,
              part.scale[2],
              part.rotation[0],
              part.rotation[1],
              part.rotation[2]
            );
          }
        } else if (part.canCollide) {
          addCollider(
            part.type,
            part.position[0],
            part.position[1],
            part.position[2],
            part.scale[0],
            part.scale[1],
            part.scale[2],
            part.rotation[0],
            part.rotation[1],
            part.rotation[2]
          );
        }
      });
    } else {
      gridTex.repeat.set(16, 16);
      addArenaBox(0, -0.5, 0, 62, 1, 62, floorMat);

      const gLower = experience.genre.toLowerCase();
      if (gLower === 'obby') {
        const neonCols = [0x3b82f6, 0x00b06f, 0xf59e0b, 0xec4899, 0x8b5cf6];
        const plats: [number, number, number, number, number][] = [
          [0, 0.45, 0, 4.5, 4.5],
          [0, 1.25, -5.5, 3.8, 3.8],
          [2.8, 2.05, -10.5, 3.8, 3.8],
          [-1.5, 2.95, -15.5, 4.2, 4.2],
          [1.6, 3.85, -20.5, 3.8, 3.8],
          [0, 4.75, -26.5, 6.5, 6.5],
        ];
        plats.forEach(([px, py, pz, pw, pd], idx) => {
          const mat =
            idx === 0 || idx === plats.length - 1
              ? darkBlockMat
              : new THREE.MeshStandardMaterial({
                  color: neonCols[idx % neonCols.length],
                  emissive: neonCols[idx % neonCols.length],
                  emissiveIntensity: 0.35,
                  roughness: 0.25,
                });
          if (mat !== darkBlockMat) disposableMats.push(mat);
          addArenaBox(px, py, pz, pw, 0.75, pd, mat);
        });

        // Two spinning red KillBrick bars!
        const barGeo = new THREE.BoxGeometry(3.8, 0.36, 0.38);
        disposableGeos.push(barGeo);
        const s1 = new THREE.Mesh(barGeo, hazardMat);
        s1.position.set(2.8, 2.75, -10.5);
        scene.add(s1);
        spinners.push({
          mesh: s1,
          cx: 2.8,
          cy: 2.75,
          cz: -10.5,
          halfLen: 1.9,
          speed: 2.2,
        });

        const s2 = new THREE.Mesh(barGeo, hazardMat);
        s2.position.set(1.6, 4.55, -20.5);
        scene.add(s2);
        spinners.push({
          mesh: s2,
          cx: 1.6,
          cy: 4.55,
          cz: -20.5,
          halfLen: 1.9,
          speed: -2.6,
        });

        // Mid checkpoint
        const cpPos = new THREE.Vector3(-1.5, 3.9, -15.5);
        const cpBuilt = buildStudioPartObject(
          {
            id: 'obby-mid-cp',
            name: 'Checkpoint',
            type: 'Checkpoint',
            position: [-1.5, 4.25, -15.5],
            scale: [2.5, 2.0, 2.5],
            rotation: [0, 0, 0],
            color: '#f59e0b',
            material: 'Plastic',
            anchored: true,
            canCollide: false,
          },
          { geos: disposableGeos, mats: disposableMats },
          maxAniso,
          false
        );
        scene.add(cpBuilt.root);
        checkpoints.push({
          id: 'obby-mid-cp',
          posVec: cpPos,
          scale: [2.8, 2.4, 2.8],
          invQuat: new THREE.Quaternion(),
          respawnPoint: [-1.5, 3.4, -15.5],
          flagMat: cpBuilt.checkpointFlagMat,
          orbMat: cpBuilt.checkpointOrbMat,
          activated: false,
        });

        const goalGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.3, 24);
        disposableGeos.push(goalGeo);
        goalBeacon = new THREE.Mesh(goalGeo, goldMat);
        goalBeacon.position.set(0, 5.3, -26.5);
        scene.add(goalBeacon);

        addLegacyCollectible(0, 2.35, -5.5, 25, goldMat);
        addLegacyCollectible(-1.5, 4.15, -15.5, 25, goldMat);
        addLegacyCollectible(0, 6.1, -26.5, 50, goldMat);
      } else if (gLower === 'tycoon') {
        // Factory Base + Conveyor + Dropper + Collector
        addArenaBox(0, 0.15, -6, 18, 0.3, 16, darkBlockMat);
        addArenaBox(0, 0.42, -6, 11, 0.25, 2.4, emeraldMat);
        addArenaBox(-5.8, 1.9, -6, 2.4, 3.4, 2.4, accentMat);
        addArenaBox(6.2, 1.0, -6, 2.8, 1.7, 2.8, goldMat);

        // Build Pad Helpers
        const makeBuildPad = (
          id: string,
          label: string,
          cost: number,
          bx: number,
          bz: number,
          incomeBoost: number,
          buildReward: (grp: THREE.Group) => void
        ) => {
          const padGeo = new THREE.CylinderGeometry(1.15, 1.25, 0.26, 20);
          disposableGeos.push(padGeo);
          const padMat = new THREE.MeshStandardMaterial({
            color: 0x00b06f,
            emissive: 0x00b06f,
            emissiveIntensity: 0.75,
            roughness: 0.25,
          });
          disposableMats.push(padMat);
          const padMesh = new THREE.Mesh(padGeo, padMat);
          padMesh.position.set(bx, 0.42, bz);
          scene.add(padMesh);

          const rewardGroup = new THREE.Group();
          rewardGroup.visible = false;
          buildReward(rewardGroup);
          scene.add(rewardGroup);

          tycoonButtons.push({
            id,
            label,
            cost,
            x: bx,
            z: bz,
            purchased: false,
            padMesh,
            padMat,
            rewardGroup,
            incomeBoost,
          });
        };

        makeBuildPad('walls', 'Factory Walls ($50)', 50, -5, 0.2, 10, (g) => {
          addArenaBox(0, 2.5, -13.6, 18, 4.6, 0.7, darkBlockMat, g);
          addArenaBox(-8.6, 2.5, -6, 0.7, 4.6, 15.5, darkBlockMat, g);
          addArenaBox(8.6, 2.5, -6, 0.7, 4.6, 15.5, darkBlockMat, g);
        });
        makeBuildPad('upgrader', 'Conveyor Upgrader ($100)', 100, -1, 0.2, 20, (g) => {
          addArenaBox(0, 1.6, -7.2, 1.6, 2.6, 0.5, accentMat, g);
          addArenaBox(0, 1.6, -4.8, 1.6, 2.6, 0.5, accentMat, g);
          addArenaBox(0, 2.9, -6, 1.6, 0.6, 3.0, goldMat, g);
        });
        makeBuildPad('dropper2', 'Mega Dropper ($160)', 160, 3, 0.2, 30, (g) => {
          addArenaBox(-5.8, 4.2, -6, 3.0, 1.4, 3.0, goldMat, g);
          addArenaBox(-3.6, 3.6, -6, 2.2, 0.8, 1.4, accentMat, g);
        });
        makeBuildPad('sign', 'Neon Skylight ($240)', 240, 6.8, 0.2, 45, (g) => {
          addArenaBox(0, 5.2, -13.6, 12, 1.1, 0.9, emeraldMat, g);
          addArenaBox(0, 5.1, -6, 18, 0.35, 16, darkBlockMat, g);
        });

        // Initial collectible bonus cash drops
        [-2.5, 0, 2.5, -5, 5].forEach((cx, i) => {
          addLegacyCollectible(cx, 1.15, i % 2 === 0 ? -9.5 : 3.2, 35, goldMat);
        });
      } else if (gLower === 'simulator') {
        addArenaBox(0, 0.35, -10, 7, 0.7, 7, darkBlockMat);
        const ringOffsets = [
          [0, -10],
          [-7, -5],
          [7, -5],
          [-9, 3],
          [9, 3],
          [-5, -17],
          [5, -17],
          [0, 8],
        ];
        ringOffsets.forEach(([ox, oz], idx) => {
          addLegacyCollectible(
            ox,
            idx === 0 ? 1.5 : 1.0,
            oz,
            25,
            idx % 2 === 0 ? accentMat : goldMat
          );
        });
      } else if (gLower === 'roleplay') {
        addArenaBox(-10, 2.2, -12, 6, 4.4, 6, darkBlockMat);
        addArenaBox(10, 2.4, -12, 6.5, 4.8, 6.5, darkBlockMat);
        const roofGeo = new THREE.ConeGeometry(4.8, 2.4, 4);
        disposableGeos.push(roofGeo);
        const roof1 = new THREE.Mesh(roofGeo, accentMat);
        roof1.position.set(-10, 5.6, -12);
        roof1.rotation.y = Math.PI / 4;
        scene.add(roof1);
        const roof2 = new THREE.Mesh(roofGeo, goldMat);
        roof2.position.set(10, 6.0, -12);
        roof2.rotation.y = Math.PI / 4;
        scene.add(roof2);
        addArenaBox(0, 0.4, -8, 4.6, 0.8, 4.6, darkBlockMat);
        const fPillarGeo = new THREE.CylinderGeometry(0.55, 0.85, 2.0, 16);
        disposableGeos.push(fPillarGeo);
        const fPillar = new THREE.Mesh(fPillarGeo, accentMat);
        fPillar.position.set(0, 1.6, -8);
        scene.add(fPillar);
        // Streetcar prop
        addArenaBox(-2.2, 0.65, 0, 2.3, 0.9, 4.2, hazardMat);
        addLegacyCollectible(0, 3.2, -8, 15, goldMat);
        addLegacyCollectible(-6, 1.1, -6, 15, accentMat);
        addLegacyCollectible(6, 1.1, -6, 15, accentMat);
      } else {
        addArenaBox(-7, 1.2, -8, 2.4, 2.4, 2.4, darkBlockMat);
        addArenaBox(7, 1.2, -8, 2.4, 2.4, 2.4, darkBlockMat);
        addArenaBox(0, 0.8, -15, 6, 1.6, 4, accentMat);

        const targetGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
        disposableGeos.push(targetGeo);
        [
          [-5, -12, 0],
          [5, -12, 1.6],
          [0, -6, 3.1],
          [-9, 2, 4.7],
        ].forEach(([bx, bz, ph]) => {
          const m = new THREE.Mesh(targetGeo, hazardMat);
          m.position.set(bx, 1.1, bz);
          m.castShadow = true;
          scene.add(m);
          movingTargets.push({ mesh: m, baseX: bx, baseZ: bz, phase: ph });
        });
      }
    }

    let activeRespawnPos: [number, number, number] = [...initialSpawnPos];

    // Build Player's Customized 3D Avatar using shared builder!
    const avatarRig: BuiltAvatarRig = buildAvatarRig(avatarRef.current, {
      maxAniso,
      castShadow: !isSoftwareGl,
    });
    const playerRoot = avatarRig.root;
    playerRoot.position.set(...initialSpawnPos);
    scene.add(playerRoot);

    // Multi-touch safe camera orbit pointer drag + two-finger pinch zoom
    let activeCamPointerId: number | null = null;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let lastPinchDist: number | null = null;

    const onCanvasDown = (e: PointerEvent) => {
      if (activeCamPointerId !== null) return;
      activeCamPointerId = e.pointerId;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };
    const onCanvasMove = (e: PointerEvent) => {
      if (activeCamPointerId !== e.pointerId) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      camOrbitRef.current.yaw -= dx * 0.007;
      camOrbitRef.current.pitch = THREE.MathUtils.clamp(
        camOrbitRef.current.pitch + dy * 0.005,
        firstPersonRef.current ? -0.65 : 0.15,
        1.15
      );
    };
    const onCanvasUp = (e: PointerEvent) => {
      if (activeCamPointerId === e.pointerId) {
        activeCamPointerId = null;
      }
    };
    const onTouchMovePinch = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (lastPinchDist !== null) {
          const delta = lastPinchDist - dist;
          camOrbitRef.current.dist = THREE.MathUtils.clamp(
            camOrbitRef.current.dist + delta * 0.03,
            5,
            20
          );
        }
        lastPinchDist = dist;
      } else {
        lastPinchDist = null;
      }
    };
    const onTouchEndPinch = () => {
      lastPinchDist = null;
    };
    const onWheel = (e: WheelEvent) => {
      camOrbitRef.current.dist = THREE.MathUtils.clamp(
        camOrbitRef.current.dist + e.deltaY * 0.006,
        5,
        20
      );
    };

    renderer.domElement.addEventListener('pointerdown', onCanvasDown);
    window.addEventListener('pointermove', onCanvasMove);
    window.addEventListener('pointerup', onCanvasUp);
    window.addEventListener('pointercancel', onCanvasUp);
    renderer.domElement.addEventListener('touchmove', onTouchMovePinch, {
      passive: true,
    });
    renderer.domElement.addEventListener('touchend', onTouchEndPinch);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let velY = 0;
    let grounded = true;
    let goalCooldown = 0;
    let targetCooldown = 0;
    let killCooldown = 0;
    let walkPhase = 0;
    let elapsed = 0;
    const moveDir = new THREE.Vector3();
    const camOffset = new THREE.Vector3();
    const lookAtPos = new THREE.Vector3();
    const localVec = new THREE.Vector3();
    const pushVec = new THREE.Vector3();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const dropGeo = new THREE.BoxGeometry(0.65, 0.35, 0.65);
    if (isTycoon) disposableGeos.push(dropGeo);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      if (goalCooldown > 0) goalCooldown -= dt;
      if (targetCooldown > 0) targetCooldown -= dt;
      if (killCooldown > 0) killCooldown -= dt;

      if (respawnRequestRef.current) {
        respawnRequestRef.current = false;
        playerRoot.position.set(...activeRespawnPos);
        velY = 0;
        grounded = true;
        setStatusLabel('Respawned');
      }

      const keys = keysRef.current;
      let inputX = menuOpenRef.current ? 0 : joyVecRef.current.x;
      let inputZ = menuOpenRef.current ? 0 : joyVecRef.current.y;
      if (!menuOpenRef.current) {
        if (keys.KeyA || keys.ArrowLeft) inputX -= 1;
        if (keys.KeyD || keys.ArrowRight) inputX += 1;
        if (keys.KeyW || keys.ArrowUp) inputZ -= 1;
        if (keys.KeyS || keys.ArrowDown) inputZ += 1;
      }

      const len = Math.hypot(inputX, inputZ);
      const speed = 8.6;
      if (len > 0.05) {
        const nx = inputX / Math.max(1, len);
        const nz = inputZ / Math.max(1, len);
        const yaw = camOrbitRef.current.yaw;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        moveDir.set(nx * cosY + nz * sinY, 0, -nx * sinY + nz * cosY);
        playerRoot.position.x = THREE.MathUtils.clamp(
          playerRoot.position.x + moveDir.x * speed * dt,
          -worldLimit,
          worldLimit
        );
        playerRoot.position.z = THREE.MathUtils.clamp(
          playerRoot.position.z + moveDir.z * speed * dt,
          -worldLimit,
          worldLimit
        );

        const targetAngle = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetAngle - playerRoot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerRoot.rotation.y += diff * Math.min(1, dt * 12);

        walkPhase += dt * 11;
      } else {
        walkPhase = 0;
      }

      // Wall push-out
      const torsoY = playerRoot.position.y + 1.15;
      const bodyRadius = 0.34;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const hx = c.scale[0] * 0.5;
        const hy = c.scale[1] * 0.5;
        const hz = c.scale[2] * 0.5;
        if (hy > 20) continue;
        localVec
          .set(
            playerRoot.position.x - c.posVec.x,
            torsoY - c.posVec.y,
            playerRoot.position.z - c.posVec.z
          )
          .applyQuaternion(c.invQuat);

        if (localVec.y > hy + 0.65 || localVec.y < -hy - 0.65) continue;

        const feetLocalY = playerRoot.position.y - c.posVec.y;
        if (c.type === 'Wedge' || c.type === 'Ramp') {
          const nz = THREE.MathUtils.clamp(localVec.z / c.scale[2], -0.5, 0.5);
          const slopeSurface = -nz * c.scale[1];
          if (feetLocalY >= slopeSurface - 0.6) continue;
        } else if (feetLocalY >= hy - 0.52) {
          continue;
        }

        if (
          Math.abs(localVec.x) < hx + bodyRadius &&
          Math.abs(localVec.z) < hz + bodyRadius
        ) {
          const penX = hx + bodyRadius - Math.abs(localVec.x);
          const penZ = hz + bodyRadius - Math.abs(localVec.z);
          if (penX < penZ) {
            pushVec.set(localVec.x >= 0 ? penX : -penX, 0, 0);
          } else {
            pushVec.set(0, 0, localVec.z >= 0 ? penZ : -penZ);
          }
          pushVec.applyQuaternion(c.quat);
          playerRoot.position.x = THREE.MathUtils.clamp(
            playerRoot.position.x + pushVec.x,
            -worldLimit,
            worldLimit
          );
          playerRoot.position.z = THREE.MathUtils.clamp(
            playerRoot.position.z + pushVec.z,
            -worldLimit,
            worldLimit
          );
        }
      }

      if (jumpRequestRef.current) {
        jumpRequestRef.current = false;
        if (grounded && !menuOpenRef.current) {
          velY = 10.8;
          grounded = false;
          playSfx('jump');
        }
      }

      velY -= 25 * dt;
      playerRoot.position.y += velY * dt;

      let floorY = -999;
      const px = playerRoot.position.x;
      const py = playerRoot.position.y;
      const pz = playerRoot.position.z;

      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        const hx = c.scale[0] * 0.5;
        const hy = c.scale[1] * 0.5;
        const hz = c.scale[2] * 0.5;

        localVec
          .set(px - c.posVec.x, py - c.posVec.y, pz - c.posVec.z)
          .applyQuaternion(c.invQuat);

        if (Math.abs(localVec.x) <= hx + 0.34 && Math.abs(localVec.z) <= hz + 0.34) {
          let localTop = hy;
          if (c.type === 'Wedge' || c.type === 'Ramp') {
            const nz = THREE.MathUtils.clamp(localVec.z / c.scale[2], -0.5, 0.5);
            localTop = -nz * c.scale[1];
          } else if (c.type === 'Sphere') {
            const rx = Math.min(1, Math.abs(localVec.x) / Math.max(0.1, hx));
            const rz = Math.min(1, Math.abs(localVec.z) / Math.max(0.1, hz));
            localTop =
              hy *
              Math.max(0.35, Math.sqrt(Math.max(0, 1 - (rx * rx + rz * rz) * 0.45)));
          }

          pushVec
            .set(localVec.x, localTop, localVec.z)
            .applyQuaternion(c.quat)
            .add(c.posVec);
          const worldTop = pushVec.y;
          if (py >= worldTop - 0.72 && velY <= 0.1) {
            if (worldTop > floorY) floorY = worldTop;
          }
        }
      }

      if (floorY > -990 && playerRoot.position.y <= floorY) {
        playerRoot.position.y = floorY;
        velY = 0;
        grounded = true;
      } else if (playerRoot.position.y < -12) {
        playerRoot.position.set(...activeRespawnPos);
        velY = 0;
        grounded = true;
        setStatusLabel('Fell out of world');
      } else if (floorY < -990 || playerRoot.position.y > floorY + 0.08) {
        grounded = false;
      }

      // KillBrick hazard detection (static + spinning Obby bars)
      if (killCooldown <= 0) {
        let hitHazard = false;
        for (let i = 0; i < killZones.length; i++) {
          const kz = killZones[i];
          localVec
            .set(
              playerRoot.position.x - kz.posVec.x,
              playerRoot.position.y + 0.35 - kz.posVec.y,
              playerRoot.position.z - kz.posVec.z
            )
            .applyQuaternion(kz.invQuat);

          if (
            Math.abs(localVec.x) <= kz.scale[0] * 0.5 + 0.25 &&
            Math.abs(localVec.y) <= kz.scale[1] * 0.5 + 0.55 &&
            Math.abs(localVec.z) <= kz.scale[2] * 0.5 + 0.25
          ) {
            hitHazard = true;
            break;
          }
        }

        if (!hitHazard) {
          for (let i = 0; i < spinners.length; i++) {
            const sp = spinners[i];
            if (Math.abs(playerRoot.position.y + 0.5 - sp.cy) < 0.75) {
              const dx = playerRoot.position.x - sp.cx;
              const dz = playerRoot.position.z - sp.cz;
              const ang = -sp.mesh.rotation.y;
              const lx = dx * Math.cos(ang) - dz * Math.sin(ang);
              const lz = dx * Math.sin(ang) + dz * Math.cos(ang);
              if (Math.abs(lx) < sp.halfLen + 0.2 && Math.abs(lz) < 0.42) {
                hitHazard = true;
                break;
              }
            }
          }
        }

        if (hitHazard) {
          killCooldown = 0.75;
          playerRoot.position.set(...activeRespawnPos);
          velY = 0;
          grounded = true;
          playSfx('kill');
          setStatusLabel('Hit KillBrick! Respawned');
        }
      }

      // Checkpoints
      for (let i = 0; i < checkpoints.length; i++) {
        const cp = checkpoints[i];
        localVec
          .set(
            playerRoot.position.x - cp.posVec.x,
            playerRoot.position.y + 0.6 - cp.posVec.y,
            playerRoot.position.z - cp.posVec.z
          )
          .applyQuaternion(cp.invQuat);

        if (
          Math.abs(localVec.x) <= cp.scale[0] * 0.5 + 0.45 &&
          Math.abs(localVec.y) <= cp.scale[1] * 0.5 + 1.0 &&
          Math.abs(localVec.z) <= cp.scale[2] * 0.5 + 0.45
        ) {
          activeRespawnPos = [...cp.respawnPoint];
          if (!cp.activated) {
            cp.activated = true;
            cp.flagMat?.color.setHex(0x00b06f);
            cp.flagMat?.emissive.setHex(0x00b06f);
            cp.orbMat?.color.setHex(0x34d399);
            cp.orbMat?.emissive.setHex(0x00b06f);
            activeCheckpointId = cp.id;
            playSfx('checkpoint');
            localScore += 50;
            setScore(localScore);
            setStatusLabel('Checkpoint Reached! +50');
          } else if (activeCheckpointId !== cp.id) {
            activeCheckpointId = cp.id;
            setStatusLabel('Checkpoint Set');
          }
        }
      }

      // Tycoon Conveyor Drops & Step-On Build Buttons
      if (isTycoon) {
        tycoonDropTimer += dt;
        if (tycoonDropTimer >= 1.35) {
          tycoonDropTimer = 0;
          const dropMesh = new THREE.Mesh(dropGeo, goldMat);
          dropMesh.position.set(-4.6, 0.85, -6);
          dropMesh.castShadow = true;
          scene.add(dropMesh);
          tycoonDrops.push({ mesh: dropMesh, x: -4.6 });
        }

        for (let i = tycoonDrops.length - 1; i >= 0; i--) {
          const d = tycoonDrops[i];
          d.x += dt * 3.4;
          d.mesh.position.x = d.x;
          d.mesh.rotation.y += dt * 1.5;
          if (d.x >= 5.2) {
            scene.remove(d.mesh);
            tycoonDrops.splice(i, 1);
            localScore += tycoonCashPerDrop;
            setScore(localScore);
          }
        }

        for (let i = 0; i < tycoonButtons.length; i++) {
          const btn = tycoonButtons[i];
          if (btn.purchased) continue;
          const dist = Math.hypot(
            playerRoot.position.x - btn.x,
            playerRoot.position.z - btn.z
          );
          if (dist < 1.35 && playerRoot.position.y < 1.4) {
            if (localScore >= btn.cost) {
              btn.purchased = true;
              btn.padMesh.visible = false;
              btn.rewardGroup.visible = true;
              localScore -= btn.cost;
              tycoonCashPerDrop += btn.incomeBoost;
              setScore(localScore);
              playSfx('buy');
              setStatusLabel(`Built ${btn.label.split(' (')[0]}!`);
            } else {
              setStatusLabel(
                `Need ${btn.cost} Cash for ${btn.label.split(' (')[0]}`
              );
            }
          }
        }
      }

      // Animate player avatar limbs
      const swing = len > 0.05 && grounded ? Math.sin(walkPhase) * 0.78 : 0;
      avatarRig.leftArm.rotation.x = THREE.MathUtils.damp(
        avatarRig.leftArm.rotation.x,
        swing,
        12,
        dt
      );
      avatarRig.rightArm.rotation.x = THREE.MathUtils.damp(
        avatarRig.rightArm.rotation.x,
        -swing,
        12,
        dt
      );
      avatarRig.leftLeg.rotation.x = THREE.MathUtils.damp(
        avatarRig.leftLeg.rotation.x,
        -swing,
        12,
        dt
      );
      avatarRig.rightLeg.rotation.x = THREE.MathUtils.damp(
        avatarRig.rightLeg.rotation.x,
        swing,
        12,
        dt
      );

      spinners.forEach((sp) => {
        sp.mesh.rotation.y += dt * sp.speed;
      });

      if (goalBeacon) {
        goalBeacon.rotation.y += dt * 1.6;
        const distGoal = Math.hypot(
          playerRoot.position.x - goalBeacon.position.x,
          playerRoot.position.z - goalBeacon.position.z
        );
        if (
          distGoal < 1.5 &&
          Math.abs(playerRoot.position.y - 5.1) < 1.3 &&
          goalCooldown <= 0
        ) {
          goalCooldown = 2.5;
          playSfx('checkpoint');
          localScore += 100;
          setScore(localScore);
          setStatusLabel('Obby Completed! +100');
        }
      }

      collectibles.forEach((c) => {
        if (c.respawnAt > 0) {
          if (elapsed >= c.respawnAt) {
            c.respawnAt = 0;
            c.mesh.visible = true;
          }
          return;
        }
        c.mesh.rotation.y += dt * 2.4;
        c.mesh.position.y = c.y + Math.sin(elapsed * 3 + c.x) * 0.14;
        const d = Math.hypot(
          playerRoot.position.x - c.x,
          playerRoot.position.z - c.z
        );
        if (d < c.radius && Math.abs(playerRoot.position.y + 1.1 - c.y) < 1.65) {
          c.mesh.visible = false;
          c.respawnAt = elapsed + 8;
          playSfx('coin');
          localScore += c.points;
          setScore(localScore);
          setStatusLabel(`+${c.points} Collected!`);
        }
      });

      movingTargets.forEach((t) => {
        t.mesh.position.x = t.baseX + Math.sin(elapsed * 2 + t.phase) * 3.5;
        t.mesh.rotation.y += dt * 2.8;
        const d = Math.hypot(
          playerRoot.position.x - t.mesh.position.x,
          playerRoot.position.z - t.mesh.position.z
        );
        if (
          d < 1.3 &&
          Math.abs(playerRoot.position.y - 0.1) < 1.5 &&
          targetCooldown <= 0
        ) {
          targetCooldown = 0.85;
          playSfx('coin');
          localScore += 50;
          setScore(localScore);
          setStatusLabel('Target Tagged! +50');
        }
      });

      // Camera: 1st-Person vs 3rd-Person Orbit
      const { yaw, pitch, dist } = camOrbitRef.current;
      if (firstPersonRef.current) {
        playerRoot.visible = false;
        const eyeX = playerRoot.position.x;
        const eyeY = playerRoot.position.y + 2.25;
        const eyeZ = playerRoot.position.z;
        camera.position.set(eyeX, eyeY, eyeZ);
        camera.lookAt(
          eyeX - Math.sin(yaw) * Math.cos(pitch) * 6,
          eyeY - Math.sin(pitch) * 6,
          eyeZ - Math.cos(yaw) * Math.cos(pitch) * 6
        );
      } else {
        playerRoot.visible = true;
        camOffset.set(
          Math.sin(yaw) * Math.cos(pitch) * dist,
          Math.sin(pitch) * dist + 1.7,
          Math.cos(yaw) * Math.cos(pitch) * dist
        );
        camera.position.lerp(
          lookAtPos.copy(playerRoot.position).add(camOffset),
          Math.min(1, dt * 10)
        );
        camera.lookAt(
          playerRoot.position.x,
          playerRoot.position.y + 1.6,
          playerRoot.position.z
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onCanvasDown);
      window.removeEventListener('pointermove', onCanvasMove);
      window.removeEventListener('pointerup', onCanvasUp);
      window.removeEventListener('pointercancel', onCanvasUp);
      renderer.domElement.removeEventListener('touchmove', onTouchMovePinch);
      renderer.domElement.removeEventListener('touchend', onTouchEndPinch);
      renderer.domElement.removeEventListener('wheel', onWheel);
      disposeAvatarRig(avatarRig);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [experience.id, experience.accentColor, experience.genre, experience.sceneData]);

  // Mobile Virtual Joystick handlers
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoyFromClient(e.clientX, e.clientY);
  };

  const updateJoyFromClient = (cx: number, cy: number) => {
    const maxRadius = 42;
    const dx = cx - joyOriginRef.current.x;
    const dy = cy - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;
    setJoyKnob({ x: kx, y: ky });
    joyVecRef.current = { x: kx / maxRadius, y: ky / maxRadius };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoyFromClient(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    joyVecRef.current = { x: 0, y: 0 };
  };

  const leaderboardRows = useMemo(
    () => [{ name: `@${username}`, score, isSelf: true }],
    [username, score]
  );

  return (
    <div className="relative w-full h-full min-h-[420px] sm:h-[540px] sm:rounded-xl overflow-hidden bg-[#13161c] sm:border sm:border-white/[0.1] select-none">
      {/* 3D Canvas Container */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Top HUD Bar: Roblox-style Top-Left Menu + Title & Top-Right Leaderboard + Camera Toggle */}
      <div className="absolute top-3 pt-safe left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((m) => !m)}
            aria-label="Open Robloxx Menu"
            className="w-9 h-9 rounded-lg bg-[#191b1d]/95 hover:bg-[#232527] border border-white/[0.15] text-white flex items-center justify-center cursor-pointer shadow-lg shrink-0"
          >
            <RobloxLogoMark className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setFirstPerson((f) => !f)}
            title="Toggle 1st / 3rd Person Camera (V)"
            className={`h-9 px-2.5 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-lg ${
              firstPerson
                ? 'bg-[#2563eb] border-sky-400/50 text-white'
                : 'bg-[#191b1d]/95 hover:bg-[#232527] border-white/[0.12] text-[#bdbebf] hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {firstPerson ? '1st Person' : '3rd Person'}
            </span>
          </button>

          <div className="hidden md:flex bg-[#191b1d]/95 border border-white/[0.1] rounded-lg px-3 h-9 items-center gap-2 shadow-lg">
            <span className="text-[12px] font-bold text-white truncate max-w-[160px]">
              {experience.title}
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#00b06f]/20 text-[#00b06f]">
              {experience.genre}
            </span>
          </div>
        </div>

        {/* Top-Right Compact Leaderboard & Score */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="bg-[#191b1d]/95 border border-white/[0.1] rounded-lg px-2.5 h-9 flex items-center gap-1.5 text-[12px] font-bold text-amber-300 font-mono-tabular shadow-lg">
              <Trophy className="w-3.5 h-3.5" />
              <span>{score}</span>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="h-9 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-[12px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave</span>
            </button>
          </div>

          {/* Roblox-style Leaderboard Card */}
          <div className="hidden sm:block w-48 bg-[#191b1d]/92 border border-white/[0.1] rounded-lg overflow-hidden shadow-xl">
            <div className="px-2.5 py-1.5 bg-white/[0.04] border-b border-white/[0.08] flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8a8d93]">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>Players</span>
              </span>
              <span>Score</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {leaderboardRows.map((row) => (
                <div
                  key={row.name}
                  className={`px-2.5 py-1.5 flex items-center justify-between text-[11px] ${
                    row.isSelf ? 'text-[#00b06f] font-bold' : 'text-[#bdbebf]'
                  }`}
                >
                  <span className="truncate max-w-[115px]">{row.name}</span>
                  <span className="font-mono-tabular">{row.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Roblox-style Top-Left In-Game Pause Menu Overlay */}
      {menuOpen && (
        <div
          className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-[320px] bg-[#191b1d] border border-white/[0.12] rounded-2xl p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Menu className="w-4 h-4 text-[#00b06f]" />
                <span className="text-[15px] font-bold text-white">
                  Game Menu
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#8a8d93] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="w-full h-10 rounded-xl bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Resume Game</span>
            </button>

            <button
              type="button"
              onClick={() => {
                respawnRequestRef.current = true;
                setMenuOpen(false);
              }}
              className="w-full h-10 rounded-xl bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.08] text-[13px] font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Character</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFirstPerson((f) => !f);
                setMenuOpen(false);
              }}
              className="w-full h-10 rounded-xl bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.08] text-[13px] font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>
                Switch to {firstPerson ? '3rd Person' : '1st Person'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="w-full h-10 rounded-xl bg-red-600/90 hover:bg-red-500 text-[13px] font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Leave Experience</span>
            </button>
          </div>
        </div>
      )}

      {/* Desktop Controls Hint */}
      <div className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none bg-[#191b1d]/95 border border-white/[0.1] rounded-lg px-3 py-1.5 text-[11px] text-[#bdbebf] items-center gap-3 shadow-lg whitespace-nowrap">
        <span>@{username}</span>
        <span>·</span>
        <span>WASD Move · Space Jump · V Camera · Drag Orbit</span>
        <span>·</span>
        <span className="text-[#00b06f] font-semibold">{statusLabel}</span>
      </div>

      {/* Mobile Status Hint Pill */}
      <div className="sm:hidden absolute top-14 left-3 pointer-events-none bg-[#191b1d]/90 border border-white/[0.08] rounded-md px-2.5 py-1 text-[11px] text-[#bdbebf] flex items-center gap-2">
        <span className="text-[#00b06f] font-semibold">{statusLabel}</span>
        <span>·</span>
        <span>Drag screen to orbit</span>
      </div>

      {/* Mobile Touch Virtual Joystick (Left) + Jump Button (Right) */}
      <div className="sm:hidden absolute bottom-5 pb-safe left-4 right-4 flex items-end justify-between pointer-events-none">
        <div
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className="pointer-events-auto w-28 h-28 rounded-full bg-[#191b1d]/85 border-2 border-white/25 flex items-center justify-center touch-none shadow-xl"
          aria-label="Movement joystick"
        >
          <div
            className="w-12 h-12 rounded-full bg-white/90 shadow-md"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            jumpRequestRef.current = true;
          }}
          className="pointer-events-auto w-20 h-20 rounded-full bg-[#00b06f] active:scale-95 text-white font-bold text-[13px] flex flex-col items-center justify-center shadow-xl border-2 border-white/25 cursor-pointer touch-none"
          aria-label="Jump"
        >
          <ArrowUp className="w-6 h-6" />
          <span>JUMP</span>
        </button>
      </div>
    </div>
  );
};
