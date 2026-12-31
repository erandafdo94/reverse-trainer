import * as THREE from 'three';
import { CAR, NOSE, TAIL, type Pose } from '../sim/car';
import type { Obstacle } from '../sim/collision';
import type { Layout } from '../lessons/layout';
import { MIRRORS, type MirrorName } from './mirrors';

/** Three.js uses x right, y up and z towards the viewer, so the ground plan's y becomes -z. */
const INSIDE_ONLY = 1;
const BODY = 2;
const EYE = { ahead: 1.35, left: -0.36, height: 1.25 };
const LOOK_LEFT = (9 * Math.PI) / 180;
const LOOK_DOWN = (-9 * Math.PI) / 180;
const SLOW_FRAME_MS = 40;
const FRAMES_TO_JUDGE = 40;
const NAMES = Object.keys(MIRRORS) as MirrorName[];

type MirrorBoxes = Record<MirrorName, DOMRect>;

const paint = (color: string) => new THREE.MeshLambertMaterial({ color });

function box(length: number, height: number, width: number, material: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(length, height, width), material);
}

function groundTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#56616b';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 ? '#4b555f' : '#626e78';
    ctx.fillRect((i * 97) % 256, (i * 53 + ((i * i) % 211)) % 256, 3, 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(40, 40);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function obstacleMesh({ kind, x, y, width, height }: Obstacle): THREE.Object3D {
  const group = new THREE.Group();
  group.position.set(x + width / 2, 0, -(y + height / 2));
  if (kind === 'cone') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.7, 16), paint('#ff7a1a'));
    cone.position.y = 0.35;
    group.add(cone);
  } else if (kind === 'car') {
    const body = box(width, 0.65, height, paint('#8fa3b5'));
    body.position.y = 0.55;
    const cabin =
      width > height
        ? box(width * 0.5, 0.5, height - 0.25, paint('#2b3640'))
        : box(width - 0.25, 0.5, height * 0.5, paint('#2b3640'));
    cabin.position.y = 1.12;
    group.add(body, cabin);
  } else {
    const wall = box(width, 1.1, height, paint('#d9ddd9'));
    wall.position.y = 0.55;
    const cap = box(width + 0.02, 0.12, height + 0.02, paint('#c8452f'));
    cap.position.y = 1.06;
    group.add(wall, cap);
  }
  return group;
}

function flatRect(
  rect: { x: number; y: number; width: number; height: number },
  color: string,
  height: number,
  opacity = 1,
) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(rect.width, rect.height),
    new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(rect.x + rect.width / 2, height, -(rect.y + rect.height / 2));
  return mesh;
}

function carBody(): THREE.Mesh {
  const side = new THREE.Shape([
    new THREE.Vector2(TAIL, 0.3),
    new THREE.Vector2(NOSE, 0.3),
    new THREE.Vector2(NOSE, 0.68),
    new THREE.Vector2(2.3, 0.88),
    new THREE.Vector2(TAIL, 0.88),
  ]);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(side, { depth: 2 * CAR.halfWidth, bevelEnabled: false }),
    paint('#ffd23f'),
  );
  body.position.z = -CAR.halfWidth;
  body.layers.set(BODY);
  return body;
}

function carInterior(): THREE.Group {
  const dark = paint('#20272e');
  const seat = paint('#39434d');
  const group = new THREE.Group();
  const add = (mesh: THREE.Mesh, ahead: number, height: number, left: number) => {
    mesh.position.set(ahead, height, -left);
    group.add(mesh);
  };
  const beam = (from: THREE.Vector3, to: THREE.Vector3, thickness: number) => {
    const mesh = box(from.distanceTo(to), thickness, thickness, dark);
    mesh.position.copy(from).add(to).divideScalar(2);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      to.clone().sub(from).normalize(),
    );
    group.add(mesh);
  };
  add(box(2.6, 0.02, 1.5, dark), 0.75, 0.885, 0);
  add(box(0.4, 0.09, 1.56, dark), 2.02, 0.92, 0);
  add(box(2, 0.05, 1.5, dark), 0.6, 1.62, 0);
  for (const left of [0.78, -0.78]) {
    beam(new THREE.Vector3(2.25, 0.88, -left), new THREE.Vector3(1.6, 1.62, -left), 0.07);
    beam(new THREE.Vector3(-0.62, 0.88, -left), new THREE.Vector3(-0.35, 1.62, -left), 0.1);
  }
  for (const left of [0.38, -0.38]) add(box(0.1, 0.18, 0.26, seat), -0.05, 0.98, left);
  group.traverse((child) => child.layers.set(INSIDE_ONLY));
  return group;
}

