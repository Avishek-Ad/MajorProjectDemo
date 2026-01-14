// src/modelFunc/mixamoModel.js
import * as THREE from "three";
import { computeR, update3dpose, SetRbyCalculatingJoints } from "./modelHelper.js";

// Standard MediaPipe Pose Landmarks Mapping
const POSE_LANDMARKS = {
  nose: 0, left_eye_inner: 1, left_eye: 2, left_eye_outer: 3,
  right_eye_inner: 4, right_eye: 5, right_eye_outer: 6,
  left_ear: 7, right_ear: 8, mouth_left: 9, mouth_right: 10,
  left_shoulder: 11, right_shoulder: 12,
  left_elbow: 13, right_elbow: 14,
  left_wrist: 15, right_wrist: 16,
  left_pinky: 17, right_pinky: 18,
  left_index: 19, right_index: 20,
  left_thumb: 21, right_thumb: 22,
  left_hip: 23, right_hip: 24,
  left_knee: 25, right_knee: 26,
  left_ankle: 27, right_ankle: 28,
  left_heel: 29, right_heel: 30,
  left_foot_index: 31, right_foot_index: 32,
};

// Helper to get index from name
const index_to_name = Object.fromEntries(
  Object.entries(POSE_LANDMARKS).map(([k, v]) => [v, k])
);

/**
 * Universal update function for any Mixamo-rigged character.
 * @param {Object} results - MediaPipe results object
 * @param {THREE.Skeleton} skeleton - The character's skeleton
 * @param {THREE.Camera} camera_world - The camera used for projection
 */
export function updateLandmarks_Mixamo(results, skeleton, camera_world) {
  if (!results || !results.poseLandmarks || !skeleton) return;

  // 1. Prepare Landmarks Dictionary
  let pose_landmarks_dict = {};
  results.poseLandmarks.forEach((landmark, i) => {
    pose_landmarks_dict[index_to_name[i]] = landmark;
  });

  // 2. Project 2D landmarks into 3D World Space
  // Adjust the '1.5' scale if characters look too small/big
  let pos_3d_landmarks = update3dpose(
    camera_world,
    1.5, 
    new THREE.Vector3(0, 0, -2), // Center the character in the scene
    pose_landmarks_dict
  );

  // 3. Calculate Virtual Joints (Spine, Neck, Toes)
  const newJoints3D = calculateVirtualJoints(pos_3d_landmarks);

  // 4. Apply Rotations to Bones
  applySpineAndHips(skeleton, pos_3d_landmarks, newJoints3D);
  applyHeadAndNeck(skeleton, pos_3d_landmarks, newJoints3D);
  applyArms(skeleton, pos_3d_landmarks, newJoints3D, "left");
  applyArms(skeleton, pos_3d_landmarks, newJoints3D, "right");
  applyLegs(skeleton, pos_3d_landmarks, newJoints3D, "left");
  applyLegs(skeleton, pos_3d_landmarks, newJoints3D, "right");
}

// =========================================================
// HELPER FUNCTIONS (Internal Logic)
// =========================================================

