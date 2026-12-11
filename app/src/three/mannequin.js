import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const RADIAL = 40;

function stdMat(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0,
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.4,
    sheen: opts.sheen ?? 0,
    sheenColor: new THREE.Color(opts.sheenColor ?? 0xffffff),
    sheenRoughness: 0.6,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true
  });
}

/**
 * Smooth surface of revolution hanging from y=0 down to y=-length.
 * `ctrl` is a list of [t, radius] with t in 0..1 along the body, so a
 * bicep / quad / calf bulge is just a bigger radius in the middle.
 * Ends are rounded (quarter ellipses) so adjacent segments blend at joints.
 */
function lathe(length, ctrl, { capTop = true, capBottom = true } = {}) {
  const rTop = ctrl[0][1];
  const rBot = ctrl[ctrl.length - 1][1];
  const hTop = capTop ? rTop * 0.95 : 0;
  const hBot = capBottom ? rBot * 0.95 : 0;
  const yTop = -hTop;
  const yBot = -(length - hBot);

  const pts = [];
  if (capBottom) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.0005, rBot * Math.sin(a)), yBot - hBot * Math.cos(a)));
    }
  }
  const curve = new THREE.SplineCurve(
    ctrl
      .slice()
      .reverse()
      .map(([t, r]) => new THREE.Vector2(r, yTop + t * (yBot - yTop)))
  );
  pts.push(...curve.getPoints(28));
  if (capTop) {
    for (let k = 1; k <= 8; k++) {
      const a = (k / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.max(0.0005, rTop * Math.cos(a)), yTop + hTop * Math.sin(a)));
    }
  }
  return new THREE.LatheGeometry(pts, RADIAL);
}

