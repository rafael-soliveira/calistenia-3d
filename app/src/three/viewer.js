import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMannequin } from './mannequin.js';
import { buildProps } from './props.js';
import { loadAthleteTemplate, createAthlete } from './athlete.js';
import { getClip } from './clips.js';

const D = Math.PI / 180;
const DOWN = new THREE.Vector3(0, -1, 0);
const JOINT_NAMES = [
  'spine', 'chest', 'neck', 'head',
  'armL', 'armR', 'elbowL', 'elbowR', 'wristL', 'wristR',
  'legL', 'legR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'
];

// ------------------------------------------------------------------ pose math

function blend(a, b, t) {
  const out = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const key of keys) {
    const va = a ? a[key] : undefined;
    const vb = b ? b[key] : undefined;
    if (Array.isArray(va) || Array.isArray(vb)) {
      const A = va || vb;
      const B = vb || va;
      const res = new Array(A.length);
      for (let i = 0; i < A.length; i++) res[i] = A[i] + ((B[i] ?? A[i]) - A[i]) * t;
      out[key] = res;
    } else if ((va && typeof va === 'object') || (vb && typeof vb === 'object')) {
      out[key] = blend(va, vb, t);
    } else {
      const x = va ?? 0;
      const y = vb ?? 0;
      out[key] = x + (y - x) * t;
    }
  }
  return out;
}

function samplePose(frames, phase) {
  const t = Math.min(0.999999, Math.max(0, phase));
  let i = 0;
  while (i < frames.length - 1 && t > frames[i + 1].t) i++;
  const a = frames[i];
  const b = frames[Math.min(i + 1, frames.length - 1)];
  const span = Math.max(1e-6, b.t - a.t);
  let f = (t - a.t) / span;
  f = Math.min(1, Math.max(0, f));
  const eased = f * f * (3 - 2 * f);
  return blend(a.p, b.p, eased);
}

function applyEuler(joint, p) {
  if (!p) {
    joint.quaternion.identity();
    return;
  }
  joint.quaternion.setFromEuler(
    new THREE.Euler((p.x || 0) * D, (p.y || 0) * D, (p.z || 0) * D, 'XYZ')
  );
}

function applyPose(mannequin, pose, clip) {
  const J = mannequin.joints;
  const hips = pose.hips || {};
  const base = clip.base;
  const br = clip.baseRot || [0, 0, 0];

  J.hips.position.set(
    base[0] + (hips.x || 0),
    base[1] + (hips.y || 0),
    base[2] + (hips.z || 0)
  );
  J.hips.quaternion.setFromEuler(
    new THREE.Euler(
      (br[0] + (hips.rx || 0)) * D,
      (br[1] + (hips.ry || 0)) * D,
      (br[2] + (hips.rz || 0)) * D,
      clip.baseOrder || 'XYZ'
    )
  );

  mannequin.extras = { shrug: pose.shrug || 0, armExt: pose.armExt || 0, legExt: pose.legExt || 0 };
  mannequin.ik = { handL: !!pose.handL, handR: !!pose.handR, footL: !!pose.footL, footR: !!pose.footR };
  for (const name of JOINT_NAMES) applyEuler(J[name], pose[name]);
  mannequin.group.updateMatrixWorld(true);

  if (pose.handL) solveArm(J, 'L', pose.handL, clip.poles?.elbowL);
  if (pose.handR) solveArm(J, 'R', pose.handR, clip.poles?.elbowR);
  if (pose.footL) solveLeg(J, 'L', pose.footL, clip.poles?.kneeL, pose.toesL ?? pose.toes ?? 0);
  if (pose.footR) solveLeg(J, 'R', pose.footR, clip.poles?.kneeR, pose.toesR ?? pose.toes ?? 0);

  mannequin.group.updateMatrixWorld(true);

  // hands planted flat on the floor: fingers forward, palm down (wrist extended ~90°)
  if (clip.palmsDown) {
    for (const side of ['L', 'R']) {
      if (!pose[`hand${side}`]) continue;
      const wrist = J[`wrist${side}`];
      const yA = new THREE.Vector3(...(clip.palmsDir || [0, 0, -1]));
      const zA = new THREE.Vector3(0, -clip.palmsDown, 0);
      const xA = new THREE.Vector3().crossVectors(yA, zA);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA));
      wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    }
    mannequin.group.updateMatrixWorld(true);
  }
}

