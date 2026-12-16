import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HOLYS_LOGO } from './holys-logo-data.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

/* The Holys Creator monogram: an H with a rising crossbar. Same outline as the SVG logo. */
export const H_OUTLINE = [
  [-0.8, -1], [-0.3, -1], [-0.3, -0.22], [0.3, -0.06], [0.3, -1], [0.8, -1],
  [0.8, 1], [0.3, 1], [0.3, 0.3], [-0.3, 0.14], [-0.3, 1], [-0.8, 1],
];

/* The Holys badge in glass: frame, corner block, two panels and lettering, each extruded at its own depth. */
export const LOGO_SCALE = 0.005; // logo px -> scene units (about 3.65 wide, 1.27 tall)
function makeLogo(glass) {
  const v = ([x, y]) => new THREE.Vector2(x, y);
  const shape = (s) => {
    const sh = new THREE.Shape(s.o.map(v));
    s.h.forEach((h) => sh.holes.push(new THREE.Path(h.map(v))));
    return sh;
  };
  const mat = (o) => Object.assign(glass.clone(), o);
  const parts = [
    // [outlines, material, depth, bevelThickness, bevelSize, wire]
    [HOLYS_LOGO.gray, mat({ thickness: 0.7 }), 46, 10, 2.2, true],
    [HOLYS_LOGO.block, mat({ color: new THREE.Color(0xfff7c4), attenuationColor: new THREE.Color(0xf6e824), attenuationDistance: 0.55, thickness: 0.8 }), 46, 10, 2.2, true],
    [HOLYS_LOGO.frame, mat({ thickness: 0.4 }), 30, 6, 1.4, true],
    [HOLYS_LOGO.text, mat({ thickness: 0.15, roughness: 0.08 }), 9, 1.6, 0.35, false],
  ];
  const group = new THREE.Group();
  const wired = [];
  for (const [list, m, depth, bevelThickness, bevelSize, wire] of parts) {
    const g = new THREE.ExtrudeGeometry(list.map(shape), { depth, bevelEnabled: true, bevelThickness, bevelSize, bevelSegments: 8, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    g.scale(LOGO_SCALE, LOGO_SCALE, LOGO_SCALE);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    group.add(mesh);
    if (wire) wired.push(mesh);
  }
  return { group, wired };
}

function wordmarkTexture(lines, color, maxAniso, w = 2048, h = 1024) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('fontStretch' in ctx) ctx.fontStretch = 'expanded';
  const rowH = c.height / lines.length;
  lines.forEach((text, i) => {
    let size = 400;
    ctx.font = `900 ${size}px "Archivo Variable", "Archivo", sans-serif`;
    const w = ctx.measureText(text).width;
    size = Math.min(size * (c.width * 0.96) / w, rowH * 1.02);
    ctx.font = `900 ${size}px "Archivo Variable", "Archivo", sans-serif`;
    const m = ctx.measureText(text);
    const capH = m.actualBoundingBoxAscent;
    const y = rowH * i + rowH / 2 + capH / 2;
    ctx.fillText(text, c.width / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function postTexture(i) {
  const c = document.createElement('canvas');
  c.width = 270;
  c.height = 480;
  const g = c.getContext('2d');
  const r = 22;
  g.beginPath();
  g.roundRect(4, 4, c.width - 8, c.height - 8, r);
  g.fillStyle = '#121212';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(250, 240, 190,0.55)';
  g.stroke();
  g.save();
  g.clip();
  // media block: frost shapes, different composition per post
  const hues = [52, 48, 56, 45, 54, 50, 47];
  const h = hues[i % hues.length];
  g.fillStyle = `hsl(${h} 22% 12%)`;
  g.fillRect(4, 60, c.width - 8, 300);
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    const cx = 40 + ((i * 53 + k * 71) % 200);
    const cy = 100 + ((i * 37 + k * 59) % 230);
    const rad = 18 + ((i * 13 + k * 29) % 70);
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fillStyle = `hsla(${h + k * 2} 88% ${50 + k * 6}% / ${0.25 + k * 0.1})`;
    g.fill();
  }
  g.restore();
  g.fillStyle = 'rgba(245, 245, 240,0.9)';
  g.beginPath();
  g.arc(30, 32, 12, 0, Math.PI * 2);
  g.fill();
  g.fillRect(52, 24, 90, 8);
  g.fillStyle = 'rgba(184, 184, 176,0.6)';
  g.fillRect(52, 36, 56, 6);
  g.fillStyle = 'rgba(245, 245, 240,0.85)';
  g.fillRect(20, 384, 200, 10);
  g.fillStyle = 'rgba(184, 184, 176,0.55)';
  g.fillRect(20, 404, 160, 8);
  g.fillRect(20, 420, 120, 8);
  // play triangle on reels
  if (i % 2 === 0) {
    g.fillStyle = 'rgba(245, 245, 240,0.9)';
    g.beginPath();
    g.moveTo(120, 190);
    g.lineTo(160, 212);
    g.lineTo(120, 234);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(canvas, { reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const mobile = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.setClearColor(0x050505, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050505);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // Light accents so the glass catches cold highlights
  const key = new THREE.DirectionalLight(0xfffaf0, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf6e824, 2.5);
  rim.position.set(-4, -1, -3);
  scene.add(rim);

  /* Wordmark behind the glass: the transmission pass refracts it */
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texRow = wordmarkTexture(['HOLYS CREATOR'], '#f5f5f0', maxAniso, 4096, 1024);
  const texStack = wordmarkTexture(['HOLYS', 'CREATOR'], '#f5f5f0', maxAniso);
  const wordMat = new THREE.MeshBasicMaterial({
    map: texRow,
    toneMapped: false,
    alphaTest: 0.5, // cutout, not blended: the transmission pass only sees opaque objects
  });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wordMat);
  word.position.z = -2.6;
  scene.add(word);

  /* Frost halo behind the glass: gives the transmission something luminous to bend */
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 512;
  {
    const g = haloCanvas.getContext('2d');
    const rg = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    rg.addColorStop(0, '#f6e824');
    rg.addColorStop(0.18, '#9c8a0c');
    rg.addColorStop(0.45, '#2a2504');
    rg.addColorStop(0.75, '#0a0904');
    rg.addColorStop(1, '#050505');
    g.fillStyle = rg;
    g.fillRect(0, 0, 512, 512);
    // thin light bars: studio strip lights reflected in the ice
    g.globalCompositeOperation = 'lighter';
    [[150, 0.5], [330, 0.35]].forEach(([x, a]) => {
      const lg = g.createLinearGradient(0, 60, 0, 452);
      lg.addColorStop(0, 'rgba(245, 245, 240,0)');
      lg.addColorStop(0.5, `rgba(245, 245, 240,${a})`);
      lg.addColorStop(1, 'rgba(245, 245, 240,0)');
      g.fillStyle = lg;
      g.fillRect(x, 60, 10, 392);
    });
  }
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), haloMat);
  halo.position.z = -3.4;
  scene.add(halo);

  /* Glass Holys logo (replaces the H monogram) */
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.04,
    transmission: 1,
    thickness: 1.35,
    ior: 1.52,
    dispersion: 6,
    attenuationColor: new THREE.Color(0xf4eed2),
    attenuationDistance: 2.2,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    specularIntensity: 1,
    envMapIntensity: 1.4,
  });
  const hRoot = new THREE.Group();
  scene.add(hRoot);
  const { group: hMesh, wired } = makeLogo(glass);
  hRoot.add(hMesh);

  // Wireframe skin (chapter: Siti & 3D)
  const wireMat = new THREE.LineBasicMaterial({ color: 0xf6e824, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // stacked offsets fake a thicker luminous line (WebGL lines are 1px)
  wired.forEach((mesh) => {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 20);
    [1.004, 1.012, 1.02, 0.996].forEach((k) => {
      const w = new THREE.LineSegments(edges, wireMat);
      w.scale.setScalar(k);
      mesh.add(w);
    });
  });

  /* Chapter companions */
  const lineMat = (o = 0) => new THREE.LineBasicMaterial({ color: 0xb8b8b0, transparent: true, opacity: o, depthWrite: false });

  // 0 · Branding: construction geometry
  const grid = new THREE.Group();
  const gridMats = [];
  [1.15, 1.6, 2.15].forEach((r) => {
    const pts = [];
    for (let a = 0; a <= 128; a++) pts.push(new THREE.Vector3(Math.cos((a / 128) * Math.PI * 2) * r, Math.sin((a / 128) * Math.PI * 2) * r, 0));
    const m = lineMat();
    gridMats.push(m);
    grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m));
  });
  {
    const segs = [];
    const L = 2.6;
    segs.push(-L, 0, 0, L, 0, 0, 0, -L, 0, 0, L, 0);
    segs.push(-L * 0.7, -L * 0.7, 0, L * 0.7, L * 0.7, 0, -L * 0.7, L * 0.7, 0, L * 0.7, -L * 0.7, 0);
    [-0.8, -0.3, 0.3, 0.8].forEach((x) => segs.push(x, -2.3, 0, x, 2.3, 0));
    [-1, 1].forEach((y) => segs.push(-2.3, y, 0, 2.3, y, 0));
    segs.push(-2.3, -0.22 - 0.16 * 0.5, 0, 2.3, 0.3 + 0.16 * 3.2, 0); // crossbar slope guide
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    const m = lineMat();
    gridMats.push(m);
    grid.add(new THREE.LineSegments(g, m));
  }
  scene.add(grid);

  // 1 · Social: orbiting posts
  const posts = new THREE.Group();
  const postMats = [];
  const POSTS = 7;
  for (let i = 0; i < POSTS; i++) {
    const m = new THREE.MeshBasicMaterial({ map: postTexture(i), transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    postMats.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.1), m);
    p.userData.phase = (i / POSTS) * Math.PI * 2;
    p.userData.y = Math.sin(i * 2.1) * 0.55;
    posts.add(p);
  }
  scene.add(posts);

  // 2 · Ads: ice bars rising
  const BARS = 15;
  const barMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffbe6,
    roughness: 0.14,
    metalness: 0,
    transmission: 1,
    thickness: 0.35,
    ior: 1.31,
    attenuationColor: new THREE.Color(0xf6e07a),
    attenuationDistance: 2.5,
    clearcoat: 1,
    emissive: new THREE.Color(0x8a7a10),
    emissiveIntensity: 0.55,
  });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.16), barMat, BARS);
  const barHeights = Array.from({ length: BARS }, (_, i) => 0.35 + Math.pow(i / (BARS - 1), 1.6) * 2.6 + Math.sin(i * 1.7) * 0.18);
  scene.add(bars);
  const dummy = new THREE.Object3D();

  // 3 · Siti & 3D: floor grid
  const floor = new THREE.GridHelper(14, 28, 0xf6e824, 0x3a3a35);
  floor.material.transparent = true;
  floor.material.opacity = 0;
  floor.material.depthWrite = false;
  floor.position.y = -1.7;
  scene.add(floor);

  /* Frost particles */
  const N = mobile ? 260 : 600;
  const pPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 14;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
    pPos[i * 3 + 2] = -6 + Math.random() * 9;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const flakes = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf3e9a6, size: 0.022, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }),
  );
  scene.add(flakes);

  /* State */
  const s = {
    x: 0, y: -0.2, z: 0, scale: 0.85, rotY: -0.5, word: 0,
    tiltX: 0, tiltY: 0, spin: 0,
    grid: 0, posts: 0, bars: 0, wire: 0,
  };
  let input = { hero: 0, svc: 0, svcIn: 0, contact: 0, pointer: { x: 0, y: 0 } };
  let viewW = 1, viewH = 1;

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const dist = camera.position.z - word.position.z;
    viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    viewW = viewH * camera.aspect;
    if (camera.aspect < 0.9) {
      // narrow: stacked, sized by height and cropped by the screen edges
      wordMat.map = texStack;
      const ph = viewH * 0.34;
      word.scale.set(ph * 2, ph, 1);
      word.position.y = viewH * 0.17;
    } else {
      // wide: one row spanning the same side margins as the page copy (--pad)
      wordMat.map = texRow;
      const pad = Math.min(Math.max(20, w * 0.04), 64);
      const pw = (viewW * (1 - (2 * pad) / w)) / 0.96; // text fills 96% of the texture width
      word.scale.set(pw, pw / 4, 1);
      word.position.y = viewH * 0.19;
    }
    wordMat.needsUpdate = true;
  }

  const clock = new THREE.Clock();
  let running = true;
  let elapsed = 0;

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    const narrow = camera.aspect < 0.9;

    const { hero, svc, svcIn, contact, pointer } = input;
    const wHero = 1 - smooth(0, 0.9, hero);
    const wWord = 1 - smooth(0, 0.22, hero);

    // target placement
    let tx = 0, ty = narrow ? -0.15 : -0.05, tz = -1.4, tsc = 0.7;
    // hero
    tx = THREE.MathUtils.lerp(tx, 0, wHero);
    ty = THREE.MathUtils.lerp(ty, narrow ? 0.35 : 0.3, wHero);
    tz = THREE.MathUtils.lerp(tz, 0, wHero);
    tsc = THREE.MathUtils.lerp(tsc, narrow ? 0.5 : 0.92, wHero);
    // services
    const svx = narrow ? 0 : 1.55, svy = narrow ? 0.95 : 0.05, svs = narrow ? 0.42 : 0.72;
    tx = THREE.MathUtils.lerp(tx, svx, svcIn);
    ty = THREE.MathUtils.lerp(ty, svy, svcIn);
    tz = THREE.MathUtils.lerp(tz, 0, svcIn);
    tsc = THREE.MathUtils.lerp(tsc, svs, svcIn);
    // contact
    tx = THREE.MathUtils.lerp(tx, narrow ? 0 : -1.75, contact);
    ty = THREE.MathUtils.lerp(ty, narrow ? 1.25 : 0.55, contact);
    tsc = THREE.MathUtils.lerp(tsc, narrow ? 0.36 : 0.66, contact);

    const c = svc * 4; // chapter float 0..4
    const bump = (k) => svcIn * smooth(k - 0.05, k + 0.25, c) * (1 - smooth(k + 0.8, k + 1.05, c));
    const tGrid = bump(0), tPosts = bump(1), tBars = bump(2), tWire = bump(3);

    const L = reduced ? 30 : 4.5;
    s.x = damp(s.x, tx, L, dt);
    s.y = damp(s.y, ty, L, dt);
    s.z = damp(s.z, tz, L, dt);
    s.scale = damp(s.scale, tsc, L, dt);
    s.word = damp(s.word, wWord, L, dt);
    s.grid = damp(s.grid, tGrid, 6, dt);
    s.posts = damp(s.posts, tPosts, 6, dt);
    s.bars = damp(s.bars, tBars, 6, dt);
    s.wire = damp(s.wire, tWire, 6, dt);
    s.tiltX = damp(s.tiltX, pointer.y * 0.28, 3, dt);
    s.tiltY = damp(s.tiltY, pointer.x * 0.45, 3, dt);

    // rotation: slow idle spin, chapter turns, pointer tilt
    const idle = reduced ? 0 : elapsed * 0.18;
    // gentle per-chapter swings: the monogram never turns edge-on
    const SWING = [0.35, -0.55, 0.5, -0.3];
    const cc = Math.min(c, 3.999), k0 = Math.floor(cc);
    const sw = THREE.MathUtils.lerp(SWING[k0], SWING[Math.min(3, k0 + 1)], smooth(0.75, 1, cc % 1));
    const chapterTurn = svcIn * (sw + 0.45);
    const rotTarget = -0.45 + Math.sin(idle) * 0.35 + chapterTurn + contact * 0.6;
    s.rotY = damp(s.rotY, rotTarget, 3.5, dt);

    hRoot.position.set(s.x, s.y + (reduced ? 0 : Math.sin(elapsed * 0.8) * 0.04), s.z);
    hRoot.scale.setScalar(s.scale);
    hRoot.rotation.set(s.tiltX + 0.08, s.rotY + s.tiltY, -0.04);

    // opaque (so the glass transmission pass can refract it); fade by tinting toward the ground
    wordMat.color.setScalar(s.word * 0.86);
    word.visible = s.word > 0.01;
    word.position.x = -s.tiltY * 0.25;

    // halo trails the H, a touch brighter when the wordmark is gone
    halo.position.x = s.x * 1.5;
    halo.position.y = s.y * 1.5;
    halo.scale.setScalar(narrow ? 9 * s.scale + 1.5 : 7.5 * s.scale + 1);
    haloMat.color.setScalar(Math.min(1, (narrow ? 1 : 0.55) + (1 - s.word) * 0.45));

    // companions follow the H
    grid.position.copy(hRoot.position);
    grid.scale.setScalar(s.scale * (0.9 + s.grid * 0.1));
    grid.rotation.z = (1 - s.grid) * 0.4;
    gridMats.forEach((m, i) => (m.opacity = s.grid * (i === gridMats.length - 1 ? 0.35 : 0.5)));
    grid.visible = s.grid > 0.01;

    posts.position.copy(hRoot.position);
    posts.scale.setScalar(s.scale);
    posts.visible = s.posts > 0.01;
    posts.children.forEach((p, i) => {
      const a = p.userData.phase + elapsed * (reduced ? 0 : 0.22);
      const R = 2.1 + (1 - s.posts) * 1.2;
      p.position.set(Math.cos(a) * R, p.userData.y, Math.sin(a) * R * 0.75);
      p.lookAt(camera.position.x - posts.position.x, p.position.y, camera.position.z);
      postMats[i].opacity = s.posts * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(a)));
    });

    bars.visible = s.bars > 0.01;
    const local = clamp(c - 2);
    for (let i = 0; i < BARS; i++) {
      const grow = smooth(i / BARS * 0.6, i / BARS * 0.6 + 0.4, local) * s.bars;
      const hgt = Math.max(0.001, barHeights[i] * grow);
      const a = -0.95 + (i / (BARS - 1)) * 1.9;
      dummy.position.set(hRoot.position.x + Math.sin(a) * 2.3 * s.scale * 1.3, hRoot.position.y - 1.25 * s.scale * 1.3 + hgt / 2 * s.scale, hRoot.position.z - Math.cos(a) * 1.4);
      dummy.scale.set(s.scale * 1.2, hgt * s.scale, s.scale * 1.2);
      dummy.rotation.y = a;
      dummy.updateMatrix();
      bars.setMatrixAt(i, dummy.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;

    wireMat.opacity = s.wire * 0.9;
    floor.material.opacity = s.wire * 0.5;
    floor.visible = s.wire > 0.01;
    floor.position.x = hRoot.position.x;
    floor.position.y = hRoot.position.y - 1.6 * s.scale - 0.1;


    // flakes drift
    if (!reduced) {
      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        arr[i * 3 + 1] -= dt * (0.05 + (i % 7) * 0.012);
        arr[i * 3] += Math.sin(elapsed * 0.3 + i) * dt * 0.02;
        if (arr[i * 3 + 1] < -4.5) arr[i * 3 + 1] = 4.5;
      }
      pGeo.attributes.position.needsUpdate = true;
    }
    flakes.rotation.y = s.tiltY * 0.2;

    camera.position.x = damp(camera.position.x, pointer.x * 0.12, 2, dt);
    camera.position.y = damp(camera.position.y, -pointer.y * 0.08, 2, dt);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  resize();
  requestAnimationFrame(resize);
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);
  requestAnimationFrame(frame);

  return {
    set(next) { input = { ...input, ...next }; },
    readout() {
      const deg = ((THREE.MathUtils.radToDeg(s.rotY) % 360) + 360) % 360;
      return { rot: deg, ior: glass.ior, disp: glass.dispersion };
    },
    pause() { running = false; },
    resume() { if (!running) { running = true; clock.getDelta(); requestAnimationFrame(frame); } },
  };
}