/** Vertical torso piece from a [y, radius] profile (bottom to top). */
function torsoLathe(profile) {
  const first = profile[0];
  const last = profile[profile.length - 1];
  const pts = [new THREE.Vector2(0.0005, first[0] - first[1] * 0.35)];
  pts.push(...new THREE.SplineCurve(profile.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(32));
  pts.push(new THREE.Vector2(0.0005, last[0] + last[1] * 0.35));
  return new THREE.LatheGeometry(pts, RADIAL);
}

/**
 * Builds an articulated mannequin facing +Z, feet at y=0, hips at y=0.
 * Joints all rest with identity rotation and limbs pointing down (-Y) or +Z (foot).
 * Joint names, offsets and limb lengths are an IK contract with clips.js / viewer.js.
 */
export function createMannequin({ ghost = false } = {}) {
  const group = new THREE.Group();
  const joints = {};

  const ghostMat = (c = 0xff5b5b, o = 0.28) =>
    stdMat(c, { emissive: 0x5a1414, emissiveIntensity: 0.6, transparent: true, opacity: o, depthWrite: false, roughness: 0.6 });

  const mats = ghost
    ? {
        chest: ghostMat(),
        core: ghostMat(),
        arms: ghostMat(),
        legs: ghostMat(),
        shoulders: ghostMat(),
        joints: ghostMat(0xff8484, 0.35)
      }
    : {
        // compression shirt, shorts, mannequin skin finish
        chest: stdMat(0x3b4d63, { roughness: 0.6, sheen: 0.6, sheenColor: 0x8fb4ff }),
        core: stdMat(0x232d39, { roughness: 0.68, sheen: 0.4, sheenColor: 0x6d86a6 }),
        arms: stdMat(0xe6ecf2, { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
        legs: stdMat(0xe0e7ee, { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
        shoulders: stdMat(0xf3f6fa, { roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
        joints: stdMat(0xd2dbe5, { roughness: 0.45, clearcoat: 0.3 })
      };

  const accent = ghost
    ? ghostMat(0xff8484, 0.35)
    : stdMat(0xc8f751, { emissive: 0x2a3a08, emissiveIntensity: 0.8, roughness: 0.3, clearcoat: 0.6 });
  const shoe = ghost ? ghostMat() : stdMat(0xf6f8fb, { roughness: 0.5, clearcoat: 0.4 });
  const dark = ghost ? ghostMat() : stdMat(0x141b22, { roughness: 0.7 });
  const casts = !ghost;

  function addJoint(name, parent, x, y, z) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    joints[name] = g;
    return g;
  }

  function add(parent, geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, shadow = casts) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  }

  function ring(parent, radius, tube, material, y, sx = 1, sz = 1) {
    const r = add(parent, new THREE.TorusGeometry(radius, tube, 8, 48), material, 0, y, 0, sx, 1, sz, false);
    r.rotation.x = Math.PI / 2;
    return r;
  }

  // ---- torso ----
  const hips = addJoint('hips', group, 0, 0, 0);
  // pelvis / shorts
  add(hips, torsoLathe([[-0.12, 0.118], [-0.03, 0.152], [0.06, 0.15], [0.12, 0.132]]), mats.core, 0, 0, 0, 1, 1, 0.8);

  const spine = addJoint('spine', hips, 0, 0.1, 0);
  // waist / abdomen
  add(spine, torsoLathe([[-0.06, 0.13], [0.06, 0.122], [0.17, 0.128], [0.27, 0.142]]), mats.core, 0, 0, 0, 1, 1, 0.78);

  const chest = addJoint('chest', spine, 0, 0.22, 0);
  // rib cage + lats (V taper)
  add(chest, torsoLathe([[-0.05, 0.136], [0.04, 0.15], [0.13, 0.168], [0.21, 0.172], [0.27, 0.12], [0.3, 0.06]]), mats.chest, 0, 0, 0, 1.08, 1, 0.74);
  for (const s of [-1, 1]) {
    // pectoral volume
    add(chest, new THREE.SphereGeometry(0.078, 28, 20), mats.chest, 0.068 * s, 0.14, 0.078, 1.2, 0.66, 0.5);
    // trapezius slope
    add(chest, new THREE.SphereGeometry(0.08, 24, 16), mats.chest, 0.09 * s, 0.265, -0.01, 1.4, 0.62, 0.9);
  }
  ring(chest, 0.135, 0.006, accent, 0.005, 1.08, 0.74);

  const neck = addJoint('neck', chest, 0, 0.255, 0);
  add(neck, lathe(0.12, [[0, 0.052], [0.5, 0.044], [1, 0.05]], { capTop: false, capBottom: false }), mats.arms, 0, 0.05, 0);

  const head = addJoint('head', neck, 0, 0.07, 0);
  add(head, new THREE.SphereGeometry(0.112, 40, 30), mats.shoulders, 0, 0.095, 0, 0.9, 1.08, 0.98);
  add(head, new THREE.SphereGeometry(0.075, 28, 20), mats.shoulders, 0, 0.035, 0.025, 0.95, 0.85, 0.95);
  ring(head, 0.106, 0.011, accent, 0.115, 0.9, 0.98);

  // ---- arms ----
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1;
    const arm = addJoint(`arm${side}`, chest, 0.19 * s, 0.2, 0);
    add(arm, new THREE.SphereGeometry(0.073, 30, 22), mats.shoulders, 0, -0.005, 0, 1, 1.05, 1);
    add(arm, lathe(0.31, [[0, 0.058], [0.3, 0.06], [0.6, 0.052], [1, 0.042]]), mats.arms);
    ring(arm, 0.059, 0.005, accent, -0.1);

    const elbow = addJoint(`elbow${side}`, arm, 0, -0.3, 0);
    add(elbow, new THREE.SphereGeometry(0.044, 24, 18), mats.joints);
    add(elbow, lathe(0.29, [[0, 0.046], [0.18, 0.05], [0.55, 0.038], [1, 0.03]]), mats.arms);

    const wrist = addJoint(`wrist${side}`, elbow, 0, -0.28, 0);
    add(wrist, new RoundedBoxGeometry(0.078, 0.095, 0.05, 4, 0.02), mats.shoulders, 0, -0.045, 0.012);
    add(wrist, new RoundedBoxGeometry(0.076, 0.03, 0.07, 4, 0.014), mats.shoulders, 0, -0.095, 0.036);
    add(wrist, new RoundedBoxGeometry(0.022, 0.05, 0.026, 3, 0.01), mats.shoulders, 0.044 * s, -0.045, 0.03);
    add(wrist, new THREE.CylinderGeometry(0.036, 0.036, 0.03, 20), accent, 0, 0, 0, 1, 1, 1, false);
  }

  // ---- legs ----
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1;
    const leg = addJoint(`leg${side}`, hips, 0.105 * s, -0.05, 0);
    add(leg, new THREE.SphereGeometry(0.086, 28, 20), mats.core);
    add(leg, lathe(0.43, [[0, 0.088], [0.28, 0.092], [0.65, 0.076], [1, 0.062]]), mats.legs);
    add(leg, lathe(0.2, [[0, 0.094], [0.6, 0.098], [1, 0.097]], { capBottom: false }), mats.core);
    ring(leg, 0.097, 0.005, accent, -0.195);

    const knee = addJoint(`knee${side}`, leg, 0, -0.42, 0);
    add(knee, new THREE.SphereGeometry(0.06, 26, 18), mats.joints);
    add(knee, lathe(0.41, [[0, 0.06], [0.22, 0.066], [0.6, 0.046], [1, 0.036]]), mats.legs);

    const ankle = addJoint(`ankle${side}`, knee, 0, -0.4, 0);
    add(ankle, new THREE.SphereGeometry(0.04, 20, 14), mats.joints);
    add(ankle, new RoundedBoxGeometry(0.1, 0.07, 0.235, 5, 0.032), shoe, 0, -0.022, 0.05);
    add(ankle, new RoundedBoxGeometry(0.104, 0.02, 0.24, 4, 0.009), accent, 0, -0.054, 0.05);
    add(ankle, new RoundedBoxGeometry(0.1, 0.05, 0.08, 4, 0.02), dark, 0, 0.005, -0.04);
  }

  function setHighlight(keys = []) {
    if (ghost) return;
    const cats = {
      chest: [mats.chest],
      back: [mats.chest],
      core: [mats.core],
      glutes: [mats.core],
      arms: [mats.arms],
      shoulders: [mats.shoulders],
      legs: [mats.legs]
    };
    const active = new Set();
    keys.forEach((k) => (cats[k] || []).forEach((m) => active.add(m)));
    Object.values(mats).forEach((m) => {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    });
    active.forEach((m) => {
      m.emissive.setHex(0xc8f751);
      m.emissiveIntensity = m === mats.chest || m === mats.core ? 0.55 : 0.3;
    });
  }

  function dispose() {
    group.traverse((o) => {
      if (o.isMesh) o.geometry.dispose();
    });
    new Set([accent, shoe, dark, ...Object.values(mats)]).forEach((m) => m.dispose());
  }

  return { group, joints, mats, setHighlight, dispose };
}
