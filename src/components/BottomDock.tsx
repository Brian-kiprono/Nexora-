import React from 'react';
import { ChevronDown, ChevronUp, Orbit, Pause, Play } from 'lucide-react';
import { PLANETS } from '../data/universeData';

interface BottomDockProps {
  selectedPlanetId: string | null;
  timeScale: number;
  showOrbits: boolean;
  isCollapsed: boolean;
  onSelectPlanet: (planetId: string) => void;
  onChangeTimeScale: (scale: number) => void;
  onToggleOrbits: () => void;
  onToggleCollapse: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  selectedPlanetId,
  timeScale,
  showOrbits,
  isCollapsed,
  onSelectPlanet,
  onChangeTimeScale,
  onToggleOrbits,
  onToggleCollapse,
}) => {
  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(960px,95vw)] transition-transform duration-300 ease-out ${
        isCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Top tab handle for Cinema / Zen mode */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Toggle Cinema Mode (H)"
          className="inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#090D16]/94 border border-white/12 rounded-t-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Cinema Mode (H)</span>
            </>
          )}
        </button>
      </div>

      {/* Unified Horizontal Control Dock */}
      <div className="bg-[#090D16]/94 border border-white/12 rounded-xl px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-3">
        {/* Planet Navigation Selector */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5 md:pb-0">
          {PLANETS.map((planet) => {
            const active = selectedPlanetId === planet.id;
            return (
              <button
                key={planet.id}
                type="button"
                onClick={() => onSelectPlanet(planet.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-slate-300 hover:text-white hover:bg-white/6 border border-transparent'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: planet.accentColor }}
                  aria-hidden="true"
                />
                <span>{planet.name}</span>
              </button>
            );
          })}
        </div>

        {/* Orbital Time & Track Controls */}
        <div className="flex items-center gap-3 shrink-0 ml-auto">
          <button
            type="button"
            onClick={() => onChangeTimeScale(timeScale === 0 ? 1 : 0)}
            aria-label={timeScale === 0 ? 'Resume Orbits' : 'Pause Orbits'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/6 hover:bg-white/12 text-slate-200 border border-white/10 transition-colors cursor-pointer"
          >
            {timeScale === 0 ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Orbital Speed</span>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={timeScale}
              onChange={(e) => onChangeTimeScale(parseFloat(e.target.value))}
              className="nexora-slider w-20"
              aria-label="Orbital Time Speed"
            />
            <span className="font-mono text-xs text-sky-300 tabular-nums w-9 text-right">
              {timeScale.toFixed(1)}x
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleOrbits}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showOrbits
                ? 'bg-sky-500/15 text-sky-300 border-sky-400/30'
                : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>Orbits</span>
          </button>
        </div>
      </div>
    </div>
  );
};
