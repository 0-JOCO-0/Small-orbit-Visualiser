import React, { useState, useEffect } from 'react';
import { AppConfig, SavedConfig, Theme } from '../types';
import { MandelbrotPicker } from './MandelbrotPicker';

interface Props {
  config: AppConfig;
  setConfig: React.Dispatch<React.SetStateAction<AppConfig>>;
  theme: Theme;
  setTheme: (t: Theme) => void;
  pointCount: number;
  isMultiSelect: boolean;
  setIsMultiSelect: (v: boolean) => void;
  clearOrbits: () => void;
  undoLastOrbit: () => void;
  resetView: () => void;
  toggleHelp: () => void;
}

export const Controls: React.FC<Props> = ({ 
  config, 
  setConfig, 
  theme, 
  setTheme, 
  pointCount, 
  isMultiSelect, 
  setIsMultiSelect, 
  clearOrbits, 
  undoLastOrbit,
  resetView,
  toggleHelp 
}) => {
  
  const [savedConfigs, setSavedConfigs] = useState<SavedConfig[]>([]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Load saves on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('arithdynamic_saves');
      if (stored) {
        setSavedConfigs(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load saves", e);
    }
  }, []);

  const handleChange = (key: keyof AppConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const saveCurrentConfig = () => {
    const name = prompt("Name this configuration:", `P(z) d=${config.exponent} c=${config.c.re.toFixed(2)}`);
    if (!name) return;
    
    const newSave: SavedConfig = {
      id: Date.now().toString(),
      name,
      config: { ...config }, // shallow copy
      timestamp: Date.now()
    };

    const newSaves = [...savedConfigs, newSave];
    setSavedConfigs(newSaves);
    localStorage.setItem('arithdynamic_saves', JSON.stringify(newSaves));
    
    setSaveFeedback("Saved!");
    setTimeout(() => setSaveFeedback(null), 2000);
  };

  const loadConfig = (saved: SavedConfig) => {
    if(confirm(`Load configuration "${saved.name}"?`)) {
      setConfig(saved.config);
    }
  };

  const deleteConfig = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSaves = savedConfigs.filter(s => s.id !== id);
    setSavedConfigs(newSaves);
    localStorage.setItem('arithdynamic_saves', JSON.stringify(newSaves));
  };

  return (
    <div className="w-80 bg-scientific-panel border-r border-slate-700 p-6 flex flex-col h-full overflow-y-auto text-slate-200 font-sans scrollbar-thin">
      <div className="mb-6">
        <h1 className="text-xl font-bold font-mono text-scientific-accent mb-1">ArithDynamic</h1>
        <h2 className="text-xs text-slate-500 uppercase tracking-wider">Small Orbit Visualizer</h2>
      </div>

      <div className="space-y-6">
        {/* Polynomial Params */}
        <section>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-slate-300">Polynomial f(z)</h3>
            <button 
              onClick={resetView} 
              title="Reset View (Key: R)"
              className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-0.5 rounded text-white transition-colors"
            >
              Reset View
            </button>
          </div>
          
          <div className="p-3 bg-slate-800/50 rounded mb-4 flex justify-center items-baseline">
            <span className="font-mono text-lg text-scientific-accent">
              z<sup className="text-xs">{config.exponent}</sup> + c
            </span>
          </div>

          <MandelbrotPicker 
            currentC={config.c}
            exponent={config.exponent}
            onPick={(c) => handleChange('c', c)}
          />
          
          <div className="mt-4 grid grid-cols-2 gap-2">
             <div>
                <label className="text-xs text-slate-400">Real (c)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={config.c.re}
                  onChange={(e) => handleChange('c', { ...config.c, re: parseFloat(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-mono"
                />
             </div>
             <div>
                <label className="text-xs text-slate-400">Imag (c)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={config.c.im}
                  onChange={(e) => handleChange('c', { ...config.c, im: parseFloat(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-mono"
                />
             </div>
          </div>

          <div className="mt-4">
            <label className="text-xs text-slate-400 flex justify-between">
              <span>Degree (d)</span>
              <span className="font-mono">{config.exponent}</span>
            </label>
            <input 
              type="range" min="2" max="5" step="1"
              value={config.exponent}
              onChange={(e) => handleChange('exponent', parseInt(e.target.value))}
              className="w-full accent-scientific-accent h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </section>

        <hr className="border-slate-700" />

        {/* Orbit Controls */}
        <section>
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Orbit Settings</h3>
          
          <div className="space-y-3">
            <div className="flex space-x-2">
               <button 
                  onClick={() => setIsMultiSelect(!isMultiSelect)}
                  className={`flex-1 py-1 px-2 rounded text-xs font-medium border transition-colors ${
                    isMultiSelect 
                      ? 'bg-scientific-accent text-slate-900 border-scientific-accent' 
                      : 'bg-transparent border-slate-600 text-slate-400 hover:text-white'
                  }`}
               >
                 {isMultiSelect ? 'Multi: ON' : 'Multi: OFF'}
               </button>
            </div>
            
            <div className="flex space-x-2">
               <button 
                  onClick={undoLastOrbit}
                  disabled={pointCount === 0}
                  title="Undo Last Point (Ctrl+Z)"
                  className="flex-1 px-2 py-1 rounded text-xs font-medium border border-slate-600 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
               >
                 Undo
               </button>
               <button 
                  onClick={clearOrbits}
                  disabled={pointCount === 0}
                  className="flex-1 px-2 py-1 rounded text-xs font-medium border border-red-900/50 text-red-400 hover:bg-red-900/20 transition-colors disabled:opacity-50"
               >
                 Clear All
               </button>
            </div>

            <div>
              <label className="text-xs text-slate-400 flex justify-between mb-2">
                <span>Iterations (N)</span>
                <span className="font-mono text-scientific-accent">{config.smallOrbitN}</span>
              </label>
              <input 
                type="range" min="1" max="12" step="1"
                value={config.smallOrbitN}
                onChange={(e) => handleChange('smallOrbitN', parseInt(e.target.value))}
                className="w-full accent-scientific-accent h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            
            <div className="flex items-center justify-between bg-slate-800 p-2 rounded">
              <span className="text-xs text-slate-300">Total Points</span>
              <span className="font-mono text-scientific-accent text-sm">{pointCount}</span>
            </div>
          </div>
        </section>

        <hr className="border-slate-700" />

        {/* Visualization Settings */}
        <section>
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Display</h3>
          
          <div className="space-y-3">
             <div className="flex items-center justify-between">
               <div className="flex items-center space-x-2">
                 <input 
                   type="checkbox" 
                   id="showPeriodic"
                   checked={config.showPeriodic}
                   onChange={(e) => handleChange('showPeriodic', e.target.checked)}
                   className="rounded bg-slate-700 border-slate-600 accent-scientific-accent"
                 />
                 <label htmlFor="showPeriodic" className="text-sm text-slate-300">Periodic Points</label>
               </div>
             </div>
             
             {config.showPeriodic && (
               <div className="pl-6">
                  <label className="text-xs text-slate-400 flex justify-between">
                    <span>Max Period</span>
                    <span className="font-mono">{config.periodicPeriodLimit}</span>
                  </label>
                  <input 
                    type="range" min="1" max="5" step="1"
                    value={config.periodicPeriodLimit}
                    onChange={(e) => handleChange('periodicPeriodLimit', parseInt(e.target.value))}
                    className="w-full accent-scientific-accent h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  />
               </div>
             )}

             <div>
               <label className="text-xs text-slate-400 mb-1 block">Color Theme</label>
               <select 
                 value={theme} 
                 onChange={(e) => setTheme(e.target.value as Theme)}
                 className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm"
               >
                 {Object.values(Theme).map(t => (
                   <option key={t} value={t}>{t}</option>
                 ))}
               </select>
             </div>

             <div>
              <label className="text-xs text-slate-400 flex justify-between">
                <span>Julia Max Iter</span>
                <span className="font-mono">{config.maxIter}</span>
              </label>
              <input 
                type="range" min="10" max="200" step="10"
                value={config.maxIter}
                onChange={(e) => handleChange('maxIter', parseInt(e.target.value))}
                className="w-full accent-scientific-accent h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        </section>

        <hr className="border-slate-700" />

         {/* Snapshots */}
         <section>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-slate-300">Snapshots</h3>
            <button onClick={saveCurrentConfig} className="text-xs text-scientific-accent hover:underline flex items-center">
              {saveFeedback ? <span className="text-green-400 font-bold">{saveFeedback}</span> : "+ Save"}
            </button>
          </div>
          
          {savedConfigs.length === 0 && (
            <div className="text-xs text-slate-600 italic">No saved configurations.</div>
          )}

          <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
            {savedConfigs.map(s => (
              <div 
                key={s.id} 
                onClick={() => loadConfig(s)}
                className="group flex justify-between items-center bg-slate-800/50 hover:bg-slate-800 p-2 rounded cursor-pointer border border-transparent hover:border-slate-600 transition-all"
              >
                <span className="text-xs text-slate-300 truncate w-32">{s.name}</span>
                <button 
                  onClick={(e) => deleteConfig(s.id, e)}
                  className="text-xs text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
        
        <div className="mt-auto pt-4">
           <button 
             onClick={toggleHelp}
             className="w-full py-2 px-4 border border-slate-600 rounded text-sm text-slate-400 hover:text-white hover:border-scientific-accent transition-colors"
           >
             Definitions & Help
           </button>
        </div>

      </div>
    </div>
  );
};