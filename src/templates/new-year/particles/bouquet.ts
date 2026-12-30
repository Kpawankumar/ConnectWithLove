import * as THREE from "three";
import { DOME_C } from "./layout";
import { buildRoses, buildFoliage, buildDust } from "./particles";
import {
  roseVertex,
  foliageVertex,
  dotFragment,
  dustVertex,
  dustFragment,
} from "./shaders";

export function bouquet(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  compact: boolean,
) {
  const density = compact ? 0.42 : 0.86;
  const uniforms = {
    uT: { value: 0 },
    uDomeC: { value: DOME_C },
    uWind: { value: 0 },
    uSize: { value: 1 },
    uPxScale: { value: 1 },
    uDust: { value: 0 },
  };
  function cloud(
    attributes: Record<string, Float32Array>,
    vertexShader: string,
    dust = false,
  ) {
    const geometry = new THREE.BufferGeometry();
    const count = attributes.position.length / 3;
    for (const [key, array] of Object.entries(attributes)) {
      geometry.setAttribute(
        key,
        new THREE.BufferAttribute(array, array.length / count),
      );
    }
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: dust ? dustFragment : dotFragment,
      transparent: true,
      depthWrite: !dust,
      blending: dust ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    if (dust) points.renderOrder = 1;
    scene.add(points);
  }
  cloud(buildRoses(density).attributes, roseVertex);
  cloud(buildFoliage(density).attributes, foliageVertex);
  cloud(buildDust(compact ? 700 : 1800), dustVertex, true);
  return (seconds: number, width: number, height: number) => {
    // Follow the buds in a tight arc, then leave room for the stems in portrait.
    const ease = THREE.MathUtils.smoothstep;
    const t = 0.6 + seconds * 2.28;
    uniforms.uT.value = t;
    uniforms.uWind.value = 0.23 + 0.48 * ease(t, 17, 28);
    uniforms.uDust.value = ease(t, 0, 5);
    const pull = ease(t, 0, 17);
    const az = -0.09 - 0.24 * pull + 0.53 * ease(t, 15, 30);
    const tilt = 0.08 + 0.14 * Math.sin(pull * Math.PI);
    const target = 1.42 - pull * (1.17 + Math.max(0, 1 - camera.aspect) * 0.9);
    const view = Math.max(16.7, 9.95 / camera.aspect) * (0.22 + 0.78 * pull);
    const dist = view / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(
      dist * Math.sin(az),
      target + dist * tilt,
      dist * Math.cos(az) - 1.25,
    );
    camera.lookAt(0, target, -1.25);
    uniforms.uSize.value =
      ((compact ? 0.075 : 0.051) * height) /
      (2 * Math.tan((camera.fov * Math.PI) / 360));
    uniforms.uPxScale.value = Math.max(1, 450 / Math.min(width, height));
  };
}
