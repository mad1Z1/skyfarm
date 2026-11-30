import * as THREE from 'three';

export interface CameraOptions {
  /** Наклон камеры от горизонта (рад) */
  elevation: number;
  /** Поворот вокруг острова (рад) */
  azimuth: number;
  minZoom: number;
  maxZoom: number;
  /** Насколько далеко от центра острова можно увести камеру */
  maxPan: number;
}

/**
 * Изометрическая камера: угол фиксирован, двигаем точку взгляда (target) и зум.
 * Мышь: тянуть — сдвиг, колёсико — зум. Палец: тянуть — сдвиг, щипок — зум.
 */
export class IsoCameraController {
  readonly camera: THREE.OrthographicCamera;
  readonly target = new THREE.Vector3(0, -2.6, 0);
  private zoom = 1;
  private zoomGoal = 1;
  private velocity = new THREE.Vector3();
  private offset: THREE.Vector3;
  private pointers = new Map<number, { x: number; y: number }>();
  private lastMove = 0;
  private pinchDist = 0;
  private pinchZoom = 1;
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly ray = new THREE.Raycaster();

  constructor(
    private dom: HTMLElement,
    private opts: CameraOptions,
  ) {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    const e = opts.elevation;
    const a = opts.azimuth;
    this.offset = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(60);
    this.resize();
    this.bind();
  }

  /** Подгоняем «размер окна в мир» под экран: на вертикальном экране остров влезает по ширине. */
  resize() {
    const w = this.dom.clientWidth || window.innerWidth;
    const h = this.dom.clientHeight || window.innerHeight;
    const aspect = w / h;
    let halfW: number;
    let halfH: number;
    if (aspect < 1) {
      halfW = 10.8;
      halfH = halfW / aspect;
    } else {
      halfH = 13.5;
      halfW = halfH * aspect;
    }
    const c = this.camera;
    c.left = -halfW;
    c.right = halfW;
    c.top = halfH;
    c.bottom = -halfH;
    this.apply();
  }

  /** Точка на «полу» (y = 0) под экранной координатой. */
  private groundAt(x: number, y: number, out: THREE.Vector3): boolean {
    const rect = this.dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    return this.ray.ray.intersectPlane(this.plane, out) !== null;
  }

  private panBy(fromX: number, fromY: number, toX: number, toY: number) {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    if (!this.groundAt(fromX, fromY, a) || !this.groundAt(toX, toY, b)) return new THREE.Vector3();
    const d = a.sub(b);
    d.y = 0;
    this.target.add(d);
    this.clampTarget(true);
    this.apply();
    return d;
  }

  private clampTarget(soft: boolean) {
    const max = this.opts.maxPan;
    const len = Math.hypot(this.target.x, this.target.z);
    if (len <= max) return;
    // мягкая граница: можно чуть «вытянуть» за край, потом пружинит обратно
    const limit = soft ? max + (len - max) * 0.35 : max;
    const k = Math.min(len, limit) / len;
    this.target.x *= k;
    this.target.z *= k;
  }

  private setZoom(z: number) {
    this.zoom = THREE.MathUtils.clamp(z, this.opts.minZoom, this.opts.maxZoom);
  }

  private bind() {
    const el = this.dom;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.velocity.set(0, 0, 0);
      if (this.pointers.size === 2) {
        const [p1, p2] = [...this.pointers.values()];
        this.pinchDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        this.pinchZoom = this.zoom;
      }
    });

    el.addEventListener('pointermove', (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const now = performance.now();
      if (this.pointers.size === 1) {
        const d = this.panBy(prev.x, prev.y, e.clientX, e.clientY);
        const dt = Math.max(1, now - this.lastMove) / 1000;
        // скорость для инерции (сглаженная)
        this.velocity.lerp(d.divideScalar(dt), 0.5);
        this.lastMove = now;
        prev.x = e.clientX;
        prev.y = e.clientY;
      } else if (this.pointers.size === 2) {
        const [p1, p2] = [...this.pointers.values()];
        const midX0 = (p1.x + p2.x) / 2;
        const midY0 = (p1.y + p2.y) / 2;
        prev.x = e.clientX;
        prev.y = e.clientY;
        const [q1, q2] = [...this.pointers.values()];
        const dist = Math.hypot(q1.x - q2.x, q1.y - q2.y);
        if (this.pinchDist > 0) {
          this.setZoom((this.pinchZoom * dist) / this.pinchDist);
          this.zoomGoal = this.zoom;
          this.apply();
        }
        this.panBy(midX0, midY0, (q1.x + q2.x) / 2, (q1.y + q2.y) / 2);
      }
    });

    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      // если палец долго стоял на месте перед отпусканием — без инерции
      if (performance.now() - this.lastMove > 80 || this.pointers.size > 0) this.velocity.set(0, 0, 0);
      if (this.pointers.size === 1) this.pinchDist = 0;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomGoal = THREE.MathUtils.clamp(this.zoomGoal * Math.exp(-e.deltaY * 0.0015), this.opts.minZoom, this.opts.maxZoom);
      },
      { passive: false },
    );
  }

  /** Вызывается каждый кадр: инерция, плавный зум, возврат к границе. */
  update(dt: number) {
    let changed = false;
    if (this.pointers.size === 0) {
      if (this.velocity.lengthSq() > 1e-4) {
        this.target.addScaledVector(this.velocity, dt);
        this.velocity.multiplyScalar(Math.exp(-dt * 5));
        changed = true;
      }
      const len = Math.hypot(this.target.x, this.target.z);
      if (len > this.opts.maxPan) {
        const k = THREE.MathUtils.lerp(1, this.opts.maxPan / len, 1 - Math.exp(-dt * 8));
        this.target.x *= k;
        this.target.z *= k;
        this.velocity.multiplyScalar(0.8);
        changed = true;
      }
    }
    if (Math.abs(this.zoomGoal - this.zoom) > 1e-4) {
      this.setZoom(THREE.MathUtils.lerp(this.zoom, this.zoomGoal, 1 - Math.exp(-dt * 10)));
      changed = true;
    }
    if (changed) this.apply();
  }

  private apply() {
    this.camera.position.copy(this.target).add(this.offset);
    this.camera.lookAt(this.target);
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}
