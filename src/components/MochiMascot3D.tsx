import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface MochiMascot3DProps {
  onTap?: () => void;
  className?: string;
}

const _pointerTarget = new THREE.Vector2(0, 0);

// Soft cream-porcelain skin texture with baked airbrushed rosy cheeks & gentle matte grain
function createMochiSkinTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fcf8f2');
  grad.addColorStop(0.55, '#f6efe5');
  grad.addColorStop(1, '#e7dccd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle soft velvety vinyl grain
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(180,155,135,0.06)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Bake soft airbrushed cheek blush on front hemisphere (around u = 0.25 -> wait: LatheGeometry u=0 is +X, u=0.25 is -Z, u=0.75 is +Z or we rotate head Y to face +Z!)
  // We align face seam cleanly using texture offset, placing blush centered symmetrically around u = 0.25 (+Z after mesh.rotation.y = -Math.PI/2)
  const drawBlush = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    rg.addColorStop(0, 'rgba(238, 134, 132, 0.52)');
    rg.addColorStop(0.55, 'rgba(238, 148, 142, 0.22)');
    rg.addColorStop(1, 'rgba(238, 148, 142, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Front sits at u = 0.5 when mesh.rotation.y = Math.PI
  // LatheGeometry starts theta=0 at +X, theta=PI/2 at +Z (Wait: Three.js LatheGeometry uses x = r*sin(phi), z = r*cos(phi)! So phi=0 is +Z!)
  // That means u=0 and u=1 wrap right at +Z, OR if we start phiStart = -Math.PI, then u=0.5 is squarely on +Z!
  drawBlush(w * 0.415, h * 0.62, 34, 24);
  drawBlush(w * 0.585, h * 0.62, 34, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Rich glassy dark-brown/navy iris texture for deeply expressive vinyl-toy eyes
function createEyeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rg = ctx.createRadialGradient(size * 0.5, size * 0.46, 12, size * 0.5, size * 0.5, size * 0.5);
  rg.addColorStop(0, '#09101a');
  rg.addColorStop(0.52, '#132030');
  rg.addColorStop(0.84, '#2f4966');
  rg.addColorStop(1, '#121b26');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  // Subtle warm lower-rim reflection crescent inside glass eye
  ctx.strokeStyle = 'rgba(130, 175, 220, 0.35)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.52, size * 0.34, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fabric micro-weave texture for crisp white lab coat & doctor cap
function createFabricTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2f6fb';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(195,212,232,0.18)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(195,212,232,0.14)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, 0, 1.5, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// Soft contact shadow directly underneath standing feet
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 18, 36, 0.42)');
  grad.addColorStop(0.5, 'rgba(6, 18, 36, 0.16)');
  grad.addColorStop(1, 'rgba(6, 18, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// Detailed sculpted miniature anatomical heart held by Mochi
function createMiniHeartGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = t * Math.PI;
    const r = Math.pow(Math.sin(angle), 0.78) * 0.18 * (0.45 + 0.65 * t);
    const y = -0.22 + t * 0.42;
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.06, 1.0, 0.84);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted flat lapel collar triangle
function createLapelGeometry(side: -1 | 1): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(side * 0.34, 0.22);
  shape.lineTo(side * 0.24, 0.34);
  shape.lineTo(side * 0.04, 0.14);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  return geo;
}

export function MochiMascot3D({ onTap, className = '' }: MochiMascot3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hopTimerRef = useRef(0);
  const onTapRef = useRef(onTap);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 140);
    renderer.setSize(width, height);
    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    const onContextRestored = () => setFallback(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 25);
    camera.position.set(0, 0.34, 5.85);
    camera.lookAt(0, 0.2, 0);

    // Zero-dependency procedural soft studio environment for realistic eyes & stethoscope metal
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Soft diffused 3-point museum/vinyl-toy lighting (no neon glow, no harsh glare)
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x365b84, 1.02);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4e6, 1.75);
    key.position.set(2.8, 4.5, 4.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa3cbf0, 0.68);
    fill.position.set(-3.4, 1.6, 2.4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xd8ecff, 0.52);
    rim.position.set(-0.5, 2.8, -3.8);
    scene.add(rim);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const skinTex = trackTex(createMochiSkinTexture());
    skinTex.anisotropy = maxAniso;
    const eyeTex = trackTex(createEyeTexture());
    const fabricTex = trackTex(createFabricTexture());
    fabricTex.anisotropy = maxAniso;
    const shadowTex = trackTex(createContactShadowTexture());

    // Grounded soft contact shadow
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.85, 1.85)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.04, 0);
    scene.add(shadowPlane);

    // Materials crafted for tactile matte soft-vinyl + crisp fabric + brushed silver
    const skinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: skinTex,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.0,
        sheen: 0.35,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color(0xfff1ea),
      }),
    );
    const limbSkinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4eadc,
        roughness: 0.74,
        metalness: 0.0,
        sheen: 0.3,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color(0xfff1ea),
      }),
    );
    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: fabricTex,
        color: 0xf7fbff,
        roughness: 0.84,
        metalness: 0.0,
      }),
    );
    const skyBlueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x69abdf,
        roughness: 0.56,
        metalness: 0.03,
      }),
    );
    const stethRubberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7cb9e8,
        roughness: 0.62,
        metalness: 0.02,
      }),
    );
    const metalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdce6f0,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const darkFeatureMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3c31,
        roughness: 0.58,
        metalness: 0.0,
      }),
    );
    const noseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6a199,
        roughness: 0.64,
        metalness: 0.0,
      }),
    );
    const eyeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: eyeTex,
        color: 0xffffff,
        roughness: 0.08,
        metalness: 0.06,
        clearcoat: 0.95,
        clearcoatRoughness: 0.06,
      }),
    );
    const catchMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const heartTissueMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc95f5b,
        roughness: 0.48,
        metalness: 0.02,
        clearcoat: 0.24,
        clearcoatRoughness: 0.36,
      }),
    );
    const heartVeinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7cb2df,
        roughness: 0.52,
        metalness: 0.0,
      }),
    );
    const heartAortaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd97d72,
        roughness: 0.5,
        metalness: 0.0,
      }),
    );

    const root = new THREE.Group();
    root.position.set(0, -1.04, 0);
    scene.add(root);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // 1. Chubby tapered cream feet attached to bodyPivot so they never detach when hopping
    const footGeo = trackGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.15, 0.1),
      new THREE.Vector2(0.18, 0.24),
      new THREE.Vector2(0.21, 0.4),
      new THREE.Vector2(0.0, 0.42),
    ], 24));
    const leftFoot = new THREE.Mesh(footGeo, limbSkinMat);
    leftFoot.position.set(-0.27, 0.0, 0.04);
    leftFoot.rotation.z = -0.05;
    const rightFoot = new THREE.Mesh(footGeo, limbSkinMat);
    rightFoot.position.set(0.27, 0.0, 0.04);
    rightFoot.rotation.z = 0.05;
    bodyPivot.add(leftFoot, rightFoot);

    // 2. Sculpted tailored mini white lab coat wrapping lower torso
    const coatProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.68, 0.24),
      new THREE.Vector2(0.74, 0.28),
      new THREE.Vector2(0.76, 0.56),
      new THREE.Vector2(0.74, 0.86),
      new THREE.Vector2(0.68, 1.08),
      new THREE.Vector2(0.0, 1.12),
    ];
    const coatGeo = trackGeo(new THREE.LatheGeometry(coatProfile, 40));
    coatGeo.scale(1.03, 1, 0.9);
    coatGeo.computeVertexNormals();
    const coatMesh = new THREE.Mesh(coatGeo, coatMat);
    bodyPivot.add(coatMesh);

    // Front vertical coat seam + tiny bottom button
    const seamMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.018, 0.54, 0.04)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd9e8, roughness: 0.85 })),
    );
    seamMesh.position.set(0, 0.52, 0.675);
    bodyPivot.add(seamMesh);

    // Inner sky-blue collar V shirt + neat mini necktie
    const shirtV = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.16, 0.36, 20)),
      capBaseColorMat(trackMat),
    );
    shirtV.scale.set(1.05, 1, 0.55);
    shirtV.position.set(0, 0.91, 0.56);
    bodyPivot.add(shirtV);

    const tieKnot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.072, 16, 12)),
      skyBlueMat,
    );
    tieKnot.scale.set(1.1, 0.85, 0.72);
    tieKnot.position.set(0, 0.94, 0.665);
    const tieBody = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.09, 0.28, 12)),
      skyBlueMat,
    );
    tieBody.rotation.z = Math.PI;
    tieBody.scale.set(1.0, 1.0, 0.45);
    tieBody.position.set(0, 0.78, 0.675);
    bodyPivot.add(tieKnot, tieBody);

    // Left & right folded beveled lapels
    const leftLapel = new THREE.Mesh(trackGeo(createLapelGeometry(-1)), coatMat);
    leftLapel.position.set(-0.02, 0.76, 0.64);
    leftLapel.rotation.set(-0.18, 0.22, 0);
    const rightLapel = new THREE.Mesh(trackGeo(createLapelGeometry(1)), coatMat);
    rightLapel.position.set(0.02, 0.76, 0.64);
    rightLapel.rotation.set(-0.18, -0.22, 0);
    bodyPivot.add(leftLapel, rightLapel);

    // 3. Soft rounded Mochi head (lathe starting at phiStart = -PI so u=0.5 faces +Z cleanly!)
    const headProfile: THREE.Vector2[] = [];
    const hSteps = 32;
    for (let i = 0; i <= hSteps; i++) {
      const t = i / hSteps;
      const a = t * Math.PI;
      const y = 0.88 + (1 - Math.cos(a)) * 0.56;
      // Plump wide rosy mochi cheeks tapering softly to dome crown
      let r = Math.pow(Math.max(Math.sin(a), 0), 0.78) * 0.76;
      if (t < 0.45) {
        r *= 1.0 + (0.45 - t) * 0.14;
      } else {
        r *= 0.99 - (t - 0.45) * 0.08;
      }
      headProfile.push(new THREE.Vector2(i === 0 || i === hSteps ? 0 : Math.max(r, 0.002), y));
    }
    const headGeo = trackGeo(new THREE.LatheGeometry(headProfile, 48, -Math.PI, Math.PI * 2));
    headGeo.scale(1.04, 1.0, 0.94);
    headGeo.computeVertexNormals();
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    bodyPivot.add(headMesh);

    // 4. Sculpted curved coat sleeves + cozy rounded hands holding the heart
    const makeArm = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.66, 0.9, 0.16);
      const sleeveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.2, -0.18, 0.18),
        new THREE.Vector3(side * 0.05, -0.34, 0.46),
        new THREE.Vector3(-side * 0.34, -0.33, 0.56),
      ]);
      const sleeve = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(sleeveCurve, 20, 0.175, 16, false)),
        coatMat,
      );
      const cuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.165, 0.032, 10, 20)),
        coatMat,
      );
      cuff.position.set(-side * 0.32, -0.33, 0.56);
      cuff.rotation.y = Math.PI / 2 - side * 0.2;
      const hand = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.145, 20, 16)),
        limbSkinMat,
      );
      hand.scale.set(1.05, 0.92, 0.95);
      hand.position.set(-side * 0.42, -0.33, 0.58);
      pivot.add(sleeve, cuff, hand);
      return pivot;
    };
    const leftArmPivot = makeArm(-1);
    const rightArmPivot = makeArm(1);
    bodyPivot.add(leftArmPivot, rightArmPivot);

    // 5. Realistic miniature sculpted anatomical heart nestled in Mochi's hands!
    const heartPivot = new THREE.Group();
    heartPivot.position.set(0, 0.58, 0.8);
    const miniHeart = new THREE.Mesh(trackGeo(createMiniHeartGeometry()), heartTissueMat);
    miniHeart.rotation.z = -0.22;
    const aortaArc = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.02, 0.12, 0.0),
            new THREE.Vector3(0.0, 0.27, 0.01),
            new THREE.Vector3(0.08, 0.29, -0.02),
            new THREE.Vector3(0.1, 0.16, -0.04),
          ]),
          16,
          0.042,
          10,
          false,
        ),
      ),
      heartAortaMat,
    );
    const venaCava = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.2, 14)),
      heartVeinMat,
    );
    venaCava.position.set(-0.085, 0.21, -0.01);
    venaCava.rotation.z = 0.08;
    const coronary = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.03, 0.08, 0.13),
            new THREE.Vector3(0.0, -0.04, 0.15),
            new THREE.Vector3(-0.04, -0.15, 0.09),
          ]),
          12,
          0.013,
          8,
          false,
        ),
      ),
      heartVeinMat,
    );
    heartPivot.add(miniHeart, aortaArc, venaCava, coronary);
    bodyPivot.add(heartPivot);

    // 6. Deeply expressive glossy dark glass eyes (with soft window catchlights)
    const eyesGroup = new THREE.Group();
    eyesGroup.position.set(0, 1.38, 0.675);
    bodyPivot.add(eyesGroup);

    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.128, 28, 22));
    eyeGeo.scale(0.95, 1.05, 0.65);
    const catchBigGeo = trackGeo(new THREE.PlaneGeometry(0.068, 0.056));
    const catchDotGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 8));

    [-0.295, 0.295].forEach((ex) => {
      const holder = new THREE.Group();
      holder.position.set(ex, 0, -0.042);
      holder.rotation.y = ex < 0 ? -0.34 : 0.34;
      const orb = new THREE.Mesh(eyeGeo, eyeMat);
      const winRef = new THREE.Mesh(catchBigGeo, catchMat);
      winRef.position.set(-0.035, 0.048, 0.086);
      winRef.rotation.z = 0.16;
      const dotRef = new THREE.Mesh(catchDotGeo, catchMat);
      dotRef.position.set(0.042, -0.04, 0.08);
      holder.add(orb, winRef, dotRef);
      eyesGroup.add(holder);
    });

    // Happy ^ ^ crescent eyes on tap
    const happyEyesGroup = new THREE.Group();
    happyEyesGroup.position.set(0, 1.37, 0.68);
    happyEyesGroup.visible = false;
    const arcGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.028, 12, 22, Math.PI));
    [-0.295, 0.295].forEach((ex) => {
      const arc = new THREE.Mesh(arcGeo, darkFeatureMat);
      arc.position.set(ex, -0.02, -0.036);
      arc.rotation.y = ex < 0 ? -0.34 : 0.34;
      happyEyesGroup.add(arc);
    });
    bodyPivot.add(happyEyesGroup);

    // 7. Gentle curved eyebrows + cute button nose + soft smile
    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.085, 6, 10));
    const leftBrow = new THREE.Mesh(browGeo, darkFeatureMat);
    leftBrow.position.set(-0.29, 1.56, 0.59);
    leftBrow.rotation.set(-0.22, -0.32, Math.PI / 2 - 0.18);
    const rightBrow = new THREE.Mesh(browGeo, darkFeatureMat);
    rightBrow.position.set(0.29, 1.56, 0.59);
    rightBrow.rotation.set(-0.22, 0.32, Math.PI / 2 + 0.18);
    bodyPivot.add(leftBrow, rightBrow);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 16, 12)), noseMat);
    nose.scale.set(1.25, 0.85, 0.72);
    nose.position.set(0, 1.29, 0.715);
    bodyPivot.add(nose);

    const smileCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.095, 0.025, 0),
      new THREE.Vector3(0, -0.045, 0.025),
      new THREE.Vector3(0.095, 0.025, 0),
    );
    const smile = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(smileCurve, 16, 0.016, 8, false)),
      darkFeatureMat,
    );
    smile.position.set(0, 1.195, 0.708);
    bodyPivot.add(smile);

    // 8. Crisp mini white fabric doctor cap with circular sky-blue trimmed cross badge
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 1.98, -0.02);
    capGroup.rotation.set(0.08, 0, -0.02);
    const capCrown = new THREE.Mesh(
      trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.34),
            new THREE.Vector2(0.28, 0.33),
            new THREE.Vector2(0.32, 0.28),
            new THREE.Vector2(0.33, 0.02),
            new THREE.Vector2(0.3, 0.0),
          ],
          36,
        ),
      ),
      coatMat,
    );
    const badgeOuter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.036, 28)),
      skyBlueMat,
    );
    badgeOuter.rotation.x = Math.PI / 2;
    badgeOuter.position.set(0, 0.165, 0.325);
    const badgeInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.122, 0.122, 0.04, 28)),
      coatMat,
    );
    badgeInner.rotation.x = Math.PI / 2;
    badgeInner.position.set(0, 0.165, 0.328);
    const crossH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.042, 0.028)),
      skyBlueMat,
    );
    crossH.position.set(0, 0.165, 0.345);
    const crossV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.13, 0.028)),
      skyBlueMat,
    );
    crossV.position.set(0, 0.165, 0.345);
    capGroup.add(capCrown, badgeOuter, badgeInner, crossH, crossV);
    bodyPivot.add(capGroup);

    // 9. Realistic detailed stethoscope draped around neck
    const stethCollar = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.62, 1.04, 0.22),
            new THREE.Vector3(-0.46, 0.96, 0.56),
            new THREE.Vector3(-0.18, 0.88, 0.65),
            new THREE.Vector3(0.24, 0.9, 0.64),
            new THREE.Vector3(0.56, 0.98, 0.5),
            new THREE.Vector3(0.64, 1.05, 0.18),
          ]),
          32,
          0.032,
          10,
          false,
        ),
      ),
      stethRubberMat,
    );
    bodyPivot.add(stethCollar);

    // Left draping metal earpieces
    const earTubeL = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.56, 1.01, 0.32),
            new THREE.Vector3(-0.58, 0.82, 0.45),
            new THREE.Vector3(-0.42, 0.72, 0.58),
          ]),
          18,
          0.018,
          8,
          false,
        ),
      ),
      metalMat,
    );
    const earTubeR = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.44, 0.98, 0.5),
            new THREE.Vector3(-0.4, 0.81, 0.62),
            new THREE.Vector3(-0.32, 0.75, 0.62),
          ]),
          18,
          0.018,
          8,
          false,
        ),
      ),
      metalMat,
    );
    const tipGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
    const tip1 = new THREE.Mesh(tipGeo, skyBlueMat);
    tip1.position.set(-0.42, 0.72, 0.58);
    const tip2 = new THREE.Mesh(tipGeo, skyBlueMat);
    tip2.position.set(-0.32, 0.75, 0.62);
    bodyPivot.add(earTubeL, earTubeR, tip1, tip2);

    // Right draping rubber hose + brushed silver chest-piece bell
    const bellHose = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.56, 0.98, 0.46),
            new THREE.Vector3(0.58, 0.8, 0.54),
            new THREE.Vector3(0.42, 0.74, 0.64),
          ]),
          18,
          0.024,
          10,
          false,
        ),
      ),
      stethRubberMat,
    );
    const bellDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.095, 0.055, 28)),
      metalMat,
    );
    bellDisc.rotation.set(Math.PI / 2 - 0.14, 0, -0.18);
    bellDisc.position.set(0.42, 0.74, 0.67);
    const bellRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.082, 0.015, 8, 24)),
      skyBlueMat,
    );
    bellRim.rotation.set(-0.14, 0.18, 0);
    bellRim.position.set(0.425, 0.745, 0.7);
    bodyPivot.add(bellHose, bellDisc, bellRim);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      _pointerTarget.x = THREE.MathUtils.clamp(nx, -1.2, 1.2);
      _pointerTarget.y = THREE.MathUtils.clamp(ny, -1.0, 1.0);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 100);
      const h = Math.max(container.clientHeight, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTs = performance.now();
    let nextBlink = 2.8;
    let blinkTime = 0;

    function afterDraw(cb: () => void) {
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
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.08);
      lastTs = now;
      elapsed += dt;

      if (!prefersReduced) {
        const breath = Math.sin(elapsed * 2.1);
        let scaleY = 1 + breath * 0.024;
        let scaleXZ = 1 - breath * 0.013;
        let jumpY = 0;
        let wiggleZ = Math.sin(elapsed * 1.2) * 0.02;
        let happy = false;

        if (hopTimerRef.current > 0) {
          hopTimerRef.current = Math.max(0, hopTimerRef.current - dt);
          const p = 1 - hopTimerRef.current / 0.65;
          // Cute small parabolic hop (never clips top of card)
          jumpY = 4 * p * (1 - p) * 0.14;
          scaleY = 1 + Math.sin(p * Math.PI * 2) * 0.06;
          scaleXZ = 1 - Math.sin(p * Math.PI * 2) * 0.035;
          wiggleZ = Math.sin(p * Math.PI * 3) * 0.075;
          happy = p < 0.82;
        }

        bodyPivot.position.y = jumpY;
        bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);
        bodyPivot.rotation.z = wiggleZ;

        // Smooth gaze tracking toward user cursor
        const targetRotY = THREE.MathUtils.clamp(_pointerTarget.x * 0.36, -0.45, 0.45);
        const targetRotX = THREE.MathUtils.clamp(_pointerTarget.y * 0.12, -0.18, 0.18);
        bodyPivot.rotation.y = THREE.MathUtils.damp(bodyPivot.rotation.y, targetRotY, 4.6, dt);
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetRotX, 4.6, dt);

        const sScale = 1 - jumpY * 0.38;
        shadowPlane.scale.set(sScale, sScale, 1);

        // Held heart beats in gentle lub-dub double rhythm
        const beatPhase = (elapsed * 1.15) % 1;
        const lub = Math.exp(-Math.pow((beatPhase - 0.12) / 0.05, 2)) * 0.14;
        const dub = Math.exp(-Math.pow((beatPhase - 0.28) / 0.06, 2)) * 0.08;
        const hs = 1 + lub + dub;
        heartPivot.scale.set(hs, hs, hs);

        if (happy) {
          eyesGroup.visible = false;
          happyEyesGroup.visible = true;
        } else {
          happyEyesGroup.visible = false;
          eyesGroup.visible = true;
          nextBlink -= dt;
          if (nextBlink <= 0) {
            blinkTime = 0.15;
            nextBlink = 2.8 + Math.random() * 2.4;
          }
          if (blinkTime > 0) {
            blinkTime = Math.max(0, blinkTime - dt);
            const blinkAmt = Math.sin((blinkTime / 0.15) * Math.PI);
            eyesGroup.scale.y = Math.max(0.12, 1 - blinkAmt * 0.88);
          } else {
            eyesGroup.scale.y = 1;
          }
        }
      }

      renderer.render(scene, camera);
      if (prefersReduced && hopTimerRef.current <= 0) return;

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const handleClick = () => {
    hopTimerRef.current = 0.65;
    onTapRef.current?.();
  };

  if (fallback) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Ketuk Mochi maskot tubuh"
        className={`flex items-center justify-center bg-transparent p-0 outline-none ${className}`}
      >
        <svg viewBox="0 0 120 120" className="h-28 w-28">
          <ellipse cx="60" cy="68" rx="40" ry="34" fill="#f7f1e8" />
          <ellipse cx="46" cy="64" rx="5.5" ry="6.5" fill="#17283a" />
          <ellipse cx="74" cy="64" rx="5.5" ry="6.5" fill="#17283a" />
          <ellipse cx="36" cy="72" rx="7" ry="4" fill="#ef9c9e" opacity="0.5" />
          <ellipse cx="84" cy="72" rx="7" ry="4" fill="#ef9c9e" opacity="0.5" />
          <path d="M52 72q8 7 16 0" fill="none" stroke="#5c3c31" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Ketuk Mochi!"
      aria-label="Ketuk Mochi untuk melompat dan melihat fakta tubuh baru"
      className={`relative cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-sky-200/80 ${className}`}
    >
      <div ref={mountRef} className="h-full w-full" />
    </button>
  );
}

function capBaseColorMat(
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.MeshStandardMaterial {
  return trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f2fc,
      roughness: 0.82,
      metalness: 0.0,
    }),
  );
}
