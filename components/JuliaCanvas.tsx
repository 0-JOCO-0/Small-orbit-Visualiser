import React, { useRef, useEffect, useState, useCallback } from 'react';
import { AppConfig, PointData, Viewport, Theme, Complex } from '../types';
import { generateJuliaData, computeSmallOrbit, findPeriodicPoints } from '../utils/dynamics';
import { screenToComplex, complexToScreen, distSq, calculateGreensFunction } from '../utils/math';

interface Props {
  config: AppConfig;
  theme: Theme;
  isMultiSelect: boolean;
  seeds: Complex[];
  setSeeds: React.Dispatch<React.SetStateAction<Complex[]>>;
  onOrbitsCalculated?: (count: number) => void;
  viewport: Viewport;
  setViewport: React.Dispatch<React.SetStateAction<Viewport>>;
}

export const JuliaCanvas: React.FC<Props> = ({ 
  config, 
  theme, 
  isMultiSelect, 
  seeds, 
  setSeeds, 
  onOrbitsCalculated,
  viewport,
  setViewport
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null); 
  const [bgImage, setBgImage] = useState<ImageBitmap | null>(null);
  
  const [orbitPoints, setOrbitPoints] = useState<PointData[]>([]);
  const [hoverInfo, setHoverInfo] = useState<{ pos: {x:number, y:number}, z: Complex, greens: number } | null>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [lastMouse, setLastMouse] = useState({ x: 0, y: 0 });
  
  // 1. Render Background (Julia Set)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width; 
    const h = canvas.height;
    
    const timer = setTimeout(() => {
      const rawData = generateJuliaData(
        w, h, 
        { re: viewport.x, im: viewport.y }, 
        viewport.scale, 
        config.c, 
        config.exponent, 
        config.maxIter,
        theme
      );
      const imageData = new ImageData(rawData, w, h);
      createImageBitmap(imageData).then(bmp => setBgImage(bmp));
    }, 10);

    return () => clearTimeout(timer);
  }, [config.c, config.exponent, config.maxIter, config.resolution, viewport, theme]);

  // 2. Paint Background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bgImage, 0, 0);
  }, [bgImage]);

  // 3. Recompute Orbits
  useEffect(() => {
    let allPoints: PointData[] = [];
    seeds.forEach(seed => {
      const points = computeSmallOrbit(seed, config.c, config.exponent, config.smallOrbitN);
      allPoints = allPoints.concat(points);
    });
    setOrbitPoints(allPoints);
    if(onOrbitsCalculated) onOrbitsCalculated(allPoints.length);
  }, [seeds, config.c, config.exponent, config.smallOrbitN, onOrbitsCalculated]);

  // 4. Draw Overlay
  const drawOverlay = useCallback(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    const center = { re: viewport.x, im: viewport.y };
    
    // Draw Orbit Points
    ctx.fillStyle = theme === Theme.ACADEMIC ? '#b45309' : '#fbbf24'; 
    
    for (const pt of orbitPoints) {
      if (pt.type !== 'small-orbit') continue;
      const pos = complexToScreen(pt.z, w, h, center, viewport.scale);
      if (pos.x < -10 || pos.x > w + 10 || pos.y < -10 || pos.y > h + 10) continue;
      ctx.beginPath();
      ctx.rect(pos.x - 1, pos.y - 1, 2, 2); 
      ctx.fill();
    }

    // Draw Seeds
    for (const pt of orbitPoints) {
      if (pt.type !== 'start') continue;
      const pos = complexToScreen(pt.z, w, h, center, viewport.scale);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5, 0, Math.PI*2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#000';
      ctx.stroke();
    }

    // Draw Periodic Points
    if (config.showPeriodic) {
      // Recompute periodic points based on current limit
      const periodic = findPeriodicPoints(config.c, config.exponent, config.periodicPeriodLimit);
      
      periodic.forEach(pt => {
        const pos = complexToScreen(pt.z, w, h, center, viewport.scale);
        if (pos.x < -20 || pos.x > w + 20 || pos.y < -20 || pos.y > h + 20) return;

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 6, 0, Math.PI*2);
        ctx.lineWidth = 3;
        
        if (pt.type === 'periodic-attracting') ctx.strokeStyle = '#4ade80';
        else if (pt.type === 'periodic-repelling') ctx.strokeStyle = '#f43f5e';
        else ctx.strokeStyle = '#facc15';
        
        ctx.stroke();
        
        // Only label low periods to avoid clutter
        if (pt.period && pt.period <= 2) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px sans-serif';
          ctx.strokeStyle = 'black';
          ctx.lineWidth = 2;
          ctx.strokeText(`P${pt.period}`, pos.x + 8, pos.y - 8);
          ctx.fillText(`P${pt.period}`, pos.x + 8, pos.y - 8);
        }
      });
    }

    // Hover Tooltip
    if (hoverInfo) {
      const { pos, z, greens } = hoverInfo;
      
      // Draw crosshair
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pos.x, 0); ctx.lineTo(pos.x, h);
      ctx.moveTo(0, pos.y); ctx.lineTo(w, pos.y);
      ctx.stroke();

      // Draw tooltip box
      const tipW = 180;
      const tipH = 60;
      let tipX = pos.x + 10;
      let tipY = pos.y + 10;
      if (tipX + tipW > w) tipX = pos.x - tipW - 10;
      if (tipY + tipH > h) tipY = pos.y - tipH - 10;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.fillRect(tipX, tipY, tipW, tipH);
      ctx.strokeRect(tipX, tipY, tipW, tipH);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.fillText(`z: ${z.re.toFixed(4)} ${z.im >= 0 ? '+' : ''}${z.im.toFixed(4)}i`, tipX + 8, tipY + 20);
      ctx.fillText(`G(z): ${greens.toFixed(4)}`, tipX + 8, tipY + 40);
    }

  }, [orbitPoints, config.showPeriodic, config.periodicPeriodLimit, config.c, config.exponent, viewport, theme, hoverInfo]);

  useEffect(() => {
    drawOverlay();
  }, [drawOverlay]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.shiftKey) {
      setIsDragging(true);
      setLastMouse({ x: e.clientX, y: e.clientY });
    } else {
      const rect = overlayRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const w = overlayRef.current?.width || 800;
      const h = overlayRef.current?.height || 600;
      
      const z0 = screenToComplex(x, y, w, h, { re: viewport.x, im: viewport.y }, viewport.scale);
      
      // DESELECT LOGIC: Check if close to an existing seed
      const CLICK_THRESHOLD = 0.05 * viewport.scale; // Adjust sensitivity
      const clickedSeedIndex = seeds.findIndex(s => distSq(s, z0) < CLICK_THRESHOLD * CLICK_THRESHOLD);

      if (clickedSeedIndex >= 0) {
        // Remove existing seed
        const newSeeds = [...seeds];
        newSeeds.splice(clickedSeedIndex, 1);
        setSeeds(newSeeds);
      } else {
        // Add new seed
        if (isMultiSelect || e.ctrlKey || e.metaKey) {
          setSeeds(prev => [...prev, z0]);
        } else {
          setSeeds([z0]);
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // Pan logic
    if (isDragging) {
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      setLastMouse({ x: e.clientX, y: e.clientY });
      const w = overlayRef.current?.width || 1;
      const pixelScale = viewport.scale / w;
      setViewport(prev => ({
        ...prev,
        x: prev.x - dx * pixelScale,
        y: prev.y + dy * pixelScale,
      }));
      return;
    }

    // Hover logic
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const w = overlayRef.current?.width || 800;
    const h = overlayRef.current?.height || 600;
    const z = screenToComplex(x, y, w, h, { re: viewport.x, im: viewport.y }, viewport.scale);
    const greens = calculateGreensFunction(z, config.c, config.exponent);
    
    setHoverInfo({ pos: {x, y}, z, greens });
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setHoverInfo(null);
  };

  const handleMouseUp = () => setIsDragging(false);
  
  const handleWheel = (e: React.WheelEvent) => {
    const zoomFactor = 1.1;
    setViewport(prev => ({
      ...prev,
      scale: e.deltaY > 0 ? prev.scale * zoomFactor : prev.scale / zoomFactor
    }));
  };

  return (
    <div className="relative shadow-2xl border-4 border-slate-800 rounded-lg overflow-hidden cursor-crosshair" style={{ width: 800, height: 600 }}>
      <canvas ref={canvasRef} width={800} height={600} className="absolute top-0 left-0" />
      <canvas
        ref={overlayRef}
        width={800}
        height={600}
        className="absolute top-0 left-0 z-10"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
      />
      <div className="absolute bottom-4 right-4 bg-black/70 text-white text-xs px-2 py-1 rounded pointer-events-none select-none">
        <p>Shift+Drag or Arrows to Pan • Scroll or +/- to Zoom</p>
        <p>Click Point to Remove • Multi-Select: {isMultiSelect ? 'ON' : 'OFF'}</p>
      </div>
    </div>
  );
};