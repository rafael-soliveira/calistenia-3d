/**
 * Keyframe library for the 3D mannequin.
 *
 * Coordinates (mannequin space, metres):
 *   +Y up, +Z forward (character faces +Z), +X to the mannequin's left.
 *
 * Each frame pose accepts:
 *   hips: {x,y,z,rx,ry,rz}        root offsets added to clip.base / clip.baseRot
 *   spine/chest/neck/head: {x,y,z} Euler degrees
 *   armL/R, elbowL/R, wristL/R, legL/R, kneeL/R, ankleL/R: Euler degrees
 *   handL/R: [x,y,z] world wrist target (enables arm IK)
 *   footL/R: [x,y,z] world ankle target (enables leg IK)
 *
 * All clips loop: the last frame repeats the first.
 */

const f = (t, p) => ({ t, p });

const sym = (v) => [v, -v];

// ---------------------------------------------------------------- dips

const dips = {
  id: 'dips',
  base: [0, 1.22, 0],
  baseRot: [0, 0, 0],
  duration: 3.2,
  view: { target: [0, 1.22, 0], dist: 3.5, el: 6 },
  props: [{ type: 'parallettes', y: 1.12, z: 0.05, width: 0.95, span: 0.58 }],
  poles: { elbowL: [0.4, -0.15, -1], elbowR: [-0.4, -0.15, -1] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Cotovelo E' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 5 },
      chest: { x: 2 },
      neck: { x: -2 },
      head: { x: -3 },
      legL: { x: 8 },
      kneeL: { x: 80 },
      ankleL: { x: 10 },
      legR: { x: 8 },
      kneeR: { x: 80 },
      ankleR: { x: 10 },
      handL: [0.29, 1.165, 0.05],
      handR: [-0.29, 1.165, 0.05]
    }),
    f(0.5, {
      hips: { y: -0.165 },
      spine: { x: 14 },
      chest: { x: 3 },
      neck: { x: -7 },
      head: { x: -5 },
      legL: { x: 12 },
      kneeL: { x: 85 },
      ankleL: { x: 10 },
      legR: { x: 12 },
      kneeR: { x: 85 },
      ankleR: { x: 10 },
      handL: [0.29, 1.165, 0.05],
      handR: [-0.29, 1.165, 0.05]
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 5 },
      chest: { x: 2 },
      neck: { x: -2 },
      head: { x: -3 },
      legL: { x: 8 },
      kneeL: { x: 80 },
      ankleL: { x: 10 },
      legR: { x: 8 },
      kneeR: { x: 80 },
      ankleR: { x: 10 },
      handL: [0.29, 1.165, 0.05],
      handR: [-0.29, 1.165, 0.05]
    })
  ],
  error: {
    label: 'Cotovelos abrindo 90°',
    poles: { elbowL: [2.4, 0.1, 0], elbowR: [-2.4, 0.1, 0] }
  }
};

// ---------------------------------------------------------------- pull-up / chin-up

function makePullup(id, handX, supinated = false) {
  const hands = {
    handL: [handX, 2.065, 0.12],
    handR: [-handX, 2.065, 0.12]
  };
  const hang = {
    armExt: 0.99,
    hips: { y: 0 },
    spine: { x: -2 },
    chest: { x: -1 },
    neck: { x: 0 },
    head: { x: -2 },
    legL: { x: 5 },
    kneeL: { x: 14 },
    ankleL: { x: 6 },
    legR: { x: 5 },
    kneeR: { x: 14 },
    ankleR: { x: 6 },
    ...hands
  };
  const top = {
    hips: { y: 0.53 },
    spine: { x: -6 },
    chest: { x: -4 },
    neck: { x: 6 },
    head: { x: 5 },
    legL: { x: 3 },
    kneeL: { x: 12 },
    ankleL: { x: 6 },
    legR: { x: 3 },
    kneeR: { x: 12 },
    ankleR: { x: 6 },
    ...hands
  };
  return {
    id,
    base: [0, 0.95, 0],
    baseRot: [0, 0, 0],
    duration: 3.6,
    supinated,
    view: { target: [0, 1.15, 0], dist: 4.1, el: 6 },
    props: [{ type: 'bar', y: 2.1, z: 0.12, span: 1.5 }],
    poles: { elbowL: [0.55, -0.9, 0.35], elbowR: [-0.55, -0.9, 0.35] },
    hud: [
      { type: 'elbow', side: 'L', label: 'Cotovelo E' },
      { type: 'bodyline', label: 'Linha do corpo' }
    ],
    frames: [f(0, hang), f(0.5, top), f(0.72, top), f(1, hang)],
    error: {
      label: 'Kipping: impulso de quadril',
      frames: [
        f(0, { ...hang, hips: { y: 0, z: -0.03 }, spine: { x: -10 }, legL: { x: -38 }, kneeL: { x: 55 }, legR: { x: -38 }, kneeR: { x: 55 } }),
        f(0.5, { ...top, spine: { x: 8 }, legL: { x: 30 }, kneeL: { x: 30 }, legR: { x: 30 }, kneeR: { x: 30 } }),
        f(1, { ...hang, hips: { y: 0, z: -0.03 }, spine: { x: -10 }, legL: { x: -38 }, kneeL: { x: 55 }, legR: { x: -38 }, kneeR: { x: 55 } })
      ]
    }
  };
}

