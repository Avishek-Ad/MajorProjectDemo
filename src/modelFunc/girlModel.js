import * as THREE from "three";
import { computeR, update3dpose, SetRbyCalculatingJoints } from "./modelHelper.js";

let name_to_index = {
  nose: 0,
  left_eye_inner: 1,
  left_eye: 2,
  left_eye_outer: 3,
  right_eye_inner: 4,
  right_eye: 5,
  right_eye_outer: 6,
  left_ear: 7,
  right_ear: 8,
  mouth_left: 9,
  mouth_right: 10,
  left_shoulder: 11,
  right_shoulder: 12,
  left_elbow: 13,
  right_elbow: 14,
  left_wrist: 15,
  right_wrist: 16,
  left_pinky: 17,
  right_pinky: 18,
  left_index: 19,
  right_index: 20,
  left_thumb: 21,
  right_thumb: 22,
  left_hip: 23,
  right_hip: 24,
  left_knee: 25,
  right_knee: 26,
  left_ankle: 27,
  right_ankle: 28,
  left_heel: 29,
  right_heel: 30,
  left_foot_index: 31,
  right_foot_index: 32,
};
let index_to_name = {};
for (const [key, value] of Object.entries(name_to_index)) {
  index_to_name[value] = key;
}

export function updateLandmarks_girl(results, skeleton, camera_world) {
  if (!results) return;
  if (!skeleton) {
    // console.warn("Skeleton is null or undefined");
    return;
  }
  if (!results.poseLandmarks) {
    return;
  }

  let R_chain_rightupper, R_chain_leftupper;
  // let pose_left_wrist, pose_right_wrist;

  if (results.poseLandmarks) {
    // pose
    let pose_landmarks_dict = {};
    let newJoints3D = {};
    results.poseLandmarks.forEach((landmark, i) => {
      pose_landmarks_dict[index_to_name[i]] = landmark;
    });

    let pos_3d_landmarks = update3dpose(
      camera_world,
      1.5,
      new THREE.Vector3(1, 0, -1.5),
      pose_landmarks_dict
    );

    // Apply a 90° clockwise rotation around X to match model orientation
    const rotationOffset = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

    for (const key in pos_3d_landmarks) {
      pos_3d_landmarks[key].applyMatrix4(rotationOffset);
    }

    // pose_left_wrist = pos_3d_landmarks["left_wrist"];
    // pose_right_wrist = pos_3d_landmarks["right_wrist"];
    // add landmarks for spine
    const center_hips = new THREE.Vector3()
      .addVectors(pos_3d_landmarks["left_hip"], pos_3d_landmarks["right_hip"])
      .multiplyScalar(0.5);
    const center_shoulders = new THREE.Vector3()
      .addVectors(
        pos_3d_landmarks["left_shoulder"],
        pos_3d_landmarks["right_shoulder"]
      )
      .multiplyScalar(0.5);
    const center_ear = new THREE.Vector3()
      .addVectors(pos_3d_landmarks["left_ear"], pos_3d_landmarks["right_ear"])
      .multiplyScalar(0.5);

    const dir_spine = new THREE.Vector3().subVectors(
      center_shoulders,
      center_hips
    );
    const length_spine = dir_spine.length();
    dir_spine.normalize();

    const dir_shoulders = new THREE.Vector3().subVectors(
      pos_3d_landmarks["right_shoulder"],
      pos_3d_landmarks["left_shoulder"]
    );

    newJoints3D["hips"] = new THREE.Vector3().addVectors(
      center_hips,
      dir_spine.clone().multiplyScalar(length_spine / 9.0)
    );
    newJoints3D["spine0"] = new THREE.Vector3().addVectors(
      center_hips,
      dir_spine.clone().multiplyScalar((length_spine / 9.0) * 3)
    );
    newJoints3D["spine1"] = new THREE.Vector3().addVectors(
      center_hips,
      dir_spine.clone().multiplyScalar((length_spine / 9.0) * 5)
    );
    newJoints3D["spine2"] = new THREE.Vector3().addVectors(
      center_hips,
      dir_spine.clone().multiplyScalar((length_spine / 9.0) * 7)
    );
    const neck = new THREE.Vector3().addVectors(
      center_shoulders,
      dir_spine.clone().multiplyScalar(length_spine / 9.0)
    );
    newJoints3D["neck"] = neck;
    newJoints3D["shoulder_left"] = new THREE.Vector3().addVectors(
      pos_3d_landmarks["left_shoulder"],
      dir_shoulders.clone().multiplyScalar(1 / 3.0)
    );
    newJoints3D["shoulder_right"] = new THREE.Vector3().addVectors(
      pos_3d_landmarks["left_shoulder"],
      dir_shoulders.clone().multiplyScalar(2 / 3.0)
    );
    const dir_head = new THREE.Vector3().subVectors(center_ear, neck);
    newJoints3D["head"] = new THREE.Vector3().addVectors(
      neck,
      dir_head.clone().multiplyScalar(0.5)
    );
    const dir_right_foot = new THREE.Vector3().subVectors(
      pos_3d_landmarks["right_foot_index"],
      pos_3d_landmarks["right_heel"]
    );
    newJoints3D["right_toebase"] = new THREE.Vector3().addVectors(
      pos_3d_landmarks["right_heel"],
      dir_right_foot.clone().multiplyScalar(0.6)
    );
    const dir_left_foot = new THREE.Vector3().subVectors(
      pos_3d_landmarks["left_foot_index"],
      pos_3d_landmarks["left_heel"]
    );
    newJoints3D["left_toebase"] = new THREE.Vector3().addVectors(
      pos_3d_landmarks["left_heel"],
      dir_left_foot.clone().multiplyScalar(0.6)
    );

    // hip
    const jointHips = newJoints3D["hips"];
    const jointLeftUpLeg = pos_3d_landmarks["left_hip"];
    const jointRightUpLeg = pos_3d_landmarks["right_hip"];
    const jointSpine0 = newJoints3D["spine0"];

    const boneHips = skeleton.getBoneByName("mixamorig2Hips");
    const boneLeftUpLeg = skeleton.getBoneByName("mixamorig2LeftUpLeg");
    const boneRightUpLeg = skeleton.getBoneByName("mixamorig2RightUpLeg");
    const boneSpine0 = skeleton.getBoneByName("mixamorig2Spine");

    const v_HiptoLeft = new THREE.Vector3()
      .subVectors(jointLeftUpLeg, jointHips)
      .normalize();
    const v_HiptoRight = new THREE.Vector3()
      .subVectors(jointRightUpLeg, jointHips)
      .normalize();
    const v_HiptoSpine0 = new THREE.Vector3()
      .subVectors(jointSpine0, jointHips)
      .normalize();

    const R_HiptoLeft = computeR(
      boneLeftUpLeg.position.clone().normalize(),
      v_HiptoLeft
    );
    const Q_HiptoLeft = new THREE.Quaternion().setFromRotationMatrix(
      R_HiptoLeft
    );
    const R_HiptoRight = computeR(
      boneRightUpLeg.position.clone().normalize(),
      v_HiptoRight
    );
    const Q_HiptoRight = new THREE.Quaternion().setFromRotationMatrix(
      R_HiptoRight
    );
    const R_HiptoSpine0 = computeR(
      boneSpine0.position.clone().normalize(),
      v_HiptoSpine0
    );
    const Q_HiptoSpine0 = new THREE.Quaternion().setFromRotationMatrix(
      R_HiptoSpine0
    );
    const Q_Hips = new THREE.Quaternion()
      .copy(Q_HiptoSpine0)
      .slerp(Q_HiptoLeft.clone().slerp(Q_HiptoRight, 0.5), 1 / 3);

    boneHips.quaternion.copy(Q_Hips);
    const R_Hips = new THREE.Matrix4().extractRotation(boneHips.matrix);

    // neck
    let R_chain_neck = new THREE.Matrix4().identity();
    R_chain_neck.multiply(R_Hips);
    const jointNeck = newJoints3D["neck"];
    const jointHead = newJoints3D["head"];
    const boneNeck = skeleton.getBoneByName("mixamorig2Neck");
    const boneHead = skeleton.getBoneByName("mixamorig2Head");
    SetRbyCalculatingJoints(
      jointNeck,
      jointHead,
      boneNeck,
      boneHead,
      R_chain_neck
    );
    // const jointLeftEye = pos_3d_landmarks["left_eye"];
    // const jointRightEye = pos_3d_landmarks["right_eye"];
    // const boneLeftEye = skeleton.getBoneByName("mixamorig2LeftEye");
    // const boneRightEye = skeleton.getBoneByName("mixamorig2RightEye");
    // const v_LeftEye = new THREE.Vector3()
    //   .subVectors(jointLeftEye, jointHead)
    //   .normalize();
    // const v_RightEye = new THREE.Vector3()
    //   .subVectors(jointRightEye, jointHead)
    //   .normalize();
    // const R_HeadtoLeftEye = computeR(
    //   boneLeftEye.position.clone().normalize(),
    //   v_LeftEye.clone().applyMatrix4(R_chain_neck.clone().transpose())
    // );
    // const R_HeadtoRightEye = computeR(
    //   boneRightEye.position.clone().normalize(),
    //   v_RightEye.clone().applyMatrix4(R_chain_neck.clone().transpose())
    // );
    // const Q_HeadtoLeftEye = new THREE.Quaternion().setFromRotationMatrix(
    //   R_HeadtoLeftEye
    // );
    // const Q_HeadtoRightEye = new THREE.Quaternion().setFromRotationMatrix(
    //   R_HeadtoRightEye
    // );
    // const Q_Head = new THREE.Quaternion()
    //   .copy(Q_HeadtoLeftEye)
    //   .slerp(Q_HeadtoRightEye, 0.5);
    // boneHead.quaternion.copy(Q_Head);

    // Left shoulder-elbow-wrist
    R_chain_leftupper = new THREE.Matrix4().identity();
    R_chain_leftupper.multiply(R_Hips);
    const jointLeftShoulder_inside = newJoints3D["shoulder_left"];
    const jointLeftShoulder = pos_3d_landmarks["left_shoulder"];
    const jointLeftElbow = pos_3d_landmarks["left_elbow"];
    const jointLeftWrist = pos_3d_landmarks["left_wrist"];

    const boneLeftShoulder = skeleton.getBoneByName("mixamorig2LeftShoulder");
    const boneLeftArm = skeleton.getBoneByName("mixamorig2LeftArm");
    const boneLeftForeArm = skeleton.getBoneByName("mixamorig2LeftForeArm");
    const boneLeftHand = skeleton.getBoneByName("mixamorig2LeftHand");

    SetRbyCalculatingJoints(
      jointLeftShoulder_inside,
      jointLeftShoulder,
      boneLeftShoulder,
      boneLeftArm,
      R_chain_leftupper
    );
    SetRbyCalculatingJoints(
      jointLeftShoulder,
      jointLeftElbow,
      boneLeftArm,
      boneLeftForeArm,
      R_chain_leftupper
    );
    SetRbyCalculatingJoints(
      jointLeftElbow,
      jointLeftWrist,
      boneLeftForeArm,
      boneLeftHand,
      R_chain_leftupper
    );

    // Right shoulder-elbow-wrist
    R_chain_rightupper = new THREE.Matrix4().identity();
    R_chain_rightupper.multiply(R_Hips);
    const jointRightShoulder_inside = newJoints3D["shoulder_left"];
    const jointRightShoulder = pos_3d_landmarks["right_shoulder"];
    const jointRightElbow = pos_3d_landmarks["right_elbow"];
    const jointRightWrist = pos_3d_landmarks["right_wrist"];

    const boneRightShoulder = skeleton.getBoneByName("mixamorig2RightShoulder");
    const boneRightArm = skeleton.getBoneByName("mixamorig2RightArm");
    const boneRightForeArm = skeleton.getBoneByName("mixamorig2RightForeArm");
    const boneRightHand = skeleton.getBoneByName("mixamorig2RightHand");

    SetRbyCalculatingJoints(
      jointRightShoulder_inside,
      jointRightShoulder,
      boneRightShoulder,
      boneRightArm,
      R_chain_rightupper
    );
    SetRbyCalculatingJoints(
      jointRightShoulder,
      jointRightElbow,
      boneRightArm,
      boneRightForeArm,
      R_chain_rightupper
    );
    SetRbyCalculatingJoints(
      jointRightElbow,
      jointRightWrist,
      boneRightForeArm,
      boneRightHand,
      R_chain_rightupper
    );

    // left upleg-leg-foot
    let R_chain_leftlower = new THREE.Matrix4().identity();
    R_chain_leftlower.multiply(R_Hips);
    const jointLeftKnee = pos_3d_landmarks["left_knee"];
    const jointLeftAnkle = pos_3d_landmarks["left_ankle"];
    const jointLeftToeBase = newJoints3D["left_toebase"];
    const jointLeftFoot = pos_3d_landmarks["left_foot_index"];

    const boneLeftLeg = skeleton.getBoneByName("mixamorig2LeftLeg");
    const boneLeftFoot = skeleton.getBoneByName("mixamorig2LeftFoot");
    const boneLeftToeBase = skeleton.getBoneByName("mixamorig2LeftToeBase");
    const boneLeftToe_End = skeleton.getBoneByName("mixamorig2LeftToe_End");
    SetRbyCalculatingJoints(
      jointLeftUpLeg,
      jointLeftKnee,
      boneLeftUpLeg,
      boneLeftLeg,
      R_chain_leftlower
    );
    SetRbyCalculatingJoints(
      jointLeftKnee,
      jointLeftAnkle,
      boneLeftLeg,
      boneLeftFoot,
      R_chain_leftlower
    );
    SetRbyCalculatingJoints(
      jointLeftAnkle,
      jointLeftToeBase,
      boneLeftFoot,
      boneLeftToeBase,
      R_chain_leftlower
    );
    SetRbyCalculatingJoints(
      jointLeftToeBase,
      jointLeftFoot,
      boneLeftToeBase,
      boneLeftToe_End,
      R_chain_leftlower
    );
    // Right upleg-leg-foot
    let R_chain_rightlower = new THREE.Matrix4().identity();
    R_chain_rightlower.multiply(R_Hips);

    const jointRightKnee = pos_3d_landmarks["right_knee"];
    const jointRightAnkle = pos_3d_landmarks["right_ankle"];
    const jointRightToeBase = newJoints3D["right_toebase"];
    const jointRightFoot = pos_3d_landmarks["right_foot_index"];

    const boneRightLeg = skeleton.getBoneByName("mixamorig2RightLeg");
    const boneRightFoot = skeleton.getBoneByName("mixamorig2RightFoot");
    const boneRightToeBase = skeleton.getBoneByName("mixamorig2RightToeBase");
    const boneRightToe_End = skeleton.getBoneByName("mixamorig2RightToe_End");

    SetRbyCalculatingJoints(
      jointRightUpLeg,
      jointRightKnee,
      boneRightUpLeg,
      boneRightLeg,
      R_chain_rightlower
    );
    SetRbyCalculatingJoints(
      jointRightKnee,
      jointRightAnkle,
      boneRightLeg,
      boneRightFoot,
      R_chain_rightlower
    );
    SetRbyCalculatingJoints(
      jointRightAnkle,
      jointRightToeBase,
      boneRightFoot,
      boneRightToeBase,
      R_chain_rightlower
    );
    SetRbyCalculatingJoints(
      jointRightToeBase,
      jointRightFoot,
      boneRightToeBase,
      boneRightToe_End,
      R_chain_rightlower
    );
  }
}
