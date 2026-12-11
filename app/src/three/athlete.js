import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/**
 * Studio-quality athlete: a rigged GLB (Mixamo skeleton) driven by the hidden
 * procedural mannequin. The mannequin stays the single source of truth for the
 * animation (clips, IK targets, HUD angles); every frame the athlete's bones are
 * retargeted onto it with 2-bone IK for arms/legs, so hands stay on the bars and
 * feet stay on the floor even though the proportions differ.
 *
 * Any GLB with Mixamo bone names (mixamorig:Hips, ...) works here.
 */

const MODEL_URL = (() => {
  const pick = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('athlete') : null;
  return `${import.meta.env.BASE_URL}models/${/^[\w-]+$/.test(pick || '') ? pick : 'athlete'}.glb`;
})();

// driver proportions (see mannequin.js)
const DRIVER_LEG = 0.82; // upper leg + lower leg
const DRIVER_ARM = 0.58; // upper arm + forearm
const DRIVER_SOLE = 0.057; // ankle joint to sole

const Z = new THREE.Vector3(0, 0, 1);
// Canonical bone names are the Mixamo ones (Hips, Spine1, LeftUpLeg, LeftHandIndex2...).
// Unreal-mannequin style rigs (pelvis, spine_01, upperarm_l, thigh_l, index_01_l...) are mapped onto them.
const UE_BASE = {
  pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head',
  clavicle: 'Shoulder', upperarm: 'Arm', lowerarm: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', calf: 'Leg', foot: 'Foot', ball: 'ToeBase'
};
const norm = (n) => {
  const mixamo = n.replace(/^mixamorig:?/, '').replace(/[:.]/g, '');
  const m = /^(.+?)_(l|r)$/i.exec(mixamo);
  if (!m) return UE_BASE[mixamo.toLowerCase()] || mixamo;
  const side = m[2].toLowerCase() === 'l' ? 'Left' : 'Right';
  const base = m[1].toLowerCase();
  const finger = /^(index|middle|ring|pinky|thumb)_0?(\d)$/.exec(base);
  if (finger) return `${side}Hand${finger[1][0].toUpperCase()}${finger[1].slice(1)}${finger[2]}`;
  return UE_BASE[base] ? side + UE_BASE[base] : mixamo;
};

// ------------------------------------------------------------------ loading

let templatePromise = null;

export function loadAthleteTemplate() {
  if (!templatePromise) {
    templatePromise = new GLTFLoader().loadAsync(MODEL_URL).then((gltf) => {
      prepareTemplate(gltf.scene);
      return gltf.scene;
    });
    templatePromise.catch(() => {
      templatePromise = null;
    });
  }
  return templatePromise;
}

// body regions used for the muscle highlight, from skin weights
const REGION = {
  // [chest/back, core, glutes, arms, shoulders, legs]
  Spine1: [1, 0, 0, 0, 0, 0],
  Spine2: [1, 0, 0, 0, 0, 0],
  Spine: [0, 1, 0, 0, 0, 0],
  Hips: [0, 0, 1, 0, 0, 0],
  Shoulder: [0, 0, 0, 0, 1, 0],
  Arm: [0, 0, 0, 1, 0.55, 0],
  ForeArm: [0, 0, 0, 1, 0, 0],
  Hand: [0, 0, 0, 1, 0, 0],
  UpLeg: [0, 0, 0, 0, 0, 1],
  Leg: [0, 0, 0, 0, 0, 1],
  Foot: [0, 0, 0, 0, 0, 1],
  Toe: [0, 0, 0, 0, 0, 1]
};

function regionFor(boneName) {
  const n = norm(boneName).replace(/^(Left|Right)/, '');
  if (REGION[n]) return REGION[n];
  if (n.startsWith('Hand')) return REGION.Hand; // fingers
  if (n.startsWith('Toe')) return REGION.Toe;
  return null;
}

function prepareTemplate(scene) {
  scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry;
    if (g.getAttribute('hlA')) return;
    const idx = g.getAttribute('skinIndex');
    const wgt = g.getAttribute('skinWeight');
    const n = idx.count;
    const hlA = new Float32Array(n * 4);
    const hlB = new Float32Array(n * 4);
    const perBone = o.skeleton.bones.map((b) => regionFor(b.name));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        const r = perBone[idx.getComponent(i, k)];
        const w = wgt.getComponent(i, k);
        if (!r || !w) continue;
        for (let c = 0; c < 4; c++) hlA[i * 4 + c] += r[c] * w;
        hlB[i * 4] += r[4] * w;
        hlB[i * 4 + 1] += r[5] * w;
      }
    }
    g.setAttribute('hlA', new THREE.BufferAttribute(hlA, 4));
    g.setAttribute('hlB', new THREE.BufferAttribute(hlB, 4));
  });
}

