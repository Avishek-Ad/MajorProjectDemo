// /src/threeScene.js
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { updateLandmarksGeneric } from "./modelFunc/genericModel.js";
import { updateLandmarks_boy } from "./modelFunc/boyModel.js";
import { updateLandmarks_pinkRobot } from "./modelFunc/pinkRobotModel.js";
import { updateLandmarks_BlueRobot } from "./modelFunc/blueRobotModel.js";
import { updateLandmarks_alien } from "./modelFunc/alienModel.js";
import { updateLandmarks_girl } from "./modelFunc/girlModel.js";

import { updatelandmarks_dummy } from "./modelFunc/dummy.js"

const canvas = document.getElementById("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(5, 5, 5);
camera.lookAt(scene.position);
const camera_world = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  1,
  1000
);
camera_world.position.set(0, 1, 3);
camera_world.up.set(0, 1, 0);
camera_world.lookAt(0, 1, 0);

const controls = new OrbitControls(camera, renderer.domElement);
export const groundHelper = new THREE.GridHelper(10, 10);
export const axesHelper = new THREE.AxesHelper(3);
scene.add(groundHelper);
scene.add(axesHelper);

const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5, 10, 7.5);
scene.add(light);

function updateLandmarks(landmarks, skeleton, modelName) {
  if (modelName == "boy") {
    updateLandmarks_boy(landmarks, skeleton, camera_world);
  } else if (modelName == "girl") {
    updateLandmarks_girl(landmarks, skeleton, camera_world);
  } else if (modelName == "robot_blue") {
    updateLandmarks_BlueRobot(landmarks, skeleton, camera_world);
  } else if (modelName == "robot_pink") {
    updateLandmarks_pinkRobot(landmarks, skeleton, camera_world);
  } else if (modelName == "alien") {
    updateLandmarks_alien(landmarks, skeleton, camera_world);
  } else if (modelName == "dummy") {
    updatelandmarks_dummy(landmarks, skeleton, camera_world, scene);
  } else {
    updateLandmarksGeneric(landmarks, skeleton, camera_world);
  }
  // updateLandmarks_Mixamo(landmarks, skeleton, camera_world);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();

export { updateLandmarks, scene };
