/**
 * Modified Bessel functions I0, I1, K0, K1 (polynomial approximations,
 * Abramowitz & Stegun 9.8.1–9.8.8, |error| < 2e-7 relative).
 * The `e` versions are exponentially scaled so products like I0·K0 stay
 * finite at large x: i0e(x) = I0(x)e^-x, k0e(x) = K0(x)e^x.
 */
function poly(t: number, c: number[]): number {
  let s = 0;
  for (let i = c.length - 1; i >= 0; i--) s = s * t + c[i];
  return s;
}

export function i0e(x: number): number {
  const ax = Math.abs(x);
  if (ax <= 3.75) {
    const t = (x / 3.75) ** 2;
    return (
      poly(
        t,
        [1, 3.5156229, 3.0899424, 1.2067492, 0.2659732, 0.0360768, 0.0045813],
      ) * Math.exp(-ax)
    );
  }
  const t = 3.75 / ax;
  return (
    poly(
      t,
      [
        0.39894228, 0.01328592, 0.00225319, -0.00157565, 0.00916281,
        -0.02057706, 0.02635537, -0.01647633, 0.00392377,
      ],
    ) / Math.sqrt(ax)
  );
}

export function i1e(x: number): number {
  const ax = Math.abs(x);
  let r: number;
  if (ax <= 3.75) {
    const t = (x / 3.75) ** 2;
    r =
      ax *
      poly(
        t,
        [
          0.5, 0.87890594, 0.51498869, 0.15084934, 0.02658733, 0.00301532,
          0.00032411,
        ],
      ) *
      Math.exp(-ax);
  } else {
    const t = 3.75 / ax;
    r =
      poly(
        t,
        [
          0.39894228, -0.03988024, -0.00362018, 0.00163801, -0.01031555,
          0.02282967, -0.02895312, 0.01787654, -0.00420059,
        ],
      ) / Math.sqrt(ax);
  }
  return x < 0 ? -r : r;
}

export function k0e(x: number): number {
  if (x <= 2) {
    const u = (x / 2) ** 2;
    const i0 = i0e(x) * Math.exp(x);
    return (
      (-Math.log(x / 2) * i0 +
        poly(
          u,
          [
            -0.57721566, 0.4227842, 0.23069756, 0.0348859, 0.00262698,
            0.0001075, 0.0000074,
          ],
        )) *
      Math.exp(x)
    );
  }
  const t = 2 / x;
  return (
    poly(
      t,
      [
        1.25331414, -0.07832358, 0.02189568, -0.01062446, 0.00587872,
        -0.0025154, 0.00053208,
      ],
    ) / Math.sqrt(x)
  );
}

export function k1e(x: number): number {
  if (x <= 2) {
    const u = (x / 2) ** 2;
    const i1 = i1e(x) * Math.exp(x);
    return (
      ((x * Math.log(x / 2) * i1 +
        poly(
          u,
          [
            1, 0.15443144, -0.67278579, -0.18156897, -0.01919402, -0.00110404,
            -0.00004686,
          ],
        )) /
        x) *
      Math.exp(x)
    );
  }
  const t = 2 / x;
  return (
    poly(
      t,
      [
        1.25331414, 0.23498619, -0.0365562, 0.01504268, -0.00780353, 0.00325614,
        -0.00068245,
      ],
    ) / Math.sqrt(x)
  );
}

export const besselI0 = (x: number) => i0e(x) * Math.exp(Math.abs(x));
export const besselI1 = (x: number) => i1e(x) * Math.exp(Math.abs(x));
export const besselK0 = (x: number) => k0e(x) * Math.exp(-x);
export const besselK1 = (x: number) => k1e(x) * Math.exp(-x);