// ------------------------------------------------------------------ math

function frameQuat(a, f, out) {
  const x = a.clone().normalize();
  let b = f.clone().addScaledVector(x, -f.dot(x));
  if (b.lengthSq() < 1e-8) {
    b = new THREE.Vector3(0, 1, 0);
    b.addScaledVector(x, -b.dot(x));
    if (b.lengthSq() < 1e-8) b.set(1, 0, 0).addScaledVector(x, -x.x);
  }
  b.normalize();
  const c = new THREE.Vector3().crossVectors(x, b);
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, b, c));
}

function solveElbow(S, T, L1, L2, pole) {
  const toT = T.clone().sub(S);
  let dist = toT.length();
  const dir = dist > 1e-6 ? toT.divideScalar(dist) : new THREE.Vector3(0, -1, 0);
  dist = Math.min(Math.max(dist, 0.05), L1 + L2 - 1e-3);
  const reach = S.clone().addScaledVector(dir, dist);
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (p.lengthSq() < 1e-8) p.set(0, 0, -1).addScaledVector(dir, dir.z);
  p.normalize();
  return { E: S.clone().addScaledVector(dir, a).addScaledVector(p, h), T: reach };
}

// ------------------------------------------------------------------ athlete

export function createAthlete(template, { ghost = false } = {}) {
  const group = new THREE.Group();
  const root = SkeletonUtils.clone(template);
  group.add(root);

  const bones = {};
  root.traverse((o) => {
    if (o.isBone) bones[norm(o.name)] = o;
  });
  const need = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
  for (const s of ['Left', 'Right']) need.push(`${s}Arm`, `${s}ForeArm`, `${s}Hand`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`);
  for (const n of need) if (!bones[n]) throw new Error(`Osso ausente no modelo: ${n}`);

  // ---- materials
  const uniforms = {
    uHL1: { value: new THREE.Vector4() },
    uHL2: { value: new THREE.Vector4() },
    uHLColor: { value: new THREE.Color(0xc8f751) }
  };
  const mats = [];
  const meshes = [];
  root.traverse((o) => {
    if (!o.isSkinnedMesh && !o.isMesh) return;
    meshes.push(o);
    const isJoint = /joint/i.test(o.material?.name || '') || /joint/i.test(o.name);
    let m;
    if (ghost) {
      m = new THREE.MeshStandardMaterial({
        color: 0xff5b5b,
        emissive: 0x5a1414,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: isJoint ? 0.2 : 0.3,
        depthWrite: false,
        roughness: 0.6
      });
    } else if (o.material?.map || o.material?.normalMap) {
      // photographic/authored materials: keep every map, alpha and tint from the model
      m = o.material.clone();
      m.envMapIntensity = 1;
    } else if (isJoint) {
      m = new THREE.MeshPhysicalMaterial({ color: 0x333c47, roughness: 0.42, metalness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.3 });
    } else {
      m = new THREE.MeshPhysicalMaterial({
        color: 0xe8edf3,
        roughness: 0.3,
        metalness: 0.0,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        sheen: 0.35,
        sheenColor: new THREE.Color(0xb8d0ff),
        sheenRoughness: 0.5
      });
    }
    if (!ghost) {
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec4 hlA;\nattribute vec4 hlB;\nuniform vec4 uHL1;\nuniform vec4 uHL2;\nvarying float vHL;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHL = dot(hlA, uHL1) + dot(hlB, uHL2);');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vHL;\nuniform vec3 uHLColor;')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uHLColor * 0.85, clamp(vHL, 0.0, 1.0) * 0.8);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHLColor * clamp(vHL, 0.0, 1.0) * 0.1;');
      };
      m.customProgramCacheKey = () => 'athlete-hl';
    }
    o.material = m;
    mats.push(m);
    o.castShadow = !ghost;
    o.receiveShadow = !ghost;
    o.frustumCulled = false;
  });

  // ---- measure rest pose and scale to the driver's proportions
  group.updateMatrixWorld(true);
  const wp = (b) => b.getWorldPosition(new THREE.Vector3());
  const lenOf = (a, b) => wp(bones[a]).distanceTo(wp(bones[b]));
  const legLen = lenOf('LeftUpLeg', 'LeftLeg') + lenOf('LeftLeg', 'LeftFoot');
  const armLen = lenOf('LeftArm', 'LeftForeArm') + lenOf('LeftForeArm', 'LeftHand');
  const scale = Math.max(DRIVER_LEG / legLen, DRIVER_ARM / armLen);
  group.scale.setScalar(scale);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const ankleHeight = Math.max(0.03, wp(bones.LeftFoot).y - box.min.y);

  // ---- rest data per driven bone
  const childOf = {
    LeftArm: 'LeftForeArm', RightArm: 'RightForeArm',
    LeftForeArm: 'LeftHand', RightForeArm: 'RightHand',
    LeftHand: 'LeftHandMiddle1', RightHand: 'RightHandMiddle1',
    LeftUpLeg: 'LeftLeg', RightUpLeg: 'RightLeg',
    LeftLeg: 'LeftFoot', RightLeg: 'RightFoot'
  };
  const rest = {};
  for (const name of Object.keys(bones)) {
    const b = bones[name];
    const q0 = b.getWorldQuaternion(new THREE.Quaternion());
    const entry = { q0 };
    const child = bones[childOf[name]];
    if (child) {
      const a0 = wp(child).sub(wp(b)).normalize();
      entry.F0inv = frameQuat(a0, Z, new THREE.Quaternion()).invert();
    }
    rest[name] = entry;
  }

  // ---- grip: curl the fingers a little so hands wrap the bars
  for (const side of ['Left', 'Right']) {
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
      for (let i = 1; i <= 3; i++) {
        const b = bones[`${side}Hand${finger}${i}`];
        if (!b) continue;
        b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (side === 'Left' ? -1 : 1) * (i === 1 ? 0.9 : 1.15)));
      }
    }
    for (let i = 1; i <= 3; i++) {
      const b = bones[`${side}HandThumb${i}`];
      if (b) b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (side === 'Left' ? -1 : 1) * 0.25));
    }
  }

  // ---- per-frame retarget
  const qd = new THREE.Quaternion();
  const tmpQ = new THREE.Quaternion();
  const tmpQ2 = new THREE.Quaternion();
  const dqOf = (J, name) => J[name].getWorldQuaternion(new THREE.Quaternion());
  const dpOf = (J, name) => J[name].getWorldPosition(new THREE.Vector3());
  const lastPole = { L: new THREE.Vector3(0, -0.2, -1), R: new THREE.Vector3(0, -0.2, -1), KL: new THREE.Vector3(0, 0, 1), KR: new THREE.Vector3(0, 0, 1) };

  function setWorld(b, Q) {
    b.parent.getWorldQuaternion(tmpQ2).invert();
    b.quaternion.copy(tmpQ2.multiply(Q));
    b.updateMatrixWorld(true);
  }

  function orient(name, driverQ) {
    setWorld(bones[name], tmpQ.copy(driverQ).multiply(rest[name].q0).clone());
  }

  function frameFor(name, a, f) {
    return frameQuat(a, f, new THREE.Quaternion()).multiply(rest[name].F0inv).multiply(rest[name].q0);
  }

  function poleOf(J, upper, mid, end, key, fallbackSign) {
    const S = dpOf(J, upper);
    const T = dpOf(J, end);
    const E = dpOf(J, mid);
    const dir = T.clone().sub(S).normalize();
    const p = E.clone().sub(S);
    p.addScaledVector(dir, -p.dot(dir));
    if (p.length() > 0.012) lastPole[key].copy(p.normalize());
    void fallbackSign;
    return lastPole[key];
  }

  // describes one limb chain: driver joints, GLB bones and the contact target
  const chains = [];
  for (const side of ['L', 'R']) {
    for (const kind of ['arm', 'leg']) {
      const isArm = kind === 'arm';
      const s = side === 'L' ? 'Left' : 'Right';
      const names = isArm ? ['Arm', 'ForeArm', 'Hand'] : ['UpLeg', 'Leg', 'Foot'];
      chains.push({
        isArm,
        side,
        key: isArm ? side : `K${side}`,
        ikFlag: isArm ? `hand${side}` : `foot${side}`,
        bones: names.map((n) => bones[s + n]),
        boneNames: names.map((n) => s + n),
        dUpper: isArm ? `arm${side}` : `leg${side}`,
        dMid: isArm ? `elbow${side}` : `knee${side}`,
        dEnd: isArm ? `wrist${side}` : `ankle${side}`,
        driverLen: isArm ? DRIVER_ARM : DRIVER_LEG,
        len: lenOf(s + names[0], s + names[1]) + lenOf(s + names[1], s + names[2])
      });
    }
  }

  const _A = new THREE.Matrix3();
  const _b = new THREE.Vector3();

  /** Least-squares hips shift so constrained hands/feet keep their contacts. */
  function solveHips(items) {
    const active = items.filter((c) => c.constrained);
    const delta = new THREE.Vector3();
    if (!active.length) return delta;
    for (let it = 0; it < 4; it++) {
      const A = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      _b.set(0, 0, 0);
      for (const c of active) {
        const v = c.S.clone().add(delta).sub(c.T);
        const d = Math.max(v.length(), 1e-4);
        const n = v.divideScalar(d);
        const r = d - c.want;
        A[0] += n.x * n.x; A[1] += n.x * n.y; A[2] += n.x * n.z;
        A[3] += n.y * n.x; A[4] += n.y * n.y; A[5] += n.y * n.z;
        A[6] += n.z * n.x; A[7] += n.z * n.y; A[8] += n.z * n.z;
        _b.addScaledVector(n, r);
      }
      const lambda = 0.05;
      A[0] += lambda; A[4] += lambda; A[8] += lambda;
      _A.set(...A);
      if (Math.abs(_A.determinant()) < 1e-9) break;
      delta.sub(_b.applyMatrix3(_A.invert()));
    }
    return delta.clampLength(0, 0.6);
  }

  function solveChain(J, c, target) {
    const [upper, mid, end] = c.bones;
    const [nU, nM, nE] = c.boneNames;
    const dEndQ = dqOf(J, c.dEnd);
    const pole = poleOf(J, c.dUpper, c.dMid, c.dEnd, c.key).clone();

    const S = wp(upper);
    const L1 = wp(mid).distanceTo(S);
    const L2 = wp(end).distanceTo(wp(mid));
    const { E, T } = solveElbow(S, target, L1, L2, pole);

    const fUpper = new THREE.Vector3(0, 0, 1).applyQuaternion(dqOf(J, c.dUpper));
    setWorld(upper, frameFor(nU, E.clone().sub(S), fUpper));
    const fMid = new THREE.Vector3(0, 0, 1).applyQuaternion(dqOf(J, c.dMid));
    setWorld(mid, frameFor(nM, T.clone().sub(E), fMid));

    if (c.isArm) {
      const a = new THREE.Vector3(0, -1, 0).applyQuaternion(dEndQ);
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(dEndQ);
      setWorld(end, frameFor(nE, a, f));
    } else {
      orient(nE, dEndQ);
    }
  }

  function update(J, ik = {}) {
    // root + spine follow the driver; hips position is solved below
    const hips = bones.Hips;
    const driverHips = dpOf(J, 'hips');
    const place = (pos) => {
      hips.position.copy(hips.parent.worldToLocal(pos.clone()));
      orient('Hips', dqOf(J, 'hips'));
    };
    place(driverHips);

    const spineQ = dqOf(J, 'spine');
    const chestQ = dqOf(J, 'chest');
    orient('Spine', spineQ);
    orient('Spine1', tmpQ.copy(spineQ).slerp(chestQ, 0.5).clone());
    orient('Spine2', chestQ);
    orient('Neck', dqOf(J, 'neck'));
    orient('Head', dqOf(J, 'head'));

    // contact targets for each limb
    const items = chains.map((c) => {
      const Sd = dpOf(J, c.dUpper);
      const Td = dpOf(J, c.dEnd);
      const endQ = dqOf(J, c.dEnd);
      // IK-driven limbs are contacts; so are feet the driver keeps on the floor
      const grounded = !c.isArm && Td.y - DRIVER_SOLE < 0.03;
      const constrained = Boolean(ik[c.ikFlag]) || grounded;
      const ext = Math.min(0.995, Td.distanceTo(Sd) / c.driverLen);
      const T = Td.clone();
      if (!c.isArm) T.add(new THREE.Vector3(0, -DRIVER_SOLE + ankleHeight, 0).applyQuaternion(endQ));
      return { c, Sd, Td, T, constrained, ext, S: wp(c.bones[0]), want: ext * c.len };
    });

    const delta = solveHips(items);
    if (delta.lengthSq() > 0) {
      place(driverHips.clone().add(delta));
      items.forEach((it) => it.S.add(delta));
    }

    for (const it of items) {
      let target = it.T;
      if (!it.constrained) {
        // free limb: keep the driver's extension ratio and direction
        target = it.S.clone().add(it.Td.clone().sub(it.Sd).multiplyScalar(it.c.len / it.c.driverLen));
      }
      if (!it.c.isArm && target.y < ankleHeight) target = target.clone().setY(ankleHeight); // never sink into the floor
      solveChain(J, it.c, target);
    }
  }

  function setHighlight(keys = []) {
    if (ghost) return;
    const on = (k) => (keys.includes(k) ? 1 : 0);
    uniforms.uHL1.value.set(Math.max(on('chest'), on('back')), on('core'), on('glutes'), on('arms'));
    uniforms.uHL2.value.set(on('shoulders'), on('legs'), 0, 0);
  }

  function dispose() {
    mats.forEach((m) => m.dispose());
  }

  return { group, update, setHighlight, dispose, meshes };
}