const pullup = makePullup('pullup', 0.27);
const chinup = makePullup('chinup', 0.2, true);

// ---------------------------------------------------------------- rows

function makeRow(id, opts) {
  const { base, baseRot, handY, handZ, footZ, topDelta, duration } = opts;
  const hands = {
    handL: [0.22, handY - 0.045, handZ],
    handR: [-0.22, handY - 0.045, handZ]
  };
  const feet = {
    footL: [0.14, 0.035, footZ],
    footR: [-0.14, 0.035, footZ]
  };
  const bottom = {
    hips: { y: 0 },
    spine: { x: 0 },
    chest: { x: 0 },
    neck: { x: 8 },
    head: { x: 4 },
    armExt: 0.99,
    ...hands,
    ...feet
  };
  const top = {
    hips: { y: topDelta.y, z: topDelta.z },
    spine: { x: topDelta.lean || 0 },
    chest: { x: 0 },
    neck: { x: 6 },
    head: { x: 4 },
    armExt: 0.5,
    ...hands,
    ...feet
  };
  return {
    id,
    base,
    baseRot,
    legsStraight: true,
    duration: duration || 3.4,
    view: { target: [0, opts.viewY || 0.72, 0.1], dist: 3.2, el: 8 },
    props: [{ type: 'bar', y: handY, z: handZ, span: 1.4 }],
    poles: { elbowL: [0.45, -1, 0.1], elbowR: [-0.45, -1, 0.1] },
    hud: [
      { type: 'elbow', side: 'L', label: 'Cotovelo E' },
      { type: 'shoulder', side: 'L', label: 'Ombro E' }
    ],
    frames: [f(0, bottom), f(0.5, top), f(0.7, top), f(1, bottom)]
  };
}

const australianRow = makeRow('australian-row', {
  base: [0, 0.42, 0.28],
  baseRot: [-69, 0, 0],
  handY: 1.15,
  handZ: -0.5,
  footZ: 0.86,
  topDelta: { y: 0.14, z: -0.16, lean: 0 },
  viewY: 0.62
});

const invertedRow = makeRow('inverted-row', {
  base: [0, 0.34, 0.3],
  baseRot: [-79, 0, 0],
  handY: 0.92,
  handZ: -0.5,
  footZ: 0.92,
  topDelta: { y: 0.12, z: -0.14, lean: 0 },
  viewY: 0.55
});

// ---------------------------------------------------------------- hanging leg raise

