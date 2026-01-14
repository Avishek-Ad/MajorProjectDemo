// /src/main.js
import { video } from "./ui_script.js";
import { startTracking } from "./videoProcessor.js";
import {
  updateLandmarks,
  scene,
  groundHelper,
  axesHelper,
} from "./threeScene.js";
import { loadModelAndGetBones } from "./loadModel.js";
import { loadEnvironment } from "./loadEnvironment.js";
import { MotionRecorder } from "./motion_recording.js";

// Select controls checkboxes
const toggleModelWireframe = document.getElementById("toggleModelWireframe");
const toggleGroundWireframe = document.getElementById("toggleGroundWireframe");
const toggle3dGuidelines = document.getElementById("toggle3dGuidelines");

let currentModel = null;
let skeleton = null;
let skeletonHelper = null;
let selectedModel = null;

let currentEnvironment = null;
let selectedEnvironment = null;

const recorder = new MotionRecorder();
let isRecording = false;

let recordInterval = null;
let secondsElapsed = 0;
const recordTimerDisplay = document.getElementById("recordTimer");
const recordStatusText = document.getElementById("recordStatus");
const recordBtn = document.getElementById("recordBtn");

function formatTime(sec) {
  const mins = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${mins}:${s}`;
}

recordBtn.addEventListener("click", () => {
  if (!isRecording) {
    // START RECORDING
    isRecording = true;
    secondsElapsed = 0;
    recorder.start();
    
    // UI Updates
    recordBtn.classList.add("recording");
    recordStatusText.textContent = "Stop & Save";
    recordTimerDisplay.style.display = "inline";
    recordTimerDisplay.textContent = "00:00";

    // Start Timer Interval
    recordInterval = setInterval(() => {
      secondsElapsed++;
      recordTimerDisplay.textContent = formatTime(secondsElapsed);
    }, 1000);

  } else {
    // STOP RECORDING
    isRecording = false;
    clearInterval(recordInterval);
    
    // UI Reset
    recordBtn.classList.remove("recording");
    recordStatusText.textContent = "Record Motion";
    recordTimerDisplay.style.display = "none";

    const data = recorder.stop();
    recorder.exportBVH(data, skeleton);
  }
});

// Start MediaPipe or any hand tracking
await video.play();
startTracking((results) => {
  updateLandmarks(results, skeleton, selectedModel);

  if (isRecording && skeleton) {
    recorder.recordFrame(skeleton);
  }
});

// Call this to set up the click listeners on model buttons
setupModelSelection();
setupEnvironmentSelection();

toggleModelWireframe.addEventListener("change", (e) => {
  setModelWireframe(e.target.checked);
  console.log("Model wireframe:", e.target.checked);
});

toggleGroundWireframe.addEventListener("change", (e) => {
  setGroundWireframe(e.target.checked);
});

toggle3dGuidelines.addEventListener("change", (e) => {
  set3dGuidelinesVisible(e.target.checked);
});

function setupModelSelection() {
  const modelOptions = document.querySelectorAll(".model-option");

  modelOptions.forEach((el) => {
    el.addEventListener("click", async () => {
      // UI highlight

      modelOptions.forEach((item) => item.classList.remove("active"));
      el.classList.add("active");

      skeleton = null;
      // Get model name from data attribute
      selectedModel = el.dataset.model;
      const modelUrl = `/models/${selectedModel}.glb`;

      // Remove the old model from the scene
      if (currentModel) {
        scene.remove(skeletonHelper);
        scene.remove(currentModel);
      }

      try {
        const {
          model,
          skeleton: skel,
          skeletonHelper: skelHelper,
        } = await loadModelAndGetBones(
          scene,
          modelUrl,
          true, // show skeleton helper
          true // log bone names
        );

        currentModel = model;
        skeleton = skel;
        skeletonHelper = skelHelper;
      } catch (err) {
        console.error("Failed to load model:", err);
      }
    });
  });
}

function setupEnvironmentSelection() {
  const modelOptions = document.querySelectorAll(".environment-option");

  modelOptions.forEach((el) => {
    el.addEventListener("click", async () => {
      // UI highlight

      modelOptions.forEach((item) => item.classList.remove("active"));
      el.classList.add("active");

      selectedEnvironment = el.dataset.env;
      const environmentUrl = `/environments/${selectedEnvironment}.glb`;

      // Remove the old model from the scene
      if (currentEnvironment) {
        console.log("Removing old environment");
        scene.remove(currentEnvironment);
      }

      try {
        const environment = await loadEnvironment(scene, environmentUrl);
        currentEnvironment = environment;
      } catch (err) {
        console.error("Failed to load model:", err);
      }
    });
  });
}

// Function to toggle wireframe on the model's materials
function setModelWireframe(enabled) {
  if (!currentModel) return;
  if (enabled === true) {
    scene.add(skeletonHelper);
  } else {
    scene.remove(skeletonHelper);
  }
}

function setGroundWireframe(enabled) {
  if (!groundHelper) return;
  groundHelper.visible = enabled;
}

function set3dGuidelinesVisible(visible) {
  if (!axesHelper) return;
  axesHelper.visible = visible;
}
