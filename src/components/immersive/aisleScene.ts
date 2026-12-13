import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { AisleStop } from "@/lib/immersiveMedia";
import {
  FINALE_START,
  FLYOVER_END,
  HERO_END,
  clamp01,
  smootherstep,
  stopWindow
} from "./aisleTimeline";

type Pose = { p: number; pos: THREE.Vector3; target: THREE.Vector3 };

export type AisleScene = {
  setProgress: (p: number) => void;
  setPointer: (x: number, y: number) => void;
  resize: (width: number, height: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

type Options = {
  stops: AisleStop[];
  logoSrc: string;
  onReady: () => void;
  onError: (error: unknown) => void;
};

const BG = new THREE.Color("#120f0c");
const ORANGE = new THREE.Color("#f36c21");
const PLINTH_TOP = 0.55;
const STOP_GAP = 6.5;
const FIRST_STOP_Z = -7;

export function createAisleScene(canvas: HTMLCanvasElement, options: Options): AisleScene {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 7, 30);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);

  // Lighting: warm key, orange rim, soft fill.
  scene.add(new THREE.HemisphereLight("#fff1df", "#1a120c", 0.55));
  const key = new THREE.DirectionalLight("#ffe2c2", 2.2);
  key.position.set(3, 6, 4);
  scene.add(key);
  const rim = new THREE.PointLight(ORANGE, 18, 9, 1.6);
  rim.position.set(-2.4, 2.2, -1.6);
  scene.add(rim);
  const travelLight = new THREE.PointLight("#ffd9b0", 10, 10, 1.5);
  scene.add(travelLight);

  const disposables: { dispose: () => void }[] = [envTexture, pmrem];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // ---------- Floor and aisle shelving ----------
  const aisleLength = Math.abs(FIRST_STOP_Z) + STOP_GAP * (options.stops.length + 1) + 12;
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(14, aisleLength + 20)),
    track(new THREE.MeshStandardMaterial({ color: "#17110c", roughness: 0.55, metalness: 0.1 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -aisleLength / 2 + 8;
  scene.add(floor);

  const woodMat = track(new THREE.MeshStandardMaterial({ color: "#3b2617", roughness: 0.7 }));
  const steelMat = track(
    new THREE.MeshStandardMaterial({ color: "#2a2622", roughness: 0.35, metalness: 0.9 })
  );
  const shelfGeo = track(new THREE.BoxGeometry(0.5, 0.05, STOP_GAP - 0.2));
  const uprightGeo = track(new THREE.BoxGeometry(0.06, 3.4, 0.06));
  const stockGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 18));
  const shelving = new THREE.Group();
  scene.add(shelving);
  const shelfStart = -2.5;
  const shelfBays = Math.ceil((aisleLength - 6) / STOP_GAP);
  for (let bay = 0; bay < shelfBays; bay += 1) {
    const zc = shelfStart - STOP_GAP / 2 - bay * STOP_GAP;
    for (const side of [-1, 1]) {
      for (let level = 0; level < 4; level += 1) {
        const shelf = new THREE.Mesh(shelfGeo, woodMat);
        shelf.position.set(0, 0.35 + level * 0.8, zc);
        shelf.userData.side = side;
        shelving.add(shelf);
        // A few stock items on each shelf: steel tins catch the light.
        for (let n = 0; n < 4; n += 1) {
          if ((bay + level + n) % 3 === 0) continue;
          const tin = new THREE.Mesh(stockGeo, steelMat);
          tin.position.set(0, 0.35 + level * 0.8 + 0.145, zc - STOP_GAP / 2 + 0.8 + n * 1.5);
          tin.scale.setScalar(0.8 + ((bay * 7 + level * 3 + n) % 4) * 0.12);
          tin.userData.side = side;
          shelving.add(tin);
        }
      }
      for (const edge of [-1, 1]) {
        const upright = new THREE.Mesh(uprightGeo, steelMat);
        upright.position.set(0, 1.7, zc + (edge * (STOP_GAP - 0.2)) / 2);
        upright.userData.side = side;
        shelving.add(upright);
      }
    }
  }

  // Pendant lights overhead.
  const pendantMat = track(new THREE.MeshBasicMaterial({ color: "#ffb37a" }));
  const pendantGeo = track(new THREE.SphereGeometry(0.07, 12, 12));
  for (let i = 0; i < shelfBays; i += 1) {
    const bulb = new THREE.Mesh(pendantGeo, pendantMat);
    bulb.position.set(0, 3.5, shelfStart - i * STOP_GAP - 1);
    scene.add(bulb);
  }

  // ---------- Hero: steel stock pot on a walnut plinth ----------
  const potGroup = new THREE.Group();
  scene.add(potGroup);

  const plinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.25, 1.35, PLINTH_TOP, 64)),
    woodMat
  );
  plinth.position.y = PLINTH_TOP / 2;
  potGroup.add(plinth);
  const ring = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.27, 0.012, 8, 96)),
    track(new THREE.MeshBasicMaterial({ color: ORANGE }))
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = PLINTH_TOP;
  potGroup.add(ring);

  const potMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#d9d6d2",
      metalness: 1,
      roughness: 0.16,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide
    })
  );
  const bodyProfile = [
    [0, 0],
    [0.7, 0],
    [0.77, 0.02],
    [0.8, 0.07],
    [0.8, 0.86],
    [0.83, 0.9],
    [0.84, 0.92],
    [0.79, 0.92],
    [0.77, 0.89],
    [0.77, 0.06],
    [0, 0.05]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(track(new THREE.LatheGeometry(bodyProfile, 96)), potMat);
  const pot = new THREE.Group();
  pot.position.y = PLINTH_TOP;
  pot.add(body);
  potGroup.add(pot);

  const handleGeo = track(new THREE.TorusGeometry(0.15, 0.03, 12, 32, Math.PI));
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(handleGeo, potMat);
    handle.rotation.set(Math.PI / 2, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    handle.position.set(side * 0.8, 0.74, 0);
    pot.add(handle);
  }

  const lid = new THREE.Group();
  const lidProfile = [
    [0, 0.16],
    [0.25, 0.15],
    [0.55, 0.1],
    [0.78, 0.03],
    [0.83, 0],
    [0.81, -0.015],
    [0.76, 0.01],
    [0.5, 0.08],
    [0, 0.13]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  lid.add(new THREE.Mesh(track(new THREE.LatheGeometry(lidProfile, 96)), potMat));
  const knob = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.1, 0.07, 0.1, 32)),
    track(new THREE.MeshStandardMaterial({ color: "#151210", roughness: 0.45 }))
  );
  knob.position.y = 0.21;
  lid.add(knob);
  lid.position.y = 0.92;
  pot.add(lid);

  // Steam: soft sprites rising from the pot once the lid lifts.
  const steamTexture = track(makeSoftDot());
  const steamCount = 70;
  const steamGeo = track(new THREE.BufferGeometry());
  const steamPositions = new Float32Array(steamCount * 3);
  const steamSeeds = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i += 1) {
    steamSeeds[i] = Math.random();
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.45;
    steamPositions[i * 3] = Math.cos(a) * r;
    steamPositions[i * 3 + 2] = Math.sin(a) * r;
  }
  steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPositions, 3));
  const steamMat = track(
    new THREE.PointsMaterial({
      map: steamTexture,
      size: 0.55,
      transparent: true,
      depthWrite: false,
      opacity: 0,
      color: "#fff4ea"
    })
  );
  const steam = new THREE.Points(steamGeo, steamMat);
  steam.position.y = PLINTH_TOP + 0.9;
  potGroup.add(steam);

  // Dust motes along the aisle for depth.
  const dustCount = 260;
  const dustGeo = track(new THREE.BufferGeometry());
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 6;
    dustPositions[i * 3 + 1] = Math.random() * 3.6;
    dustPositions[i * 3 + 2] = 4 - Math.random() * aisleLength;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeo,
    track(
      new THREE.PointsMaterial({
        map: steamTexture,
        size: 0.05,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        color: "#ffcf9e"
      })
    )
  );
  scene.add(dust);

  // ---------- Product panels ----------
  const manager = new THREE.LoadingManager();
  let failed = false;
  manager.onLoad = () => {
    if (!failed) options.onReady();
  };
  manager.onError = (url) => {
    failed = true;
    options.onError(new Error(`Failed to load ${url}`));
  };
  const loader = new THREE.TextureLoader(manager);
  const videos: HTMLVideoElement[] = [];

  const loadTexture = (media: AisleStop["media"]) => {
    if (media.kind === "video") {
      const video = document.createElement("video");
      video.src = media.src;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "auto";
      videos.push(video);
      const texture = track(new THREE.VideoTexture(video));
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    }
    const texture = track(loader.load(media.src));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };

  const frameMat = track(new THREE.MeshStandardMaterial({ color: "#c94f12", roughness: 0.5 }));
  const backMat = track(new THREE.MeshStandardMaterial({ color: "#0d0a08", roughness: 0.9 }));

  type Panel = { group: THREE.Group; side: number; z: number; main: boolean };
  const panels: Panel[] = [];
  const textures = options.stops.map((stop) => loadTexture(stop.media));

  const makePanel = (texture: THREE.Texture, size: number, main: boolean) => {
    const group = new THREE.Group();
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(size + 0.08, size + 0.08, 0.04)), main ? frameMat : backMat);
    frame.position.z = -0.03;
    group.add(frame);
    const image = new THREE.Mesh(
      track(new THREE.PlaneGeometry(size, size)),
      track(
        new THREE.MeshBasicMaterial({
          map: texture,
          toneMapped: false,
          color: main ? "#ffffff" : "#8a8178"
        })
      )
    );
    group.add(image);
    scene.add(group);
    return group;
  };

  options.stops.forEach((_, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const z = FIRST_STOP_Z - index * STOP_GAP;
    panels.push({ group: makePanel(textures[index], 1, true), side, z, main: true });
    // Smaller echo panel on the opposite wall, reusing the next stop's image.
    const echo = textures[(index + 1) % textures.length];
    panels.push({ group: makePanel(echo, 1, false), side: -side, z: z - 2.2, main: false });
  });

  const finaleZ = FIRST_STOP_Z - options.stops.length * STOP_GAP - 3;
  const logoTexture = track(loader.load(options.logoSrc));
  logoTexture.colorSpace = THREE.SRGBColorSpace;
  const logo = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.9, 96)),
    track(new THREE.MeshBasicMaterial({ map: logoTexture, toneMapped: false }))
  );
  // The logo art is a white disc inside a dark square; crop to the disc.
  logoTexture.repeat.set(0.93, 0.905);
  logoTexture.offset.set(0.032, 0.048);
  logo.position.set(0, 2.15, finaleZ);
  scene.add(logo);
  const halo = new THREE.Mesh(
    track(new THREE.RingGeometry(0.94, 0.99, 96)),
    track(new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false }))
  );
  halo.position.copy(logo.position);
  scene.add(halo);

  // ---------- Layout (responsive) and camera keyframes ----------
  let poses: Pose[] = [];
  let narrow = false;

  const layout = (width: number, height: number) => {
    const aspect = width / Math.max(1, height);
    narrow = aspect < 0.85;
    camera.fov = narrow ? 58 : 42;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const wallX = narrow ? 1.6 : 2.5;
    const mainSize = narrow ? 1.9 : 2.6;
    shelving.children.forEach((child) => {
      child.position.x = (child.userData.side as number) * (wallX + 0.95);
    });
    for (const panel of panels) {
      const size = panel.main ? mainSize : mainSize * 0.62;
      panel.group.scale.setScalar(size);
      panel.group.position.set(panel.side * wallX, panel.main ? 1.65 : 2.1, panel.z);
      panel.group.rotation.y = panel.side < 0 ? 0.5 : -0.5;
    }

    // Desktop keeps the pot right of the copy; phones keep it above the copy.
    const heroDistance = narrow ? 6.4 : 5.4;
    const heroAim = narrow ? v(0, -0.1, 0) : v(-1.25, 1.2, 0);
    poses = [
      { p: 0, pos: v(0, 1.85, heroDistance), target: heroAim },
      {
        p: HERO_END,
        pos: v(-heroDistance * 0.42, 2.0, heroDistance * 0.78),
        target: heroAim.clone().add(v(0.4, 0.05, 0))
      },
      // Swing past the pot on the left and into the aisle.
      { p: FLYOVER_END, pos: v(-1.7, 2.0, -1.6), target: v(0.2, 1.6, -8) }
    ];
    options.stops.forEach((_, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      const z = FIRST_STOP_Z - index * STOP_GAP;
      const { arrive, leave } = stopWindow(index);
      const viewDistance = narrow ? 3.6 : 3.3;
      poses.push({
        p: arrive,
        pos: v(-side * (narrow ? 0.35 : 0.7), 1.7, z + viewDistance),
        target: v(side * wallX * 0.85, 1.62, z)
      });
      poses.push({
        p: leave,
        pos: v(-side * (narrow ? 0.25 : 0.5), 1.68, z + viewDistance - 0.6),
        target: v(side * wallX * 0.8, 1.62, z)
      });
    });
    // Logo sits in the upper third so the finale copy below stays clear.
    const finaleAim = narrow ? 0.95 : 1.2;
    poses.push({ p: FINALE_START, pos: v(0, 1.8, finaleZ + (narrow ? 8.4 : 8.5)), target: v(0, finaleAim, finaleZ) });
    poses.push({ p: 1, pos: v(0, 1.8, finaleZ + (narrow ? 8 : 7)), target: v(0, finaleAim, finaleZ) });

    renderer.setSize(width, height, false);
  };

  // ---------- State and loop ----------
  let progress = 0;
  const pointer = new THREE.Vector2();
  const pointerEased = new THREE.Vector2();
  let active = true;
  let raf = 0;
  const timer = new THREE.Timer();
  timer.connect(document);
  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  const poseAt = (p: number) => {
    let i = 0;
    while (i < poses.length - 2 && p > poses[i + 1].p) i += 1;
    const a = poses[i];
    const b = poses[i + 1];
    const t = smootherstep((p - a.p) / Math.max(1e-6, b.p - a.p));
    tmpPos.lerpVectors(a.pos, b.pos, t);
    tmpTarget.lerpVectors(a.target, b.target, t);
  };

  const frame = () => {
    raf = 0;
    if (!active) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();

    // Pointer parallax eases toward the cursor but scroll pose is exact.
    pointerEased.lerp(pointer, 1 - Math.pow(0.001, dt));

    poseAt(progress);
    camera.position.copy(tmpPos);
    camera.position.x += pointerEased.x * 0.22;
    camera.position.y += pointerEased.y * 0.12;
    camera.lookAt(tmpTarget);
    travelLight.position.set(tmpPos.x, 3.1, tmpPos.z - 2.5);

    // Lid lifts and tilts across the hero beat.
    const lift = smootherstep(progress / HERO_END);
    lid.position.set(lift * 0.18, 0.92 + lift * 0.62, 0);
    lid.rotation.z = -lift * 0.42;
    pot.rotation.y = progress * 2.2 + elapsed * 0.05;

    // Steam density follows the lid; fades as we fly into the aisle.
    const steamAmount = lift * (1 - smootherstep((progress - HERO_END) / (FLYOVER_END - HERO_END)));
    steamMat.opacity = steamAmount * 0.22;
    if (steamAmount > 0.01) {
      for (let i = 0; i < steamCount; i += 1) {
        const life = (elapsed * 0.22 + steamSeeds[i]) % 1;
        steamPositions[i * 3 + 1] = life * 1.6;
        const sway = Math.sin(elapsed * 0.8 + steamSeeds[i] * 12) * 0.12 * life;
        steamPositions[i * 3] += (sway - steamPositions[i * 3] * 0.002) * dt;
      }
      steamGeo.attributes.position.needsUpdate = true;
    }

    halo.rotation.z = elapsed * 0.2;
    dust.rotation.y = Math.sin(elapsed * 0.05) * 0.02;

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    if (!raf && active) {
      raf = requestAnimationFrame(frame);
    }
  };

  const videoObserver = () => {
    for (const video of videos) {
      if (active) video.play().catch(() => undefined);
      else video.pause();
    }
  };

  layout(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  kick();
  videoObserver();
  // If there were no textures to load (no stops), report ready immediately.
  if (options.stops.length === 0) options.onReady();

  return {
    setProgress(p) {
      progress = clamp01(p);
      kick();
    },
    setPointer(x, y) {
      pointer.set(x, y);
      kick();
    },
    resize(width, height) {
      layout(width, height);
      kick();
    },
    setActive(next) {
      active = next;
      videoObserver();
      if (active) kick();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    dispose() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      for (const video of videos) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      for (const item of disposables) item.dispose();
      timer.dispose();
      renderer.dispose();
    }
  };
}

function v(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z);
}

function makeSoftDot() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.4, "rgba(255,255,255,0.45)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}