interface MirrorView {
  camera: THREE.PerspectiveCamera;
  target: THREE.WebGLRenderTarget;
  scene: THREE.Scene;
}

export class SeatView {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly car = new THREE.Group();
  private readonly eye = new THREE.PerspectiveCamera(58, 1, 0.05, 120);
  private readonly mirrors: Record<MirrorName, MirrorView>;
  private readonly flat = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1);
  private world = new THREE.Group();
  private pixelRatio = Math.min(2, window.devicePixelRatio);
  private lastFrame = 0;
  private slowFrames = 0;

  /** Throws when the device has no WebGL. */
  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.autoClear = false;
    this.scene.background = new THREE.Color('#b9d7ea');

    const sun = new THREE.DirectionalLight('#ffffff', 1.8);
    sun.position.set(6, 12, 4);
    for (const light of [new THREE.HemisphereLight('#ffffff', '#6d7a70', 2), sun]) {
      light.layers.enableAll();
      this.scene.add(light);
    }
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshLambertMaterial({ map: groundTexture() }),
    );
    ground.rotation.x = -Math.PI / 2;

    this.eye.position.set(EYE.ahead, EYE.height, -EYE.left);
    this.eye.rotation.order = 'YXZ';
    this.eye.layers.enable(INSIDE_ONLY);
    this.eye.layers.enable(BODY);
    this.car.add(carBody(), carInterior(), this.eye);
    this.mirrors = Object.fromEntries(
      NAMES.map((name) => [name, this.createMirror(name)]),
    ) as Record<MirrorName, MirrorView>;
    this.scene.add(ground, this.car, this.world);
  }

  setLayout(layout: Layout) {
    this.clear(this.world);
    this.world.add(...layout.obstacles.map(obstacleMesh));
    for (const line of layout.paint) this.world.add(flatRect(line, '#f4f6f4', 0.012));
    if (layout.finish) this.world.add(flatRect(layout.finish, '#3fae6a', 0.008, 0.5));
  }

  render(pose: Pose, lookingBack: boolean, boxes: MirrorBoxes, now: number) {
    this.easeOffWhenSlow(now);
    const { renderer, canvas } = this;
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setPixelRatio(this.pixelRatio);
    renderer.setSize(width, height, false);

    this.car.position.set(pose.x, 0, -pose.y);
    this.car.rotation.y = pose.heading;
    this.eye.aspect = width / height;
    this.eye.updateProjectionMatrix();
    this.eye.rotation.set(LOOK_DOWN, lookingBack ? Math.PI / 2 : -Math.PI / 2 + LOOK_LEFT, 0);

    for (const name of NAMES) {
      const { camera, target } = this.mirrors[name];
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(this.scene, camera);
    }
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, width, height);
    renderer.clear();
    renderer.render(this.scene, this.eye);

    const page = canvas.getBoundingClientRect();
    for (const name of NAMES) {
      const frame = boxes[name];
      renderer.setViewport(
        frame.left - page.left,
        page.bottom - frame.bottom,
        frame.width,
        frame.height,
      );
      renderer.clearDepth();
      renderer.render(this.mirrors[name].scene, this.flat);
    }
  }

  dispose() {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private createMirror(name: MirrorName): MirrorView {
    const { ahead, left, height, turn, tilt, width } = MIRRORS[name];
    const [pixelsWide, pixelsHigh] = name === 'centre' ? [640, 192] : [448, 304];
    const aspect = pixelsWide / pixelsHigh;
    const tall = 2 * Math.atan(Math.tan(width / 2) / aspect);
    const camera = new THREE.PerspectiveCamera((tall * 180) / Math.PI, aspect, 0.03, 120);
    camera.position.set(ahead, height, -left);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(tilt, Math.PI / 2 + turn, 0);
    if (name !== 'centre') camera.layers.enable(BODY);
    this.car.add(camera);

    const target = new THREE.WebGLRenderTarget(pixelsWide, pixelsHigh, {
      samples: 4,
      type: THREE.HalfFloatType,
    });
    target.texture.wrapS = THREE.RepeatWrapping;
    target.texture.repeat.x = -1;
    const scene = new THREE.Scene();
    scene.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: target.texture }),
      ),
    );
    return { camera, target, scene };
  }

  private easeOffWhenSlow(now: number) {
    const took = now - this.lastFrame;
    this.lastFrame = now;
    this.slowFrames = took > SLOW_FRAME_MS && took < 1000 ? this.slowFrames + 1 : 0;
    if (this.slowFrames > FRAMES_TO_JUDGE && this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio / 1.5);
      this.slowFrames = 0;
    }
  }

  private clear(group: THREE.Group) {
    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    });
    group.clear();
  }
}
