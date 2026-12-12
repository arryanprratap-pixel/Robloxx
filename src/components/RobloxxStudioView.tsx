import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Anchor,
  ArrowLeft,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Coins,
  Copy,
  Cylinder,
  Eye,
  EyeOff,
  Flag,
  Focus,
  Layers,
  Magnet,
  Maximize2,
  Move,
  Play,
  RotateCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Triangle,
  Undo2,
  UploadCloud,
} from 'lucide-react';
import {
  AvatarConfig,
  DiscoverCategory,
  Experience,
  ExperienceGenre,
  StudioMaterialType,
  StudioPart,
  StudioPartType,
} from '../types/roblox';
import {
  PART_CATALOG,
  STUDIO_COLORS,
  STUDIO_MATERIALS,
  buildStudioPartObject,
  createPartFromPreset,
  createStarterSceneParts,
  parseSceneData,
  serializeSceneData,
} from '../utils/studioScene';
import { PublishSettingsModal, PublishSettingsModalData } from './Modals';
import { ExperiencePlayViewport } from './ExperiencePlayViewport';

export interface StudioPublishPayload extends PublishSettingsModalData {
  editingId?: string;
  sceneData: string;
}

interface RobloxxStudioViewProps {
  open: boolean;
  editingExperience?: Experience | null;
  defaultCreator: string;
  avatarConfig: AvatarConfig;
  onClose: () => void;
  onPublish: (payload: StudioPublishPayload) => void;
}

type GizmoMode = 'translate' | 'scale' | 'rotate';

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

const PART_ICONS: Record<StudioPartType, React.ReactNode> = {
  Block: <Box className="w-4 h-4" />,
  Sphere: <Circle className="w-4 h-4" />,
  Wedge: <Triangle className="w-4 h-4" />,
  Ramp: <Layers className="w-4 h-4" />,
  Cylinder: <Cylinder className="w-4 h-4" />,
  SpawnLocation: <Sparkles className="w-4 h-4 text-sky-400" />,
  KillBrick: <ShieldAlert className="w-4 h-4 text-red-400" />,
  Checkpoint: <Flag className="w-4 h-4 text-amber-400" />,
  Coin: <Coins className="w-4 h-4 text-yellow-400" />,
};

