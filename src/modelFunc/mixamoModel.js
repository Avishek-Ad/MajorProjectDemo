import * as THREE from "three";
import { update3dpose, SetRbyCalculatingJoints } from "./modelHelper.js";

const name_to_index = {
  left_shoulder: 11, right_shoulder: 12, left_elbow: 13, right_elbow: 14,
  left_wrist: 15, right_wrist: 16, left_pinky: 17, right_pinky: 18, 
  left_index: 19, right_index: 20, left_hip: 23, right_hip: 24,
  left_knee: 25, right_knee: 26, left_ankle: 27, right_ankle: 28,
  left_foot_index: 31, right_foot_index: 32,
};

const index_to_name = Object.fromEntries(Object.entries(name_to_index).map(([k, v]) => [v, k]));

function getBone(skeleton, coreName) {
  return skeleton.bones.find(b => b.name.toLowerCase().endsWith(coreName.toLowerCase()));
}

export function updateLandmarks_Mixamo(results, skeleton, camera_world) {
  if (!results?.poseLandmarks || !skeleton) return;

  const pose_dict = {};
  results.poseLandmarks.forEach((lm, i) => { if (index_to_name[i]) pose_dict[index_to_name[i]] = lm; });
  const pos3d = update3dpose(camera_world, 1.5, new THREE.Vector3(0, 0, 0), pose_dict);

  const boneHips = getBone(skeleton, "Hips");
  if (!boneHips) return;

  // 1. HIP CALCULATION
  const c_hips = new THREE.Vector3().addVectors(pos3d.left_hip, pos3d.right_hip).multiplyScalar(0.5);
  const c_shldr = new THREE.Vector3().addVectors(pos3d.left_shoulder, pos3d.right_shoulder).multiplyScalar(0.5);
  const v_spine = new THREE.Vector3().subVectors(c_shldr, c_hips).normalize();

  // Align Hips to the spine direction
  const hipLeft = pos3d.left_hip;
  const hipRight = pos3d.right_hip;
  const shLeft = pos3d.left_shoulder;
  const shRight = pos3d.right_shoulder;

  // Axes
  const x_axis = new THREE.Vector3().subVectors(hipRight, hipLeft).normalize(); // left → right
  const spine = new THREE.Vector3()
    .addVectors(shLeft, shRight)
    .multiplyScalar(0.5)
    .sub(
      new THREE.Vector3().addVectors(hipLeft, hipRight).multiplyScalar(0.5)
    )
    .normalize();

  // Forward = X × Y
  const z_axis = new THREE.Vector3().crossVectors(x_axis, spine).normalize();

  // Recompute X to ensure orthogonality
  x_axis.crossVectors(spine, z_axis).normalize();

  const R_hips = new THREE.Matrix4().makeBasis(x_axis, spine, z_axis);
  boneHips.quaternion.setFromRotationMatrix(R_hips);
  boneHips.updateMatrix();


  // 2. INDEPENDENT LIMB CHAINS
  // We MUST clone the R_hips for every limb so they don't corrupt each other.

  // LEFT ARM
  let chainLA = R_hips.clone();
  SetRbyCalculatingJoints(pos3d.left_shoulder, pos3d.left_elbow, getBone(skeleton, "LeftArm"), getBone(skeleton, "LeftForeArm"), chainLA);
  SetRbyCalculatingJoints(pos3d.left_elbow, pos3d.left_wrist, getBone(skeleton, "LeftForeArm"), getBone(skeleton, "LeftHand"), chainLA);
  SetRbyCalculatingJoints(pos3d.left_wrist, pos3d.left_index, getBone(skeleton, "LeftHand"), getBone(skeleton, "LeftHandIndex1"), chainLA);

  // RIGHT ARM
  let chainRA = R_hips.clone();
  SetRbyCalculatingJoints(pos3d.right_shoulder, pos3d.right_elbow, getBone(skeleton, "RightArm"), getBone(skeleton, "RightForeArm"), chainRA);
  SetRbyCalculatingJoints(pos3d.right_elbow, pos3d.right_wrist, getBone(skeleton, "RightForeArm"), getBone(skeleton, "RightHand"), chainRA);
  SetRbyCalculatingJoints(pos3d.right_wrist, pos3d.right_index, getBone(skeleton, "RightHand"), getBone(skeleton, "RightHandIndex1"), chainRA);

  // LEFT LEG
  let chainLL = R_hips.clone();
  SetRbyCalculatingJoints(pos3d.left_hip, pos3d.left_knee, getBone(skeleton, "LeftUpLeg"), getBone(skeleton, "LeftLeg"), chainLL);
  SetRbyCalculatingJoints(pos3d.left_knee, pos3d.left_ankle, getBone(skeleton, "LeftLeg"), getBone(skeleton, "LeftFoot"), chainLL);

  // RIGHT LEG
  let chainRL = R_hips.clone();
  SetRbyCalculatingJoints(pos3d.right_hip, pos3d.right_knee, getBone(skeleton, "RightUpLeg"), getBone(skeleton, "RightLeg"), chainRL);
  SetRbyCalculatingJoints(pos3d.right_knee, pos3d.right_ankle, getBone(skeleton, "RightLeg"), getBone(skeleton, "RightFoot"), chainRL);
}