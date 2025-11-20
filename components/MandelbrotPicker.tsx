import React, { useRef, useEffect, useState } from 'react';
import { generateMandelbrotData } from '../utils/dynamics';
import { screenToComplex, complexToScreen } from '../utils/math';
import { Complex } from '../types';

interface Props {
  currentC: Complex;
  exponent: number;
  onPick: (c: Complex) => void;
}

const WIDTH = 150;
const HEIGHT = 150;

export const MandelbrotPicker: React.FC<Props> = ({ currentC, exponent, onPick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageData, setImageData] = useState<ImageData | null>(null);

  useEffect(() => {
    // Generate whenever exponent changes
    const data = generateMandelbrotData(WIDTH, HEIGHT, exponent);
    setImageData(new ImageData(data, WIDTH, HEIGHT));
  }, [exponent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageData) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.putImageData(imageData, 0, 0);

    // Draw current C marker
    const center = { re: -0.5, im: 0 };
    const scale = 3.2;
    const pos = complexToScreen(currentC, WIDTH, HEIGHT, center, scale);

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f43f5e'; // Red dot
    ctx.fill();

  }, [imageData, currentC]);

  const handleClick = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const c = screenToComplex(x, y, WIDTH, HEIGHT, { re: -0.5, im: 0 }, 3.2);
    onPick(c);
  };

  return (
    <div className="flex flex-col items-center space-y-2">
      <label className="text-xs text-slate-400 uppercase tracking-wider font-bold">
        {exponent === 2 ? 'Parameter Space (M-Set)' : `Multibrot (d=${exponent})`}
      </label>
      <canvas 
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        onClick={handleClick}
        className="rounded border border-slate-600 cursor-crosshair shadow-lg bg-black"
      />
      <div className="text-xs font-mono text-slate-400">
        c = {currentC.re.toFixed(3)} {currentC.im >= 0 ? '+' : '-'} {Math.abs(currentC.im).toFixed(3)}i
      </div>
    </div>
  );
};