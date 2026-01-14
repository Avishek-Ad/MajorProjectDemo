import drawingPkg from "@mediapipe/drawing_utils";
import posePkg from "@mediapipe/pose";
import { video } from "./ui_script.js";

const { Pose, POSE_CONNECTIONS } = posePkg;
const { drawConnectors, drawLandmarks } = drawingPkg;
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const offscreen = document.createElement("canvas");
const offCtx = offscreen.getContext("2d");

let onResultsCallback = null;
let isProcessing = false;

const pose = new Pose({
  locateFile: (file) => {
    console.log("Loading MediaPipe file:", file);
    return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
  },
});

pose.setOptions({
  modelComplexity: 1,
  smoothLandmarks: true,
  enableSegmentation: false,
  smoothSegmentation: false,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5,
});

pose.onResults((results) => {
  const videoWrapper = document.getElementById("videoWrapper");

  // Match canvas size to video aspect ratio
  if (video.videoWidth && video.videoHeight) {
    const videoRatio = video.videoWidth / video.videoHeight;
    const wrapperRatio = videoWrapper.clientWidth / videoWrapper.clientHeight;
    if (wrapperRatio > videoRatio) {
      canvas.height = videoWrapper.clientHeight;
      canvas.width = canvas.height * videoRatio;
    } else {
      canvas.width = videoWrapper.clientWidth;
      canvas.height = canvas.width / videoRatio;
    }
  } else {
    console.warn("Invalid video dimensions, cannot set canvas size");
  }

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw pose landmarks
  if (results.poseLandmarks) {
    drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
      color: "#00FF00",
      lineWidth: 0.5,
    });
    drawLandmarks(ctx, results.poseLandmarks, {
      color: "#00FF00",
      radius: 0.5,
    });
  } else {
    // console.warn("No pose landmarks detected in this frame");
    
  }

  // Send results externally
  if (onResultsCallback) {
    onResultsCallback(results);
  }

  ctx.restore();
});

async function initializePose() {
  console.log("Attempting to initialize Pose model...");
  try {
    await pose.initialize();
    console.log("Pose model initialized successfully");
    return true;
  } catch (error) {
    console.error("Failed to initialize Pose model:", error);
    return false;
  }
}

function startTracking(callback) {
  console.log("Starting video tracking...");
  onResultsCallback = callback;
  isProcessing = true;

  // Check video element
  if (!video) {
    console.error("Video element is not defined. Check ui_script.js export.");
    isProcessing = false;
    return;
  }

  if (!video.src && !video.srcObject) {
    console.error(
      "Video element has no source or stream. Please set a valid video source."
    );
    isProcessing = false;
    return;
  }

  // Initialize Pose model
  initializePose().then((success) => {
    if (!success) {
      console.error("Cannot start tracking: Pose initialization failed");
      isProcessing = false;
      return;
    }

    // Force video load if src is set
    if (video.src) {
      video.load();
    }

    video.addEventListener(
      "loadeddata",
      () => {
        console.log(
          "Video loaded: readyState=",
          video.readyState,
          "dimensions=",
          video.videoWidth,
          "x",
          video.videoHeight
        );
        const waitUntilReady = () => {
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            console.log("Video dimensions valid, attempting to play...");
            video
              .play()
              .then(() => {
                console.log("Video playing successfully");
                requestAnimationFrame(processVideoFrame);
              })
              .catch((error) => {
                console.error("Failed to play video:", error);
                isProcessing = false;
              });
          } else {
            console.log("Waiting for valid video dimensions...");
            requestAnimationFrame(waitUntilReady);
          }
        };
        waitUntilReady();
      },
      { once: true }
    );

    video.addEventListener("error", () => {
      console.error("Video failed to load:", video.error);
      isProcessing = false;
    });
  });

  // Handle window resize
  window.addEventListener("resize", () => {
    const videoWrapper = document.getElementById("videoWrapper");
    if (video.videoWidth && video.videoHeight) {
      const videoRatio = video.videoWidth / video.videoHeight;
      const wrapperRatio = videoWrapper.clientWidth / videoWrapper.clientHeight;
      if (wrapperRatio > videoRatio) {
        canvas.height = videoWrapper.clientHeight;
        canvas.width = canvas.height * videoRatio;
      } else {
        canvas.width = videoWrapper.clientWidth;
        canvas.height = canvas.width / videoRatio;
      }
    }
  });
}

function stopTracking() {
  isProcessing = false;
  video.pause();
  onResultsCallback = null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  console.log("Video tracking stopped");
}

async function processVideoFrame(timestamp) {
  if (!isProcessing || video.paused || video.ended) {
    console.log("Processing stopped or video paused/ended");
    return;
  }

  try {
    if (video.videoWidth <= 0 || video.videoHeight <= 0) {
      console.warn("Invalid video dimensions, skipping frame");
      requestAnimationFrame(processVideoFrame);
      return;
    }

    offscreen.width = video.videoWidth;
    offscreen.height = video.videoHeight;
    offCtx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
    // console.log("Sending frame to Pose...");
    await pose.send({ image: offscreen });
  } catch (error) {
    console.error("Error processing video frame:", error);
    isProcessing = false;
  }

  requestAnimationFrame(processVideoFrame);
}

export { startTracking, stopTracking };
