import React from 'react';
import { Compass, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  discoveredCount: number;
  totalArtifacts: number;
  isMuted: boolean;
  activeView: 'system' | 'star' | 'planet' | 'artifact';
  onToggleMute: () => void;
  onSelectSystem: () => void;
  onSelectStar: () => void;
  onOpenCodex: () => void;
  onToggleLabels: () => void;
  showLabels: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  discoveredCount,
  totalArtifacts,
  isMuted,
  activeView,
  onToggleMute,
  onSelectSystem,
  onSelectStar,
  onOpenCodex,
  onToggleLabels,
  showLabels,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-[#06080E]/88 border-b border-white/10">
      {/* Zone 1: Single text wordmark */}
      <button
        type="button"
        onClick={onSelectSystem}
        className="font-display text-lg font-bold tracking-[0.14em] text-slate-50 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 rounded-sm"
      >
        NEXORA
      </button>

      {/* Zone 2: 4 clean single-line navigation links */}
      <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
        <button
          type="button"
          onClick={onSelectStar}
          className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
            activeView === 'star'
              ? 'text-amber-300 border-amber-400'
              : 'border-transparent hover:border-slate-500'
          }`}
        >
          Helios Prime
        </button>

        <button
          type="button"
          onClick={onOpenCodex}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b border-transparent hover:border-slate-500 tabular-nums"
        >
          Cosmic Codex ({discoveredCount}/{totalArtifacts})
        </button>

        <button
          type="button"
          onClick={onToggleLabels}
          className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b ${
            showLabels
              ? 'text-sky-300 border-sky-400/70'
              : 'border-transparent hover:border-slate-500'
          }`}
        >
          {showLabels ? 'Labels On' : 'Labels Off'}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b border-transparent hover:border-slate-500"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-slate-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-sky-400" />
          )}
          <span>{isMuted ? 'Audio Muted' : 'Audio Active'}</span>
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onSelectSystem}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-200"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>System View</span>
        </button>
      </div>
    </header>
  );
};
