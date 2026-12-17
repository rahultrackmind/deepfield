/**
 * Deepfield Solar System engine (Three.js).
 *
 * - Real positions for a date: JPL approximate elements for planets, a lunar series
 *   for the Moon, IAU rotation models so day and night fall where they really do.
 * - Real scale, from a 100 m space station to Voyager 1 at 170+ AU, using a floating
 *   origin (the scene is re-centred on whatever you look at every frame) and a
 *   logarithmic depth buffer.
 * - Seamless flight: every jump eases the camera through log-distance, pulling back
 *   mid-flight so you see where you are going, like SpaceEngine's "go to".
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { Mat3, Vec3, bodyToEcliptic, julianDate, moonPosition, planetPosition, OBLIQUITY_J2000 } from '@deepfield/physics';
import { CATALOG, CatalogEntry, byId, vec } from './catalog';
import { atmosphereMaterial, cloudMaterial, earthMaterial, glowTexture, planetMaterial, ringMaterial, skyMaterial, sunMaterial } from './materials';

const AU_KM = 149_597_870.7;
const DEG = Math.PI / 180;

export const RATES: Array<[number, string]> = [
  [1 / 86400, 'Real time'],
  [1 / 1440, '1 min / s'],
  [1 / 24, '1 hour / s'],
  [1, '1 day / s'],
  [7, '1 week / s'],
  [30.44, '1 month / s'],
  [365.25, '1 year / s'],
];

export interface EngineState {
  jd: number;
  date: Date;
  rate: number;
  paused: boolean;
  reverse: boolean;
  target: string;
  selected: string | null;
  /** camera distance from the target's centre, km */
  distance: number;
  /** distance from the target's surface, km */
  altitude: number;
  flying: boolean;
  loading: number;
}

interface Node {
  e: CatalogEntry;
  group: THREE.Group;
  /** oriented frame (body-fixed) */
  frame: THREE.Group;
  mesh?: THREE.Mesh;
  mats: THREE.ShaderMaterial[];
  atmo?: THREE.ShaderMaterial;
  point: THREE.Points;
  label: HTMLButtonElement;
  orbit?: THREE.LineLoop;
  pos: Vec3;
  model?: 'loading' | 'ready';
}

/** ecliptic (x, y, z north) → scene (x, y up, z) */
const toScene = (v: Vec3, out = new THREE.Vector3()) => out.set(v[0], v[2], -v[1]);
const S = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
/** mesh local (three sphere: +x = 0° lon, +y = north, −z = 90°E) → body-fixed (x = 0°, y = 90°E, z = north) */
const B = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
const m4 = (m: Mat3) => new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export interface EngineOptions {
  /** URL prefix for assets/ (ends with /) */
  assets: string;
  onSelect?: (id: string | null) => void;
  onState?: (s: EngineState) => void;
  /** prefer 2k textures and a lower pixel ratio */
  lowPower?: boolean;
}

