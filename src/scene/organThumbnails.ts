import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildOrganById, normalizeOrganMaterials } from './AtlasEngine';
import { ORGANS_LIST, type OrganId } from './organsData';

const thumbnailCache: Partial<Record<OrganId, string>> = {};
const listeners = new Set<() => void>();
let started = false;
let completed = false;

function notify() {
  listeners.forEach((fn) => fn());
}

function renderAllThumbnails() {
  if (started || completed) return;
  started = true;

  let renderer: THREE.WebGLRenderer;
  const size = 256;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
  } catch {
    completed = true;
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 80);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // Balanced natural museum lighting matching AtlasEngine (zero glow/bloom)
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x264466, 0.92);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.25);
  key.position.set(4.5, 6.2, 6.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9ac6ee, 0.68);
  fill.position.set(-5.0, 2.2, 3.0);
  scene.add(fill);
  const back = new THREE.DirectionalLight(0xcbe6ff, 0.85);
  back.position.set(-1.5, 3.6, -5.5);
  scene.add(back);

  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const sphere = new THREE.Sphere();
  const viewDir = new THREE.Vector3();

  let index = 0;

  const renderNext = () => {
    if (index >= ORGANS_LIST.length) {
      envTex.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context already lost
      }
      completed = true;
      return;
    }

    const meta = ORGANS_LIST[index];
    index += 1;

    // Heart uses our photorealistic studio render directly
    if (meta.id === 'heart') {
      window.setTimeout(renderNext, 4);
      return;
    }

    try {
      const built = buildOrganById(meta.id, maxAnisotropy);
      normalizeOrganMaterials(built.root);
      built.update({
        dt: 0.016,
        elapsed: 0.6,
        simValue: meta.simDefault,
        playing: false,
        transparency: meta.id === 'bladder' ? 0.25 : 0,
        showFlow: false,
        selectedPartId: null,
        hoveredPartId: null,
      });

      // Hide ground contact shadow planes so transparent icon tiles stay crisp
      built.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (
          mesh.isMesh &&
          mesh.geometry instanceof THREE.PlaneGeometry &&
          Math.abs(mesh.rotation.x + Math.PI / 2) < 0.05
        ) {
          mesh.visible = false;
        }
      });

      scene.add(built.root);
      built.root.updateMatrixWorld(true);

      box.makeEmpty();
      built.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.visible) {
          box.expandByObject(mesh);
        }
      });
      if (box.isEmpty()) box.setFromObject(built.root);
      box.getCenter(center);
      box.getBoundingSphere(sphere);

      // Fit cleanly inside the square icon tile with comfortable breathing margin
      viewDir
        .set(meta.defaultCamPos[0], meta.defaultCamPos[1], meta.defaultCamPos[2])
        .sub(
          new THREE.Vector3(
            meta.defaultTarget[0],
            meta.defaultTarget[1],
            meta.defaultTarget[2],
          ),
        );
      if (viewDir.lengthSq() < 0.001) viewDir.set(0.3, 0.25, 1);
      viewDir.normalize();

      const radius = Math.max(sphere.radius, 0.6);
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const dist = (radius / Math.sin(halfFovRad)) * 0.92;

      camera.position.copy(center).addScaledVector(viewDir, dist);
      camera.lookAt(center);
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
      thumbnailCache[meta.id] = renderer.domElement.toDataURL('image/webp', 0.92);

      scene.remove(built.root);
      built.dispose();
      notify();
    } catch {
      // Leave OrganArtIcon fallback in place if a single organ fails
    }

    window.setTimeout(renderNext, 16);
  };

  window.setTimeout(renderNext, 40);
}

export function getOrganThumbnail(id: OrganId): string | undefined {
  return thumbnailCache[id];
}

export function useOrganThumbnails(): Partial<Record<OrganId, string>> {
  const [, setTick] = useState(0);

  useEffect(() => {
    const cb = () => setTick((t) => t + 1);
    listeners.add(cb);
    renderAllThumbnails();
    return () => {
      listeners.delete(cb);
    };
  }, []);

  return thumbnailCache;
}