const legRaise = {
  id: 'leg-raise',
  base: [0, 1.04, 0],
  baseRot: [0, 0, 0],
  armsStraight: true,
  duration: 3.4,
  view: { target: [0, 1.35, 0], dist: 3.4, el: 6 },
  props: [{ type: 'bar', y: 2.1, z: 0, span: 1.5 }],
  hud: [
    { type: 'hip', side: 'L', label: 'Quadril' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      shrug: -8,
      spine: { x: 0 },
      legL: { x: -4, z: -4 },
      kneeL: { x: 6 },
      legR: { x: -4, z: 4 },
      kneeR: { x: 6 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    }),
    f(0.45, {
      hips: { y: 0.01, z: 0.03, rx: 6 },
      shrug: -8,
      spine: { x: 5 },
      legL: { x: -96, z: -4 },
      kneeL: { x: 10 },
      legR: { x: -96, z: 4 },
      kneeR: { x: 10 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    }),
    f(0.62, {
      hips: { y: 0.02, z: 0.05, rx: 12 },
      shrug: -8,
      spine: { x: 9 },
      legL: { x: -112, z: -4 },
      kneeL: { x: 5 },
      legR: { x: -112, z: 4 },
      kneeR: { x: 5 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    }),
    f(1, {
      hips: { y: 0 },
      shrug: -8,
      spine: { x: 0 },
      legL: { x: -4, z: -4 },
      kneeL: { x: 6 },
      legR: { x: -4, z: 4 },
      kneeR: { x: 6 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    })
  ]
};

// ---------------------------------------------------------------- push-ups

const pushup = {
  id: 'pushup',
  palmsDown: 1,
  legsStraight: true,
  base: [0, 0.38, 0.02],
  baseRot: [70, 0, 0],
  duration: 2.9,
  view: { target: [0, 0.42, 0.1], dist: 2.9, el: 9 },
  props: [],
  poles: { elbowL: [0.5, 0.1, -0.85], elbowR: [-0.5, 0.1, -0.85] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Cotovelo E' },
    { type: 'bodyline', label: 'Linha do corpo' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 0 },
      chest: { x: 0 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(0.45, {
      hips: { y: -0.175 },
      spine: { x: 2 },
      chest: { x: 1 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(0.58, {
      hips: { y: -0.18 },
      spine: { x: 2 },
      chest: { x: 1 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 0 },
      chest: { x: 0 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    })
  ],
  error: {
    label: 'Quadril caindo',
    frames: [
      f(0, { hips: { y: -0.11 }, spine: { x: -9 }, chest: { x: -4 }, neck: { x: -22 }, head: { x: -12 }, handL: [0.28, 0.03, 0.42], handR: [-0.28, 0.03, 0.42], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 }),
      f(0.45, { hips: { y: -0.31 }, spine: { x: -10 }, chest: { x: -5 }, neck: { x: -22 }, head: { x: -12 }, handL: [0.28, 0.03, 0.42], handR: [-0.28, 0.03, 0.42], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 }),
      f(1, { hips: { y: -0.11 }, spine: { x: -9 }, chest: { x: -4 }, neck: { x: -22 }, head: { x: -12 }, handL: [0.28, 0.03, 0.42], handR: [-0.28, 0.03, 0.42], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 })
    ]
  }
};

const declinePushup = {
  id: 'decline-pushup',
  palmsDown: 1,
  legsStraight: true,
  base: [0, 0.52, 0],
  baseRot: [85, 0, 0],
  duration: 3,
  view: { target: [0, 0.5, 0.05], dist: 3.1, el: 9 },
  props: [{ type: 'bench', y: 0.44, z: -0.92, width: 0.72, depth: 0.42 }],
  poles: { elbowL: [0.5, 0.1, -0.85], elbowR: [-0.5, 0.1, -0.85] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Cotovelo E' },
    { type: 'bodyline', label: 'Linha do corpo' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      neck: { x: -5 },
      head: { x: -3 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.57, -0.95],
      footR: [-0.14, 0.57, -0.95], toes: 55
    }),
    f(0.45, {
      hips: { y: -0.13 },
      neck: { x: -5 },
      head: { x: -3 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.57, -0.95],
      footR: [-0.14, 0.57, -0.95], toes: 55
    }),
    f(0.6, {
      hips: { y: -0.135 },
      neck: { x: -5 },
      head: { x: -3 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.57, -0.95],
      footR: [-0.14, 0.57, -0.95], toes: 55
    }),
    f(1, {
      hips: { y: 0 },
      neck: { x: -5 },
      head: { x: -3 },
      handL: [0.28, 0.03, 0.42],
      handR: [-0.28, 0.03, 0.42],
      footL: [0.14, 0.57, -0.95],
      footR: [-0.14, 0.57, -0.95], toes: 55
    })
  ]
};

const pikePushup = {
  id: 'pike-pushup',
  palmsDown: 1,
  legsStraight: true,
  base: [0, 0.9, 0.1],
  baseRot: [118, 0, 0],
  duration: 3.1,
  view: { target: [0, 0.55, 0.1], dist: 3, el: 10 },
  props: [],
  poles: { elbowL: [0.4, 0.3, -0.85], elbowR: [-0.4, 0.3, -0.85] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Cotovelo E' },
    { type: 'hip', side: 'L', label: 'Quadril' }
  ],
  frames: [
    f(0, {
      hips: { y: 0, rx: 10 },
      armExt: 0.99,
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.27, 0.03, 0.55],
      handR: [-0.27, 0.03, 0.55],
      footL: [0.14, 0.121, -0.33],
      footR: [-0.14, 0.121, -0.33], toes: 40
    }),
    f(0.48, {
      hips: { y: -0.04, rx: 16 },
      armExt: 0.78,
      spine: { x: 4 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.27, 0.03, 0.55],
      handR: [-0.27, 0.03, 0.55],
      footL: [0.14, 0.121, -0.33],
      footR: [-0.14, 0.121, -0.33], toes: 40
    }),
    f(1, {
      hips: { y: 0, rx: 10 },
      armExt: 0.99,
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.27, 0.03, 0.55],
      handR: [-0.27, 0.03, 0.55],
      footL: [0.14, 0.121, -0.33],
      footR: [-0.14, 0.121, -0.33], toes: 40
    })
  ],
  error: {
    label: 'Quadril baixo demais',
    frames: [
      f(0, { hips: { y: -0.22, rx: -22 }, spine: { x: 8 }, neck: { x: -26 }, head: { x: -12 }, handL: [0.27, 0.03, 0.55], handR: [-0.27, 0.03, 0.55], footL: [0.14, 0.121, -0.33], footR: [-0.14, 0.121, -0.33], toes: 40 }),
      f(0.48, { hips: { y: -0.32, rx: -8 }, spine: { x: 8 }, neck: { x: -26 }, head: { x: -12 }, handL: [0.27, 0.03, 0.55], handR: [-0.27, 0.03, 0.55], footL: [0.14, 0.121, -0.33], footR: [-0.14, 0.121, -0.33], toes: 40 }),
      f(1, { hips: { y: -0.22, rx: -22 }, spine: { x: 8 }, neck: { x: -26 }, head: { x: -12 }, handL: [0.27, 0.03, 0.55], handR: [-0.27, 0.03, 0.55], footL: [0.14, 0.121, -0.33], footR: [-0.14, 0.121, -0.33], toes: 40 })
    ]
  }
};

const archerPushup = {
  id: 'archer-pushup',
  palmsDown: 1,
  legsStraight: true,
  base: [0, 0.38, 0.02],
  baseRot: [70, 0, 0],
  duration: 3.2,
  view: { target: [0, 0.4, 0.05], dist: 3.1, el: 9 },
  props: [],
  poles: { elbowL: [0.5, 0.1, -0.85], elbowR: [-0.5, 0.1, -0.85] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Braço flex.' },
    { type: 'elbow', side: 'R', label: 'Braço reto' }
  ],
  frames: [
    f(0, {
      hips: { x: 0.04, y: 0 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.3, 0.03, 0.35],
      handR: [-0.62, 0.03, 0.3],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(0.45, {
      hips: { x: 0.22, y: -0.13 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.3, 0.03, 0.35],
      handR: [-0.62, 0.03, 0.3],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(0.6, {
      hips: { x: 0.215, y: -0.135 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.3, 0.03, 0.35],
      handR: [-0.62, 0.03, 0.3],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    }),
    f(1, {
      hips: { x: 0.04, y: 0 },
      neck: { x: -6 },
      head: { x: -4 },
      handL: [0.3, 0.03, 0.35],
      handR: [-0.62, 0.03, 0.3],
      footL: [0.14, 0.125, -0.78],
      footR: [-0.14, 0.125, -0.78], toes: 68
    })
  ],
  error: {
    label: 'Tronco girando',
    frames: [
      f(0, { hips: { x: 0.04, y: 0, ry: 16 }, neck: { x: -14 }, head: { x: -10 }, handL: [0.3, 0.03, 0.35], handR: [-0.62, 0.03, 0.3], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 }),
      f(0.45, { hips: { x: 0.22, y: -0.13, ry: 16 }, neck: { x: -14 }, head: { x: -10 }, handL: [0.3, 0.03, 0.35], handR: [-0.62, 0.03, 0.3], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 }),
      f(1, { hips: { x: 0.04, y: 0, ry: 16 }, neck: { x: -14 }, head: { x: -10 }, handL: [0.3, 0.03, 0.35], handR: [-0.62, 0.03, 0.3], footL: [0.14, 0.125, -0.78], footR: [-0.14, 0.125, -0.78], toes: 68 })
    ]
  }
};

// ---------------------------------------------------------------- legs

const bulgarian = {
  id: 'bulgarian',
  base: [0, 0.82, 0.02],
  baseRot: [8, 0, 0],
  duration: 3.4,
  view: { target: [0, 0.7, 0], dist: 3, el: 8 },
  props: [{ type: 'bench', y: 0.44, z: -0.62, width: 0.7, depth: 0.44 }],
  poles: { kneeL: [0.1, 0.05, 1], kneeR: [-0.1, -1, 0.1] },
  hud: [
    { type: 'knee', side: 'L', label: 'Joelho frente' },
    { type: 'bodyline', label: 'Tronco' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 2 },
      neck: { x: -2 },
      legL: { x: 2 },
      legR: { x: 0 },
      armL: { x: -80, z: 12 },
      elbowL: { x: 12 },
      armR: { x: -80, z: -12 },
      elbowR: { x: 12 },
      footL: [0.11, 0.035, 0.42],
      footR: [-0.11, 0.45, -0.55]
    }),
    f(0.5, {
      hips: { y: -0.27, rx: 8 },
      spine: { x: 5 },
      neck: { x: -4 },
      armL: { x: -80, z: 12 },
      elbowL: { x: 12 },
      armR: { x: -80, z: -12 },
      elbowR: { x: 12 },
      footL: [0.11, 0.035, 0.42],
      footR: [-0.11, 0.45, -0.55]
    }),
    f(0.68, {
      hips: { y: -0.275, rx: 8 },
      spine: { x: 5 },
      neck: { x: -4 },
      armL: { x: -80, z: 12 },
      elbowL: { x: 12 },
      armR: { x: -80, z: -12 },
      elbowR: { x: 12 },
      footL: [0.11, 0.035, 0.42],
      footR: [-0.11, 0.45, -0.55]
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 2 },
      neck: { x: -2 },
      legL: { x: 2 },
      legR: { x: 0 },
      armL: { x: -80, z: 12 },
      elbowL: { x: 12 },
      armR: { x: -80, z: -12 },
      elbowR: { x: 12 },
      footL: [0.11, 0.035, 0.42],
      footR: [-0.11, 0.45, -0.55]
    })
  ]
};

const pistol = {
  id: 'pistol',
  base: [0, 0.8, 0],
  baseRot: [8, 0, 0],
  duration: 3.6,
  view: { target: [0, 0.65, 0.05], dist: 3, el: 8 },
  props: [{ type: 'support', y: 0.88, z: 0.5, span: 1.15 }],
  poles: { kneeL: [0.15, 0.05, 1], kneeR: [0, 0.2, 1], elbowL: [0.35, -1, -0.15], elbowR: [-0.35, -1, -0.15] },
  hud: [
    { type: 'knee', side: 'L', label: 'Joelho apoio' },
    { type: 'hip', side: 'R', label: 'Quadril livre' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 3 },
      neck: { x: -2 },
      legR: { x: -16 },
      kneeR: { x: 12 },
      ankleR: { x: -12 },
      handL: [0.34, 0.9, 0.5],
      handR: [-0.34, 0.9, 0.5],
      footL: [0.12, 0.035, 0.06]
    }),
    f(0.14, {
      hips: { y: -0.08, rx: 4 },
      spine: { x: 4 },
      neck: { x: -2 },
      legR: { x: -70 },
      kneeR: { x: 8 },
      ankleR: { x: -12 },
      handL: [0.34, 0.9, 0.5],
      handR: [-0.34, 0.9, 0.5],
      footL: [0.12, 0.035, 0.06]
    }),
    f(0.55, {
      hips: { y: -0.44, rx: 12 },
      spine: { x: 5 },
      neck: { x: -3 },
      legR: { x: -112 },
      kneeR: { x: 3 },
      ankleR: { x: 10 },
      handL: [0.34, 0.9, 0.5],
      handR: [-0.34, 0.9, 0.5],
      footL: [0.12, 0.035, 0.06]
    }),
    f(0.72, {
      hips: { y: -0.45, rx: 12 },
      spine: { x: 5 },
      neck: { x: -3 },
      legR: { x: -112 },
      kneeR: { x: 3 },
      ankleR: { x: 10 },
      handL: [0.34, 0.9, 0.5],
      handR: [-0.34, 0.9, 0.5],
      footL: [0.12, 0.035, 0.06]
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 3 },
      neck: { x: -2 },
      legR: { x: -16 },
      kneeR: { x: 12 },
      ankleR: { x: -12 },
      handL: [0.34, 0.9, 0.5],
      handR: [-0.34, 0.9, 0.5],
      footL: [0.12, 0.035, 0.06]
    })
  ]
};

// ---------------------------------------------------------------- floor / core

const gluteBridge = {
  id: 'glute-bridge',
  base: [0, 0.16, 0],
  baseRot: [-90, 90, 0],
  baseOrder: 'YXZ',
  duration: 3.4,
  view: { target: [0.05, 0.3, 0], dist: 3.1, el: 17 },
  props: [],
  palmsDown: 1,
  palmsDir: [1, 0, 0],
  freeArms: true,
  armsStraight: true,
  poles: { kneeL: [0, 1, 0.1] },
  hud: [
    { type: 'hip', side: 'L', label: 'Quadril' },
    { type: 'knee', side: 'L', label: 'Joelho' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 0 },
      neck: { x: 0 },
      head: { x: 0 },
      legR: { x: -8 },
      kneeR: { x: 6 },
      footL: [0.46, 0.035, -0.13],
      handL: [0.0, 0.035, -0.27],
      handR: [0.0, 0.035, 0.27]
    }),
    f(0.5, {
      hips: { y: 0.25, rx: -20 },
      spine: { x: -3 },
      chest: { x: -2 },
      neck: { x: 0 },
      head: { x: 0 },
      legR: { x: 12 },
      kneeR: { x: 2 },
      footL: [0.46, 0.035, -0.13],
      handL: [0.0, 0.035, -0.27],
      handR: [0.0, 0.035, 0.27]
    }),
    f(0.72, {
      hips: { y: 0.255, rx: -20 },
      spine: { x: -3 },
      chest: { x: -2 },
      neck: { x: 0 },
      head: { x: 0 },
      legR: { x: 12 },
      kneeR: { x: 2 },
      footL: [0.46, 0.035, -0.13],
      handL: [0.0, 0.035, -0.27],
      handR: [0.0, 0.035, 0.27]
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 0 },
      neck: { x: 0 },
      head: { x: 0 },
      legR: { x: -8 },
      kneeR: { x: 6 },
      footL: [0.46, 0.035, -0.13],
      handL: [0.0, 0.035, -0.27],
      handR: [0.0, 0.035, 0.27]
    })
  ]
};

