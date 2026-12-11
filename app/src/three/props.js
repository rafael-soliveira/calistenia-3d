import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function metalMat() {
  return new THREE.MeshStandardMaterial({ color: 0x8794a3, roughness: 0.28, metalness: 0.95 });
}
function darkMat() {
  return new THREE.MeshStandardMaterial({ color: 0x232d38, roughness: 0.62, metalness: 0.25 });
}
function accentMat() {
  return new THREE.MeshStandardMaterial({ color: 0xc8f751, emissive: 0x2c3d09, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.2 });
}

function barAlongX(y, z, length, radius = 0.019, material = null) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 32), material || metalMat());
  m.rotation.z = Math.PI / 2;
  m.position.set(0, y, z);
  return m;
}

function barAlongZ(x, y, z, length, radius = 0.019, material = null) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 32), material || metalMat());
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}

function post(x, z, height, radius = 0.024, material = null) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), material || metalMat());
  m.position.set(x, height / 2, z);
  return m;
}

function baseFoot(x, z, size = 0.16) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(size, 0.03, size, 3, 0.01), darkMat());
  m.position.set(x, 0.015, z);
  return m;
}

function buildBar(spec) {
  const g = new THREE.Group();
  const { y = 2.15, z = 0, span = 1.5, posts = true } = spec;
  g.add(barAlongX(y, z, span));
  const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 12), accentMat());
  capL.rotation.z = Math.PI / 2;
  capL.position.set(span / 2 - 0.05, y, z);
  g.add(capL);
  const capR = capL.clone();
  capR.position.x = -span / 2 + 0.05;
  g.add(capR);
  if (posts) {
    for (const s of [-1, 1]) {
      const px = s * (span / 2 - 0.03);
      g.add(post(px, z, y));
      g.add(baseFoot(px, z));
    }
  }
  return g;
}

function buildParallettes(spec) {
  const g = new THREE.Group();
  const { y = 0.62, z = 0.05, span = 0.62, width = 0.72 } = spec;
  for (const s of [-1, 1]) {
    const x = s * (span / 2);
    g.add(barAlongZ(x, y, z, width, 0.02));
    for (const zs of [-1, 1]) {
      const pz = z + zs * (width / 2 - 0.04);
      g.add(post(x, pz, y - 0.01, 0.018));
      g.add(baseFoot(x, pz, 0.1));
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), accentMat());
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z + width / 2 - 0.02);
    g.add(ring);
  }
  return g;
}

function buildBench(spec) {
  const g = new THREE.Group();
  const { y = 0.42, z = -0.95, width = 0.72, depth = 0.46 } = spec;
  const pad = new THREE.Mesh(new RoundedBoxGeometry(width, 0.07, depth, 5, 0.03), darkMat());
  pad.position.set(0, y - 0.035, z);
  g.add(pad);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(width + 0.02, 0.012, depth + 0.02, 3, 0.005), accentMat());
  lip.position.set(0, y - 0.075, z);
  g.add(lip);
  for (const xs of [-1, 1]) {
    for (const zs of [-1, 1]) {
      const px = xs * (width / 2 - 0.07);
      const pz = z + zs * (depth / 2 - 0.07);
      g.add(post(px, pz, y - 0.08, 0.02));
      g.add(baseFoot(px, pz, 0.09));
    }
  }
  return g;
}

function buildSupport(spec) {
  const g = new THREE.Group();
  const { y = 0.86, z = 0.5, span = 1.15 } = spec;
  g.add(barAlongX(y, z, span, 0.022));
  for (const s of [-1, 1]) {
    const px = s * (span / 2 - 0.04);
    g.add(post(px, z, y));
    g.add(baseFoot(px, z, 0.13));
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), accentMat());
  cap.rotation.z = Math.PI / 2;
  cap.position.set(span / 2 - 0.03, y, z);
  g.add(cap);
  const cap2 = cap.clone();
  cap2.position.x = -span / 2 + 0.03;
  g.add(cap2);
  return g;
}

export function buildProps(specs = []) {
  const group = new THREE.Group();
  specs.forEach((spec) => {
    let obj = null;
    if (spec.type === 'bar' || spec.type === 'bar-high' || spec.type === 'bar-low') obj = buildBar(spec);
    else if (spec.type === 'parallettes') obj = buildParallettes(spec);
    else if (spec.type === 'bench') obj = buildBench(spec);
    else if (spec.type === 'support') obj = buildSupport(spec);
    if (obj) group.add(obj);
  });
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}
