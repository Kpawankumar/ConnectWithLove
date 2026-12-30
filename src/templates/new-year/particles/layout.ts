// Adapted for ConnectWithLove from Arpita Tech AI's particle-rose-bouquet.
// ISC license and source: public/new-year-notices.txt
// Composition of the bouquet: 36 roses in staggered sprays, foliage between and around them,
// stems converging into a hand-tied bundle. All numbers are world units (y up, camera on +z).
import * as THREE from "three";

export const DURATION = 30;
export const DOME_C = new THREE.Vector3(0, 1.5, -2.6); // centre of the bouquet's dome
export const DOME_R = 3.55;
export const BUNDLE = new THREE.Vector3(0.05, -2.7, -1.3); // where the stems gather
export const STEM_END_Y = -7.2;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const D = Math.PI / 180;
const dir = (polar: number, az: number) =>
  new THREE.Vector3(
    Math.sin(polar * D) * Math.cos(az * D),
    Math.sin(polar * D) * Math.sin(az * D),
    Math.cos(polar * D),
  );

/**
 * Each rose: direction on the dome (polar from the viewer, azimuth: 90 = up), size, timing.
 * appear: particles start gathering; bloom/dur: opening; final: how open it ends (1 = full bloom).
 */
const R = rng(2026);
const j = (a: number) => (R() - 0.5) * 2 * a;
// rings on the dome: [polar angle from the viewer, count, size]; 31 roses that bloom + 5 buds = 36
const RINGS = [
  [0, 1, 0.66],
  [23, 6, 0.62],
  [45, 11, 0.6],
  [66, 13, 0.57],
];
type Bud = {
  p: number;
  a: number;
  size: number;
  appear: number;
  bloom: number;
  dur: number;
  final: number;
};
const spec: Bud[] = [];
{
  let n = 0;
  const TOTAL = 31;
  RINGS.forEach(([p, count, size], ri) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 360 + ri * 17 + 90;
      // story order: centre first, then outward; within a ring alternate sides
      const order = n / (TOTAL - 1);
      const appear = n === 0 ? 0.4 : 1.4 + order * 14.2 + j(0.4);
      const bloom = 17 + ri * 1.25 + R() * 1.6;
      const half = (ri === 2 && i % 4 === 1) || (ri === 3 && i % 5 === 2);
      spec.push({
        p,
        a,
        size,
        appear,
        bloom,
        dur: 5.6 - ri * 0.4 + j(0.5),
        final: half ? 0.6 : 1,
      });
      n++;
    }
  });
  // buds tucked into the gaps between rings
  [
    [34, 60],
    [34, 240],
    [56, 150],
    [56, 330],
    [76, 90],
  ].forEach(([p, a], i) =>
    spec.push({
      p,
      a,
      size: 0.38,
      appear: [3.2, 4.6, 11.5, 13.0, 14.6][i],
      bloom: 21 + i * 0.5,
      dur: 3,
      final: [0.18, 0.3, 0.24, 0.4, 0.2][i],
    }),
  );
}

export const ROSES = spec.map((s, id) => {
  const d = dir(s.p + j(3), s.a + j(4)).normalize();
  // Keep the central faces closely spaced. Let the outside sprays lean and
  // rise independently, like stems cut to different lengths in a hand tie.
  const outer = s.p > 60;
  const reach = outer ? 1 + j(0.1) : 0.96 + j(0.06);
  // Neighbouring blooms share a shallow, uneven crown. Taper the
  // variation near the top so the tallest stems still touch the bouquet.
  const lift = outer
    ? 0.18 + 0.32 * Math.sin(s.a * D * 3.5) + 0.19 * Math.cos(s.a * D * 5)
    : j(0.24);
  const head = DOME_C.clone().add(
    new THREE.Vector3(
      d.x * 3.67 * reach + j(0.11),
      d.y * (d.y > 0 ? 3.15 : 2.56) + lift + d.x * 0.22 + j(0.12),
      d.z * 3.2 + j(0.42),
    ),
  );
  if (head.y > 3.65) head.y = 3.65 + 0.69 * (head.y - 3.65);
  if (id === 35) head.set(-0.84, 4.37, -1.45);
  const axis = new THREE.Vector3(
    0.75 * d.x + j(0.24),
    0.53 * d.y + j(0.13) + 0.17,
    0.49 + 0.63 * d.z + j(0.17),
  ).normalize();
  return {
    id,
    ...s,
    final:
      outer && d.y > 0.45 && s.size > 0.45 ? Math.max(0.85, s.final) : s.final,
    size: s.size * (0.95 + j(0.14)),
    head,
    axis,
    spin: R() * Math.PI * 2,
    tone: 0.86 + R() * 0.26,
  };
});