const hollow = {
  id: 'hollow',
  base: [0, 0.16, 0],
  baseRot: [-90, 90, 0],
  baseOrder: 'YXZ',
  duration: 3.6,
  view: { target: [0, 0.3, 0], dist: 3, el: 16 },
  props: [],
  hud: [
    { type: 'hip', side: 'L', label: 'Quadril' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      spine: { x: 22 },
      chest: { x: 16 },
      neck: { x: -14 },
      head: { x: -8 },
      armL: { x: 172, z: -8 },
      armR: { x: 172, z: 8 },
      legL: { x: -28 },
      kneeL: { x: 4 },
      ankleL: { x: 4 },
      legR: { x: -28 },
      kneeR: { x: 4 },
      ankleR: { x: 4 }
    }),
    f(0.5, {
      hips: { y: 0.005 },
      spine: { x: 20 },
      chest: { x: 15 },
      neck: { x: -13 },
      head: { x: -8 },
      armL: { x: 172, z: -8 },
      armR: { x: 172, z: 8 },
      legL: { x: -25 },
      kneeL: { x: 4 },
      ankleL: { x: 4 },
      legR: { x: -25 },
      kneeR: { x: 4 },
      ankleR: { x: 4 }
    }),
    f(1, {
      hips: { y: 0 },
      spine: { x: 22 },
      chest: { x: 16 },
      neck: { x: -14 },
      head: { x: -8 },
      armL: { x: 172, z: -8 },
      armR: { x: 172, z: 8 },
      legL: { x: -28 },
      kneeL: { x: 4 },
      ankleL: { x: 4 },
      legR: { x: -28 },
      kneeR: { x: 4 },
      ankleR: { x: 4 }
    })
  ]
};

