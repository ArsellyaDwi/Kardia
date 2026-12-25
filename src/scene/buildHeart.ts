import * as THREE from 'three';
import type { AnatomyPartId } from './anatomyData';
import {
  createContactShadowTexture,
  createMedicalStageTexture,
  createMyocardiumMaps,
  createVesselMaps,
} from './tissueTextures';

export interface BloodParticleTrack {
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
  scale: number;
}

export interface HeartAssembly {
  root: THREE.Group;
  heartGroup: THREE.Group;
  ventricleGroup: THREE.Group;
  atriumGroup: THREE.Group;
  coronaryGroup: THREE.Group;
  bloodFlowGroup: THREE.Group;
  partMeshes: Map<AnatomyPartId, THREE.Mesh[]>;
  partMaterials: Map<AnatomyPartId, THREE.MeshPhysicalMaterial[]>;
  baseEmissive: Map<AnatomyPartId, number>;
  hitMeshes: THREE.Mesh[];
  wallMaterials: THREE.MeshPhysicalMaterial[];
  redBloodMesh: THREE.InstancedMesh;
  blueBloodMesh: THREE.InstancedMesh;
  redTracks: BloodParticleTrack[];
  blueTracks: BloodParticleTrack[];
  dispose: () => void;
}

// Organic asymmetric vertex sculpting helper for living heart chambers
function deformChamberGeometry(
  radius: number,
  widthSegs: number,
  heightSegs: number,
  deformer: (v: THREE.Vector3) => void,
): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    deformer(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Creates a tapered tube with subtle anatomical flare at start/end roots
function buildTaperedVesselGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments = 24,
  bulge?: (t: number) => number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertexCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const rBase = THREE.MathUtils.lerp(radiusStart, radiusEnd, t);
    const r = rBase * (bulge ? bulge(t) : 1.0);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      vertex.x = P.x + r * (cos * N.x + sin * B.x);
      vertex.y = P.y + r * (cos * N.y + sin * B.y);
      vertex.z = P.z + r * (cos * N.z + sin * B.z);

      const idx = i * (radialSegments + 1) + j;
      positions[idx * 3] = vertex.x;
      positions[idx * 3 + 1] = vertex.y;
      positions[idx * 3 + 2] = vertex.z;

      uvs[idx * 2] = t * 2.4;
      uvs[idx * 2 + 1] = j / radialSegments;
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Recessed dark lumen rim cap for cut ends of major blood vessels
function addVesselLumenCap(
  parent: THREE.Object3D,
  point: THREE.Vector3,
  tangent: THREE.Vector3,
  radius: number,
  rimMat: THREE.Material,
  lumenMat: THREE.Material,
  ownedGeos: THREE.BufferGeometry[],
) {
  const capGroup = new THREE.Group();
  capGroup.position.copy(point);
  capGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.clone().normalize());

  const rimGeo = new THREE.TorusGeometry(radius * 0.9, radius * 0.14, 10, 28);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  ownedGeos.push(rimGeo);

  const discGeo = new THREE.CircleGeometry(radius * 0.88, 24);
  discGeo.rotateX(-Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, lumenMat);
  disc.position.y = -0.025;
  ownedGeos.push(discGeo);

  capGroup.add(rim, disc);
  parent.add(capGroup);
}

