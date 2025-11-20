import { Complex, Theme, PointData } from '../types';
import { add, mul, sub, magSq, polynomial, inversePolynomial, hslToRgb, polynomialDerivative, distSq } from './math';

// Generate the background pixels for the Julia Set
export const generateJuliaData = (
  width: number,
  height: number,
  center: Complex,
  scale: number,
  c: Complex,
  exponent: number,
  maxIter: number,
  theme: Theme
): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * 4);
  const aspectRatio = width / height;
  const rangeX = scale;
  const rangeY = scale / aspectRatio;
  
  const minRe = center.re - rangeX / 2;
  const maxIm = center.im + rangeY / 2;
  const stepRe = rangeX / width;
  const stepIm = rangeY / height;

  const rEscapeSq = 4.0; // Escape radius squared

  for (let y = 0; y < height; y++) {
    const zIm = maxIm - y * stepIm;
    for (let x = 0; x < width; x++) {
      const zRe = minRe + x * stepRe;
      
      let zr = zRe;
      let zi = zIm;
      let iter = 0;
      
      // Optimized loop for z^2 + c
      if (exponent === 2) {
        while (zr*zr + zi*zi < rEscapeSq && iter < maxIter) {
          const temp = zr*zr - zi*zi + c.re;
          zi = 2 * zr * zi + c.im;
          zr = temp;
          iter++;
        }
      } else {
        // General case z^d + c
        let current: Complex = { re: zr, im: zi };
        while (magSq(current) < rEscapeSq && iter < maxIter) {
          current = polynomial(current, c, exponent);
          iter++;
        }
        zr = current.re;
        zi = current.im;
        iter = (magSq(current) < rEscapeSq) ? maxIter : iter;
      }

      const idx = (y * width + x) * 4;
      let color: [number, number, number];

      if (iter === maxIter) {
        // Inside the set
        if (theme === Theme.ACADEMIC) color = [0, 0, 0];
        else if (theme === Theme.NEON) color = [20, 20, 30]; // Dark interior
        else if (theme === Theme.FATOU) color = [255, 255, 255];
        else color = [0, 0, 0];
      } else {
        // Outside (Escaping)
        const absZ = Math.sqrt(zr*zr + zi*zi);
        const safeAbsZ = absZ < 1 ? 2 : absZ; 
        const smooth = iter + 1 - Math.log(Math.log(safeAbsZ)) / Math.log(exponent);
        
        if (theme === Theme.ACADEMIC) {
          const val = 255 - Math.floor((iter / maxIter) * 255);
          color = [val, val, val];
        } else if (theme === Theme.NEON) {
           const h = 0.5 + (smooth / maxIter) * 0.5; 
           const safeH = isNaN(h) ? 0.5 : h;
           color = hslToRgb(safeH, 1.0, 0.5);
        } else if (theme === Theme.INFERNO) {
           const h = 0.0 + (smooth / maxIter) * 0.3;
           const safeH = isNaN(h) ? 0 : h;
           color = hslToRgb(safeH, 1.0, 0.4);
        } else if (theme === Theme.FATOU) {
           const val = 240 + Math.floor((iter/maxIter) * 15);
           color = [val, val, val];
        } else {
           color = [100, 100, 100];
        }
      }

      data[idx] = color[0];
      data[idx + 1] = color[1];
      data[idx + 2] = color[2];
      data[idx + 3] = 255;
    }
  }
  return data;
};


export const generateMandelbrotData = (
  width: number,
  height: number,
  exponent: number,
  maxIter: number = 50
): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * 4);
  const center = { re: -0.5, im: 0 };
  const scale = 3.2; 
  
  const aspectRatio = width / height;
  const rangeX = scale;
  const rangeY = scale / aspectRatio;
  
  const minRe = center.re - rangeX / 2;
  const maxIm = center.im + rangeY / 2;
  const stepRe = rangeX / width;
  const stepIm = rangeY / height;

  for (let y = 0; y < height; y++) {
    const cIm = maxIm - y * stepIm;
    for (let x = 0; x < width; x++) {
      const cRe = minRe + x * stepRe;
      const c: Complex = { re: cRe, im: cIm };
      
      let z: Complex = { re: 0, im: 0 };
      let iter = 0;
      
      if (exponent === 2) {
        let zr = 0, zi = 0;
        while (zr*zr + zi*zi < 4.0 && iter < maxIter) {
          const temp = zr*zr - zi*zi + cRe;
          zi = 2 * zr * zi + cIm;
          zr = temp;
          iter++;
        }
        z.re = zr; z.im = zi;
      } else {
        while (magSq(z) < 4.0 && iter < maxIter) {
          z = polynomial(z, c, exponent);
          iter++;
        }
      }

      const idx = (y * width + x) * 4;
      const val = iter === maxIter ? 0 : Math.floor((iter / maxIter) * 255);
      data[idx] = val === 0 ? 20 : val;     
      data[idx + 1] = val === 0 ? 30 : val; 
      data[idx + 2] = val === 0 ? 50 : 255; 
      data[idx + 3] = 255;
    }
  }
  return data;
};

