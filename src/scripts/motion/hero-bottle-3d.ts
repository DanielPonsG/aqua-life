/**
 * Bidón 3D del Hero (three.js), cargado bajo demanda solo en la portada.
 *
 * - Envase: sólido de revolución del perfil real (`src/lib/bottle-profile.ts`) en policarbonato
 *   azul. En escritorio con transmisión (refracción real); en móvil, translúcido sin transmisión.
 * - Agua: el mismo perfil por dentro, recortado por un plano a la altura que marca el scroll, con
 *   superficie que se mece, burbujas y chorro de llenado.
 * - Etiqueta AquaLife dibujada en un canvas desde el logo vectorial; tapa azul con anillo de sello.
 * - Sin HDR externo: reflejos con `RoomEnvironment`. Fondo transparente sobre la atmósfera del Hero.
 *
 * `hero.ts` decide si se usa (`canUse3D`, sin cargar three.js) y le pasa el estado del scroll con `setState`.
 */
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Plane,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BOTTLE_HEIGHT,
  LABEL_CENTER,
  LABEL_HEIGHT,
  NECK_RADIUS,
  WALL,
  bottleProfile,
  innerRadius,
  levelTable,
  outerRadius,
  waterProfile,
} from '@/lib/bottle-profile';
import logoUrl from '@/assets/brand/aqualife-logo.svg?url';

export interface BottleState {
  /** Fracción de llenado por volumen (0 = vacío, 1 = 20 L). */
  fill: number;
  /** Chorro de llenado (0 = cerrado, 1 = abierto). */
  stream: number;
  /** Bajada de la tapa (0 = arriba, fuera de cuadro; 1 = puesta). */
  cap: number;
  /** Pulso del sello (0–1). */
  seal: number;
  /** Giro del bidón en radianes, controlado por el scroll. */
  spin: number;
}

export interface Bottle3D {
  /** Se resuelve al dibujar el primer frame con la etiqueta cargada. */
  ready: Promise<void>;
  setState: (state: Partial<BottleState>) => void;
  /** Activa o pausa el dibujo (fuera de pantalla o pestaña oculta). */
  setActive: (active: boolean) => void;
  dispose: () => void;
}

/**
 * Encuadre: el canvas cubre la caja del bidón (`data-hero-bottle`, proporción 240:380) y se extiende
 * hacia arriba `TOP_EXTRA` veces su alto para que quepan la tapa al bajar y el chorro.
 */
export const TOP_EXTRA = 0.32;
/** Alto de escena que corresponde a la caja del bidón (incluye margen bajo la base). */
const BOX_BOTTOM = -0.22;
const BOX_TOP = BOTTLE_HEIGHT + 0.5;

const CAP_COLOR = '#1A46B0';
const SEAL_COLOR = '#2BB3E6';

const toVectors = (points: { r: number; y: number }[]) => points.map((p) => new Vector2(p.r, p.y));

/** Etiqueta: panel blanco con el logo y una ola azul abajo; el resto del giro queda transparente. */
async function createLabelTexture(maxAnisotropy: number): Promise<CanvasTexture> {
  const canvas = document.createElement('canvas');
  canvas.width = 3072;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Sin contexto 2D para la etiqueta');

  // El panel ocupa ~45 % de la vuelta y queda centrado en u = 0,25 (mira a la cámara con giro 0).
  const panelW = canvas.width * 0.45;
  const panelX = canvas.width * 0.25 - panelW / 2;
  const h = canvas.height;

  ctx.fillStyle = '#F7FBFF';
  ctx.fillRect(panelX, 0, panelW, h);

  // Ola inferior (como la etiqueta real): degradado azul con borde ondulado.
  const waveTop = h * 0.7;
  const grad = ctx.createLinearGradient(0, waveTop - 30, 0, h);
  grad.addColorStop(0, '#2BB3E6');
  grad.addColorStop(0.55, '#1E74D0');
  grad.addColorStop(1, '#16388A');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(panelX, h);
  ctx.lineTo(panelX, waveTop + 12);
  const waves = 5;
  for (let i = 0; i < waves; i += 1) {
    const x0 = panelX + (panelW / waves) * i;
    const x1 = x0 + panelW / waves;
    ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, waveTop - 26, x0 + (x1 - x0) * 0.7, waveTop + 38, x1, waveTop + 12);
  }
  ctx.lineTo(panelX + panelW, h);
  ctx.closePath();
  ctx.fill();

  // Filete superior de la ola en blanco translúcido.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(panelX, waveTop + 12);
  for (let i = 0; i < waves; i += 1) {
    const x0 = panelX + (panelW / waves) * i;
    const x1 = x0 + panelW / waves;
    ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, waveTop - 26, x0 + (x1 - x0) * 0.7, waveTop + 38, x1, waveTop + 12);
  }
  ctx.stroke();

  // Logo vectorial centrado en la zona blanca.
  const img = new Image();
  img.decoding = 'async';
  img.src = logoUrl;
  await img.decode();
  const logoH = h * 0.6;
  const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1.45;
  const logoW = logoH * ratio;
  ctx.drawImage(img, panelX + (panelW - logoW) / 2, h * 0.06, logoW, logoH);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  return texture;
}