// ---------------------------------------------------------------- warm-ups

const scapularPullup = {
  id: 'scapular-pullup',
  base: [0, 0.95, 0],
  baseRot: [0, 0, 0],
  armsStraight: true,
  duration: 2.8,
  view: { target: [0, 1.15, 0], dist: 4.1, el: 6 },
  props: [{ type: 'bar', y: 2.1, z: 0, span: 1.5 }],
  poles: { elbowL: [0.3, 0, 1], elbowR: [-0.3, 0, 1] },
  hud: [
    { type: 'elbow', side: 'L', label: 'Cotovelo E' },
    { type: 'shoulder', side: 'L', label: 'Ombro E' }
  ],
  frames: [
    f(0, {
      hips: { y: 0 },
      shrug: 16,
      spine: { x: 2 },
      neck: { x: 2 },
      head: { x: -2 },
      legL: { x: 6 },
      kneeL: { x: 10 },
      legR: { x: 6 },
      kneeR: { x: 10 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    }),
    f(0.5, {
      hips: { y: 0.06 },
      shrug: -12,
      spine: { x: -2 },
      neck: { x: 0 },
      head: { x: -2 },
      legL: { x: 2 },
      kneeL: { x: 12 },
      legR: { x: 2 },
      kneeR: { x: 12 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    }),
    f(1, {
      hips: { y: 0 },
      shrug: 16,
      spine: { x: 2 },
      neck: { x: 2 },
      head: { x: -2 },
      legL: { x: 6 },
      kneeL: { x: 10 },
      legR: { x: 6 },
      kneeR: { x: 10 },
      handL: [0.21, 2.065, 0.02],
      handR: [-0.21, 2.065, 0.02]
    })
  ]
};

const armCircles = {
  id: 'arm-circles',
  base: [0, 0.92, 0],
  baseRot: [0, 0, 0],
  duration: 4.2,
  view: { target: [0, 1.2, 0], dist: 3.4, el: 8 },
  props: [],
  hud: [],
  frames: [
    f(0.0, {
      armL: { z: 118.0, y: -0.0 },
      armR: { z: -118.0, y: 0.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.0833, {
      armL: { z: 114.2, y: -14.0 },
      armR: { z: -114.2, y: 14.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.1667, {
      armL: { z: 104.0, y: -24.2 },
      armR: { z: -104.0, y: 24.2 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.25, {
      armL: { z: 90.0, y: -28.0 },
      armR: { z: -90.0, y: 28.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.3333, {
      armL: { z: 76.0, y: -24.2 },
      armR: { z: -76.0, y: 24.2 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.4167, {
      armL: { z: 65.8, y: -14.0 },
      armR: { z: -65.8, y: 14.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.5, {
      armL: { z: 62.0, y: -0.0 },
      armR: { z: -62.0, y: 0.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.5833, {
      armL: { z: 65.8, y: 14.0 },
      armR: { z: -65.8, y: -14.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.6667, {
      armL: { z: 76.0, y: 24.2 },
      armR: { z: -76.0, y: -24.2 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.75, {
      armL: { z: 90.0, y: 28.0 },
      armR: { z: -90.0, y: -28.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.8333, {
      armL: { z: 104.0, y: 24.2 },
      armR: { z: -104.0, y: -24.2 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(0.9167, {
      armL: { z: 114.2, y: 14.0 },
      armR: { z: -114.2, y: -14.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    }),
    f(1.0, {
      armL: { z: 118.0, y: 0.0 },
      armR: { z: -118.0, y: -0.0 },
      elbowL: { x: 3 },
      elbowR: { x: 3 }
    })
  ]
};

export const CLIPS = {
  dips,
  pullup,
  chinup,
  'australian-row': australianRow,
  'inverted-row': invertedRow,
  'leg-raise': legRaise,
  pushup,
  'decline-pushup': declinePushup,
  'pike-pushup': pikePushup,
  'archer-pushup': archerPushup,
  bulgarian,
  pistol,
  'glute-bridge': gluteBridge,
  hollow,
  'scapular-pullup': scapularPullup,
  'arm-circles': armCircles
};

export function getClip(id) {
  return CLIPS[id] || null;
}
