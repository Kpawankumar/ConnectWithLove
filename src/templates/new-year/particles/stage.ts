import * as THREE from "three";
import { bouquet } from "./bouquet";
import { heart } from "./heart";

export type Feature = "roses" | "heart";

export function createStage(
  canvas: HTMLCanvasElement,
  feature: Feature,
  onFailure: () => void,
) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL unavailable");
  const compact = window.innerWidth < 650 || navigator.hardwareConcurrency <= 4;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: false,
    antialias: false,
  });
  renderer.debug.onShaderError = onFailure;
  renderer.setClearColor(0x000000);
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 100);
  const scene = new THREE.Scene();
  const update = (feature === "roses" ? bouquet : heart)(
    scene,
    camera,
    compact,
  );
  const limit = compact ? 1250 : 1850;
  let width = 1,
    height = 1,
    time = 0;
  function render(seconds: number) {
    time = seconds;
    update(seconds, width, height);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(
      Math.max(devicePixelRatio, Math.min(w, h) < 530 ? 1.65 : 1),
      limit / Math.max(w, h),
    );
    width = Math.round(w * dpr);
    height = Math.round(h * dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render(time);
  }
  canvas.addEventListener("webglcontextlost", onFailure);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    render,
    dispose() {
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onFailure);
      scene.userData.dispose?.();
      scene.traverse((item) => {
        if (
          item instanceof THREE.Points ||
          item instanceof THREE.Mesh ||
          item instanceof THREE.LineSegments
        ) {
          item.geometry.dispose();
          item.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
