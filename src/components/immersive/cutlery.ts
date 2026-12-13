import * as THREE from "three";

/**
 * Procedural stainless cutlery: a spoon, a fork and a table knife.
 *
 * Each piece is built from "strips": a curved, rounded slab described by its
 * centre line, half-width and thickness along its length. Pieces stand on
 * their handle end at the origin and run up +Y, about 2.1 units long.
 */

type Profile = (y: number) => number;

type Strip = {
  from: number;
  to: number;
  center: Profile;
  halfWidth: Profile;
  thickness: Profile;
  /** Extra depth subtracted from the surface (a spoon bowl), u in -1..1. */
  dish?: (u: number, y: number) => number;
};

const LENGTH_SEGMENTS = 72;
const WIDTH_SEGMENTS = 14;

/** Classic cutlery curve: handle tip lifts, neck dips, head lifts slightly. */
function bend(y: number) {
  return 0.06 * Math.pow((y - 1.15) / 1.1, 2) - 0.02 * Math.sin(y * 1.4);
}

function buildStrip(strip: Strip): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const rows = LENGTH_SEGMENTS + 1;
  const cols = WIDTH_SEGMENTS + 1;

  const surface = (sign: 1 | -1) => {
    const start = positions.length / 3;
    for (let i = 0; i < rows; i += 1) {
      const y = strip.from + ((strip.to - strip.from) * i) / LENGTH_SEGMENTS;
      const w = Math.max(strip.halfWidth(y), 0.0005);
      const t = strip.thickness(y);
      for (let j = 0; j < cols; j += 1) {
        const u = (j / WIDTH_SEGMENTS) * 2 - 1;
        // Rounded cross-section: thickest in the middle, thin at the edges.
        const crown = Math.sqrt(Math.max(0, 1 - u * u * 0.85));
        const dish = strip.dish ? strip.dish(u, y) : 0;
        const z = bend(y) - dish + sign * (t / 2) * crown;
        positions.push(strip.center(y) + u * w, y, z);
      }
    }
    for (let i = 0; i < LENGTH_SEGMENTS; i += 1) {
      for (let j = 0; j < WIDTH_SEGMENTS; j += 1) {
        const a = start + i * cols + j;
        const b = a + cols;
        if (sign > 0) indices.push(a, a + 1, b, b, a + 1, b + 1);
        else indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return start;
  };

  const top = surface(1);
  const bottom = surface(-1);

  // Side walls along both long edges and caps across both ends.
  for (const j of [0, WIDTH_SEGMENTS]) {
    for (let i = 0; i < LENGTH_SEGMENTS; i += 1) {
      const a = top + i * cols + j;
      const b = top + (i + 1) * cols + j;
      const c = bottom + i * cols + j;
      const d = bottom + (i + 1) * cols + j;
      if (j === 0) indices.push(a, b, c, c, b, d);
      else indices.push(a, c, b, b, c, d);
    }
  }
  for (const i of [0, LENGTH_SEGMENTS]) {
    for (let j = 0; j < WIDTH_SEGMENTS; j += 1) {
      const a = top + i * cols + j;
      const b = top + i * cols + j + 1;
      const c = bottom + i * cols + j;
      const d = bottom + i * cols + j + 1;
      if (i === 0) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, c, b, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const smooth = (a: number, b: number, y: number) => {
  const t = Math.min(1, Math.max(0, (y - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Shared handle: wide rounded end tapering to a slim neck. */
function handleWidth(y: number, neckY: number, neck: number) {
  const end = 0.1 * Math.sqrt(Math.min(1, y / 0.08));
  const body = lerp(0.1, 0.075, smooth(0.15, 0.7, y));
  const toNeck = lerp(body, neck, smooth(0.7, neckY, y));
  return Math.min(end, toNeck);
}

const zero = () => 0;

export function buildSpoon() {
  const bowlCenter = 1.7;
  const bowlHalfLength = 0.42;
  const bowl = (y: number) => {
    const k = (y - bowlCenter) / bowlHalfLength;
    return k * k >= 1 ? 0 : 0.2 * Math.sqrt(1 - k * k);
  };
  return [
    buildStrip({
      from: 0,
      to: bowlCenter + bowlHalfLength - 0.002,
      center: zero,
      halfWidth: (y) => Math.max(y < 1.5 ? handleWidth(y, 1.3, 0.035) : 0, bowl(y)),
      thickness: (y) => (y < 1.3 ? 0.045 : 0.02),
      dish: (u, y) => {
        const k = (y - bowlCenter) / (bowlHalfLength * 0.95);
        if (k * k >= 1) return 0;
        return 0.075 * (1 - u * u) * (1 - k * k);
      }
    })
  ];
}

export function buildFork() {
  const headStart = 1.28;
  const tineStart = 1.6;
  const tineEnd = 2.1;
  const tineCenters = [-0.12, -0.04, 0.04, 0.12];
  const strips: Strip[] = [
    {
      from: 0,
      to: tineStart + 0.02,
      center: zero,
      halfWidth: (y) =>
        y < headStart ? handleWidth(y, headStart, 0.038) : lerp(0.038, 0.16, smooth(headStart, tineStart - 0.04, y)),
      thickness: (y) => (y < headStart ? 0.045 : 0.022)
    }
  ];
  for (const cx of tineCenters) {
    strips.push({
      from: tineStart - 0.01,
      to: tineEnd - Math.abs(cx) * 0.15,
      center: (y) => cx * lerp(1, 1.04, smooth(tineStart, tineEnd, y)),
      halfWidth: (y) => {
        const end = tineEnd - Math.abs(cx) * 0.15;
        const tip = Math.sqrt(Math.max(0, Math.min(1, (end - y) / 0.06)));
        return lerp(0.02, 0.013, smooth(tineStart, end, y)) * tip;
      },
      thickness: () => 0.02
    });
  }
  return strips.map(buildStrip);
}

export function buildKnife() {
  const bladeStart = 0.95;
  const tipStart = 1.55;
  const tipEnd = 2.12;
  const spine = 0.06;
  const bladeHalf = (y: number) => {
    if (y < tipStart) return lerp(0.07, 0.095, smooth(bladeStart, bladeStart + 0.15, y));
    const k = (y - tipStart) / (tipEnd - tipStart);
    return 0.095 * Math.sqrt(Math.max(0, 1 - k * k));
  };
  return [
    buildStrip({
      from: 0,
      to: bladeStart + 0.02,
      center: zero,
      halfWidth: (y) => Math.min(0.1 * Math.sqrt(Math.min(1, y / 0.08)), lerp(0.095, 0.07, smooth(0.2, bladeStart, y))),
      thickness: (y) => lerp(0.05, 0.04, smooth(0.6, bladeStart, y))
    }),
    buildStrip({
      from: bladeStart,
      to: tipEnd - 0.002,
      // Straight spine on one side, curved cutting edge on the other.
      center: (y) => spine - bladeHalf(y),
      halfWidth: bladeHalf,
      thickness: (y) => lerp(0.03, 0.012, smooth(bladeStart, bladeStart + 0.25, y))
    })
  ];
}

export function makeCutleryMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: "#e9e9eb",
    metalness: 1,
    roughness: 0.09,
    clearcoat: 0.6,
    clearcoatRoughness: 0.08
  });
}

/** Group a list of geometries into one piece standing on its handle end. */
export function makePiece(geometries: THREE.BufferGeometry[], material: THREE.Material) {
  const group = new THREE.Group();
  for (const geometry of geometries) group.add(new THREE.Mesh(geometry, material));
  return group;
}
