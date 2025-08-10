// =====================
// Element References
// =====================
const video = document.getElementById("video");

// Mode & source selectors
const modeSelect = document.getElementById("modeSelect");
const sourceSelect = document.getElementById("sourceSelect");
const uploadVideoInput = document.getElementById("uploadVideo");

let currentStream = null;

// =====================
// Camera Functions
// =====================
async function loadCameraOptions() {
  try {
    // Request permission so labels are available
    await navigator.mediaDevices.getUserMedia({ video: true });

    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter((d) => d.kind === "videoinput");

    if (videoDevices.length === 0) {
      sourceSelect.innerHTML = `<option disabled>No cameras found</option>`;
      return;
    }

    sourceSelect.innerHTML = videoDevices
      .map(
        (device, i) =>
          `<option value="${device.deviceId}">${
            device.label || `Camera ${i + 1}`
          }</option>`
      )
      .join("");

    // Auto-start first camera
    startCamera(videoDevices[0].deviceId);
  } catch (err) {
    console.error("Error loading camera devices:", err);
    sourceSelect.innerHTML = `<option disabled>No cameras found</option>`;
  }
}

async function startCamera(deviceId) {
  stopCurrentStream();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: deviceId } },
      audio: false,
    });
    currentStream = stream;
    video.srcObject = stream;
    video.loop = false;
    await video.play();
  } catch (err) {
    console.error("Error starting camera:", err);
  }
}

function stopCurrentStream() {
  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
    currentStream = null;
  }
}

// =====================
// Video Functions
// =====================
function loadVideoOptions() {
  sourceSelect.innerHTML = `
    <option value="video1.mp4">Video 1</option>
    <option value="video2.mp4">Video 2</option>
    <option value="upload">Upload Video...</option>
  `;
  // Auto-play first prebuilt video
  playPrebuiltVideo("video1.mp4");
}

function playPrebuiltVideo(path) {
  stopCurrentStream();
  video.srcObject = null;
  video.src = path;
  video.loop = true;
  video.play();
}

function playVideoFile(file) {
  stopCurrentStream();
  const url = URL.createObjectURL(file);
  video.srcObject = null;
  video.src = url;
  video.loop = true;
  video.play();
}

// =====================
// Event Listeners
// =====================
modeSelect.addEventListener("change", () => {
  if (modeSelect.value === "camera") {
    loadCameraOptions();
  } else {
    loadVideoOptions();
  }
});

sourceSelect.addEventListener("change", () => {
  if (modeSelect.value === "camera") {
    startCamera(sourceSelect.value);
  } else {
    if (sourceSelect.value === "upload") {
      uploadVideoInput.click();
    } else {
      playPrebuiltVideo(sourceSelect.value);
    }
  }
});

uploadVideoInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    playVideoFile(file);
  }
});

// =====================
// Sidebar Toggle Logic
// =====================
const toggleBtnLeft = document.getElementById("toggleSidebar");
const sidebar = document.getElementById("sidebar");
toggleBtnLeft.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
  toggleBtnLeft.classList.toggle("collapsed");
  toggleBtnLeft.textContent = sidebar.classList.contains("collapsed")
    ? "⏵"
    : "⏴";
});

const toggleBtnRight = document.getElementById("toggleRightSidebar");
const rightSidebar = document.getElementById("rightSidebar");
toggleBtnRight.addEventListener("click", () => {
  rightSidebar.classList.toggle("collapsed");
  toggleBtnRight.classList.toggle("collapsed");
  toggleBtnRight.textContent = rightSidebar.classList.contains("collapsed")
    ? "⏵"
    : "⏴";
});

// =====================
// Model & Animation Selection
// =====================
function selectModel(button, name) {
  document
    .querySelectorAll(".model-option")
    .forEach((el) => el.classList.remove("active"));
  button.classList.add("active");
  console.log(`Model selected: ${name}`);
}

function selectAnimation(button, name) {
  document
    .querySelectorAll(".animation-option")
    .forEach((el) => el.classList.remove("active"));
  button.classList.add("active");
  console.log(`Animation selected: ${name}`);
}

// =====================
// Initialization
// =====================
if (modeSelect.value === "camera") {
  loadCameraOptions();
} else {
  loadVideoOptions();
}

// =====================
// Exports
// =====================
export {
  video,
  modeSelect,
  sourceSelect,
  uploadVideoInput,
  toggleBtnLeft,
  sidebar,
  toggleBtnRight,
  rightSidebar,
  selectModel,
  selectAnimation,
};
