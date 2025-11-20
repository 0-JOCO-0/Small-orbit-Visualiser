import React, { useState, useEffect, useRef } from 'react';
import { Controls } from './components/Controls';
import { JuliaCanvas } from './components/JuliaCanvas';
import { AppConfig, Theme, Complex, Viewport } from './types';

// Robust LaTeX wrapper
const Latex: React.FC<{ children: string, displayMode?: boolean }> = ({ children, displayMode = false }) => {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const render = () => {
      if (!containerRef.current) return;
      if ((window as any).katex) {
        try {
          (window as any).katex.render(children, containerRef.current, { 
            throwOnError: false,
            displayMode: displayMode
          });
        } catch (e) {
          console.warn("KaTeX error", e);
          containerRef.current.innerText = children;
        }
      } else {
        // Fallback text if KaTeX never loads (though it should)
        containerRef.current.innerText = children;
      }
    };

    // Immediate attempt
    render();

    // Polling just in case script is slow
    const interval = setInterval(() => {
      if ((window as any).katex) {
        render();
        clearInterval(interval);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [children, displayMode]);

  return <span ref={containerRef} className={displayMode ? "block my-2 text-center" : "font-serif"} />;
};

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(Theme.NEON);
  const [pointCount, setPointCount] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [seeds, setSeeds] = useState<Complex[]>([]);

  // Lifted viewport state for global control
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, scale: 3.0 });

  const [config, setConfig] = useState<AppConfig>({
    c: { re: -0.8, im: 0.156 }, 
    exponent: 2,
    maxIter: 50,
    resolution: 1.0,
    smallOrbitN: 10, 
    showPeriodic: true,
    periodicPeriodLimit: 1,
  });

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Undo: Ctrl+Z or Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        setSeeds(prev => prev.slice(0, -1));
        return;
      }

      // Reset View: R
      if (e.key.toLowerCase() === 'r') {
        setViewport({ x: 0, y: 0, scale: 3.0 });
        return;
      }

      // Zoom: + / -
      if (e.key === '=' || e.key === '+') {
         setViewport(v => ({ ...v, scale: v.scale / 1.2 }));
      }
      if (e.key === '-' || e.key === '_') {
         setViewport(v => ({ ...v, scale: v.scale * 1.2 }));
      }

      // Pan: Arrows
      const panAmount = 0.1 * viewport.scale;
      if (e.key === 'ArrowUp') setViewport(v => ({ ...v, y: v.y + panAmount }));
      if (e.key === 'ArrowDown') setViewport(v => ({ ...v, y: v.y - panAmount }));
      if (e.key === 'ArrowLeft') setViewport(v => ({ ...v, x: v.x - panAmount }));
      if (e.key === 'ArrowRight') setViewport(v => ({ ...v, x: v.x + panAmount }));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewport.scale]);

  return (
    <div className="flex h-screen w-full bg-scientific-dark overflow-hidden">
      <Controls 
        config={config} 
        setConfig={setConfig} 
        theme={theme} 
        setTheme={setTheme}
        pointCount={pointCount}
        isMultiSelect={isMultiSelect}
        setIsMultiSelect={setIsMultiSelect}
        clearOrbits={() => setSeeds([])}
        undoLastOrbit={() => setSeeds(prev => prev.slice(0, -1))}
        resetView={() => setViewport({ x: 0, y: 0, scale: 3.0 })}
        toggleHelp={() => setShowHelp(true)}
      />
      
      <main className="flex-1 flex items-center justify-center bg-slate-900 relative p-4">
        <JuliaCanvas 
          config={config} 
          theme={theme} 
          isMultiSelect={isMultiSelect}
          seeds={seeds}
          setSeeds={setSeeds}
          onOrbitsCalculated={setPointCount}
          viewport={viewport}
          setViewport={setViewport}
        />
      </main>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-scientific-panel max-w-2xl w-full rounded-lg shadow-2xl border border-slate-700 text-slate-200 p-8 relative flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl"
            >
              &times;
            </button>
            
            <h2 className="text-2xl font-bold text-scientific-accent mb-4 font-mono">Definitions & Concepts</h2>
            
            <div className="space-y-6 overflow-y-auto pr-4 scrollbar-thin flex-1">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Small Orbit</h3>
                <div className="text-sm text-slate-400 leading-relaxed space-y-2">
                  <p>
                    In arithmetic dynamics, specifically for polynomial maps <Latex>f(z) = z^d + c</Latex>, the <strong>Small Orbit</strong> of a point <Latex>{`\\alpha`}</Latex> (often related to the Grand Orbit) is the set of points <Latex>{`\\beta`}</Latex> that eventually map to the same value as <Latex>{`\\alpha`}</Latex> after the same number of iterations.
                  </p>
                  <div className="bg-slate-800/50 p-3 rounded border border-slate-700">
                    <Latex displayMode={true}>{`\\beta \\in SO(\\alpha) \\iff \\exists n \\in \\mathbb{N} : f^n(\\alpha) = f^n(\\beta)`}</Latex>
                  </div>
                  <p>
                    Since <Latex>{`f^n(\\beta) = f^n(\\alpha)`}</Latex> implies <Latex>{`f^{n+1}(\\beta) = f^{n+1}(\\alpha)`}</Latex>, the set of points satisfying this for <Latex>N</Latex> is contained in the set for <Latex>N+1</Latex>. 
                    Calculating this set for a large <Latex>N</Latex> effectively captures the union of these sets.
                  </p>
                  <p>
                    <strong>Visual Interpretation:</strong> For points in the basin of attraction of infinity, the Small Orbit points lie on the same <em>equipotential curve</em> (level set of the Green's function <Latex>{`G(z)`}</Latex>) as <Latex>{`\\alpha`}</Latex>.
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Julia Set <Latex>J(f)</Latex></h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                   The Julia set is the boundary of the set of points whose orbits remain bounded under iteration. It is the locus of chaotic dynamics and exhibits self-similarity. The complement is the Fatou set, where dynamics are stable.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Periodic Points</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Points <Latex>z</Latex> such that <Latex>f^p(z) = z</Latex>. The multiplier <Latex>{`\\lambda = (f^p)'(z)`}</Latex> determines geometric stability:
                </p>
                <ul className="list-disc ml-5 text-sm text-slate-400 mt-2 space-y-1">
                  <li><span className="text-green-400 font-medium">Attracting</span>: <Latex>{`|\\lambda| < 1`}</Latex> (Stable basin)</li>
                  <li><span className="text-red-400 font-medium">Repelling</span>: <Latex>{`|\\lambda| > 1`}</Latex> (Lies in <Latex>J(f)</Latex>)</li>
                  <li><span className="text-yellow-400 font-medium">Neutral</span>: <Latex>{`|\\lambda| = 1`}</Latex> (Parabolic or Siegel)</li>
                </ul>
              </div>

              <div className="bg-slate-800/30 p-4 rounded text-sm text-slate-400">
                <h4 className="text-white font-semibold mb-1">Keyboard Controls</h4>
                <ul className="list-disc ml-4 space-y-1">
                  <li><strong>R</strong>: Reset View</li>
                  <li><strong>Arrow Keys</strong>: Pan</li>
                  <li><strong>+/-</strong>: Zoom In/Out</li>
                  <li><strong>Ctrl+Z</strong>: Undo last point</li>
                  <li><strong>Shift + Drag</strong>: Pan (Mouse)</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex justify-end pt-4 border-t border-slate-700">
              <button 
                onClick={() => setShowHelp(false)}
                className="px-4 py-2 bg-scientific-accent text-black font-semibold rounded hover:bg-sky-400 transition-colors shadow-lg shadow-sky-900/20"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;