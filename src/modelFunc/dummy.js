import * as THREE from "three";

/**
 * MediaPipe → Three.js conversion
 */
function mpToThree(lm, scale = 1.0) {
  return new THREE.Vector3(
    lm.x * scale,
    -lm.y * scale + 1.0,
    -lm.z * scale
  );
}

/**
 * Pose connections (MediaPipe indices)
 */
const POSE_CONNECTIONS = [
  // Torso
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],

  // Left arm
  [11, 13],
  [13, 15],

  // Right arm
  [12, 14],
  [14, 16],

  // Left leg
  [23, 25],
  [25, 27],

  // Right leg
  [24, 26],
  [26, 28],

  // Spine / head
  [0, 11],
  [0, 12],
];

let landmarkSpheres = [];
let connectionLines = [];
let initialized = false;

/**
 * Initialize debug geometry
 */
export function initLandmarkDebug(scene) {
  if (initialized) return;

  // Spheres
  const sphereGeo = new THREE.SphereGeometry(0.03, 16, 16);
  const sphereMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

  for (let i = 0; i < 33; i++) {
    const s = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(s);
    landmarkSpheres.push(s);
  }

  // Lines
  const lineMat = new THREE.LineBasicMaterial({ color: 0x00ffcc });

  POSE_CONNECTIONS.forEach(() => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const line = new THREE.Line(geo, lineMat);
    scene.add(line);
    connectionLines.push(line);
  });

  initialized = true;
  console.log("✅ Landmark spheres & lines initialized");
}

/**
 * Update landmarks + lines
 */
export function updatelandmarks_dummy(results, skeleton, camera_world, scene) {
  if (!initialized) {
    initLandmarkDebug(scene);
  }

  if (!results || !results.poseWorldLandmarks) return;

  const lm = results.poseWorldLandmarks;

  // Update spheres
  for (let i = 0; i < lm.length; i++) {
    if (!lm[i] || lm[i].visibility < 0.5) {
      landmarkSpheres[i].visible = false;
      continue;
    }

    landmarkSpheres[i].position.copy(mpToThree(lm[i]));
    landmarkSpheres[i].visible = true;
  }

  // Update lines
  POSE_CONNECTIONS.forEach(([a, b], i) => {
    const la = lm[a];
    const lb = lm[b];
    const line = connectionLines[i];

    if (
      !la ||
      !lb ||
      la.visibility < 0.5 ||
      lb.visibility < 0.5
    ) {
      line.visible = false;
      return;
    }

    const p1 = mpToThree(la);
    const p2 = mpToThree(lb);

    const pos = line.geometry.attributes.position.array;

    pos[0] = p1.x;
    pos[1] = p1.y;
    pos[2] = p1.z;

    pos[3] = p2.x;
    pos[4] = p2.y;
    pos[5] = p2.z;

    line.geometry.attributes.position.needsUpdate = true;
    line.visible = true;
  });
}