function solve2Bone(upper, lower, S, target, poleDir, L1, L2) {
  const parentQ = upper.parent.getWorldQuaternion(new THREE.Quaternion());
  const toTarget = target.clone().sub(S);
  let dist = toTarget.length();
  if (dist < 1e-4) return;
  const dir = toTarget.normalize();
  dist = Math.min(Math.max(dist, 0.06), L1 + L2 - 0.002);
  const T = S.clone().addScaledVector(dir, dist);

  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));

  const pole = new THREE.Vector3(...(poleDir || [0, 0, 1]));
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 1e-6) {
    pole.set(0, 0.2, 1);
    pole.addScaledVector(dir, -pole.dot(dir));
    if (pole.lengthSq() < 1e-6) pole.set(0, 1, 0);
  }
  pole.normalize();

  const E = S.clone().addScaledVector(dir, a).addScaledVector(pole, h);

  const upperDir = E.clone().sub(S).normalize();
  const upperWorldQ = new THREE.Quaternion().setFromUnitVectors(DOWN, upperDir);
  upper.quaternion.copy(parentQ.clone().invert().multiply(upperWorldQ));

  const lowerDir = T.clone().sub(E).normalize();
  const lowerWorldQ = new THREE.Quaternion().setFromUnitVectors(DOWN, lowerDir);
  lower.quaternion.copy(upperWorldQ.clone().invert().multiply(lowerWorldQ));

  return { upperWorldQ, lowerWorldQ };
}

function solveArm(J, side, targetArr, poleDir) {
  const arm = J[`arm${side}`];
  const elbow = J[`elbow${side}`];
  const S = arm.getWorldPosition(new THREE.Vector3());
  const T = new THREE.Vector3(...targetArr);
  solve2Bone(arm, elbow, S, T, poleDir, 0.30, 0.28);
}

function solveLeg(J, side, targetArr, poleDir, toes = 0) {
  const leg = J[`leg${side}`];
  const knee = J[`knee${side}`];
  const ankle = J[`ankle${side}`];
  const S = leg.getWorldPosition(new THREE.Vector3());
  const T = new THREE.Vector3(...targetArr);
  const res = solve2Bone(leg, knee, S, T, poleDir, 0.42, 0.40);
  if (res) {
    // keep the foot flat on the ground / platform
    ankle.quaternion.copy(res.lowerWorldQ.clone().invert());
    // toes on the floor, heel up (push-up family): pitch the planted foot about the lateral axis
    if (toes) ankle.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), toes * D));
  }
}

// ------------------------------------------------------------------ viewer

export class ExerciseViewer {
  constructor(container, clipId, opts = {}) {
    this.container = container;
    this.opts = opts;
    this.clip = getClip(clipId);
    if (!this.clip) throw new Error(`Clipe não encontrado: ${clipId}`);

    this.playing = true;
    this.speed = opts.speed ?? 1;
    this.time = 0;
    this.errorOn = false;
    this.onHud = null;
    this._hudTimer = 0;
    this._disposed = false;

    this.scene = new THREE.Scene();
    if (typeof window !== 'undefined') window.__viewer = this; // handy for QA scripts

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this._setupLights();
    this._setupStage();

    this.mannequin = createMannequin();
    this.mannequin.setHighlight(this.clip.highlight || []);
    this.scene.add(this.mannequin.group);

    this.ghost = null;
    if (this.clip.error && this.clip.error.frames) {
      this.ghost = createMannequin({ ghost: true });
      this.ghost.group.visible = false;
      this.scene.add(this.ghost.group);
      this.errorClip = {
        ...this.clip,
        frames: this.clip.error.frames,
        poles: this.clip.error.poles || this.clip.poles
      };
    }

    this.athlete = null;
    this.ghostAthlete = null;
    this.grip = (this.clip.props || []).some((p) => ['bar', 'bar-high', 'bar-low', 'parallettes', 'support'].includes(p.type)) ? 1 : 0;
    loadAthleteTemplate()
      .then((template) => {
        if (this._disposed) return;
        this.athlete = createAthlete(template);
        this.athlete.setHighlight(this._highlight ?? this.clip.highlight ?? []);
        this.scene.add(this.athlete.group);
        this.mannequin.group.visible = false;
        if (this.ghost) {
          this.ghostAthlete = createAthlete(template, { ghost: true });
          this.ghostAthlete.group.visible = this.errorOn;
          this.scene.add(this.ghostAthlete.group);
          this.ghost.group.visible = false;
        }
      })
      .catch((err) => console.warn('Atleta 3D indisponível, usando manequim simples.', err));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = 1.5;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 7;
    this.controls.rotateSpeed = 0.55;

    this.setCamera(opts.camera || 'diag');

    this.clock = new THREE.Clock();
    this._resize = this._resize.bind(this);
    this.resizeObserver = new ResizeObserver(this._resize);
    this.resizeObserver.observe(container);
    this._resize();

    this.renderer.setAnimationLoop(() => this._tick());
  }

