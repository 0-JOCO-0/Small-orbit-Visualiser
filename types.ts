export interface Complex {
  re: number;
  im: number;
}

export interface Viewport {
  x: number; // center x
  y: number; // center y
  scale: number; // width in complex units
}

export enum Theme {
  ACADEMIC = 'ACADEMIC',
  NEON = 'NEON',
  INFERNO = 'INFERNO',
  FATOU = 'FATOU',
}

export interface AppConfig {
  c: Complex; // The constant in z^2 + c
  exponent: number; // The 'd' in z^d + c
  maxIter: number;
  resolution: number; // 0.5 to 2.0 multiplier
  smallOrbitN: number; // Common N for forward and backward
  showPeriodic: boolean;
  periodicPeriodLimit: number;
}

export interface SavedConfig {
  id: string;
  name: string;
  config: AppConfig;
  timestamp: number;
}

export interface PointData {
  z: Complex;
  type: 'start' | 'small-orbit' | 'periodic-attracting' | 'periodic-repelling' | 'periodic-neutral';
  period?: number;
}