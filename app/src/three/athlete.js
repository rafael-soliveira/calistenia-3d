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
const DRIVER_HEIGHT = 1.79; // head top to sole when standing
const DRIVER_PALM = 0.045; // wrist joint to palm centre (the grip point of every hand target)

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
    const loader = new GLTFLoader();
    const hairUrl = MODEL_URL.replace(/\.glb$/, '-hair.glb');
    templatePromise = Promise.all([
      loader.loadAsync(MODEL_URL),
      loader.loadAsync(hairUrl).catch(() => null) // hair/beard are optional
    ]).then(([body, hair]) => {
      const scene = body.scene;
      scene.updateMatrixWorld(true);
      if (hair) {
        // hair and beard are authored in the body's rest pose: glue them to the head bone
        let head = null;
        scene.traverse((o) => {
          if (o.isBone && norm(o.name) === 'Head') head = o;
        });
        const parts = [...hair.scene.children];
        if (head) parts.forEach((part) => {
          scene.add(part);
          part.userData.hair = true;
          head.attach(part);
        });
      }
      prepareTemplate(scene);
      return scene;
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
    const matName = o.material?.name || '';
    const isHair = /hair/i.test(matName) || o.userData.hair || o.parent?.userData?.hair;
    const isEye = /eye/i.test(matName);
    if (ghost && (isHair || isEye)) {
      o.visible = false;
      return;
    }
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
    } else if (isHair) {
      // hair cards: authored white with an alpha mask, tinted here
      m = o.material.clone();
      m.color.set(0x2a1d15);
      m.alphaTest = 0.4;
      m.transparent = false;
      m.depthWrite = true;
      m.side = THREE.DoubleSide;
      m.roughness = 0.55;
      m.metalness = 0;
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
  const box0 = new THREE.Box3().setFromObject(root);
  const scale = DRIVER_HEIGHT / (box0.max.y - box0.min.y);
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

  // ---- shoulder girdle: scapular elevation / depression (clavicle swings about the chest's front axis)
  const clavicles = ['Left', 'Right'].map((sd) => ({ bone: bones[`${sd}Shoulder`], rest: bones[`${sd}Shoulder`]?.quaternion.clone(), sign: sd === 'Left' ? 1 : -1 }));
  const _cv = new THREE.Quaternion();
  function poseShoulders(chestQ, shrugDeg) {
    for (const c of clavicles) {
      if (!c.bone) continue;
      c.bone.parent.getWorldQuaternion(tmpQ2);
      const front = new THREE.Vector3(0, 0, 1).applyQuaternion(chestQ);
      _cv.setFromAxisAngle(front, c.sign * shrugDeg * (Math.PI / 180));
      setWorld(c.bone, _cv.multiply(tmpQ2.multiply(c.rest)).clone());
    }
  }

  // ---- fingers: closed around bars, relaxed on the floor (animated per frame)
  const CURL_AXIS = new THREE.Vector3(1, 0, 0); // flexion axis of the finger bones (Y is the bone's long axis)
  const fingers = [];
  for (const side of ['Left', 'Right']) {
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      for (let i = 1; i <= 3; i++) {
        const b = bones[`${side}Hand${finger}${i}`];
        if (!b) continue;
        const thumb = finger === 'Thumb';
        fingers.push({
          bone: b,
          rest: b.quaternion.clone(),
          closed: thumb ? 0.35 : i === 1 ? 0.95 : 1.2,
          relaxed: thumb ? 0.08 : 0.22,
          sign: side === 'Left' ? -1 : 1
        });
      }
    }
  }
  const _fq = new THREE.Quaternion();
  let gripNow = 0;
  function setGrip(amount) {
    gripNow += (amount - gripNow) * 0.25;
    for (const f of fingers) {
      const angle = f.relaxed + (f.closed - f.relaxed) * gripNow;
      f.bone.quaternion.copy(f.rest).multiply(_fq.setFromAxisAngle(CURL_AXIS, f.sign * angle));
    }
  }

  // distance from the wrist bone to the middle of the palm, to match the driver's grip point
  const gripDist = {};
  for (const s of ['Left', 'Right']) {
    const mid = bones[`${s}HandMiddle1`];
    gripDist[s] = mid ? wp(bones[`${s}Hand`]).distanceTo(wp(mid)) * 0.62 : DRIVER_PALM;
  }

  // ball-of-foot contact point in each foot bone's local frame (for toes-on-floor poses)
  const ballContact = {};
  for (const sd of ['Left', 'Right']) {
    const ball = bones[`${sd}ToeBase`] || bones[`${sd}Toe`];
    const foot = bones[`${sd}Foot`];
    if (!ball) continue;
    const ballH = Math.max(0.01, wp(ball).y - box.min.y);
    const off = wp(ball).sub(wp(foot)).sub(new THREE.Vector3(0, ballH, 0));
    ballContact[sd] = off.applyQuaternion(rest[`${sd}Foot`].q0.clone().invert());
  }

  // ---- per-frame retarget
  const qd = new THREE.Quaternion();
  const tmpQ = new THREE.Quaternion();
  const tmpQ2 = new THREE.Quaternion();
  const dqOf = (J, name) => J[name].getWorldQuaternion(new THREE.Quaternion());
  const dpOf = (J, name) => J[name].getWorldPosition(new THREE.Vector3());
  const lastPole = { L: new THREE.Vector3(0, -0.2, -1), R: new THREE.Vector3(0, -0.2, -1), KL: new THREE.Vector3(0, 0, 1), KR: new THREE.Vector3(0, 0, 1) };

  const bodyRot = new THREE.Quaternion(); // pitch the solver applies to the whole body
  const BODY_AXIS = new THREE.Vector3(1, 0, 0);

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
    return lastPole[key].clone().applyQuaternion(bodyRot);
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

  let supinate = false; // palms facing the athlete (chin-up): twist the forearm 180°
  /**
   * Full-body contact solve: finds a hips translation and a body pitch so that every
   * planted hand/foot keeps its contact despite the model's different proportions.
   */
  const FLOOR_W = 3;
  /** points of the torso/head that must stay above the floor (bone, clearance radius) */
  const FLOOR_BONES = [['Head', 0.17], ['Spine2', 0.17], ['Spine', 0.16], ['Hips', 0.13]];
  function solveBody(items, P0, floorPts = []) {
    const active = items.filter((c) => c.constrained);
    const t = new THREE.Vector3();
    let th = 0;
    if (!active.length && !floorPts.length) return { t, th };
    const LT = 0.02;
    const LTH = 0.03;
    const q = new THREE.Quaternion();
    const cost = (tt, thh) => {
      q.setFromAxisAngle(BODY_AXIS, thh);
      let sum = LT * tt.lengthSq() + LTH * thh * thh;
      for (const c of active) {
        const S = P0.clone().add(tt).add(c.S0.clone().sub(P0).applyQuaternion(q));
        const r = S.distanceTo(c.T) - c.want;
        sum += r * r;
      }
      for (const f of floorPts) {
        const y = P0.y + tt.y + f.rel.clone().applyQuaternion(q).y;
        const pen = Math.max(0, f.rad - y) * FLOOR_W;
        sum += pen * pen;
      }
      return sum;
    };
    let mu = 0.05;
    let best = cost(t, th);
    for (let it = 0; it < 24; it++) {
      q.setFromAxisAngle(BODY_AXIS, th);
      const A = Array.from({ length: 4 }, () => new Array(4).fill(0));
      const bv = [0, 0, 0, 0];
      for (const c of active) {
        const r = c.S0.clone().sub(P0).applyQuaternion(q);
        const v = P0.clone().add(t).add(r).sub(c.T);
        const d = Math.max(v.length(), 1e-4);
        const n = v.divideScalar(d);
        const res = d - c.want;
        const J = [n.x, n.y, n.z, n.dot(new THREE.Vector3().crossVectors(BODY_AXIS, r))];
        for (let i = 0; i < 4; i++) {
          bv[i] += J[i] * res;
          for (let k = 0; k < 4; k++) A[i][k] += J[i] * J[k];
        }
      }
      for (const f of floorPts) {
        const r = f.rel.clone().applyQuaternion(q);
        const y = P0.y + t.y + r.y;
        if (y >= f.rad) continue;
        const res = (y - f.rad) * FLOOR_W;
        const J = [0, FLOOR_W, 0, FLOOR_W * new THREE.Vector3().crossVectors(BODY_AXIS, r).y];
        for (let i = 0; i < 4; i++) {
          bv[i] += J[i] * res;
          for (let k = 0; k < 4; k++) A[i][k] += J[i] * J[k];
        }
      }
      bv[0] += LT * t.x; bv[1] += LT * t.y; bv[2] += LT * t.z; bv[3] += LTH * th;
      A[0][0] += LT; A[1][1] += LT; A[2][2] += LT; A[3][3] += LTH;
      let improved = false;
      for (let tries = 0; tries < 6 && !improved; tries++) {
        const M = A.map((row, i) => row.map((v, k) => v + (i === k ? mu : 0)));
        const x = bv.slice();
        let ok = true;
        for (let i = 0; i < 4 && ok; i++) {
          let piv = i;
          for (let k = i + 1; k < 4; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k;
          [M[i], M[piv]] = [M[piv], M[i]];
          [x[i], x[piv]] = [x[piv], x[i]];
          if (Math.abs(M[i][i]) < 1e-12) { ok = false; break; }
          for (let k = i + 1; k < 4; k++) {
            const f = M[k][i] / M[i][i];
            for (let m = i; m < 4; m++) M[k][m] -= f * M[i][m];
            x[k] -= f * x[i];
          }
        }
        if (!ok) { mu *= 4; continue; }
        for (let i = 3; i >= 0; i--) {
          let sum = x[i];
          for (let k = i + 1; k < 4; k++) sum -= M[i][k] * x[k];
          x[i] = sum / M[i][i];
        }
        const t2 = new THREE.Vector3(t.x - x[0], t.y - x[1], t.z - x[2]).clampLength(0, 0.6);
        const th2 = Math.max(-0.7, Math.min(0.7, th - x[3]));
        const c2 = cost(t2, th2);
        if (c2 < best) { best = c2; t.copy(t2); th = th2; mu = Math.max(1e-4, mu * 0.4); improved = true; } else mu *= 4;
      }
      if (!improved) break;
    }
    return { t, th };
  }

  function solveChain(J, c, target, contact) {
    const [upper, mid, end] = c.bones;
    const [nU, nM, nE] = c.boneNames;
    // a limb planted on a bar/floor keeps its absolute hand/foot orientation; a free one follows the body
    const dEndQ = dqOf(J, c.dEnd);
    if (!contact) dEndQ.premultiply(bodyRot);
    const pole = poleOf(J, c.dUpper, c.dMid, c.dEnd, c.key);

    const S = wp(upper);
    const L1 = wp(mid).distanceTo(S);
    const L2 = wp(end).distanceTo(wp(mid));
    const { E, T } = solveElbow(S, target, L1, L2, pole);

    const fUpper = new THREE.Vector3(0, 0, 1).applyQuaternion(dqOf(J, c.dUpper).premultiply(bodyRot));
    setWorld(upper, frameFor(nU, E.clone().sub(S), fUpper));
    const fMid = new THREE.Vector3(0, 0, supinate && c.isArm ? -1 : 1).applyQuaternion(dqOf(J, c.dMid).premultiply(bodyRot));
    setWorld(mid, frameFor(nM, T.clone().sub(E), fMid));

    if (c.isArm) {
      const a = new THREE.Vector3(0, -1, 0).applyQuaternion(dEndQ);
      const f = new THREE.Vector3(0, 0, supinate ? -1 : 1).applyQuaternion(dEndQ);
      setWorld(end, frameFor(nE, a, f));
    } else {
      orient(nE, dEndQ);
    }
  }

  const _a = new THREE.Vector3();
  const _l = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  /** roll the hand about its long axis until the thumb and little finger sit at the same height (palm flat on the floor) */
  function levelHand(sd) {
    const hand = bones[`${sd}Hand`];
    const mid = bones[`${sd}HandMiddle1`];
    const thumb = bones[`${sd}HandThumb1`];
    const pinky = bones[`${sd}HandPinky1`];
    if (!hand || !mid || !thumb || !pinky) return;
    hand.updateWorldMatrix(true, true);
    _a.copy(wp(mid)).sub(wp(hand)).normalize();
    _l.copy(wp(thumb)).sub(wp(pinky));
    _l.addScaledVector(_a, -_l.dot(_a)).normalize();
    const want = new THREE.Vector3().crossVectors(_a, _up).normalize();
    if (want.dot(_l) < 0) want.negate();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(_l, want).dot(_a), _l.dot(want));
    const w = hand.getWorldQuaternion(new THREE.Quaternion());
    setWorld(hand, new THREE.Quaternion().setFromAxisAngle(_a, ang).multiply(w));
  }

  function toesDownOf(endQ) {
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(endQ);
    return Math.asin(Math.max(-1, Math.min(1, -fwd.y)));
  }

  function update(J, ik = {}, opts = {}) {
    supinate = !!opts.supinated;
    setGrip(opts.palmsDown ? -0.22 : opts.grip ?? 1); // palms flat: fingers fully extended
    const hips = bones.Hips;
    const driverHips = dpOf(J, 'hips');

    // root + spine + head follow the driver (rotated by the solver's body pitch)
    const poseTorso = (pos) => {
      hips.position.copy(hips.parent.worldToLocal(pos.clone()));
      const R = (name) => dqOf(J, name).premultiply(bodyRot);
      orient('Hips', R('hips'));
      const spineQ = R('spine');
      const chestQ = R('chest');
      orient('Spine', spineQ);
      orient('Spine1', tmpQ.copy(spineQ).slerp(chestQ, 0.5).clone());
      orient('Spine2', chestQ);
      orient('Neck', R('neck'));
      orient('Head', R('head'));
      poseShoulders(chestQ, opts.shrug || 0);
    };
    bodyRot.identity();
    poseTorso(driverHips);

    // contact targets for each limb
    const items = chains.map((c) => {
      const Sd = dpOf(J, c.dUpper);
      const Td = dpOf(J, c.dEnd);
      const endQ = dqOf(J, c.dEnd);
      // IK-driven limbs are contacts; so are feet the driver keeps on the floor
      const grounded = !c.isArm && Td.y - DRIVER_SOLE < 0.03;
      const constrained = (c.isArm && opts.freeArms) ? false : Boolean(ik[c.ikFlag]) || grounded; // freeArms: hands rest on the floor but never drag the body
      let ext = Math.min(0.995, Td.distanceTo(Sd) / c.driverLen);
      if (!c.isArm && opts.legsStraight) ext = 0.995; // plank-type holds keep the knees locked
      if (c.isArm && opts.armsStraight) ext = 0.995; // scapular work: elbows stay locked
      if (c.isArm && opts.armExt) ext = opts.armExt; // clip-authored elbow extension (0..1)
      if (!c.isArm && opts.legExt) ext = opts.legExt;
      const T = Td.clone();
      if (c.isArm) {
        const handDir = new THREE.Vector3(0, -1, 0).applyQuaternion(endQ);
        T.addScaledVector(handDir, DRIVER_PALM - gripDist[c.side === 'L' ? 'Left' : 'Right']);
      } else {
        const toesDown = toesDownOf(endQ);
        const bc = ballContact[c.side === 'L' ? 'Left' : 'Right'];
        if (toesDown > 0.45 && bc) {
          // heel up: plant the ball of the foot where the driver's ball of foot is
          const driverBall = Td.clone().add(new THREE.Vector3(0, -DRIVER_SOLE, 0.12).applyQuaternion(endQ));
          const footQ = endQ.clone().multiply(rest[c.boneNames[2]].q0);
          T.copy(driverBall).sub(bc.clone().applyQuaternion(footQ));
          T.y += 0.03; // toe pads hang a little below the ball bone
        } else {
          T.add(new THREE.Vector3(0, -DRIVER_SOLE + ankleHeight, 0).applyQuaternion(endQ));
        }
      }
      return { c, Sd, Td, T, constrained, ext, toesDown: !c.isArm ? toesDownOf(endQ) : 0, S0: wp(c.bones[0]), want: ext * c.len };
    });

    const floorPts = FLOOR_BONES.filter(([n]) => bones[n]).map(([n, rad]) => ({ rel: wp(bones[n]).sub(driverHips), rad }));
    const { t, th } = solveBody(items, driverHips, floorPts);
    bodyRot.setFromAxisAngle(BODY_AXIS, th);
    poseTorso(driverHips.clone().add(t));

    for (const it of items) {
      let target = it.T;
      if (!it.constrained) {
        // free limb: keep the driver's extension ratio and direction, rotated with the body
        const S = wp(it.c.bones[0]);
        const rel = it.Td.clone().sub(it.Sd).applyQuaternion(bodyRot);
        if (it.c.isArm && opts.freeArms) rel.setLength(it.want); // authored elbow extension
        else rel.multiplyScalar(it.c.len / it.c.driverLen);
        target = S.add(rel);
      }
      if (!it.c.isArm && target.y < ankleHeight) target = target.clone().setY(ankleHeight); // never sink into the floor
      solveChain(J, it.c, target, it.constrained);
      if (it.c.isArm && opts.palmsDown) levelHand(it.c.side === 'L' ? 'Left' : 'Right');
      // heel up on the floor: bend the toes back so they lie flat instead of digging in
      if (!it.c.isArm && it.toesDown > 0.45) {
        const toe = bones[`${it.c.side === 'L' ? 'Left' : 'Right'}ToeBase`];
        if (toe) {
          const sd = it.c.side === 'L' ? 'Left' : 'Right';
          const foot = bones[`${sd}Foot`];
          foot.updateWorldMatrix(true, false);
          // default toe orientation follows the foot from the rest pose (no frame-to-frame accumulation)
          const base = foot.getWorldQuaternion(new THREE.Quaternion()).multiply(rest[`${sd}Foot`].q0.clone().invert()).multiply(rest[`${sd}ToeBase`].q0);
          setWorld(toe, new THREE.Quaternion().setFromAxisAngle(BODY_AXIS, -it.toesDown * 0.9).multiply(base));
        }
      }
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