export function buildHeartAssembly(maxAnisotropy: number): HeartAssembly {
  const root = new THREE.Group();
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, 0.2, 0);
  // Subtle natural anatomical tilt within the mediastinum
  heartGroup.rotation.set(0.06, -0.1, 0.04);
  root.add(heartGroup);

  const ventricleGroup = new THREE.Group();
  const atriumGroup = new THREE.Group();
  const coronaryGroup = new THREE.Group();
  const bloodFlowGroup = new THREE.Group();
  heartGroup.add(ventricleGroup, atriumGroup, coronaryGroup, bloodFlowGroup);

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  const wallMaterials: THREE.MeshPhysicalMaterial[] = [];

  const partMeshes = new Map<AnatomyPartId, THREE.Mesh[]>();
  const partMaterials = new Map<AnatomyPartId, THREE.MeshPhysicalMaterial[]>();
  const baseEmissive = new Map<AnatomyPartId, number>();

  const registerPart = (
    id: AnatomyPartId,
    mesh: THREE.Mesh,
    mat: THREE.MeshPhysicalMaterial,
    isOuterWall = true,
  ) => {
    const meshes = partMeshes.get(id) ?? [];
    meshes.push(mesh);
    partMeshes.set(id, meshes);

    const mats = partMaterials.get(id) ?? [];
    if (!mats.includes(mat)) mats.push(mat);
    partMaterials.set(id, mats);

    if (!baseEmissive.has(id)) {
      baseEmissive.set(id, 0.06);
    }

    if (isOuterWall && !wallMaterials.includes(mat)) {
      wallMaterials.push(mat);
    }

    // Create clickable hit proxy clone on raycaster layer 1
    mesh.layers.enable(1);
    mesh.userData.partId = id;
    hitMeshes.push(mesh);
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTexs.push(t);
    return t;
  };

  // --- 1. Surgical Studio Pedestal Reticle & Soft Ground Shadow ---
  const stageTex = trackTex(createMedicalStageTexture(maxAnisotropy));
  const stageGeo = trackGeo(new THREE.PlaneGeometry(11.5, 11.5));
  stageGeo.rotateX(-Math.PI / 2);
  const stageMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: stageTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const stage = new THREE.Mesh(stageGeo, stageMat);
  stage.position.y = -2.65;
  root.add(stage);

  const shadowTex = trackTex(createContactShadowTexture());
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(6.8, 6.8));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = -2.62;
  root.add(contactShadow);

  // --- 2. Organic Living Tissue PBR Materials (High-detail normal + wet clearcoat) ---
  const lvMaps = createMyocardiumMaps(maxAnisotropy, 101, [162, 46, 48], 0.24);
  const rvMaps = createMyocardiumMaps(maxAnisotropy, 202, [148, 42, 48], 0.28);
  const laMaps = createMyocardiumMaps(maxAnisotropy, 303, [156, 52, 58], 0.16);
  const raMaps = createMyocardiumMaps(maxAnisotropy, 404, [132, 46, 56], 0.18);
  const aortaMaps = createVesselMaps(maxAnisotropy, 505, [196, 62, 56]);
  const pulmArtMaps = createVesselMaps(maxAnisotropy, 606, [72, 104, 152]);
  const venaCavaMaps = createVesselMaps(maxAnisotropy, 707, [58, 86, 134]);
  const pulmVeinMaps = createVesselMaps(maxAnisotropy, 808, [164, 58, 68]);
  const fatMaps = createMyocardiumMaps(maxAnisotropy, 909, [218, 178, 114], 0.45);

  [lvMaps, rvMaps, laMaps, raMaps, aortaMaps, pulmArtMaps, venaCavaMaps, pulmVeinMaps, fatMaps].forEach(
    (m) => {
      trackTex(m.map);
      trackTex(m.normalMap);
      trackTex(m.roughnessMap);
    },
  );

  const makeTissueMat = (
    maps: { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture },
    emissiveHex: number,
    normalStrength = 0.72,
    clearcoat = 0.78,
  ) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(normalStrength, normalStrength),
        roughnessMap: maps.roughnessMap,
        roughness: 0.9,
        metalness: 0.02,
        clearcoat,
        clearcoatRoughness: 0.2,
        sheen: 0.28,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xffb5a5),
        emissive: new THREE.Color(emissiveHex),
        emissiveIntensity: 0.05,
        transparent: true,
        opacity: 1.0,
      }),
    );

  const matLV = makeTissueMat(lvMaps, 0x521214, 0.85, 0.82);
  const matRV = makeTissueMat(rvMaps, 0x481016, 0.82, 0.8);
  const matLA = makeTissueMat(laMaps, 0x4d151a, 0.65, 0.74);
  const matRA = makeTissueMat(raMaps, 0x42141c, 0.68, 0.74);
  const matAorta = makeTissueMat(aortaMaps, 0x6b1815, 0.55, 0.84);
  const matPulmArt = makeTissueMat(pulmArtMaps, 0x162b4d, 0.52, 0.78);
  const matVCS = makeTissueMat(venaCavaMaps, 0x132442, 0.52, 0.78);
  const matVCI = makeTissueMat(venaCavaMaps, 0x132442, 0.52, 0.78);
  const matPulmVein = makeTissueMat(pulmVeinMaps, 0x59161e, 0.5, 0.78);

  const matFat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: fatMaps.map,
      normalMap: fatMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: fatMaps.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.34,
      transparent: true,
      opacity: 0.94,
    }),
  );
  wallMaterials.push(matFat);

  const matCoronaryArt = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcc2c29,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.16,
      emissive: new THREE.Color(0x5a0d0d),
      emissiveIntensity: 0.08,
    }),
  );
  const matCoronaryVein = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b6399,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
      emissive: new THREE.Color(0x102240),
      emissiveIntensity: 0.08,
    }),
  );

  const matLumenDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18090c,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const matLumenBlueDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  // --- 3. Sculpted Ventricular Mass (Asymmetric Human Heart Cone) ---
  // Ventrikel Kiri (Left Ventricle — thick rounded posterior-left mass forming the apex)
  const lvGeo = trackGeo(
    deformChamberGeometry(1.02, 64, 48, (v) => {
      // Stretch vertically into cardiac cone
      v.y *= 1.48;
      // Taper down strongly toward the apex (y < 0)
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 1.52);
        const taper = 1 - t * 0.62;
        v.x *= taper;
        v.z *= taper;
        // Shift apex toward anatomical left-anterior (+X, +Z)
        v.x += t * 0.44;
        v.z += t * 0.28;
      } else {
        v.x *= 0.94;
      }
      // Subtle organic muscular contour wave
      const bump =
        Math.sin(v.x * 4.5 + v.y * 2.8) * 0.032 +
        Math.cos(v.z * 5.2 - v.y * 3.1) * 0.025;
      v.addScaledVector(v.clone().normalize(), bump);
    }),
  );
  const lvMesh = new THREE.Mesh(lvGeo, matLV);
  lvMesh.position.set(0.32, -0.34, -0.05);
  lvMesh.rotation.set(0.08, 0.14, 0.22);
  lvMesh.castShadow = true;
  lvMesh.receiveShadow = true;
  ventricleGroup.add(lvMesh);
  registerPart('left-ventricle', lvMesh, matLV);

  // Ventrikel Kanan (Right Ventricle — anterior crescent wrapping onto the infundibulum)
  const rvGeo = trackGeo(
    deformChamberGeometry(0.92, 64, 48, (v) => {
      v.y *= 1.32;
      v.z *= 0.86;
      if (v.y < 0) {
        const t = Math.min(1, -v.y / 1.25);
        v.x *= 1 - t * 0.56;
        v.z *= 1 - t * 0.52;
        v.x += t * 0.46;
      } else {
        // Taper upward & rightward into the conus arteriosus (pulmonary outflow tract)
        const t = Math.min(1, v.y / 1.25);
        v.x += t * 0.16;
        v.z += t * 0.08;
        v.x *= 1 - t * 0.3;
        v.z *= 1 - t * 0.28;
      }
      // Flatten slightly along the septal join
      const bump =
        Math.sin(v.y * 4.2 + v.z * 4.0) * 0.028 +
        Math.cos(v.x * 5.5) * 0.018;
      v.addScaledVector(v.clone().normalize(), bump);
    }),
  );
  const rvMesh = new THREE.Mesh(rvGeo, matRV);
  rvMesh.position.set(-0.34, -0.26, 0.26);
  rvMesh.rotation.set(0.05, -0.18, 0.24);
  rvMesh.castShadow = true;
  rvMesh.receiveShadow = true;
  ventricleGroup.add(rvMesh);
  registerPart('right-ventricle', rvMesh, matRV);

  // Smooth epicardial fat cushion lining the anterior interventricular & AV grooves
  const fatCurveFront = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.45, 0.72),
    new THREE.Vector3(0.18, -0.05, 0.88),
    new THREE.Vector3(0.32, -0.62, 0.82),
    new THREE.Vector3(0.46, -1.2, 0.62),
    new THREE.Vector3(0.6, -1.58, 0.42),
  ]);
  const fatFrontGeo = trackGeo(buildTaperedVesselGeometry(fatCurveFront, 28, 0.13, 0.06, 12));
  const fatFront = new THREE.Mesh(fatFrontGeo, matFat);
  fatFront.scale.z = 0.55;
  fatFront.position.z = 0.32;
  ventricleGroup.add(fatFront);

  // Right AV groove fat cushion
  const fatAvRightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.32, 0.68),
    new THREE.Vector3(-0.78, 0.18, 0.58),
    new THREE.Vector3(-1.02, 0.05, 0.12),
    new THREE.Vector3(-0.75, -0.05, -0.52),
  ]);
  const fatAvRightGeo = trackGeo(buildTaperedVesselGeometry(fatAvRightCurve, 26, 0.11, 0.09, 12));
  const fatAvRight = new THREE.Mesh(fatAvRightGeo, matFat);
  ventricleGroup.add(fatAvRight);

  // --- 4. Atria & Auricles ---
  // Atrium Kanan (Right Atrium — rounded chamber at anatomical right [-X])
  const raGeo = trackGeo(
    deformChamberGeometry(0.66, 48, 36, (v) => {
      v.y *= 1.08;
      v.x *= 0.92;
      const crease = Math.sin(v.y * 8.0) * 0.018;
      v.addScaledVector(v.clone().normalize(), crease);
    }),
  );
  const raMesh = new THREE.Mesh(raGeo, matRA);
  raMesh.position.set(-0.88, 0.54, 0.04);
  raMesh.castShadow = true;
  raMesh.receiveShadow = true;
  atriumGroup.add(raMesh);
  registerPart('right-atrium', raMesh, matRA);

  // Aurikula Kanan (Right Auricle — scalloped muscular flap hugging aorta root)
  const rAurGeo = trackGeo(
    deformChamberGeometry(0.32, 32, 24, (v) => {
      v.x *= 1.38;
      v.y *= 0.72;
      v.z *= 0.65;
      const ridge = Math.sin(v.x * 12.0) * 0.024;
      v.y += ridge;
    }),
  );
  const rAurMesh = new THREE.Mesh(rAurGeo, matRA);
  rAurMesh.position.set(-0.48, 0.68, 0.52);
  rAurMesh.rotation.set(0.12, -0.35, -0.2);
  atriumGroup.add(rAurMesh);
  registerPart('right-atrium', rAurMesh, matRA);

  // Atrium Kiri (Left Atrium — posterior-superior chamber receiving pulmonary veins)
  const laGeo = trackGeo(
    deformChamberGeometry(0.64, 48, 36, (v) => {
      v.x *= 1.16;
      v.y *= 0.92;
      v.z *= 0.88;
      const n = Math.cos(v.x * 6.5) * 0.018;
      v.addScaledVector(v.clone().normalize(), n);
    }),
  );
  const laMesh = new THREE.Mesh(laGeo, matLA);
  laMesh.position.set(0.56, 0.72, -0.5);
  laMesh.castShadow = true;
  laMesh.receiveShadow = true;
  atriumGroup.add(laMesh);
  registerPart('left-atrium', laMesh, matLA);

  // Aurikula Kiri (Left Auricle peeking anteriorly beside pulmonary trunk)
  const lAurGeo = trackGeo(
    deformChamberGeometry(0.28, 32, 24, (v) => {
      v.z *= 1.48;
      v.y *= 0.68;
      v.x *= 0.72;
      v.y += Math.sin(v.z * 11.0) * 0.022;
    }),
  );
  const lAurMesh = new THREE.Mesh(lAurGeo, matLA);
  lAurMesh.position.set(0.76, 0.66, 0.16);
  lAurMesh.rotation.set(0.1, 0.25, -0.15);
  atriumGroup.add(lAurMesh);
  registerPart('left-atrium', lAurMesh, matLA);

  // --- 5. Great Blood Vessels (Accurate Anatomical Crossings & Cut Lumens) ---
  // Aorta & Arkus Aorta + Aorta Desendens
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.42, -0.04),
    new THREE.Vector3(-0.08, 1.15, 0.06),
    new THREE.Vector3(-0.06, 1.88, -0.02),
    new THREE.Vector3(0.28, 2.26, -0.18),
    new THREE.Vector3(0.68, 2.02, -0.5),
    new THREE.Vector3(0.64, 1.24, -0.82),
    new THREE.Vector3(0.46, 0.05, -0.9),
    new THREE.Vector3(0.32, -1.85, -0.78),
  ]);
  const aortaGeo = trackGeo(
    buildTaperedVesselGeometry(aortaCurve, 64, 0.34, 0.25, 28, (t) =>
      t < 0.08 ? 1.12 - t * 1.4 : 1.0,
    ),
  );
  const aortaMesh = new THREE.Mesh(aortaGeo, matAorta);
  aortaMesh.castShadow = true;
  heartGroup.add(aortaMesh);
  registerPart('aorta', aortaMesh, matAorta);

  addVesselLumenCap(
    heartGroup,
    aortaCurve.getPointAt(1),
    aortaCurve.getTangentAt(1),
    0.25,
    matAorta,
    matLumenDark,
    ownedGeos,
  );

  // 3 Iconic Superior Branches of the Aortic Arch
  const archBranches = [
    {
      pts: [
        new THREE.Vector3(-0.04, 2.06, -0.06),
        new THREE.Vector3(-0.22, 2.52, -0.02),
        new THREE.Vector3(-0.32, 2.86, 0.04),
      ],
      r0: 0.145,
      r1: 0.125,
    },
    {
      pts: [
        new THREE.Vector3(0.18, 2.22, -0.14),
        new THREE.Vector3(0.16, 2.66, -0.12),
        new THREE.Vector3(0.14, 2.98, -0.1),
      ],
      r0: 0.105,
      r1: 0.09,
    },
    {
      pts: [
        new THREE.Vector3(0.46, 2.18, -0.32),
        new THREE.Vector3(0.54, 2.62, -0.34),
        new THREE.Vector3(0.62, 2.92, -0.36),
      ],
      r0: 0.11,
      r1: 0.095,
    },
  ];
  archBranches.forEach((b) => {
    const c = new THREE.CatmullRomCurve3(b.pts);
    const g = trackGeo(buildTaperedVesselGeometry(c, 22, b.r0, b.r1, 20));
    const m = new THREE.Mesh(g, matAorta);
    m.castShadow = true;
    heartGroup.add(m);
    registerPart('aorta', m, matAorta);
    addVesselLumenCap(heartGroup, c.getPointAt(1), c.getTangentAt(1), b.r1, matAorta, matLumenDark, ownedGeos);
  });

  // Arteri Pulmonalis (Truncus Pulmonalis crossing in front of ascending aorta + bifurcation)
  const pulmTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.34, 0.5),
    new THREE.Vector3(-0.08, 0.88, 0.52),
    new THREE.Vector3(0.16, 1.32, 0.28),
    new THREE.Vector3(0.28, 1.46, -0.02),
  ]);
  const pulmTrunkGeo = trackGeo(buildTaperedVesselGeometry(pulmTrunkCurve, 32, 0.3, 0.25, 24));
  const pulmTrunkMesh = new THREE.Mesh(pulmTrunkGeo, matPulmArt);
  pulmTrunkMesh.castShadow = true;
  heartGroup.add(pulmTrunkMesh);
  registerPart('pulmonary-artery', pulmTrunkMesh, matPulmArt);

  // Left Pulmonary Artery (going toward anatomical left [+X])
  const lpaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 1.44, -0.02),
    new THREE.Vector3(0.82, 1.44, -0.22),
    new THREE.Vector3(1.52, 1.38, -0.32),
  ]);
  const lpaGeo = trackGeo(buildTaperedVesselGeometry(lpaCurve, 26, 0.22, 0.19, 22));
  const lpaMesh = new THREE.Mesh(lpaGeo, matPulmArt);
  lpaMesh.castShadow = true;
  heartGroup.add(lpaMesh);
  registerPart('pulmonary-artery', lpaMesh, matPulmArt);
  addVesselLumenCap(heartGroup, lpaCurve.getPointAt(1), lpaCurve.getTangentAt(1), 0.19, matPulmArt, matLumenBlueDark, ownedGeos);

  // Right Pulmonary Artery (sweeping behind aorta toward anatomical right [-X])
  const rpaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 1.42, -0.04),
    new THREE.Vector3(-0.46, 1.38, -0.34),
    new THREE.Vector3(-1.18, 1.32, -0.44),
    new THREE.Vector3(-1.66, 1.28, -0.42),
  ]);
  const rpaGeo = trackGeo(buildTaperedVesselGeometry(rpaCurve, 28, 0.22, 0.19, 22));
  const rpaMesh = new THREE.Mesh(rpaGeo, matPulmArt);
  rpaMesh.castShadow = true;
  heartGroup.add(rpaMesh);
  registerPart('pulmonary-artery', rpaMesh, matPulmArt);
  addVesselLumenCap(heartGroup, rpaCurve.getPointAt(1), rpaCurve.getTangentAt(1), 0.19, matPulmArt, matLumenBlueDark, ownedGeos);

  // Ligamentum arteriosum (subtle fibrous cord between pulmonary bifurcation & aortic arch)
  const ligCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 1.54, -0.08),
    new THREE.Vector3(0.32, 1.82, -0.18),
  ]);
  const ligGeo = trackGeo(buildTaperedVesselGeometry(ligCurve, 10, 0.045, 0.04, 10));
  const ligMesh = new THREE.Mesh(ligGeo, matFat);
  heartGroup.add(ligMesh);

  // Vena Kava Superior (Superior Vena Cava)
  const vcsCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.78, -0.08),
    new THREE.Vector3(-0.98, 1.52, -0.14),
    new THREE.Vector3(-1.02, 2.38, -0.18),
  ]);
  const vcsGeo = trackGeo(buildTaperedVesselGeometry(vcsCurve, 26, 0.29, 0.26, 24));
  const vcsMesh = new THREE.Mesh(vcsGeo, matVCS);
  vcsMesh.castShadow = true;
  heartGroup.add(vcsMesh);
  registerPart('superior-vena-cava', vcsMesh, matVCS);
  addVesselLumenCap(heartGroup, vcsCurve.getPointAt(1), vcsCurve.getTangentAt(1), 0.26, matVCS, matLumenBlueDark, ownedGeos);

  // Vena Kava Inferior (Inferior Vena Cava)
  const vciCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.82, -0.1, -0.34),
    new THREE.Vector3(-0.88, -0.92, -0.42),
    new THREE.Vector3(-0.92, -1.78, -0.48),
  ]);
  const vciGeo = trackGeo(buildTaperedVesselGeometry(vciCurve, 22, 0.3, 0.28, 24));
  const vciMesh = new THREE.Mesh(vciGeo, matVCI);
  vciMesh.castShadow = true;
  heartGroup.add(vciMesh);
  registerPart('inferior-vena-cava', vciMesh, matVCI);
  addVesselLumenCap(heartGroup, vciCurve.getPointAt(1), vciCurve.getTangentAt(1), 0.28, matVCI, matLumenBlueDark, ownedGeos);

  // 4 Vena Pulmonalis (2 left + 2 right posterior veins entering Atrium Kiri)
  const pvCurves = [
    [new THREE.Vector3(0.95, 0.84, -0.62), new THREE.Vector3(1.58, 0.94, -0.64)],
    [new THREE.Vector3(0.94, 0.56, -0.64), new THREE.Vector3(1.54, 0.48, -0.7)],
    [new THREE.Vector3(0.18, 0.86, -0.74), new THREE.Vector3(-0.62, 0.92, -0.82)],
    [new THREE.Vector3(0.2, 0.56, -0.74), new THREE.Vector3(-0.56, 0.48, -0.84)],
  ];
  pvCurves.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts);
    const g = trackGeo(buildTaperedVesselGeometry(c, 16, 0.145, 0.125, 18));
    const m = new THREE.Mesh(g, matPulmVein);
    heartGroup.add(m);
    registerPart('pulmonary-veins', m, matPulmVein);
    addVesselLumenCap(heartGroup, c.getPointAt(1), c.getTangentAt(1), 0.125, matPulmVein, matLumenDark, ownedGeos);
  });

  // --- 6. Branching Coronary Arteries & Great Cardiac Vein ---
  const addCoronaryTube = (pts: THREE.Vector3[], r0: number, r1: number, isVein = false) => {
    const c = new THREE.CatmullRomCurve3(pts);
    const g = trackGeo(buildTaperedVesselGeometry(c, 32, r0, r1, 10));
    const mat = isVein ? matCoronaryVein : matCoronaryArt;
    const m = new THREE.Mesh(g, mat);
    coronaryGroup.add(m);
    registerPart('coronary-arteries', m, mat, false);
  };

  // LAD (Left Anterior Descending) snaking down the anterior interventricular groove
  addCoronaryTube(
    [
      new THREE.Vector3(0.26, 0.58, 0.48),
      new THREE.Vector3(0.08, 0.25, 0.86),
      new THREE.Vector3(0.18, -0.25, 1.04),
      new THREE.Vector3(0.32, -0.78, 0.94),
      new THREE.Vector3(0.48, -1.32, 0.68),
      new THREE.Vector3(0.62, -1.72, 0.42),
    ],
    0.044,
    0.018,
  );
  // Diagonal branches off LAD over the Left Ventricle
  addCoronaryTube(
    [
      new THREE.Vector3(0.12, 0.08, 0.94),
      new THREE.Vector3(0.55, -0.08, 0.92),
      new THREE.Vector3(0.92, -0.32, 0.64),
    ],
    0.028,
    0.012,
  );
  addCoronaryTube(
    [
      new THREE.Vector3(0.22, -0.45, 1.0),
      new THREE.Vector3(0.64, -0.66, 0.82),
      new THREE.Vector3(0.92, -0.92, 0.48),
    ],
    0.024,
    0.01,
  );
  addCoronaryTube(
    [
      new THREE.Vector3(0.34, -0.92, 0.88),
      new THREE.Vector3(0.68, -1.16, 0.66),
    ],
    0.02,
    0.01,
  );

  // Great Cardiac Vein running alongside the LAD
  addCoronaryTube(
    [
      new THREE.Vector3(0.68, -1.62, 0.4),
      new THREE.Vector3(0.42, -0.92, 0.88),
      new THREE.Vector3(0.25, -0.22, 1.04),
      new THREE.Vector3(0.18, 0.28, 0.86),
      new THREE.Vector3(0.52, 0.42, 0.68),
      new THREE.Vector3(0.98, 0.34, 0.2),
    ],
    0.018,
    0.036,
    true,
  );

  // LCx (Left Circumflex) wrapping under the left auricle toward the posterior face
  addCoronaryTube(
    [
      new THREE.Vector3(0.24, 0.56, 0.5),
      new THREE.Vector3(0.64, 0.38, 0.62),
      new THREE.Vector3(1.06, 0.26, 0.16),
      new THREE.Vector3(1.0, 0.14, -0.48),
      new THREE.Vector3(0.54, 0.08, -0.82),
    ],
    0.038,
    0.016,
  );

  // RCA (Right Coronary Artery) in the right AV groove with acute marginal branches
  addCoronaryTube(
    [
      new THREE.Vector3(-0.22, 0.52, 0.54),
      new THREE.Vector3(-0.56, 0.34, 0.72),
      new THREE.Vector3(-0.92, 0.16, 0.56),
      new THREE.Vector3(-1.06, 0.02, 0.08),
      new THREE.Vector3(-0.76, -0.1, -0.52),
    ],
    0.04,
    0.018,
  );
  addCoronaryTube(
    [
      new THREE.Vector3(-0.62, 0.28, 0.7),
      new THREE.Vector3(-0.46, -0.3, 0.9),
      new THREE.Vector3(-0.24, -0.82, 0.78),
    ],
    0.024,
    0.011,
  );
  addCoronaryTube(
    [
      new THREE.Vector3(-0.88, 0.1, 0.52),
      new THREE.Vector3(-0.72, -0.5, 0.64),
      new THREE.Vector3(-0.42, -0.96, 0.52),
    ],
    0.022,
    0.01,
  );

  // --- 7. Animated Oxygenated & Deoxygenated Blood Flow Corpuscles ---
  const corpuscleGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
  corpuscleGeo.scale(1.2, 0.62, 1.2); // subtle biconcave red-blood-cell proportion

  const redBloodMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5447,
      toneMapped: false,
    }),
  );
  const blueBloodMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5da9ff,
      toneMapped: false,
    }),
  );

  const redPaths = [
    // Pulmonary veins -> LA -> LV -> Aortic arch -> Descending aorta
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.5, 0.88, -0.62),
      new THREE.Vector3(0.6, 0.68, -0.45),
      new THREE.Vector3(0.42, -0.32, -0.02),
      new THREE.Vector3(0.46, -0.95, 0.18),
      new THREE.Vector3(0.08, 0.48, -0.04),
      new THREE.Vector3(-0.08, 1.65, 0.02),
      new THREE.Vector3(0.28, 2.24, -0.18),
      new THREE.Vector3(0.68, 1.88, -0.56),
      new THREE.Vector3(0.48, 0.05, -0.88),
      new THREE.Vector3(0.32, -1.78, -0.78),
    ]),
    // Alternate route to superior aortic arch branch
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, 0.88, -0.8),
      new THREE.Vector3(0.48, 0.66, -0.46),
      new THREE.Vector3(0.35, -0.42, 0.04),
      new THREE.Vector3(0.04, 0.68, 0.0),
      new THREE.Vector3(-0.06, 1.98, -0.04),
      new THREE.Vector3(-0.3, 2.82, 0.04),
    ]),
  ];

  const bluePaths = [
    // VCS -> RA -> RV -> Pulmonary Trunk -> Left Pulmonary Artery
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.02, 2.34, -0.18),
      new THREE.Vector3(-0.92, 0.72, -0.02),
      new THREE.Vector3(-0.46, -0.25, 0.24),
      new THREE.Vector3(-0.22, 0.36, 0.48),
      new THREE.Vector3(0.06, 1.18, 0.42),
      new THREE.Vector3(0.26, 1.44, -0.02),
      new THREE.Vector3(1.48, 1.38, -0.32),
    ]),
    // VCI -> RA -> RV -> Pulmonary Trunk -> Right Pulmonary Artery
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.92, -1.72, -0.46),
      new THREE.Vector3(-0.84, 0.35, -0.12),
      new THREE.Vector3(-0.38, -0.35, 0.32),
      new THREE.Vector3(-0.18, 0.48, 0.52),
      new THREE.Vector3(0.18, 1.36, 0.16),
      new THREE.Vector3(-0.42, 1.38, -0.34),
      new THREE.Vector3(-1.62, 1.28, -0.42),
    ]),
  ];

  const redTracks: BloodParticleTrack[] = [];
  const blueTracks: BloodParticleTrack[] = [];
  const countPerSide = 48;

  for (let i = 0; i < countPerSide; i++) {
    redTracks.push({
      curve: redPaths[i % redPaths.length],
      offset: i / countPerSide,
      speed: 0.22 + (i % 5) * 0.018,
      scale: 0.75 + (i % 3) * 0.2,
    });
    blueTracks.push({
      curve: bluePaths[i % bluePaths.length],
      offset: i / countPerSide,
      speed: 0.2 + (i % 5) * 0.016,
      scale: 0.75 + (i % 3) * 0.2,
    });
  }

  const redBloodMesh = new THREE.InstancedMesh(corpuscleGeo, redBloodMat, countPerSide);
  const blueBloodMesh = new THREE.InstancedMesh(corpuscleGeo, blueBloodMat, countPerSide);
  redBloodMesh.frustumCulled = false;
  blueBloodMesh.frustumCulled = false;
  redBloodMesh.renderOrder = 4;
  blueBloodMesh.renderOrder = 4;
  bloodFlowGroup.add(redBloodMesh, blueBloodMesh);

  return {
    root,
    heartGroup,
    ventricleGroup,
    atriumGroup,
    coronaryGroup,
    bloodFlowGroup,
    partMeshes,
    partMaterials,
    baseEmissive,
    hitMeshes,
    wallMaterials,
    redBloodMesh,
    blueBloodMesh,
    redTracks,
    blueTracks,
    dispose: () => {
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
      ownedTexs.forEach((t) => t.dispose());
    },
  };
}