function calculateVirtualJoints(pos_3d_landmarks) {
  const newJoints = {};
  
  // Calculate Centers
  const center_hips = new THREE.Vector3().addVectors(pos_3d_landmarks.left_hip, pos_3d_landmarks.right_hip).multiplyScalar(0.5);
  const center_shoulders = new THREE.Vector3().addVectors(pos_3d_landmarks.left_shoulder, pos_3d_landmarks.right_shoulder).multiplyScalar(0.5);
  const center_ear = new THREE.Vector3().addVectors(pos_3d_landmarks.left_ear, pos_3d_landmarks.right_ear).multiplyScalar(0.5);

  // Spine Direction & Length
  const dir_spine = new THREE.Vector3().subVectors(center_shoulders, center_hips);
  const length_spine = dir_spine.length();
  dir_spine.normalize();

  const dir_shoulders = new THREE.Vector3().subVectors(pos_3d_landmarks.right_shoulder, pos_3d_landmarks.left_shoulder);
  
  // Create Spine Points
  newJoints.hips = new THREE.Vector3().addVectors(center_hips, dir_spine.clone().multiplyScalar(length_spine / 9.0));
  newJoints.spine0 = new THREE.Vector3().addVectors(center_hips, dir_spine.clone().multiplyScalar((length_spine / 9.0) * 3));
  newJoints.spine1 = new THREE.Vector3().addVectors(center_hips, dir_spine.clone().multiplyScalar((length_spine / 9.0) * 5));
  newJoints.spine2 = new THREE.Vector3().addVectors(center_hips, dir_spine.clone().multiplyScalar((length_spine / 9.0) * 7));
  
  const neck = new THREE.Vector3().addVectors(center_shoulders, dir_spine.clone().multiplyScalar(length_spine / 9.0));
  newJoints.neck = neck;

  // Virtual Shoulder Joints (inner)
  newJoints.shoulder_left = new THREE.Vector3().addVectors(pos_3d_landmarks.left_shoulder, dir_shoulders.clone().multiplyScalar(1 / 3.0));
  newJoints.shoulder_right = new THREE.Vector3().addVectors(pos_3d_landmarks.left_shoulder, dir_shoulders.clone().multiplyScalar(2 / 3.0));

  // Head
  const dir_head = new THREE.Vector3().subVectors(center_ear, neck);
  newJoints.head = new THREE.Vector3().addVectors(neck, dir_head.clone().multiplyScalar(0.5));

  // Toes (Fixed calculation to prevent floor clipping)
  ["left", "right"].forEach(side => {
    const heel = pos_3d_landmarks[`${side}_heel`];
    const index = pos_3d_landmarks[`${side}_foot_index`];
    const dir_foot = new THREE.Vector3().subVectors(index, heel);
    newJoints[`${side}_toebase`] = new THREE.Vector3().addVectors(heel, dir_foot.clone().multiplyScalar(0.6));
  });

  return newJoints;
}

function applySpineAndHips(skeleton, landmarks, virtualJoints) {
  const boneHips = skeleton.getBoneByName("mixamorigHips");
  const boneLeftUpLeg = skeleton.getBoneByName("mixamorigLeftUpLeg");
  const boneRightUpLeg = skeleton.getBoneByName("mixamorigRightUpLeg");
  const boneSpine = skeleton.getBoneByName("mixamorigSpine"); // spine0

  if (!boneHips || !boneLeftUpLeg || !boneRightUpLeg || !boneSpine) return;

  const v_HiptoLeft = new THREE.Vector3().subVectors(landmarks.left_hip, virtualJoints.hips).normalize();
  const v_HiptoRight = new THREE.Vector3().subVectors(landmarks.right_hip, virtualJoints.hips).normalize();
  const v_HiptoSpine = new THREE.Vector3().subVectors(virtualJoints.spine0, virtualJoints.hips).normalize();

  // Compute Orientations
  const Q_Left = new THREE.Quaternion().setFromRotationMatrix(computeR(boneLeftUpLeg.position.clone().normalize(), v_HiptoLeft));
  const Q_Right = new THREE.Quaternion().setFromRotationMatrix(computeR(boneRightUpLeg.position.clone().normalize(), v_HiptoRight));
  const Q_Spine = new THREE.Quaternion().setFromRotationMatrix(computeR(boneSpine.position.clone().normalize(), v_HiptoSpine));

  // Blend rotations for stable Hips
  const Q_Hips = new THREE.Quaternion().copy(Q_Spine).slerp(Q_Left.clone().slerp(Q_Right, 0.5), 0.3);
  boneHips.quaternion.copy(Q_Hips);

  // Position Hips (Enable movement!)
  // Note: We use the virtual center_hips. Scale factor (100) depends on your model scale.
  // Standard Mixamo models often need scale around 80-100.
  const center_hips = new THREE.Vector3().addVectors(landmarks.left_hip, landmarks.right_hip).multiplyScalar(0.5);
  // Un-commenting this will enable movement. Ensure Z/Y axes match your scene.
  boneHips.position.set(center_hips.x * 100, center_hips.y * 100 + 80, center_hips.z * 100);
}