/**
 * Calculates the Small Orbit of z0.
 */
export const computeSmallOrbit = (
  z0: Complex,
  c: Complex,
  exponent: number,
  n: number
): PointData[] => {
  const results: PointData[] = [];
  
  // 1. Forward
  let target = z0;
  let actualSteps = 0;
  const SAFETY_CAP_SQ = 1e20; 

  for (let i = 0; i < n; i++) {
    if (magSq(target) > SAFETY_CAP_SQ) break;
    target = polynomial(target, c, exponent);
    actualSteps++;
  }

  if (actualSteps === 0) return [{ z: z0, type: 'start' }];

  // 2. Backward
  let currentLayer: Complex[] = [target];
  
  // Removed hard safety cap; relying on user choice of N
  // If d is large and N is large, this will produce many points.
  
  for (let depth = 0; depth < actualSteps; depth++) {
    const nextLayer: Complex[] = [];
    for (const pt of currentLayer) {
      const roots = inversePolynomial(pt, c, exponent);
      nextLayer.push(...roots);
    }
    currentLayer = nextLayer;
  }

  results.push(...currentLayer.map(z => ({ z, type: 'small-orbit' as const })));
  results.push({ z: z0, type: 'start' });

  return results;
};

/**
 * Finds periodic points using Newton's method for f^p(z) - z = 0
 * Returns unique solutions.
 */
export const findPeriodicPoints = (
  c: Complex, 
  exponent: number, 
  maxPeriod: number
): PointData[] => {
  const results: PointData[] = [];
  const uniqueMap = new Set<string>();
  
  // Helper: Check if z is already found
  const isUnique = (z: Complex) => {
    const key = `${z.re.toFixed(4)},${z.im.toFixed(4)}`;
    if (uniqueMap.has(key)) return false;
    uniqueMap.add(key);
    return true;
  };

  // Helper: Apply Newton iteration for F(z) = f^p(z) - z
  const findRoot = (start: Complex, p: number): Complex | null => {
    let z = start;
    for(let i=0; i<15; i++) {
      let val = z;
      let der = { re: 1, im: 0 };
      
      // Calculate f^p(z) and (f^p)'(z) via Chain Rule
      // (f^n)' = f'(f^{n-1}) * ... * f'(z)
      let accumulatedDer = { re: 1, im: 0 };
      
      for(let k=0; k<p; k++) {
        const d_k = polynomialDerivative(val, exponent);
        accumulatedDer = mul(accumulatedDer, d_k);
        val = polynomial(val, c, exponent);
      }
      
      // F(z) = val - z
      const F = sub(val, z);
      if (magSq(F) < 1e-10) return z; // Converged
      
      // F'(z) = accumulatedDer - 1
      const F_prime = sub(accumulatedDer, { re: 1, im: 0 });
      if (magSq(F_prime) < 1e-10) return null; // Singularity
      
      // z_new = z - F/F'
      const delta = div(F, F_prime);
      z = sub(z, delta);
      
      if (magSq(z) > 100) return null; // Diverged
    }
    return null;
  };
  
  // Complex division helper (only needed here)
  const div = (a: Complex, b: Complex): Complex => {
    const den = b.re*b.re + b.im*b.im;
    return {
      re: (a.re*b.re + a.im*b.im) / den,
      im: (a.im*b.re - a.re*b.im) / den
    };
  };

  // Grid search for starting points
  // We perform a coarse grid search to find basins of attraction for the roots
  const grid = 8; 
  for (let period = 1; period <= maxPeriod; period++) {
    for (let x = -2; x <= 2; x += 4/grid) {
      for (let y = -2; y <= 2; y += 4/grid) {
         const root = findRoot({ re: x, im: y }, period);
         if (root && isUnique(root)) {
            // Determine stability multiplier = (f^p)'(z)
            let lambda = { re: 1, im: 0 };
            let val = root;
            for(let k=0; k<period; k++) {
               lambda = mul(lambda, polynomialDerivative(val, exponent));
               val = polynomial(val, c, exponent);
            }
            const magLambda = Math.sqrt(magSq(lambda));
            
            let type: 'periodic-attracting' | 'periodic-repelling' | 'periodic-neutral';
            if (magLambda < 0.99) type = 'periodic-attracting';
            else if (magLambda > 1.01) type = 'periodic-repelling';
            else type = 'periodic-neutral';
            
            results.push({ z: root, type, period });
         }
      }
    }
  }

  return results;
};