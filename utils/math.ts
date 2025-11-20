import { Complex } from '../types';

export const add = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const sub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const mul = (a: Complex, b: Complex): Complex => ({ 
  re: a.re * b.re - a.im * b.im, 
  im: a.re * b.im + a.im * b.re 
});

export const magSq = (z: Complex): number => z.re * z.re + z.im * z.im;
export const distSq = (a: Complex, b: Complex): number => magSq(sub(a, b));

// z^d + c
export const polynomial = (z: Complex, c: Complex, d: number): Complex => {
  // Convert to polar
  const r = Math.sqrt(magSq(z));
  const theta = Math.atan2(z.im, z.re);
  
  // r^d * e^(i * d * theta)
  const r_d = Math.pow(r, d);
  const theta_d = theta * d;
  
  const z_d = {
    re: r_d * Math.cos(theta_d),
    im: r_d * Math.sin(theta_d)
  };
  
  return add(z_d, c);
};

// Derivative f'(z) = d * z^(d-1)
export const polynomialDerivative = (z: Complex, d: number): Complex => {
  if (d === 0) return { re: 0, im: 0 };
  if (d === 1) return { re: 1, im: 0 };
  
  const r = Math.sqrt(magSq(z));
  const theta = Math.atan2(z.im, z.re);
  
  const coeff = d * Math.pow(r, d - 1);
  const newTheta = (d - 1) * theta;
  
  return {
    re: coeff * Math.cos(newTheta),
    im: coeff * Math.sin(newTheta)
  };
};

// Inverse of z^d + c -> w.  z^d = w - c. z = (w-c)^(1/d)
// Returns all d roots
export const inversePolynomial = (w: Complex, c: Complex, d: number): Complex[] => {
  const base = sub(w, c);
  const r = Math.sqrt(magSq(base));
  const theta = Math.atan2(base.im, base.re);
  
  const roots: Complex[] = [];
  const r_root = Math.pow(r, 1/d);
  
  for(let k = 0; k < d; k++) {
    const theta_k = (theta + 2 * Math.PI * k) / d;
    roots.push({
      re: r_root * Math.cos(theta_k),
      im: r_root * Math.sin(theta_k)
    });
  }
  return roots;
};

export const screenToComplex = (sx: number, sy: number, w: number, h: number, center: Complex, scale: number): Complex => {
  const aspectRatio = w / h;
  const rangeX = scale;
  const rangeY = scale / aspectRatio;
  
  return {
    re: center.re + (sx / w - 0.5) * rangeX,
    im: center.im - (sy / h - 0.5) * rangeY // Canvas Y is inverted relative to Cartesian
  };
};

export const complexToScreen = (z: Complex, w: number, h: number, center: Complex, scale: number): {x: number, y: number} => {
  const aspectRatio = w / h;
  const rangeX = scale;
  const rangeY = scale / aspectRatio;

  return {
    x: ((z.re - center.re) / rangeX + 0.5) * w,
    y: (0.5 - (z.im - center.im) / rangeY) * h
  };
};

// Green's Function G(z) = lim_{n->inf} log|f^n(z)| / d^n
// Approximation for large n: log|z_n| / d^n
export const calculateGreensFunction = (z: Complex, c: Complex, d: number, maxIter: number = 100): number => {
  let current = z;
  const escapeR = 1000.0;
  let i = 0;
  for (; i < maxIter; i++) {
    const m2 = magSq(current);
    if (m2 > escapeR * escapeR) {
       const logMod = 0.5 * Math.log(m2);
       return logMod / Math.pow(d, i);
    }
    current = polynomial(current, c, d);
  }
  return 0; // Bounded (in Filled Julia Set)
};

// HSL to RGB conversion for coloring
export const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  let r, g, b;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
};