/** Brillo de contacto bajo el bidón (degradado radial). */
function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(43,179,230,0.55)');
    g.addColorStop(0.45, 'rgba(43,179,230,0.18)');
    g.addColorStop(1, 'rgba(43,179,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createBottle3D(host: HTMLElement, options: { desktop: boolean }): Bottle3D {
  const { desktop } = options;
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-bottle-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: desktop ? 'high-performance' : 'default',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  if (desktop) renderer.transmissionResolutionScale = 0.6;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(18, 1, 0.1, 100);

  // Luz de contorno cian desde atrás y un toque frontal.
  const rim = new DirectionalLight(new Color('#7FDCFF'), 2.4);
  rim.position.set(-3, 4, -4);
  const key = new DirectionalLight(new Color('#FFFFFF'), 1.2);
  key.position.set(3, 5, 6);
  scene.add(rim, key);

  const bottle = new Group();
  scene.add(bottle);

  const disposables: { dispose: () => void }[] = [envTexture];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Envase -------------------------------------------------------------
  const shellGeometry = track(new LatheGeometry(toVectors(bottleProfile()), 128));
  const shellMaterial = track(
    desktop
      ? new MeshPhysicalMaterial({
          color: new Color('#B4D8FF'),
          transmission: 1,
          thickness: 0.3,
          roughness: 0.05,
          ior: 1.45,
          attenuationColor: new Color('#4B92EC'),
          attenuationDistance: 2.4,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.25,
          specularIntensity: 1,
        })
      : new MeshPhysicalMaterial({
          color: new Color('#8CC2FF'),
          transparent: true,
          opacity: 0.3,
          roughness: 0.06,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.6,
          depthWrite: false,
          side: FrontSide,
        }),
  );
  const shell = new Mesh(shellGeometry, shellMaterial);
  shell.renderOrder = 2;
  bottle.add(shell);

  // --- Agua (recortada por un plano horizontal) -------------------------------
  const clip = new Plane(new Vector3(0, -1, 0), 0);
  const waterMaterial = track(
    new MeshPhysicalMaterial({
      color: new Color('#1C78D6'),
      emissive: new Color('#0B3D7A'),
      emissiveIntensity: 0.4,
      roughness: 0.12,
      clearcoat: 1,
      envMapIntensity: 1.1,
      clippingPlanes: [clip],
      side: DoubleSide,
    }),
  );
  const water = new Mesh(track(new LatheGeometry(toVectors(waterProfile()), 96)), waterMaterial);
  water.renderOrder = 1;
  bottle.add(water);

  const surfaceMaterial = track(
    new MeshPhysicalMaterial({
      color: new Color('#4CB9F0'),
      emissive: new Color('#1C78D6'),
      emissiveIntensity: 0.25,
      roughness: 0.08,
      clearcoat: 1,
      envMapIntensity: 1.05,
      side: DoubleSide,
    }),
  );
  const surface = new Mesh(track(new CircleGeometry(1, 64)), surfaceMaterial);
  surface.rotation.x = -Math.PI / 2;
  surface.renderOrder = 1;
  bottle.add(surface);

  // Burbujas (opacas: así también se ven a través de la transmisión).
  const BUBBLES = desktop ? 22 : 14;
  const bubbleMaterial = track(new MeshBasicMaterial({ color: new Color('#E2F7FF') }));
  const bubbles = new InstancedMesh(track(new SphereGeometry(1, 10, 8)), bubbleMaterial, BUBBLES);
  bottle.add(bubbles);
  const bubbleSeeds = Array.from({ length: BUBBLES }, (_, i) => ({
    angle: (i * 2.399) % (Math.PI * 2),
    radius: 0.18 + ((i * 0.37) % 0.62),
    speed: 0.25 + ((i * 0.13) % 0.35),
    size: 0.018 + ((i * 0.011) % 0.026),
    offset: (i * 0.61) % 1,
  }));
  const dummy = new Object3D();

  // Chorro de llenado.
  const streamMaterial = track(
    new MeshPhysicalMaterial({
      color: new Color('#C8F3FF'),
      emissive: new Color('#7FDCFF'),
      emissiveIntensity: 0.6,
      roughness: 0.05,
      clearcoat: 1,
    }),
  );
  const stream = new Mesh(track(new CylinderGeometry(0.07, 0.07, 1, 20, 1, true)), streamMaterial);
  stream.visible = false;
  bottle.add(stream);

  // --- Etiqueta -------------------------------------------------------------
  const labelMaterial = track(
    new MeshStandardMaterial({ transparent: true, roughness: 0.42, metalness: 0, side: FrontSide }),
  );
  const labelRadius = outerRadius(LABEL_CENTER) + 0.008;
  const label = new Mesh(
    track(new CylinderGeometry(labelRadius, labelRadius, LABEL_HEIGHT, 160, 1, true)),
    labelMaterial,
  );
  label.position.y = LABEL_CENTER;
  // El panel está centrado en u = 0,25 del canvas: este giro lo deja de frente con `spin` = 0.
  label.rotation.y = -Math.PI / 2;
  label.renderOrder = 3;
  bottle.add(label);

  // --- Tapa y sello ---------------------------------------------------------
  const capGroup = new Group();
  const capMaterial = track(
    new MeshPhysicalMaterial({ color: new Color(CAP_COLOR), roughness: 0.42, clearcoat: 0.4, envMapIntensity: 0.55 }),
  );
  const capBody = new Mesh(track(new CylinderGeometry(NECK_RADIUS + 0.04, NECK_RADIUS + 0.05, 0.34, 48)), capMaterial);
  capBody.position.y = 0.17;
  const capRidge = new Mesh(track(new TorusGeometry(NECK_RADIUS + 0.05, 0.022, 10, 48)), capMaterial);
  capRidge.rotation.x = Math.PI / 2;
  capRidge.position.y = 0.04;
  const sealMaterial = track(new MeshStandardMaterial({ color: new Color(SEAL_COLOR), roughness: 0.3 }));
  const sealBand = new Mesh(track(new CylinderGeometry(NECK_RADIUS + 0.052, NECK_RADIUS + 0.056, 0.07, 48, 1, true)), sealMaterial);
  sealBand.position.y = 0.2;
  capGroup.add(capBody, capRidge, sealBand);
  capGroup.visible = false;
  bottle.add(capGroup);

  const pulseMaterial = track(
    new MeshBasicMaterial({ color: new Color(SEAL_COLOR), transparent: true, opacity: 0, depthWrite: false }),
  );
  const pulse = new Mesh(track(new TorusGeometry(0.42, 0.012, 8, 64)), pulseMaterial);
  pulse.rotation.x = Math.PI / 2;
  pulse.position.y = BOTTLE_HEIGHT + 0.12;
  bottle.add(pulse);

  // Brillo de contacto.
  const glowMaterial = track(
    new MeshBasicMaterial({ map: track(createGlowTexture()), transparent: true, depthWrite: false }),
  );
  // Más angosto que el cuadro: visto casi de canto, un plano más ancho se cortaría en los bordes.
  const glow = new Mesh(track(new PlaneGeometry(2.3, 2.3)), glowMaterial);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.01;
  scene.add(glow);

  // --- Estado y animación ---------------------------------------------------
  const sampleLevel = levelTable();
  const state: BottleState = { fill: 0.09, stream: 0, cap: 0, seal: 0, spin: 0 };
  let width = 0;
  let height = 0;
  let active = true;
  let disposed = false;
  let clockStart = performance.now();
  let frame = 0;

  const resize = (): void => {
    // Tamaño de layout (sin el `transform` de la pose, que escala el canvas ya dibujado).
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, desktop ? 1.75 : 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;

    // El canvas abarca la caja del bidón + TOP_EXTRA por arriba. Cámara apenas elevada para ver
    // la superficie del agua como elipse, con un campo de visión cerrado (casi sin deformación).
    const boxH = BOX_TOP - BOX_BOTTOM;
    const bottom = BOX_BOTTOM;
    const top = BOX_TOP + boxH * TOP_EXTRA;
    const centerY = (bottom + top) / 2;
    const halfH = (top - bottom) / 2;
    const fovRad = (camera.fov * Math.PI) / 180;
    const distance = halfH / Math.tan(fovRad / 2);
    camera.position.set(0, centerY + distance * 0.1, distance);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
  };

  const render = (): void => {
    if (disposed || !active) return;
    frame = requestAnimationFrame(render);
    const now = performance.now();
    const t = (now - clockStart) / 1000;

    // Pose: giro del scroll + un vaivén suave (la flotación la pone el CSS del contenedor).
    bottle.rotation.y = state.spin + Math.sin(t * 0.6) * 0.1;

    // Nivel del agua y superficie.
    const level = sampleLevel(state.fill);
    clip.constant = level;
    const r = innerRadius(level) * 0.995;
    const slosh = 0.02 + state.stream * 0.05 * (1 - state.cap);
    surface.position.y = level;
    surface.scale.set(r, r, 1);
    surface.rotation.x = -Math.PI / 2 + Math.sin(t * 2.1) * slosh;
    surface.rotation.y = Math.cos(t * 1.7) * slosh;
    surface.visible = r > 0.01;

    // Burbujas dentro del agua (más mientras cae el chorro).
    const bubbleRise = level - WALL;
    bubbleSeeds.forEach((b, i) => {
      const progress = (b.offset + t * b.speed * (0.6 + state.stream)) % 1;
      const y = WALL + progress * bubbleRise;
      const radius = Math.min(b.radius, innerRadius(y) * 0.85);
      dummy.position.set(Math.cos(b.angle + t * 0.2) * radius, y, Math.sin(b.angle + t * 0.2) * radius);
      const s = bubbleRise > 0.2 ? b.size * Math.sin(progress * Math.PI) : 0;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;

    // Chorro: desde arriba del cuadro hasta el agua (en móvil, más corto: arriba va el texto). El
    // borde superior del canvas se difumina con CSS (`.hero-bottle-3d`), así el chorro aparece.
    stream.visible = state.stream > 0.01;
    if (stream.visible) {
      const topY = BOX_TOP + (BOX_TOP - BOX_BOTTOM) * TOP_EXTRA * (desktop ? 1 : 0.55);
      const length = Math.max(0.01, topY - level);
      stream.scale.set(state.stream, length, state.stream);
      stream.position.y = level + length / 2;
      stream.rotation.y = -bottle.rotation.y;
    }

    // Tapa: baja desde fuera de cuadro y encaja en el cuello.
    capGroup.visible = state.cap > 0.001;
    capGroup.position.y = BOTTLE_HEIGHT - 0.2 + (1 - state.cap) * 2.2;

    // Pulso del sello.
    pulse.visible = state.seal > 0.001 && state.seal < 0.999;
    const ps = 0.7 + state.seal * 1.6;
    pulse.scale.set(ps, ps, ps);
    pulseMaterial.opacity = Math.sin(state.seal * Math.PI) * 0.9;

    glowMaterial.opacity = 0.55 + state.fill * 0.45;

    renderer.render(scene, camera);
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
  });
  resizeObserver.observe(host);
  resize();

  const ready = (async () => {
    const texture = await createLabelTexture(renderer.capabilities.getMaxAnisotropy());
    if (disposed) {
      texture.dispose();
      return;
    }
    track(texture);
    labelMaterial.map = texture;
    labelMaterial.needsUpdate = true;
    // Compila los shaders antes de mostrar el canvas (evita un tirón en el primer frame).
    await renderer.compileAsync(scene, camera);
    if (disposed) return;
    clockStart = performance.now();
    render();
  })();

  return {
    ready,
    setState(next) {
      Object.assign(state, next);
    },
    setActive(next) {
      if (disposed || next === active) return;
      active = next;
      if (active) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(frame);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as Material | Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      disposables.forEach((item) => item.dispose());
      (labelMaterial.map as Texture | null)?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

