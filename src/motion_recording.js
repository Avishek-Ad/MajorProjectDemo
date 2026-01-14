import * as THREE from "three";

export class MotionRecorder {
  constructor() {
    this.frames = [];
    this.startTime = 0;
  }

  start() {
    this.frames = [];
    this.startTime = Date.now();
  }

  stop() {
    return this.frames;
  }

  recordFrame(skeleton) {
    // We capture the rotation of every bone in the skeleton for this frame
    const frameData = skeleton.bones.map((bone) => {
      // BVH usually expects Euler angles (XYZ)
      const euler = new THREE.Euler().setFromQuaternion(bone.quaternion, "XYZ");
      return {
        name: bone.name,
        rot: [
          (euler.x * 180) / Math.PI,
          (euler.y * 180) / Math.PI,
          (euler.z * 180) / Math.PI,
        ],
        pos: [bone.position.x, bone.position.y, bone.position.z],
      };
    });
    this.frames.push(frameData);
  }

  // Inside recorder.js class MotionRecorder
  buildHierarchy(bone, indent = "") {
    let str = `${indent}${
      bone.parent && bone.parent.isBone ? "JOINT" : "ROOT"
    } ${bone.name}\n`;
    str += `${indent}{\n`;

    // Offset (Three.js position relative to parent)
    str += `${indent}  OFFSET ${bone.position.x.toFixed(
      4
    )} ${bone.position.y.toFixed(4)} ${bone.position.z.toFixed(4)}\n`;

    // Channels (Root usually has Position + Rotation, Joints usually just Rotation)
    if (!bone.parent || !bone.parent.isBone) {
      str += `${indent}  CHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation\n`;
    } else {
      str += `${indent}  CHANNELS 3 Zrotation Xrotation Yrotation\n`;
    }

    // Process Children
    const children = bone.children.filter((c) => c.isBone);
    if (children.length > 0) {
      children.forEach((child) => {
        str += this.buildHierarchy(child, indent + "  ");
      });
    } else {
      // End Site (Tips of fingers/head)
      str += `${indent}  End Site\n`;
      str += `${indent}  {\n`;
      str += `${indent}    OFFSET 0.0000 0.1000 0.0000\n`; // Small offset for the tip
      str += `${indent}  }\n`;
    }

    str += `${indent}}\n`;
    return str;
  }

  exportBVH(frames, skeleton) {
    if (frames.length === 0) return alert("No motion captured!");

    // 1. Build Header
    let bvh = "HIERARCHY\n";
    const rootBone = skeleton.bones[0]; // Assumes first bone is the root/hips
    bvh += this.buildHierarchy(rootBone);

    // 2. Build Motion Section
    bvh += "MOTION\n";
    bvh += `Frames: ${frames.length}\n`;
    bvh += `Frame Time: 0.033333\n`; // 30 FPS

    frames.forEach((frameData) => {
      let line = "";
      // Note: The order here must match the order in the Hierarchy string
      skeleton.bones.forEach((bone) => {
        const data = frameData.find((f) => f.name === bone.name);
        if (data) {
          // Root includes Position
          if (bone === rootBone) {
            line += `${data.pos[0].toFixed(4)} ${data.pos[1].toFixed(
              4
            )} ${data.pos[2].toFixed(4)} `;
          }
          // All bones include Rotation (Blender usually prefers ZXY or XYZ)
          line += `${data.rot[2].toFixed(4)} ${data.rot[0].toFixed(
            4
          )} ${data.rot[1].toFixed(4)} `;
        }
      });
      bvh += line.trim() + "\n";
    });

    // 3. Trigger Download
    const blob = new Blob([bvh], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mocap_${new Date().getTime()}.bvh`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  downloadFile(content, fileName) {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
  }
}
