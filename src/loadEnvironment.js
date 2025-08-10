// src/loadEnvironment.js
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export async function loadEnvironment(scene, envUrl) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      envUrl,
      (gltf) => {
        const environment = gltf.scene;

        // Optionally adjust environment scale or position here
        // environment.scale.set(1, 1, 1);
        // environment.position.set(0, 0, 0);

        scene.add(environment);

        resolve(environment);
      },
      undefined,
      (error) => reject(error)
    );
  });
}
