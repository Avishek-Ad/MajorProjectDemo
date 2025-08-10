// /src/main.js
import { startTracking } from "./videoProcessor.js";
import { updateLandmarks, scene } from "./threeScene.js";
import { loadModelAndGetBones } from "./loadModel.js";

let currentModel = null;
let skeleton = null;
let skeletonHelper = null;
let selectedModel = null;

// Start MediaPipe or any hand tracking
startTracking((results) => {
  updateLandmarks(results, skeleton, selectedModel); // optional: pass skeleton if needed
});

// Call this to set up the click listeners on model buttons
setupModelSelection();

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
