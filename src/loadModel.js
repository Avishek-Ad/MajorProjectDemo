// src/loadModel.js
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export async function loadModelAndGetBones(
  scene,
  modelUrl,
  showModelHelper = false,
  logBoneNames = false
) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      modelUrl,
      (gltf) => {
        const model = gltf.scene;
        scene.add(model);

        // Collect bones
        const bones = [];
        model.traverse((object) => {
          if (object.isBone) bones.push(object);
        });

        if (bones.length === 0) {
          reject(new Error("No bones found in model"));
          return;
        }

        const skeleton = new THREE.Skeleton(bones);
        let skeletonHelper = null;

        if (showModelHelper) {
          let skinnedMesh = null;
          model.traverse((obj) => {
            if (obj.isSkinnedMesh && obj.skeleton) {
              skinnedMesh = obj;
            }
          });

          if (skinnedMesh) {
            skeletonHelper = new THREE.SkeletonHelper(
              skinnedMesh.skeleton.bones[0]
            );
            scene.add(skeletonHelper);
          } else {
            console.warn("No Skinned Mesh found for SkeletonHelper");
          }
        }

        if (logBoneNames) {
          console.log(
            "Model bones:",
            bones.map((b) => b.name)
          );
        }

        resolve({ model, skeleton, bones, skeletonHelper });
      },
      undefined,
      (error) => reject(error)
    );
  });
}
