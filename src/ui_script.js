// /src/utils_script.js
const video = document.getElementById("video");
const cameraSelect = document.getElementById("cameraSelect");

// async function getCameras() {
//   const devices = await navigator.mediaDevices.enumerateDevices();
//   const videoDevices = devices.filter((device) => device.kind === "videoinput");
//   cameraSelect.innerHTML = videoDevices
//     .map(
//       (device, i) =>
//         `<option value="${device.deviceId}">${
//           device.label || "Camera " + (i + 1)
//         }</option>`
//     )
//     .join("");
// }

// async function startCamera(deviceId) {
//   const stream = await navigator.mediaDevices.getUserMedia({
//     video: { deviceId: deviceId ? { exact: deviceId } : undefined },
//   });
//   video.srcObject = stream;
//   // await video.play();
// }

// cameraSelect.addEventListener("change", () => {
//   const selectedId = cameraSelect.value;
//   startCamera(selectedId);
// });

// getCameras().then(() => {
//   if (cameraSelect.options.length > 0) {
//     startCamera(cameraSelect.value);
//   }
// });

// Collapse/Expand Logic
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

function selectModel(button, name) {
  document
    .querySelectorAll(".model-option")
    .forEach((el) => el.classList.remove("active"));
  button.classList.add("active");
  alert(`Model "${name}" selected`);
}

function selectAnimation(button, name) {
  document
    .querySelectorAll(".animation-option")
    .forEach((el) => el.classList.remove("active"));
  button.classList.add("active");
  alert(`Animation "${name}" selected`);
}

export {
  video,
  cameraSelect,
  // getCameras,
  // startCamera,
  toggleBtnLeft,
  sidebar,
  toggleBtnRight,
  rightSidebar,
  selectModel,
  selectAnimation,
};
