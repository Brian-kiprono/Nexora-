import React from 'react';
import { Sun, X } from 'lucide-react';
import { CENTRAL_STAR } from '../data/universeData';

interface StarInspectorProps {
  onClose: () => void;
}

export const StarInspector: React.FC<StarInspectorProps> = ({ onClose }) => {
  return (
    <aside className="fixed top-18 right-5 z-30 w-[min(380px,92vw)] bg-[#090D16]/94 border border-white/12 rounded-2xl shadow-2xl overflow-hidden">
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10">
        <div>
          <div className="text-xs text-amber-300 font-medium">
            Central Star · {CENTRAL_STAR.spectralClass}
          </div>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-400" />
            <span>{CENTRAL_STAR.name}</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Star Inspector"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-5">
        <p className="text-sm text-slate-300 leading-relaxed">
          {CENTRAL_STAR.summary}
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div>
            <div className="text-xs text-slate-400">Photosphere Temp</div>
            <div className="font-mono text-base font-semibold text-white tabular-nums mt-0.5">
              {CENTRAL_STAR.surfaceTempK}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Bolometric Luminosity</div>
            <div className="font-mono text-base font-semibold text-white tabular-nums mt-0.5">
              {CENTRAL_STAR.luminositySolar}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Stellar Mass</div>
            <div className="font-mono text-base font-semibold text-white tabular-nums mt-0.5">
              {CENTRAL_STAR.massSolar}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Shader Pipeline</div>
            <div className="font-mono text-base font-semibold text-amber-300 mt-0.5">
              3D FBM Plasma
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          Return to System Overview
        </button>
      </div>
    </aside>
  );
};
