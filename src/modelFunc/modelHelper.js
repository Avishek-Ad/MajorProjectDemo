import * as THREE from "three";

export function computeR(A, B) {
  const uA = A.clone().normalize();
  const uB = B.clone().normalize();
  const idot = uA.dot(uB);
  const cross = new THREE.Vector3().crossVectors(uA, uB);
  const cdot = cross.length();
  const u = uA;
  const v = new THREE.Vector3()
    .subVectors(uB, uA.clone().multiplyScalar(idot))
    .normalize();
  const w = cross.clone().normalize();
  const C = new THREE.Matrix4().makeBasis(u, v, w).transpose();
  const R_uvw = new THREE.Matrix4().set(
    idot,
    -cdot,
    0,
    0,
    cdot,
    idot,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1
  );
  return new THREE.Matrix4()
    .multiplyMatrices(C.clone().transpose(), R_uvw)
    .multiply(C);
}

export function update3dpose(camera, dist_from_cam, offset, poseLandmarks) {
  // if the camera is orthogonal, set scale to 1
  const ip_lt = new THREE.Vector3(-1, 1, -1).unproject(camera);
  const ip_rb = new THREE.Vector3(1, -1, -1).unproject(camera);
  const ip_diff = new THREE.Vector3().subVectors(ip_rb, ip_lt);
  const x_scale = Math.abs(ip_diff.x);

  function ProjScale(p_ms, cam_pos, src_d, dst_d) {
    let vec_cam2p = new THREE.Vector3().subVectors(p_ms, cam_pos);
    return new THREE.Vector3().addVectors(
      cam_pos,
      vec_cam2p.multiplyScalar(dst_d / src_d)
    );
  }

  let pose3dDict = {};
  for (const [key, value] of Object.entries(poseLandmarks)) {
    let p_3d = new THREE.Vector3(
      (value.x - 0.5) * 2.0,
      -(value.y - 0.5) * 2.0,
      0
    ).unproject(camera);
    p_3d.z = -value.z * x_scale - camera.near + camera.position.z;
    p_3d = ProjScale(p_3d, camera.position, camera.near, dist_from_cam);
    pose3dDict[key] = p_3d.add(offset);
  }

  return pose3dDict;
}

export function SetRbyCalculatingJoints(
  joint_mp,
  joint_mp_child,
  joint_model,
  joint_model_child,
  R_chain
) {
  const v = new THREE.Vector3()
    .subVectors(joint_mp_child, joint_mp)
    .normalize();

  const R = computeR(
    joint_model_child.position.clone().normalize(),
    v.applyMatrix4(R_chain.clone().transpose())
  );
  joint_model.quaternion.setFromRotationMatrix(R);

  R_chain.multiply(R);
}