function applyHeadAndNeck(skeleton, landmarks, virtualJoints) {
  const boneNeck = skeleton.getBoneByName("mixamorigNeck");
  const boneHead = skeleton.getBoneByName("mixamorigHead");
  if (!boneNeck || !boneHead) return;

  // Get parent rotation chain
  const boneHips = skeleton.getBoneByName("mixamorigHips");
  const R_Hips = new THREE.Matrix4().extractRotation(boneHips.matrix);
  const R_chain = new THREE.Matrix4().identity().multiply(R_Hips);

  SetRbyCalculatingJoints(virtualJoints.neck, virtualJoints.head, boneNeck, boneHead, R_chain);
  
  // Simple Head Orientation (Look at eyes)
  // Logic simplified for stability
  const center_eyes = new THREE.Vector3().addVectors(landmarks.left_eye, landmarks.right_eye).multiplyScalar(0.5);
  const v_look = new THREE.Vector3().subVectors(center_eyes, virtualJoints.head).normalize();
  
  // Transform look vector to local space could be added here for precise head tracking
}

function applyArms(skeleton, landmarks, virtualJoints, side) {
  const Side = side.charAt(0).toUpperCase() + side.slice(1); // "Left" or "Right"
  
  const boneShoulder = skeleton.getBoneByName(`mixamorig${Side}Shoulder`);
  const boneArm = skeleton.getBoneByName(`mixamorig${Side}Arm`);
  const boneForeArm = skeleton.getBoneByName(`mixamorig${Side}ForeArm`);
  const boneHand = skeleton.getBoneByName(`mixamorig${Side}Hand`);

  if (!boneShoulder || !boneArm || !boneForeArm || !boneHand) return;

  const boneHips = skeleton.getBoneByName("mixamorigHips");
  const R_Hips = new THREE.Matrix4().extractRotation(boneHips.matrix);
  const R_chain = new THREE.Matrix4().identity().multiply(R_Hips);

  // Shoulder -> Arm
  SetRbyCalculatingJoints(virtualJoints[`shoulder_${side}`], landmarks[`${side}_shoulder`], boneShoulder, boneArm, R_chain);
  // Arm -> ForeArm
  SetRbyCalculatingJoints(landmarks[`${side}_shoulder`], landmarks[`${side}_elbow`], boneArm, boneForeArm, R_chain);
  // ForeArm -> Hand
  SetRbyCalculatingJoints(landmarks[`${side}_elbow`], landmarks[`${side}_wrist`], boneForeArm, boneHand, R_chain);
}

function applyLegs(skeleton, landmarks, virtualJoints, side) {
  const Side = side.charAt(0).toUpperCase() + side.slice(1);
  
  const boneUpLeg = skeleton.getBoneByName(`mixamorig${Side}UpLeg`);
  const boneLeg = skeleton.getBoneByName(`mixamorig${Side}Leg`);
  const boneFoot = skeleton.getBoneByName(`mixamorig${Side}Foot`);
  const boneToeBase = skeleton.getBoneByName(`mixamorig${Side}ToeBase`);
  const boneToeEnd = skeleton.getBoneByName(`mixamorig${Side}Toe_End`); // Optional

  if (!boneUpLeg || !boneLeg || !boneFoot) return;

  const boneHips = skeleton.getBoneByName("mixamorigHips");
  const R_Hips = new THREE.Matrix4().extractRotation(boneHips.matrix);
  const R_chain = new THREE.Matrix4().identity().multiply(R_Hips);

  // Hip -> Knee
  SetRbyCalculatingJoints(landmarks[`${side}_hip`], landmarks[`${side}_knee`], boneUpLeg, boneLeg, R_chain);
  // Knee -> Ankle
  SetRbyCalculatingJoints(landmarks[`${side}_knee`], landmarks[`${side}_ankle`], boneLeg, boneFoot, R_chain);
  
  // Ankle -> Toes (Foot)
  // Check if we have toe bones, otherwise just rotate foot
  if(boneToeBase) {
     SetRbyCalculatingJoints(landmarks[`${side}_ankle`], virtualJoints[`${side}_toebase`], boneFoot, boneToeBase, R_chain);
  }
}