/** Leaves: peeking out between roses on the dome, plus a larger collar around the bundle. */
type Leaf = {
  id: number;
  base: THREE.Vector3;
  dirv: THREE.Vector3;
  normal: THREE.Vector3;
  size: number;
  appear: number;
  seed: number;
  rose: number;
};
export const LEAVES: Leaf[] = [];
{
  const L = rng(77);
  const gaps = [
    ...Array.from({ length: 6 }, (_, i) => [12, i * 60 + 30]),
    ...Array.from({ length: 10 }, (_, i) => [34, i * 36 + 8]),
    ...Array.from({ length: 12 }, (_, i) => [56, i * 30 + 20]),
    ...Array.from({ length: 12 }, (_, i) => [77, i * 30 + 5]),
  ];
  gaps.forEach(([p, a], i) => {
    const d = dir(p + (L() - 0.5) * 6, a + (L() - 0.5) * 10).normalize();
    const base = DOME_C.clone().addScaledVector(
      d,
      DOME_R * (p > 70 ? 1.04 : 0.84),
    );
    base.y =
      DOME_C.y +
      d.y * (d.y > 0 ? 2.78 : 2.52) +
      d.x * 0.19 +
      (L() - 0.5) * 0.83;
    // the leaf lies roughly along the dome surface, pointing away from the centre of the picture
    const out = new THREE.Vector3(d.x, d.y, 0).normalize();
    if (!isFinite(out.x)) out.set(Math.cos(a * D), Math.sin(a * D), 0);
    const tip = out
      .clone()
      .multiplyScalar(0.8)
      .addScaledVector(d, 0.55)
      .normalize();
    LEAVES.push({
      id: i,
      base,
      dirv: tip,
      normal: d,
      size:
        p > 70 ? 1.28 + L() * 0.3 : p < 20 ? 0.4 + L() * 0.1 : 0.5 + L() * 0.18,
      appear: 5.5 + L() * 9 + (p > 60 ? 2 : 0),
      seed: L(),
      rose: nearestRose(base),
    });
  });
  // collar of larger leaves around the bundle, under the dome
  for (let i = 0; i < 7; i++) {
    const a = (205 + i * 21) * D;
    const base = new THREE.Vector3(
      BUNDLE.x + Math.cos(a) * 0.65,
      BUNDLE.y + 0.8 + Math.sin(a) * 0.2,
      BUNDLE.z - 0.2 + L() * 0.3,
    );
    const dv = new THREE.Vector3(
      Math.cos(a) * 0.85,
      Math.sin(a) * 0.5 - 0.15,
      0.25,
    ).normalize();
    LEAVES.push({
      id: LEAVES.length,
      base,
      dirv: dv,
      normal: new THREE.Vector3(0, 0.35, 1).normalize(),
      size: 1.33 + L() * 0.5,
      appear: 7 + L() * 6,
      seed: L(),
      rose: -1,
    });
  }
}
function nearestRose(p: THREE.Vector3) {
  let best = 0,
    bd = 1e9;
  ROSES.forEach((r) => {
    const d = r.head.distanceTo(p);
    if (d < bd) {
      bd = d;
      best = r.id;
    }
  });
  return best;
}

/** Stem guide for a rose: from under its head, back into the bouquet, through the bundle, down. */
export function stemCurve(r: (typeof ROSES)[number]) {
  const p0 = r.head.clone().addScaledVector(r.axis, -0.12 * r.size);
  const p1 = p0.clone().addScaledVector(r.axis, -1.6);
  const p2 = BUNDLE.clone().add(
    new THREE.Vector3((r.head.x - BUNDLE.x) * 0.18, 1.2, 0),
  );
  const p3 = BUNDLE.clone().add(
    new THREE.Vector3(
      (r.head.x - BUNDLE.x) * 0.04,
      0,
      (r.head.z - BUNDLE.z) * 0.04,
    ),
  );
  const end = new THREE.Vector3(
    -(r.head.x - BUNDLE.x) * 0.21,
    STEM_END_Y,
    BUNDLE.z + (r.id % 3) * 0.1,
  );
  const a = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  const b = new THREE.CubicBezierCurve3(
    p3,
    p3.clone().add(p3.clone().sub(p2).multiplyScalar(0.5)),
    end.clone().add(new THREE.Vector3(0, 1.6, 0)),
    end,
  );
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(a);
  path.add(b);
  return path;
}
