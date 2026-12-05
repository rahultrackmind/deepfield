/**
 * A small N-body integrator for 2D gravity experiments.
 *
 * Uses kick-drift-kick leapfrog (velocity Verlet): second order, symplectic,
 * so energy errors stay bounded over long runs instead of drifting away
 * the way they do with simple Euler steps.
 */
export interface Body {
  name: string;
  /** kg */
  m: number;
  /** position, m */
  x: number;
  y: number;
  /** velocity, m/s */
  vx: number;
  vy: number;
  /** physical radius, m (used for collisions) */
  r: number;
  color: string;
  /** fixed bodies are not moved (still attract others) */
  fixed?: boolean;
}

export interface NBodyOptions {
  /** gravitational constant in the units of the bodies (default SI) */
  g?: number;
  /** Plummer softening length; avoids infinite forces in close passes */
  softening?: number;
  /** merge bodies that touch (conserving mass and momentum) */
  merge?: boolean;
}

export class NBody {
  bodies: Body[];
  time = 0;
  readonly g: number;
  readonly eps2: number;
  readonly merge: boolean;
  private ax: Float64Array;
  private ay: Float64Array;
  /** names of bodies that merged during the last step */
  mergedLastStep: string[] = [];

  constructor(bodies: Body[], opts: NBodyOptions = {}) {
    this.bodies = bodies.map((b) => ({ ...b }));
    this.g = opts.g ?? 6.6743e-11;
    this.eps2 = (opts.softening ?? 0) ** 2;
    this.merge = opts.merge ?? true;
    this.ax = new Float64Array(this.bodies.length);
    this.ay = new Float64Array(this.bodies.length);
    this.accelerations();
  }

  /** Recompute accelerations for the current positions. */
  accelerations(): void {
    const b = this.bodies,
      n = b.length;
    if (this.ax.length !== n) {
      this.ax = new Float64Array(n);
      this.ay = new Float64Array(n);
    }
    this.ax.fill(0);
    this.ay.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = b[j].x - b[i].x,
          dy = b[j].y - b[i].y;
        const d2 = dx * dx + dy * dy + this.eps2;
        const inv = this.g / (d2 * Math.sqrt(d2));
        this.ax[i] += dx * inv * b[j].m;
        this.ay[i] += dy * inv * b[j].m;
        this.ax[j] -= dx * inv * b[i].m;
        this.ay[j] -= dy * inv * b[i].m;
      }
    }
  }

  /** Acceleration currently acting on body i. */
  acceleration(i: number): [number, number] {
    return [this.ax[i], this.ay[i]];
  }

  /** Advance by dt seconds with one leapfrog step. */
  step(dt: number): void {
    const b = this.bodies;
    for (let i = 0; i < b.length; i++) {
      if (b[i].fixed) continue;
      b[i].vx += 0.5 * dt * this.ax[i];
      b[i].vy += 0.5 * dt * this.ay[i];
      b[i].x += dt * b[i].vx;
      b[i].y += dt * b[i].vy;
    }
    this.accelerations();
    for (let i = 0; i < b.length; i++) {
      if (b[i].fixed) continue;
      b[i].vx += 0.5 * dt * this.ax[i];
      b[i].vy += 0.5 * dt * this.ay[i];
    }
    this.time += dt;
    this.mergedLastStep = this.merge ? this.collide() : [];
  }

  /**
   * Largest safe step right now: a small fraction of the shortest
   * free-fall time between any pair, η·sqrt(d³ / G(mᵢ+mⱼ)).
   */
  safeDt(eta = 0.02): number {
    const b = this.bodies;
    let best = Infinity;
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const d2 = (b[j].x - b[i].x) ** 2 + (b[j].y - b[i].y) ** 2 + this.eps2;
        const t = Math.sqrt(
          (d2 * Math.sqrt(d2)) / (this.g * (b[i].m + b[j].m) || 1e-300),
        );
        if (t < best) best = t;
      }
    return eta * best;
  }

  /**
   * Advance by T using adaptive sub-steps (never larger than safeDt), so close
   * encounters such as a gravity assist are resolved. Returns steps taken.
   */
  advanceAdaptive(T: number, maxSteps = 20_000, eta = 0.02): number {
    let left = T,
      n = 0;
    while (left > 0 && n < maxSteps) {
      const dt = Math.min(left, this.safeDt(eta));
      this.step(dt);
      left -= dt;
      n++;
    }
    return n;
  }

  /** Advance by total time T using n equal sub-steps. */
  advance(T: number, n: number): void {
    const dt = T / n;
    for (let k = 0; k < n; k++) this.step(dt);
  }

  private collide(): string[] {
    const b = this.bodies,
      out: string[] = [];
    for (let i = 0; i < b.length; i++) {
      for (let j = i + 1; j < b.length; j++) {
        const dx = b[j].x - b[i].x,
          dy = b[j].y - b[i].y;
        if (dx * dx + dy * dy > (b[i].r + b[j].r) ** 2) continue;
        const [big, small] = b[i].m >= b[j].m ? [b[i], b[j]] : [b[j], b[i]];
        const M = big.m + small.m;
        if (!big.fixed) {
          big.vx = (big.vx * big.m + small.vx * small.m) / M;
          big.vy = (big.vy * big.m + small.vy * small.m) / M;
          big.x = (big.x * big.m + small.x * small.m) / M;
          big.y = (big.y * big.m + small.y * small.m) / M;
        }
        big.r = Math.cbrt(big.r ** 3 + small.r ** 3);
        big.m = M;
        out.push(small.name);
        b.splice(b.indexOf(small), 1);
        j = i;
      }
    }
    if (out.length) this.accelerations();
    return out;
  }

  /** Total kinetic + potential energy (J). Conserved by the physics. */
  energy(): number {
    const b = this.bodies;
    let k = 0,
      u = 0;
    for (let i = 0; i < b.length; i++) {
      k += 0.5 * b[i].m * (b[i].vx ** 2 + b[i].vy ** 2);
      for (let j = i + 1; j < b.length; j++) {
        const d = Math.sqrt(
          (b[j].x - b[i].x) ** 2 + (b[j].y - b[i].y) ** 2 + this.eps2,
        );
        u -= (this.g * b[i].m * b[j].m) / d;
      }
    }
    return k + u;
  }

  /** Total angular momentum about the origin (kg m^2/s). Conserved by the physics. */
  angularMomentum(): number {
    return this.bodies.reduce((s, b) => s + b.m * (b.x * b.vy - b.y * b.vx), 0);
  }

  /** Centre-of-mass position and velocity. */
  centreOfMass() {
    let M = 0,
      x = 0,
      y = 0,
      vx = 0,
      vy = 0;
    for (const b of this.bodies) {
      M += b.m;
      x += b.m * b.x;
      y += b.m * b.y;
      vx += b.m * b.vx;
      vy += b.m * b.vy;
    }
    return { m: M, x: x / M, y: y / M, vx: vx / M, vy: vy / M };
  }
}