export const RobloxxStudioView: React.FC<RobloxxStudioViewProps> = ({
  open,
  editingExperience,
  defaultCreator,
  avatarConfig,
  onClose,
  onPublish,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const [parts, setParts] = useState<StudioPart[]>(() =>
    createStarterSceneParts()
  );
  const [historyStack, setHistoryStack] = useState<StudioPart[][]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [paletteCollapsed, setPaletteCollapsed] = useState(false);

  const [capturedThumbnailUrl, setCapturedThumbnailUrl] = useState('');
  const [captureFlash, setCaptureFlash] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [isTestingPlay, setIsTestingPlay] = useState(false);

  const partsRef = useRef(parts);
  partsRef.current = parts;
  const selectedPartIdRef = useRef(selectedPartId);
  selectedPartIdRef.current = selectedPartId;
  const gizmoModeRef = useRef(gizmoMode);
  gizmoModeRef.current = gizmoMode;
  const snapEnabledRef = useRef(snapEnabled);
  snapEnabledRef.current = snapEnabled;

  const studioHandleRef = useRef<{
    requestRender: () => void;
    capture16x9: () => string | null;
    focusOnPart: (partId: string) => void;
    getTargetPoint: () => [number, number, number];
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const parsed = editingExperience
      ? parseSceneData(editingExperience.sceneData)
      : null;
    const initial =
      parsed && parsed.length > 0 ? parsed : createStarterSceneParts();
    setParts(initial);
    setHistoryStack([]);
    setSelectedPartId(initial[0]?.id ?? null);
    setCapturedThumbnailUrl(editingExperience?.thumbnailUrl || '');
    setPublishModalOpen(false);
    setIsTestingPlay(false);
    setGizmoMode('translate');
  }, [open, editingExperience]);

  const commitPartsUpdate = useCallback(
    (updater: (prev: StudioPart[]) => StudioPart[], recordUndo = true) => {
      setParts((prev) => {
        if (recordUndo) {
          setHistoryStack((h) => [...h.slice(-24), prev]);
        }
        return updater(prev);
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryStack((prevHist) => {
      if (prevHist.length === 0) return prevHist;
      const previous = prevHist[prevHist.length - 1];
      setParts(previous);
      setSelectedPartId((curr) =>
        curr && previous.some((p) => p.id === curr)
          ? curr
          : previous[0]?.id ?? null
      );
      return prevHist.slice(0, -1);
    });
  }, []);

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) || null,
    [parts, selectedPartId]
  );

  const handleSpawnPart = useCallback(
    (type: StudioPartType) => {
      const target = studioHandleRef.current?.getTargetPoint() || [0, 0, 0];
      const jitter = (partsRef.current.length % 4) * 0.4;
      const newPart = createPartFromPreset(
        type,
        [target[0] + jitter, 0, target[2] + jitter],
        partsRef.current.length + 1
      );
      commitPartsUpdate((prev) => [...prev, newPart]);
      setSelectedPartId(newPart.id);
      setInspectorOpen(true);
    },
    [commitPartsUpdate]
  );

  const handleDuplicateSelected = useCallback(() => {
    const currId = selectedPartIdRef.current;
    if (!currId) return;
    const src = partsRef.current.find((p) => p.id === currId);
    if (!src) return;
    const clone: StudioPart = {
      ...src,
      id: `part-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${src.name.slice(0, 32)} Copy`,
      position: [
        Number((src.position[0] + 2).toFixed(2)),
        src.position[1],
        Number((src.position[2] + 2).toFixed(2)),
      ],
      scale: [...src.scale],
      rotation: [...src.rotation],
    };
    commitPartsUpdate((prev) => [...prev, clone]);
    setSelectedPartId(clone.id);
  }, [commitPartsUpdate]);

  const handleDeleteSelected = useCallback(() => {
    const currId = selectedPartIdRef.current;
    if (!currId) return;
    commitPartsUpdate((prev) => prev.filter((p) => p.id !== currId));
    setSelectedPartId(null);
  }, [commitPartsUpdate]);

  const updateSelectedPart = useCallback(
    (patch: Partial<StudioPart>, recordUndo = false) => {
      const currId = selectedPartIdRef.current;
      if (!currId) return;
      commitPartsUpdate(
        (prev) =>
          prev.map((p) => (p.id === currId ? { ...p, ...patch } : p)),
        recordUndo
      );
    },
    [commitPartsUpdate]
  );

  const handleCaptureThumbnail = useCallback((): string | null => {
    const url = studioHandleRef.current?.capture16x9() || null;
    if (url) {
      setCapturedThumbnailUrl(url);
      setCaptureFlash(true);
      window.setTimeout(() => setCaptureFlash(false), 1800);
    }
    return url;
  }, []);

  useEffect(() => {
    if (!open || publishModalOpen || isTestingPlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      switch (e.key.toLowerCase()) {
        case 'w':
          setGizmoMode('translate');
          break;
        case 'e':
          setGizmoMode('scale');
          break;
        case 'r':
          setGizmoMode('rotate');
          break;
        case 'f':
          if (selectedPartIdRef.current) {
            studioHandleRef.current?.focusOnPart(selectedPartIdRef.current);
          }
          break;
        case 'delete':
        case 'backspace':
          handleDeleteSelected();
          break;
        case 'escape':
          setSelectedPartId(null);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    open,
    publishModalOpen,
    isTestingPlay,
    handleUndo,
    handleDuplicateSelected,
    handleDeleteSelected,
  ]);

  useEffect(() => {
    if (!open || isTestingPlay) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161a22);
    scene.fog = new THREE.FogExp2(0x161a22, 0.0085);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 240);
    camera.position.set(16, 13, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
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

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e2024, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    keyLight.position.set(22, 34, 24);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 110;
    const sd = 38;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const baseGeo = new THREE.BoxGeometry(72, 1, 72);
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = 256;
    baseCanvas.height = 256;
    const bctx = baseCanvas.getContext('2d')!;
    bctx.fillStyle = '#252932';
    bctx.fillRect(0, 0, 256, 256);
    bctx.strokeStyle = 'rgba(255,255,255,0.07)';
    bctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i, 256);
      bctx.moveTo(0, i);
      bctx.lineTo(256, i);
      bctx.stroke();
    }
    const baseTex = new THREE.CanvasTexture(baseCanvas);
    baseTex.colorSpace = THREE.SRGBColorSpace;
    baseTex.wrapS = THREE.RepeatWrapping;
    baseTex.wrapT = THREE.RepeatWrapping;
    baseTex.repeat.set(18, 18);
    baseTex.anisotropy = maxAniso;

    const baseMat = new THREE.MeshStandardMaterial({
      map: baseTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const baseplate = new THREE.Mesh(baseGeo, baseMat);
    baseplate.position.set(0, -0.5, 0);
    baseplate.receiveShadow = true;
    scene.add(baseplate);

    const gridHelper = new THREE.GridHelper(72, 72, 0x3b82f6, 0x334155);
    gridHelper.position.y = 0.01;
    (gridHelper.material as THREE.Material).opacity = 0.28;
    (gridHelper.material as THREE.Material).transparent = true;
    scene.add(gridHelper);

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.08;
    orbitControls.maxPolarAngle = Math.PI * 0.49;
    orbitControls.minDistance = 4;
    orbitControls.maxDistance = 85;
    orbitControls.target.set(0, 1.5, -2);
    orbitControls.update();

    const transformControls = new TransformControls(camera, renderer.domElement);
    const tcHelper = transformControls.getHelper();
    transformControls.setSize(1.05);
    scene.add(tcHelper);

    const partsRoot = new THREE.Group();
    scene.add(partsRoot);

    const selectionHelper = new THREE.BoxHelper(new THREE.Object3D(), 0x00b06f);
    selectionHelper.visible = false;
    scene.add(selectionHelper);

    let buckets: {
      geos: THREE.BufferGeometry[];
      mats: THREE.Material[];
    } = { geos: [], mats: [] };

    const objectById = new Map<string, THREE.Object3D>();
    let lastPartsSignature = '';
    let isDraggingGizmo = false;
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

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

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        orbitControls.update();
        if (selectionHelper.visible) {
          selectionHelper.update();
        }
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const rebuildPartsScene = () => {
      transformControls.detach();
      selectionHelper.visible = false;
      while (partsRoot.children.length > 0) {
        partsRoot.remove(partsRoot.children[0]);
      }
      buckets.geos.forEach((g) => g.dispose());
      buckets.mats.forEach((m) => m.dispose());
      buckets = { geos: [], mats: [] };
      objectById.clear();

      const currParts = partsRef.current;
      currParts.forEach((part) => {
        const built = buildStudioPartObject(
          part,
          buckets,
          maxAniso,
          !isSoftwareGl
        );
        partsRoot.add(built.root);
        objectById.set(part.id, built.root);
      });

      const selId = selectedPartIdRef.current;
      if (selId && objectById.has(selId)) {
        const obj = objectById.get(selId)!;
        transformControls.attach(obj);
        selectionHelper.setFromObject(obj);
        selectionHelper.visible = true;
      }
      requestRender();
    };

    const syncControlsState = () => {
      transformControls.setMode(gizmoModeRef.current);
      if (snapEnabledRef.current) {
        transformControls.setTranslationSnap(0.5);
        transformControls.setScaleSnap(0.25);
        transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
      } else {
        transformControls.setTranslationSnap(null);
        transformControls.setScaleSnap(null);
        transformControls.setRotationSnap(null);
      }

      const selId = selectedPartIdRef.current;
      if (selId && objectById.has(selId)) {
        const obj = objectById.get(selId)!;
        if (transformControls.object !== obj) {
          transformControls.attach(obj);
        }
        selectionHelper.setFromObject(obj);
        selectionHelper.visible = true;
      } else {
        transformControls.detach();
        selectionHelper.visible = false;
      }
      requestRender();
    };

    const syncFromReact = () => {
      if (isDraggingGizmo) return;
      const sig = JSON.stringify(partsRef.current);
      if (sig !== lastPartsSignature) {
        lastPartsSignature = sig;
        rebuildPartsScene();
      }
      syncControlsState();
    };

    transformControls.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean((event as unknown as { value?: boolean }).value);
      isDraggingGizmo = dragging;
      orbitControls.enabled = !dragging;
      if (!dragging) {
        const obj = transformControls.object;
        const partId = obj?.userData?.partId as string | undefined;
        if (obj && partId) {
          const nextPos: [number, number, number] = [
            Number(obj.position.x.toFixed(2)),
            Number(Math.max(0.1, obj.position.y).toFixed(2)),
            Number(obj.position.z.toFixed(2)),
          ];
          const nextScale: [number, number, number] = [
            Number(Math.max(0.2, Math.min(60, obj.scale.x)).toFixed(2)),
            Number(Math.max(0.2, Math.min(60, obj.scale.y)).toFixed(2)),
            Number(Math.max(0.2, Math.min(60, obj.scale.z)).toFixed(2)),
          ];
          const nextRot: [number, number, number] = [
            Number(obj.rotation.x.toFixed(3)),
            Number(obj.rotation.y.toFixed(3)),
            Number(obj.rotation.z.toFixed(3)),
          ];
          obj.position.set(...nextPos);
          obj.scale.set(...nextScale);
          commitPartsUpdate((prev) =>
            prev.map((p) =>
              p.id === partId
                ? {
                    ...p,
                    position: nextPos,
                    scale: nextScale,
                    rotation: nextRot,
                  }
                : p
            )
          );
        }
      }
      requestRender();
    });

    transformControls.addEventListener('change', () => {
      if (selectionHelper.visible) selectionHelper.update();
      requestRender();
    });

    orbitControls.addEventListener('change', () => {
      requestRender();
    });

    const raycaster = new THREE.Raycaster();
    const ptrNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingGizmo) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (transformControls.axis !== null) return;

      const rect = renderer.domElement.getBoundingClientRect();
      ptrNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptrNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptrNdc, camera);
      const hits = raycaster.intersectObjects(partsRoot.children, true);

      if (hits.length > 0) {
        let curr: THREE.Object3D | null = hits[0].object;
        let foundId: string | null = null;
        while (curr) {
          if (typeof curr.userData?.partId === 'string') {
            foundId = curr.userData.partId;
            break;
          }
          curr = curr.parent;
        }
        if (foundId) {
          setSelectedPartId(foundId);
          setInspectorOpen(true);
          return;
        }
      }
      setSelectedPartId(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    studioHandleRef.current = {
      requestRender,
      capture16x9: () => {
        const prevHelperVis = tcHelper.visible;
        const prevSelVis = selectionHelper.visible;
        const prevGridVis = gridHelper.visible;
        tcHelper.visible = false;
        selectionHelper.visible = false;
        gridHelper.visible = false;
        renderer.render(scene, camera);

        const srcCanvas = renderer.domElement;
        const targetW = 320;
        const targetH = 180;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = targetW;
        outCanvas.height = targetH;
        const ctx = outCanvas.getContext('2d');
        let result: string | null = null;
        if (ctx) {
          const srcRatio = srcCanvas.width / Math.max(1, srcCanvas.height);
          const dstRatio = targetW / targetH;
          let sx = 0;
          let sy = 0;
          let sw = srcCanvas.width;
          let sh = srcCanvas.height;
          if (srcRatio > dstRatio) {
            sw = srcCanvas.height * dstRatio;
            sx = (srcCanvas.width - sw) / 2;
          } else {
            sh = srcCanvas.width / dstRatio;
            sy = (srcCanvas.height - sh) / 2;
          }
          ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, targetW, targetH);
          result = outCanvas.toDataURL('image/jpeg', 0.72);
        }

        tcHelper.visible = prevHelperVis;
        selectionHelper.visible = prevSelVis;
        gridHelper.visible = prevGridVis;
        requestRender();
        return result;
      },
      focusOnPart: (partId: string) => {
        const obj = objectById.get(partId);
        if (!obj) return;
        orbitControls.target.copy(obj.position);
        orbitControls.update();
        requestRender();
      },
      getTargetPoint: () => [
        Number(orbitControls.target.x.toFixed(1)),
        0,
        Number(orbitControls.target.z.toFixed(1)),
      ],
    };

    (studioHandleRef.current as unknown as { _sync?: () => void })._sync =
      syncFromReact;

    lastPartsSignature = JSON.stringify(partsRef.current);
    rebuildPartsScene();
    syncControlsState();

    return () => {
      disposed = true;
      studioHandleRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      transformControls.detach();
      transformControls.dispose();
      tcHelper.dispose();
      orbitControls.dispose();
      selectionHelper.dispose();
      buckets.geos.forEach((g) => g.dispose());
      buckets.mats.forEach((m) => m.dispose());
      baseGeo.dispose();
      baseMat.dispose();
      baseTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [open, isTestingPlay, commitPartsUpdate]);

  useEffect(() => {
    const handle = studioHandleRef.current as
      | (typeof studioHandleRef.current & { _sync?: () => void })
      | null;
    handle?._sync?.();
  }, [parts, selectedPartId, gizmoMode, snapEnabled]);

  if (!open) return null;

  const previewExperienceForPlay: Experience = {
    id: editingExperience?.id || 'studio-playtest',
    ownerId: editingExperience?.ownerId,
    title: editingExperience?.title || 'Studio Playtest',
    description: editingExperience?.description || '',
    creator: defaultCreator,
    genre: editingExperience?.genre || 'Obby',
    category: editingExperience?.category || 'Up-and-Coming',
    maxPlayers: editingExperience?.maxPlayers || 20,
    thumbnailUrl: capturedThumbnailUrl || editingExperience?.thumbnailUrl || '',
    accentColor: editingExperience?.accentColor || '#00b06f',
    externalUrl: editingExperience?.externalUrl || '',
    sceneData: serializeSceneData(parts),
    isPublic: editingExperience?.isPublic ?? true,
    likes: 0,
    dislikes: 0,
    favorites: 0,
    visits: 1,
    activePlayers: 1,
    isFavorited: false,
    userVote: null,
    createdAt: 'Today',
    updatedAt: 'Today',
  };

  const adjustAxis = (
    prop: 'position' | 'scale' | 'rotation',
    axisIdx: 0 | 1 | 2,
    delta: number
  ) => {
    if (!selectedPart) return;
    const nextTuple: [number, number, number] = [...selectedPart[prop]];
    if (prop === 'rotation') {
      nextTuple[axisIdx] = Number(
        (nextTuple[axisIdx] + THREE.MathUtils.degToRad(delta)).toFixed(3)
      );
    } else if (prop === 'scale') {
      nextTuple[axisIdx] = Number(
        Math.max(0.2, Math.min(60, nextTuple[axisIdx] + delta)).toFixed(2)
      );
    } else {
      nextTuple[axisIdx] = Number(
        (
          axisIdx === 1
            ? Math.max(0.1, nextTuple[axisIdx] + delta)
            : nextTuple[axisIdx] + delta
        ).toFixed(2)
      );
    }
    updateSelectedPart({ [prop]: nextTuple }, true);
  };

  const initialPublishData: Partial<PublishSettingsModalData> | null =
    editingExperience
      ? {
          title: editingExperience.title,
          description: editingExperience.description,
          genre: editingExperience.genre as ExperienceGenre,
          category: editingExperience.category as DiscoverCategory,
          maxPlayers: editingExperience.maxPlayers,
          thumbnailUrl: editingExperience.thumbnailUrl,
          accentColor: editingExperience.accentColor,
          externalUrl: editingExperience.externalUrl,
          isPublic: editingExperience.isPublic,
        }
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#111214] text-white flex flex-col overflow-hidden select-none">
      {/* Top Studio Ribbon Toolbar */}
      <header className="pt-safe bg-[#191b1d] border-b border-white/[0.08] px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.08] text-[12px] font-semibold text-[#bdbebf] hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Exit</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-extrabold tracking-tight text-white truncate">
                Robloxx Studio
              </span>
              <span className="hidden md:inline px-1.5 py-0.5 rounded bg-[#00b06f]/15 text-[#00b06f] text-[10px] font-bold">
                3D Builder
              </span>
            </div>
            <p className="text-[11px] text-[#8a8d93] truncate font-mono-tabular">
              {editingExperience ? editingExperience.title : 'New 3D World'} ·{' '}
              {parts.length} parts
            </p>
          </div>
        </div>

        {/* Center Transform Tools */}
        <div className="hidden lg:flex items-center gap-1 bg-[#111214] p-1 rounded-lg border border-white/[0.08]">
          {(
            [
              ['translate', 'Move (W)', <Move className="w-3.5 h-3.5" key="m" />],
              ['scale', 'Scale (E)', <Maximize2 className="w-3.5 h-3.5" key="s" />],
              ['rotate', 'Rotate (R)', <RotateCw className="w-3.5 h-3.5" key="r" />],
            ] as [GizmoMode, string, React.ReactNode][]
          ).map(([mode, label, icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setGizmoMode(mode)}
              className={`h-8 px-2.5 rounded-md text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                gizmoMode === mode
                  ? 'bg-[#2563eb] text-white'
                  : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}

          <div className="w-px h-5 bg-white/[0.1] mx-0.5" />

          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            title="Toggle 0.5 stud grid snap"
            className={`h-8 px-2.5 rounded-md text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              snapEnabled
                ? 'bg-[#232527] text-[#00b06f]'
                : 'text-[#8a8d93] hover:text-white'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="h-8 px-2 rounded-md text-[#bdbebf] hover:text-white hover:bg-white/[0.06] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDuplicateSelected}
            disabled={!selectedPart}
            title="Duplicate (Ctrl+D)"
            className="h-8 px-2 rounded-md text-[#bdbebf] hover:text-white hover:bg-white/[0.06] disabled:opacity-35 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDeleteSelected}
            disabled={!selectedPart}
            title="Delete (Del)"
            className="h-8 px-2 rounded-md text-[#bdbebf] hover:text-red-400 hover:bg-red-500/10 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Right Actions: PLAY TEST, Capture 16:9, Publish to Robloxx */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsTestingPlay(true)}
            title="Play Test your 3D world"
            className="h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#00b06f]/15 hover:bg-[#00b06f]/25 border border-[#00b06f]/50 text-[12px] font-bold text-[#00b06f] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-[#00b06f]" />
            <span>PLAY TEST</span>
          </button>

          <button
            type="button"
            onClick={handleCaptureThumbnail}
            title="Capture 16:9 Thumbnail"
            className={`h-9 px-2.5 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              captureFlash
                ? 'bg-[#00b06f]/20 border-[#00b06f] text-[#00b06f]'
                : 'bg-[#232527] hover:bg-[#2c2e31] border-white/[0.1] text-white'
            }`}
          >
            {captureFlash ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline">
              {captureFlash ? 'Captured!' : 'Snap Cover'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPublishModalOpen(true)}
            className="h-9 px-3 sm:px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[12px] sm:text-[13px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <UploadCloud className="w-4 h-4" />
            <span className="hidden sm:inline">
              {editingExperience ? 'Save / Publish' : 'Publish Experience'}
            </span>
            <span className="sm:hidden">Publish</span>
          </button>
        </div>
      </header>

      {/* Secondary Mobile/Tablet Gizmo Bar */}
      {!isTestingPlay && (
        <div className="lg:hidden bg-[#15171b] border-b border-white/[0.08] px-2.5 py-1.5 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                ['translate', 'Move', <Move className="w-3.5 h-3.5" key="m" />],
                ['scale', 'Scale', <Maximize2 className="w-3.5 h-3.5" key="s" />],
                ['rotate', 'Rotate', <RotateCw className="w-3.5 h-3.5" key="r" />],
              ] as [GizmoMode, string, React.ReactNode][]
            ).map(([mode, label, icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setGizmoMode(mode)}
                className={`h-8 px-2.5 rounded-md text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  gizmoMode === mode
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08]'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSnapEnabled((s) => !s)}
              className={`h-8 px-2 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                snapEnabled
                  ? 'bg-[#191b1d] border-[#00b06f]/40 text-[#00b06f]'
                  : 'bg-[#191b1d] border-white/[0.08] text-[#8a8d93]'
              }`}
            >
              <Magnet className="w-3.5 h-3.5" />
              <span>Snap</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyStack.length === 0}
              aria-label="Undo"
              className="w-8 h-8 rounded-md bg-[#191b1d] border border-white/[0.08] text-[#bdbebf] flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDuplicateSelected}
              disabled={!selectedPart}
              aria-label="Duplicate selected part"
              className="w-8 h-8 rounded-md bg-[#191b1d] border border-white/[0.08] text-[#bdbebf] flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={!selectedPart}
              aria-label="Delete selected part"
              className="w-8 h-8 rounded-md bg-[#191b1d] border border-white/[0.08] text-red-400 flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Workspace */}
      {isTestingPlay ? (
        <div className="flex-1 min-h-0 p-0 sm:p-4 bg-[#111214] flex items-center justify-center">
          <div className="w-full h-full max-w-[1100px]">
            <ExperiencePlayViewport
              experience={previewExperienceForPlay}
              avatarConfig={avatarConfig}
              username={defaultCreator}
              onExit={() => setIsTestingPlay(false)}
            />
          </div>
        </div>
      ) : (
        <div className="relative flex-1 min-h-0 overflow-hidden">
          <div ref={mountRef} className="w-full h-full touch-none" />

          {/* Top-Left Starter / Clear Quick Scene Buttons */}
          <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                commitPartsUpdate(() => createStarterSceneParts());
                setSelectedPartId(null);
              }}
              className="h-8 px-2.5 rounded-lg bg-[#191b1d]/95 hover:bg-[#232527] border border-white/[0.1] text-[11px] font-semibold text-[#bdbebf] hover:text-white cursor-pointer shadow-lg"
            >
              Starter
            </button>
            <button
              type="button"
              onClick={() => {
                commitPartsUpdate(() => [
                  createPartFromPreset('SpawnLocation', [0, 0.18, 6], 1),
                ]);
                setSelectedPartId(null);
              }}
              className="h-8 px-2.5 rounded-lg bg-[#191b1d]/95 hover:bg-[#232527] border border-white/[0.1] text-[11px] font-semibold text-[#bdbebf] hover:text-white cursor-pointer shadow-lg"
            >
              Clear
            </button>
          </div>

          {/* Right Properties Inspector */}
          {selectedPart && (
            <div className="absolute top-3 right-3 z-20 flex flex-col items-end">
              <button
                type="button"
                onClick={() => setInspectorOpen((v) => !v)}
                className="h-8 px-3 rounded-lg bg-[#191b1d]/95 hover:bg-[#232527] border border-white/[0.12] text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00b06f]" />
                <span className="max-w-[115px] truncate">
                  {selectedPart.name || 'Properties'}
                </span>
                {inspectorOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#8a8d93]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#8a8d93]" />
                )}
              </button>

              {inspectorOpen && (
                <div className="mt-2 w-[285px] sm:w-[300px] max-h-[calc(100dvh-290px)] overflow-y-auto bg-[#191b1d]/95 border border-white/[0.12] rounded-xl p-3.5 shadow-2xl space-y-3.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={selectedPart.name}
                      maxLength={40}
                      onChange={(e) =>
                        updateSelectedPart({ name: e.target.value })
                      }
                      aria-label="Part name"
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#111214] border border-white/[0.12] text-[12px] font-semibold text-white focus:outline-none focus:border-white/40"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        studioHandleRef.current?.focusOnPart(selectedPart.id)
                      }
                      title="Focus Camera (F)"
                      className="w-8 h-8 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.08] flex items-center justify-center text-[#bdbebf] hover:text-white cursor-pointer shrink-0"
                    >
                      <Focus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* X / Y / Z Axis Stepper */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a8d93]">
                        {gizmoMode === 'translate'
                          ? 'Position (Studs)'
                          : gizmoMode === 'scale'
                          ? 'Scale (Size)'
                          : 'Rotation (Deg)'}
                      </span>
                      <span className="text-[10px] text-[#8a8d93]">
                        Tap +/-
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['X', 'Y', 'Z'] as const).map((axisLabel, idx) => {
                        const axisIdx = idx as 0 | 1 | 2;
                        const rawVal =
                          gizmoMode === 'translate'
                            ? selectedPart.position[axisIdx]
                            : gizmoMode === 'scale'
                            ? selectedPart.scale[axisIdx]
                            : Math.round(
                                THREE.MathUtils.radToDeg(
                                  selectedPart.rotation[axisIdx]
                                )
                              );
                        const step =
                          gizmoMode === 'rotate'
                            ? 15
                            : snapEnabled
                            ? 0.5
                            : 0.25;
                        const propKey =
                          gizmoMode === 'translate'
                            ? 'position'
                            : gizmoMode === 'scale'
                            ? 'scale'
                            : 'rotation';
                        return (
                          <div
                            key={axisLabel}
                            className="bg-[#111214] border border-white/[0.08] rounded-lg p-1.5 text-center space-y-1"
                          >
                            <div className="text-[10px] font-bold text-[#8a8d93]">
                              {axisLabel}:{' '}
                              <span className="text-white font-mono-tabular">
                                {rawVal}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  adjustAxis(propKey, axisIdx, -step)
                                }
                                className="h-7 rounded bg-[#232527] hover:bg-[#2c2e31] text-white text-[13px] font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  adjustAxis(propKey, axisIdx, step)
                                }
                                className="h-7 rounded bg-[#232527] hover:bg-[#2c2e31] text-white text-[13px] font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Swatches */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a8d93]">
                        Color
                      </span>
                      <input
                        type="color"
                        value={selectedPart.color}
                        onChange={(e) =>
                          updateSelectedPart({ color: e.target.value }, true)
                        }
                        aria-label="Custom part color"
                        className="w-6 h-5 rounded bg-transparent border-0 cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {STUDIO_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            updateSelectedPart({ color: hex }, true)
                          }
                          aria-label={`Color ${hex}`}
                          className={`h-6 rounded-md border cursor-pointer transition-transform ${
                            selectedPart.color.toLowerCase() === hex.toLowerCase()
                              ? 'border-white scale-105'
                              : 'border-white/15'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Material Selector */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#8a8d93]">
                      Material
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {STUDIO_MATERIALS.map((mat: StudioMaterialType) => (
                        <button
                          key={mat}
                          type="button"
                          onClick={() =>
                            updateSelectedPart({ material: mat }, true)
                          }
                          className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                            selectedPart.material === mat
                              ? 'bg-white text-[#111214]'
                              : 'bg-[#111214] border border-white/[0.08] text-[#bdbebf] hover:text-white'
                          }`}
                        >
                          {mat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Anchored & CanCollide Toggles */}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedPart(
                          { anchored: !selectedPart.anchored },
                          true
                        )
                      }
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        selectedPart.anchored
                          ? 'bg-[#00b06f]/15 border-[#00b06f]/40 text-[#00b06f]'
                          : 'bg-[#111214] border-white/[0.08] text-[#8a8d93]'
                      }`}
                    >
                      <Anchor className="w-3.5 h-3.5" />
                      <span>Anchored</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedPart(
                          { canCollide: !selectedPart.canCollide },
                          true
                        )
                      }
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        selectedPart.canCollide
                          ? 'bg-[#2563eb]/20 border-[#2563eb]/50 text-sky-300'
                          : 'bg-[#111214] border-white/[0.08] text-[#8a8d93]'
                      }`}
                    >
                      {selectedPart.canCollide ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                      <span>CanCollide</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Bottom Part Palette Dock */}
          <div className="absolute bottom-3 pb-safe left-1/2 -translate-x-1/2 z-20 max-w-[96vw] w-auto flex flex-col items-center">
            <button
              type="button"
              onClick={() => setPaletteCollapsed((v) => !v)}
              className="mb-1.5 h-6 px-3 rounded-t-lg bg-[#191b1d]/95 border border-b-0 border-white/[0.1] text-[11px] font-semibold text-[#bdbebf] hover:text-white inline-flex items-center gap-1 cursor-pointer shadow"
            >
              {paletteCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show Part Palette</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Insert Part</span>
                </>
              )}
            </button>

            {!paletteCollapsed && (
              <div className="bg-[#191b1d]/95 border border-white/[0.12] rounded-xl p-1.5 shadow-2xl flex items-center gap-1.5 overflow-x-auto max-w-[95vw] no-scrollbar">
                {PART_CATALOG.map((preset) => (
                  <button
                    key={preset.type}
                    type="button"
                    onClick={() => handleSpawnPart(preset.type)}
                    title={preset.shortDesc}
                    className="h-14 min-w-[66px] px-2.5 rounded-lg bg-[#111214] hover:bg-[#232527] active:scale-95 border border-white/[0.08] hover:border-white/25 flex flex-col items-center justify-center gap-1 text-[#e4e4e7] cursor-pointer shrink-0 transition-all"
                  >
                    {PART_ICONS[preset.type]}
                    <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Publish Settings Modal */}
      <PublishSettingsModal
        open={publishModalOpen}
        defaultCreator={defaultCreator}
        isEditing={Boolean(editingExperience)}
        partCount={parts.length}
        initialData={initialPublishData}
        capturedThumbnailUrl={capturedThumbnailUrl}
        onCaptureViewportThumbnail={handleCaptureThumbnail}
        onClose={() => setPublishModalOpen(false)}
        onPublish={(meta) => {
          const serialized = serializeSceneData(parts);
          setPublishModalOpen(false);
          onPublish({
            ...meta,
            editingId: editingExperience?.id,
            sceneData: serialized,
          });
        }}
      />
    </div>
  );
};