export class SpaceEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private nodes = new Map<string, Node>();
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private sunLight = new THREE.DirectionalLight(0xffffff, 3);
  private corona: THREE.Sprite;
  private gltf: GLTFLoader;
  private texLoader = new THREE.TextureLoader();
  private pending = 0;
  private loaded = 0;

  jd = julianDate(new Date());
  rateIndex = 0;
  paused = false;
  reverse = false;
  showOrbits = true;
  showLabels = true;

  private target = 'earth';
  private selected: string | null = null;
  private dist = 40_000;
  private dDist = 40_000;
  private theta = 0.6;
  private dTheta = 0.6;
  private phi = 1.15;
  private dPhi = 1.15;
  private origin: Vec3 = [0, 0, 0];
  private fly: { from: string; to: string; t0: number; dur: number; dA: number; dB: number; hump: number } | null = null;
  private last = performance.now();
  private raf = 0;
  private stateTick = 0;
  private cache = new Map<string, Vec3>();
  private readonly ro: ResizeObserver;
  private ptrs = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private moved = 0;
  private vT = 0;
  private vP = 0;

  constructor(private canvas: HTMLCanvasElement, private overlay: HTMLElement, private opts: EngineOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.25 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.camera = new THREE.PerspectiveCamera(50, 1, 1e-5, 1e13);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.55, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    const draco = new DRACOLoader().setDecoderPath(opts.assets + 'vendor/draco/');
    this.gltf = new GLTFLoader().setDRACOLoader(draco);

    // sky: Milky Way panorama in galactic coordinates
    this.skyMat = skyMaterial(null);
    this.skyMat.uniforms['uToGal'].value = eclipticSceneToGalactic();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), this.skyMat);
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
    this.tex('textures/milky-way-' + (opts.lowPower ? '2k' : '4k') + '.jpg', true).then((t) => { this.skyMat.uniforms['uMap'].value = t; this.skyMat.uniforms['uHasMap'].value = 1; });

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    // soft image-based light so the metal and foil of NASA's spacecraft models read clearly
    // (planets use their own shaders and are unaffected)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    pmrem.dispose();
    this.scene.add(this.sunLight, this.sunLight.target);
    this.corona = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture([[0, 'rgba(255,240,210,1)'], [0.18, 'rgba(255,200,120,0.55)'], [0.45, 'rgba(255,150,60,0.12)'], [1, 'rgba(255,120,40,0)']]),
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
    }));

    for (const e of CATALOG) this.build(e);
    this.nodes.get('sun')!.group.add(this.corona);
    this.corona.scale.setScalar(695_700 * 9);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    this.bindInput();
    this.jumpTo('earth', 40_000);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  // ------------------------------------------------------------------ building
  private tex(path: string, colour = true): Promise<THREE.Texture> {
    this.pending++;
    this.emit(true);
    return new Promise((resolve) => {
      this.texLoader.load(
        this.opts.assets + path,
        (t) => {
          t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
          this.loaded++;
          this.emit(true);
          resolve(t);
        },
        undefined,
        () => { this.loaded++; this.emit(true); },
      );
    });
  }

  private surfacePath(e: CatalogEntry): string {
    if (!e.texture) return '';
    if (e.texture.startsWith('moons/')) return `textures/${e.texture}.jpg`;
    const size = !this.opts.lowPower && e.textureSizes?.includes('4k') ? '4k' : '2k';
    return `textures/${e.texture}-${size}.jpg`;
  }

  private build(e: CatalogEntry): void {
    const group = new THREE.Group(), frame = new THREE.Group();
    group.add(frame);
    this.scene.add(group);
    const colour = new THREE.Color(e.colour);
    const mats: THREE.ShaderMaterial[] = [];
    let mesh: THREE.Mesh | undefined, atmo: THREE.ShaderMaterial | undefined;

    if (e.kind !== 'spacecraft') {
      const seg = e.kind === 'planet' || e.id === 'sun' || e.id === 'moon' ? 128 : 48;
      const geo = new THREE.SphereGeometry(e.radius, seg, seg / 2);
      if (e.id === 'sun') {
        const m = sunMaterial(null);
        mats.push(m);
        mesh = new THREE.Mesh(geo, m);
        this.tex(this.surfacePath(e)).then((t) => { m.uniforms['uMap'].value = t; m.uniforms['uHasMap'].value = 1; });
      } else if (e.id === 'earth') {
        const m = earthMaterial(new THREE.Texture(), null, null);
        mats.push(m);
        mesh = new THREE.Mesh(geo, m);
        const sz = this.opts.lowPower ? '2k' : '4k';
        this.tex(`textures/earth-day-${sz}.jpg`).then((t) => (m.uniforms['uDay'].value = t));
        this.tex(`textures/earth-night-${sz}.jpg`).then((t) => { m.uniforms['uNight'].value = t; m.uniforms['uHasNight'].value = 1; });
        this.tex('textures/earth-specular-2k.jpg', false).then((t) => { m.uniforms['uSpec'].value = t; m.uniforms['uHasSpec'].value = 1; });
        const cm = cloudMaterial(new THREE.Texture());
        mats.push(cm);
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(e.radius * 1.004, 128, 64), cm);
        clouds.name = 'clouds';
        clouds.visible = false;
        this.tex(`textures/earth-clouds-${sz}.jpg`, false).then((t) => { cm.uniforms['uMap'].value = t; clouds.visible = true; });
        mesh.add(clouds);
      } else {
        const m = planetMaterial(null, colour);
        mats.push(m);
        mesh = new THREE.Mesh(geo, m);
        if (e.texture) this.tex(this.surfacePath(e)).then((t) => { m.uniforms['uMap'].value = t; m.uniforms['uHasMap'].value = 1; });
        if (e.atmosphere) { m.uniforms['uRim'].value = new THREE.Color(...e.atmosphere.color); m.uniforms['uRimStrength'].value = e.atmosphere.strength * 0.5; }
      }
      frame.add(mesh);
      if (e.atmosphere) {
        atmo = atmosphereMaterial(e.atmosphere.color, e.atmosphere.strength);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(e.radius * (1 + e.atmosphere.thickness), 96, 48), atmo);
        group.add(shell);
      }
      if (e.ring) {
        const rm = ringMaterial(new THREE.Texture(), e.ring.inner, e.ring.outer);
        rm.uniforms['uR'].value = e.radius;
        mats.push(rm);
        const rg = new THREE.RingGeometry(e.ring.inner, e.ring.outer, 256, 1);
        rg.rotateX(-Math.PI / 2);
        const ring = new THREE.Mesh(rg, rm);
        ring.visible = false;
        this.tex(`textures/${e.ring.texture}`).then((t) => { rm.uniforms['uMap'].value = t; ring.visible = true; });
        frame.add(ring);
      }
    }

    // a point so the body stays visible as a star-like dot from far away
    const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const point = new THREE.Points(pg, new THREE.PointsMaterial({ color: e.kind === 'star' ? 0xfff0d8 : colour, size: e.kind === 'star' ? 6 : e.kind === 'spacecraft' ? 2.5 : 3, sizeAttenuation: false, transparent: true, depthWrite: false }));
    point.frustumCulled = false;
    group.add(point);

    const label = document.createElement('button');
    label.type = 'button';
    label.className = `lbl ${e.kind}`;
    label.innerHTML = `<i></i><span></span>`;
    label.querySelector('span')!.textContent = e.name;
    label.addEventListener('click', (ev) => { ev.stopPropagation(); this.select(e.id); });
    label.addEventListener('dblclick', (ev) => { ev.stopPropagation(); this.flyTo(e.id); });
    this.overlay.append(label);

    const node: Node = { e, group, frame, mesh, mats, atmo, point, label, pos: [0, 0, 0] };
    this.nodes.set(e.id, node);
    this.buildOrbit(node);
  }

  private buildOrbit(n: Node): void {
    const e = n.e, pts: THREE.Vector3[] = [];
    const planets = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    if (planets.includes(e.id)) {
      const period = { mercury: 87.97, venus: 224.7, earth: 365.256, mars: 686.98, jupiter: 4332.6, saturn: 10759, uranus: 30687, neptune: 60190, pluto: 90560 }[e.id]!;
      for (let k = 0; k < 360; k++) pts.push(toScene(vec.scale(planetPosition(e.id, this.jd + (period * k) / 360), AU_KM)));
    } else if (e.id === 'moon') {
      for (let k = 0; k < 180; k++) pts.push(toScene(moonPosition(this.jd + (27.32 * k) / 180)));
    } else if (e.kind === 'moon' && e.parent) {
      const origin = (): Vec3 => [0, 0, 0];
      const period = this.moonPeriod(e.id);
      for (let k = 0; k < 120; k++) pts.push(toScene(e.position(this.jd + (k / 120) * period, origin)));
    } else return;
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const col = e.kind === 'moon' ? 0x8591ab : 0x7cc4ff;
    n.orbit = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: e.kind === 'moon' ? 0.3 : 0.32, depthWrite: false }));
    n.orbit.frustumCulled = false;
    this.scene.add(n.orbit);
  }

  private moonPeriod(id: string): number {
    const m = { phobos: 0.31891, deimos: 1.26244, io: 1.769, europa: 3.551, ganymede: 7.155, callisto: 16.689, mimas: 0.942, enceladus: 1.37, tethys: 1.888, dione: 2.737, rhea: 4.518, titan: 15.945, iapetus: 79.331, miranda: 1.413, ariel: 2.52, umbriel: 4.144, titania: 8.706, oberon: 13.463, triton: 5.877, charon: 6.387 } as Record<string, number>;
    return m[id] ?? 1;
  }

  private loadModel(n: Node): void {
    if (n.model || !n.e.model) return;
    n.model = 'loading';
    this.pending++;
    this.emit(true);
    // Hosts that cannot serve .glb (the claude.ai artifact) get the same model as a .gltf.json
    // with embedded buffers, written by tools/artifact/embed-models.mjs.
    const url = this.opts.assets + 'models/' + n.e.model.file;
    const fallback = url.replace(/\.glb$/, '.gltf.json');
    const onLoad = (g: { scene: THREE.Group }) => {
        const obj = g.scene;
        const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
        const k = n.e.model!.size / Math.max(size.x, size.y, size.z);
        obj.position.copy(c).multiplyScalar(-k);
        obj.scale.setScalar(k);
        const holder = new THREE.Group();
        holder.add(obj);
        n.frame.add(holder);
        n.model = 'ready';
        this.loaded++;
        this.emit(true);
    };
    const fail = () => { this.loaded++; this.emit(true); };
    this.gltf.load(url, onLoad, undefined, () => this.gltf.load(fallback, onLoad, undefined, fail));
  }

  // ------------------------------------------------------------------ public API
  select(id: string | null): void {
    this.selected = id;
    if (id) { const n = this.nodes.get(id); if (n) this.loadModel(n); }
    this.opts.onSelect?.(id);
    this.emit(true);
  }

  /** Seamless flight to a body: log-distance easing with a pull-back in the middle. */
  flyTo(id: string, arrive?: number): void {
    const n = this.nodes.get(id);
    if (!n) return;
    this.loadModel(n);
    if (this.selected !== id) this.select(id);
    const dB = arrive ?? this.arrivalDistance(n.e);
    const from = this.fly ? this.fly.to : this.target;
    const sep = vec.len(vec.sub(this.at(id), this.at(from)));
    const lnA = Math.log(this.dist), lnB = Math.log(dB);
    const hump = Math.max(0, Math.log(sep * 0.8 + 1) - Math.max(lnA, lnB));
    const dur = Math.min(6.5, 1.6 + 0.22 * Math.abs(lnA - lnB) + 0.32 * hump) * 1000;
    if (from === id) { this.dDist = dB; return; }
    this.fly = { from, to: id, t0: performance.now(), dur, dA: this.dist, dB, hump };
  }

  /** Instant jump (no animation). */
  jumpTo(id: string, distance?: number): void {
    this.target = id;
    this.fly = null;
    this.dist = this.dDist = distance ?? this.arrivalDistance(byId.get(id)!);
  }

  arrivalDistance(e: CatalogEntry): number {
    if (e.kind === 'spacecraft') return (e.model?.size ?? 0.01) * 3.2;
    if (e.id === 'sun') return e.radius * 9;
    if (e.ring) return e.ring.outer * 3.4;
    return e.radius * 4.2;
  }

  overview(): void {
    this.select('sun');
    this.flyTo('sun', 60 * AU_KM);
  }

  setNow(): void { this.jd = julianDate(new Date()); this.rateIndex = 0; this.paused = false; this.reverse = false; this.emit(true); }
  setRate(i: number): void { this.rateIndex = Math.max(0, Math.min(RATES.length - 1, i)); this.paused = false; this.emit(true); }
  togglePause(): void { this.paused = !this.paused; this.emit(true); }
  toggleReverse(): void { this.reverse = !this.reverse; this.emit(true); }
  setDate(d: Date): void { this.jd = julianDate(d); this.emit(true); }
  zoom(factor: number): void { this.dDist = this.clampDist(this.dDist * factor); }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.unbind();
    this.overlay.innerHTML = '';
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    this.composer.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------------ positions
  private at = (id: string): Vec3 => {
    const hit = this.cache.get(id);
    if (hit) return hit;
    const e = byId.get(id)!;
    const p = e.position(this.jd, this.at);
    this.cache.set(id, p);
    return p;
  };

  private clampDist(d: number): number {
    const e = byId.get(this.target)!;
    const min = e.kind === 'spacecraft' ? (e.model?.size ?? 0.01) * 0.8 : e.radius * 1.0015 + 0.002;
    return Math.min(Math.max(d, min), 4e10);
  }

  // ------------------------------------------------------------------ frame
  private frame(now: number): void {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.paused) this.jd += dt * RATES[this.rateIndex][0] * (this.reverse ? -1 : 1);
    this.cache.clear();

    // camera distance and origin
    let flyingK = -1;
    if (this.fly) {
      const f = this.fly, k = Math.min(1, (now - f.t0) / f.dur), e = ease(k);
      const pa = this.at(f.from), pb = this.at(f.to);
      this.origin = [pa[0] + (pb[0] - pa[0]) * e, pa[1] + (pb[1] - pa[1]) * e, pa[2] + (pb[2] - pa[2]) * e];
      this.dist = Math.exp(Math.log(f.dA) + (Math.log(f.dB) - Math.log(f.dA)) * e + f.hump * Math.sin(Math.PI * e));
      this.dDist = this.dist;
      flyingK = k;
      if (k >= 1) { this.target = f.to; this.fly = null; this.dist = this.dDist = f.dB; }
    } else {
      this.origin = this.at(this.target);
      if (this.ptrs.size === 0) { this.dTheta += this.vT; this.dPhi = Math.min(Math.PI - 0.05, Math.max(0.05, this.dPhi + this.vP)); this.vT *= 0.9; this.vP *= 0.9; }
      const k = 1 - Math.exp(-dt * 9);
      this.dist = Math.exp(Math.log(this.dist) + (Math.log(this.clampDist(this.dDist)) - Math.log(this.dist)) * k);
    }
    const k = 1 - Math.exp(-dt * 10);
    this.theta += (this.dTheta - this.theta) * k;
    this.phi += (this.dPhi - this.phi) * k;
    const d = this.dist, sp = Math.sin(this.phi);
    this.camera.position.set(d * sp * Math.sin(this.theta), d * Math.cos(this.phi), d * sp * Math.cos(this.theta));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(0, 0, 0);
    this.camera.near = Math.max(1e-6, d * 1e-6);
    this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
    this.sky.scale.setScalar(Math.max(1, d) * 1e3);

    // place everything relative to the origin
    const sunScene = toScene(vec.sub([0, 0, 0], this.origin));
    const tmp = new THREE.Vector3();
    for (const n of this.nodes.values()) {
      n.pos = this.at(n.e.id);
      toScene(vec.sub(n.pos, this.origin), n.group.position);
      let rot: THREE.Matrix4 | null = null;
      if (n.e.rotation) rot = S.clone().multiply(m4(bodyToEcliptic(n.e.rotation, this.jd))).multiply(B);
      else if (n.e.orientation) rot = S.clone().multiply(m4(n.e.orientation(this.jd, this.at))).multiply(n.e.kind === 'spacecraft' ? new THREE.Matrix4() : B);
      if (rot) n.frame.quaternion.setFromRotationMatrix(rot);
      for (const m of n.mats) {
        if (m.uniforms['uSun']) m.uniforms['uSun'].value.copy(sunScene);
        if (m.uniforms['uCentre']) m.uniforms['uCentre'].value.copy(n.group.position);
        if (m.uniforms['uTime']) m.uniforms['uTime'].value = now / 1000;
      }
      if (n.atmo) { n.atmo.uniforms['uSun'].value.copy(sunScene); n.atmo.uniforms['uCentre'].value.copy(n.group.position); }
      if (n.e.id === 'earth') { const cl = n.mesh?.getObjectByName('clouds'); if (cl) cl.rotation.y = ((this.jd / 20) % 1) * Math.PI * 2; }
      if (n.orbit) {
        const parent = n.e.kind === 'moon' && n.e.parent ? this.at(n.e.parent) : ([0, 0, 0] as Vec3);
        toScene(vec.sub(parent, this.origin), n.orbit.position);
        // fade orbits that are vastly larger than the view, so they don't cut across a close-up
        const geo = n.orbit.geometry;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const size = geo.boundingSphere!.radius;
        const near = this.camera.position.distanceTo(this.nodes.get(this.target)!.group.position);
        const own = n.e.id === this.target ? 0.6 : 1;
        const k = Math.min(1, Math.max(0, (Math.log10(near / size) + 3.2) / 0.8)) * own;
        (n.orbit.material as THREE.LineBasicMaterial).opacity = (n.e.kind === 'moon' ? 0.3 : 0.32) * k;
        n.orbit.visible = this.showOrbits && k > 0.01;
      }
      // star-like point when the disc is under ~2 px
      const camD = tmp.copy(n.group.position).distanceTo(this.camera.position);
      const px = (n.e.radius / camD) * (this.canvas.clientHeight / (2 * Math.tan((this.camera.fov * DEG) / 2)));
      (n.point.material as THREE.PointsMaterial).opacity = Math.max(0, Math.min(1, 1.6 - px / 2));
      n.point.visible = px < 3;
      if (n.e.kind === 'spacecraft' && !n.model && camD < 30_000) this.loadModel(n);
    }
    // sunlight for 3D models
    this.sunLight.position.copy(sunScene);
    this.sunLight.target.position.set(0, 0, 0);
    this.sunLight.target.updateMatrixWorld();

    this.composer.render();
    this.updateLabels(flyingK);
    if (++this.stateTick % 6 === 0) this.emit(false);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private updateLabels(flying: number): void {
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight, v = new THREE.Vector3();
    const f = H / (2 * Math.tan((this.camera.fov * DEG) / 2));
    const screen = new Map<string, [number, number, number]>();
    for (const n of this.nodes.values()) {
      v.copy(n.group.position).project(this.camera);
      const camD = n.group.position.distanceTo(this.camera.position);
      screen.set(n.e.id, [(v.x + 1) * 0.5 * W, (1 - v.y) * 0.5 * H, v.z < 1 ? (n.e.radius / camD) * f : -1]);
    }
    const tgt = this.nodes.get(this.target)!;
    const tgtR = screen.get(this.target)![2];
    for (const n of this.nodes.values()) {
      const [x, y, r] = screen.get(n.e.id)!;
      let show = this.showLabels && r >= 0 && x > -50 && x < W + 50 && y > -20 && y < H + 20;
      if (show && n.e.parent && n.e.id !== this.selected) {
        const p = screen.get(n.e.parent)!;
        show = Math.hypot(p[0] - x, p[1] - y) > 22;
      }
      if (show && n.e.kind === 'moon' && n.e.parent !== this.target && byId.get(this.target)?.parent !== n.e.parent && n.e.id !== this.selected) {
        const p = screen.get(n.e.parent!)!;
        show = Math.hypot(p[0] - x, p[1] - y) > 60;
      }
      // hidden behind the body we are looking at
      if (show && n !== tgt && tgtR > 4) {
        const t = screen.get(this.target)!;
        const behind = n.group.position.distanceTo(this.camera.position) > tgt.group.position.distanceTo(this.camera.position);
        if (behind && Math.hypot(t[0] - x, t[1] - y) < tgtR) show = false;
      }
      if (show && r > 140 && n.e.id !== this.selected) show = false;
      const el = n.label;
      if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      el.style.display = '';
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - Math.min(r, 140)).toFixed(1)}px)`;
      el.classList.toggle('sel', n.e.id === this.selected);
    }
    void flying;
  }

  private emit(force: boolean): void {
    if (!this.opts.onState) return;
    if (!force && this.stateTick % 6 !== 0) return;
    const e = byId.get(this.fly ? this.fly.to : this.target)!;
    this.opts.onState({
      jd: this.jd,
      date: new Date((this.jd - 2440587.5) * 86_400_000),
      rate: this.rateIndex,
      paused: this.paused,
      reverse: this.reverse,
      target: e.id,
      selected: this.selected,
      distance: this.dist,
      altitude: this.dist - (e.kind === 'spacecraft' ? 0 : e.radius),
      flying: !!this.fly,
      loading: this.pending ? this.loaded / this.pending : 1,
    });
  }

  private resize(): void {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ input
  private handlers: Array<[EventTarget, string, EventListener]> = [];
  private on<K extends keyof HTMLElementEventMap>(t: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) {
    t.addEventListener(type, fn as EventListener, opts);
    this.handlers.push([t, type, fn as EventListener]);
  }
  private unbind() { for (const [t, type, fn] of this.handlers) t.removeEventListener(type, fn); }

  private bindInput(): void {
    const c = this.canvas;
    this.on(c, 'pointerdown', (e) => { c.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.moved = 0; if (this.ptrs.size === 2) this.pinch = this.pinchDist(); });
    this.on(c, 'pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      this.moved += Math.abs(dx) + Math.abs(dy);
      if (this.ptrs.size === 1) {
        this.dTheta -= dx * 0.006; this.dPhi = Math.min(Math.PI - 0.05, Math.max(0.05, this.dPhi - dy * 0.006));
        this.vT = -dx * 0.0008; this.vP = -dy * 0.0008;
      } else if (this.ptrs.size === 2) {
        const d = this.pinchDist();
        if (this.pinch) this.zoom(this.pinch / d);
        this.pinch = d;
      }
    });
    const end = (e: PointerEvent) => {
      const wasTap = this.ptrs.size === 1 && this.moved < 6;
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size < 2) this.pinch = 0;
      if (wasTap) this.pick(e.clientX, e.clientY, false);
    };
    this.on(c, 'pointerup', end);
    this.on(c, 'pointercancel', (e) => this.ptrs.delete(e.pointerId));
    this.on(c, 'dblclick', (e) => this.pick(e.clientX, e.clientY, true));
    this.on(c, 'wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }

  private pinchDist(): number {
    const [a, b] = [...this.ptrs.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }

  /** Select the body under (or nearest to) a screen point; double-click flies there. */
  private pick(cx: number, cy: number, go: boolean): void {
    const r = this.canvas.getBoundingClientRect();
    const x = cx - r.left, y = cy - r.top, W = r.width, H = r.height, v = new THREE.Vector3();
    const f = H / (2 * Math.tan((this.camera.fov * DEG) / 2));
    let best: string | null = null, bestD = 26;
    for (const n of this.nodes.values()) {
      v.copy(n.group.position).project(this.camera);
      if (v.z > 1) continue;
      const sx = (v.x + 1) * 0.5 * W, sy = (1 - v.y) * 0.5 * H;
      const rad = (n.e.radius / n.group.position.distanceTo(this.camera.position)) * f;
      const dd = Math.hypot(sx - x, sy - y) - rad;
      if (dd < bestD) { bestD = dd; best = n.e.id; }
    }
    if (!best) return;
    if (go) this.flyTo(best);
    else this.select(best);
  }
}

/** Matrix taking scene (ecliptic, y-up) directions to galactic (x → centre, z → north galactic pole). */
function eclipticSceneToGalactic(): THREE.Matrix3 {
  // equatorial → galactic (J2000), Hipparcos/ESA 1997
  const T = new THREE.Matrix3().set(-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.44482963, 0.7469822445, -0.867666149, -0.1980763734, 0.4559837762);
  const e = OBLIQUITY_J2000 * DEG, c = Math.cos(e), s = Math.sin(e);
  const eclToEq = new THREE.Matrix3().set(1, 0, 0, 0, c, -s, 0, s, c);
  const sceneToEcl = new THREE.Matrix3().set(1, 0, 0, 0, 0, -1, 0, 1, 0);
  return T.multiply(eclToEq).multiply(sceneToEcl);
}