  _setupLights() {
    // image-based lighting: soft studio reflections on every PBR material
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this._envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this._envTex;
    this.scene.environmentIntensity = 0.55;

    this.scene.add(new THREE.HemisphereLight(0xdbe7ff, 0x0a0f14, 0.55));

    const key = new THREE.DirectionalLight(0xfff4e6, 2.6);
    key.position.set(2.4, 4.6, 3.2);
    key.castShadow = true;
    const mapSize = (window.devicePixelRatio || 1) > 1.5 ? 2048 : 1024;
    key.shadow.mapSize.set(mapSize, mapSize);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.camera.left = -2.4;
    key.shadow.camera.right = 2.4;
    key.shadow.camera.top = 2.8;
    key.shadow.camera.bottom = -2.4;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x9dbcff, 0.8);
    fill.position.set(-3.2, 2.2, 1.8);
    this.scene.add(fill);

    // lime rim light from behind for silhouette separation
    const rim = new THREE.DirectionalLight(0xd6f58a, 1.1);
    rim.position.set(-2.2, 2.6, -3.2);
    this.scene.add(rim);
  }

  _setupStage() {
    // glossy studio floor that fades out at the edges
    const fade = document.createElement('canvas');
    fade.width = fade.height = 256;
    const fctx = fade.getContext('2d');
    const fg = fctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    fg.addColorStop(0, '#fff');
    fg.addColorStop(0.62, '#aaa');
    fg.addColorStop(1, '#000');
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 256, 256);
    this._fadeTex = new THREE.CanvasTexture(fade);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 72),
      new THREE.MeshStandardMaterial({
        color: 0x141c24,
        roughness: 0.78,
        metalness: 0.08,
        transparent: true,
        alphaMap: this._fadeTex
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(7.2, 24, 0x2b3a48, 0x18222c);
    grid.position.y = 0.0015;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    grid.material.depthWrite = false;
    this.scene.add(grid);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.28, 1.305, 96),
      new THREE.MeshBasicMaterial({ color: 0xc8f751, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    this.scene.add(ring);

    this.props = buildProps(this.clip.props || []);
    this.scene.add(this.props);

    this.controlsTargetBase = new THREE.Vector3(...(this.clip.view?.target || [0, 1, 0]));
  }

  _resize() {
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 320;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _tick() {
    if (this._disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.playing) {
      this.time = (this.time + dt * this.speed) % this.clip.duration;
    }
    const phase = this.time / this.clip.duration;

    applyPose(this.mannequin, samplePose(this.clip.frames, phase), this.clip);
    if (this.ghost) {
      applyPose(this.ghost, samplePose(this.errorClip.frames, phase), this.errorClip);
    }
    this.athlete?.update(this.mannequin.joints, this.mannequin.ik, this._athleteOpts());
    if (this.ghostAthlete && this.errorOn) this.ghostAthlete.update(this.ghost.joints, this.ghost.ik, this._athleteOpts());

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    this._hudTimer += dt;
    if (this._hudTimer > 0.12 && this.onHud) {
      this._hudTimer = 0;
      this.onHud(this.getHudValues());
    }
  }

  _athleteOpts() {
    return {
      grip: this.grip,
      supinated: !!this.clip.supinated,
      palmsDown: !!this.clip.palmsDown,
      freeArms: !!this.clip.freeArms,
      legsStraight: !!this.clip.legsStraight,
      armsStraight: !!this.clip.armsStraight,
      shrug: this.mannequin.extras?.shrug || 0,
      armExt: this.mannequin.extras?.armExt || 0,
      legExt: this.mannequin.extras?.legExt || 0
    };
  }

  setPlaying(value) {
    this.playing = value;
    if (value) this.clock.getDelta();
  }

  setSpeed(value) {
    this.speed = value;
  }

  setError(value) {
    this.errorOn = value;
    if (this.ghostAthlete) this.ghostAthlete.group.visible = value;
    else if (this.ghost) this.ghost.group.visible = value;
  }

  setCamera(preset) {
    const view = this.clip.view || {};
    const target = new THREE.Vector3(...(view.target || [0, 1, 0]));
    const dist = view.dist || 3.2;
    const elev = (view.el || 8) * D;
    const baseAz = (view.az || 0) * D;
    const off = preset === 'side' ? Math.PI / 2 : preset === 'front' ? 0 : 0.62;
    const az = baseAz + off;
    const pos = new THREE.Vector3(
      target.x + Math.sin(az) * Math.cos(elev) * dist,
      target.y + Math.sin(elev) * dist,
      target.z + Math.cos(az) * Math.cos(elev) * dist
    );
    this.camera.position.copy(pos);
    this.controls.target.copy(target);
    this.controls.update();
  }

  setHighlight(keys) {
    this._highlight = keys;
    this.mannequin.setHighlight(keys);
    this.athlete?.setHighlight(keys);
  }

  getHudValues() {
    const J = this.mannequin.joints;
    const get = (name) => J[name].getWorldPosition(new THREE.Vector3());
    const angleAt = (a, b, c) => {
      const v1 = a.clone().sub(b).normalize();
      const v2 = c.clone().sub(b).normalize();
      const d = Math.min(1, Math.max(-1, v1.dot(v2)));
      return Math.round((Math.acos(d) * 180) / Math.PI);
    };
    const out = [];
    for (const spec of this.clip.hud || []) {
      if (spec.type === 'elbow') {
        const s = spec.side || 'L';
        out.push({ label: spec.label, value: `${angleAt(get(`arm${s}`), get(`elbow${s}`), get(`wrist${s}`))}°` });
      } else if (spec.type === 'knee') {
        const s = spec.side || 'L';
        out.push({ label: spec.label, value: `${angleAt(get(`leg${s}`), get(`knee${s}`), get(`ankle${s}`))}°` });
      } else if (spec.type === 'shoulder') {
        const s = spec.side || 'L';
        out.push({ label: spec.label, value: `${angleAt(get('hips'), get(`arm${s}`), get(`elbow${s}`))}°` });
      } else if (spec.type === 'hip') {
        const s = spec.side || 'L';
        out.push({ label: spec.label, value: `${angleAt(get('chest'), get('hips'), get(`knee${s}`))}°` });
      } else if (spec.type === 'bodyline') {
        const shoulder = get('chest');
        const hip = get('hips');
        const ankleL = get('ankleL');
        const ankleR = get('ankleR');
        const ankle = ankleL.clone().add(ankleR).multiplyScalar(0.5);
        const val = angleAt(shoulder, hip, ankle);
        out.push({ label: spec.label, value: `${val}°`, ok: val >= 168 });
      }
    }
    return out;
  }

  replay() {
    this.time = 0;
    this.setPlaying(true);
  }

  dispose() {
    this._disposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.mannequin.dispose();
    this.athlete?.dispose();
    this.ghostAthlete?.dispose();
    if (this.ghost) this.ghost.dispose();
    this.scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry?.dispose?.();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose?.());
        else o.material?.dispose?.();
      }
    });
    this._envTex?.dispose();
    this._fadeTex?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

export { samplePose, blend };
