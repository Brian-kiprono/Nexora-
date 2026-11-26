import React from 'react';
import { Compass, Lock, Navigation, X } from 'lucide-react';
import { HIDDEN_ARTIFACTS } from '../data/universeData';

interface CodexModalProps {
  isOpen: boolean;
  discoveredIds: string[];
  onClose: () => void;
  onWarpToArtifact: (artifactId: string) => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  isOpen,
  discoveredIds,
  onClose,
  onWarpToArtifact,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div className="w-full max-w-2xl bg-[#090D16] border border-white/14 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Cosmic Codex
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {discoveredIds.length} of {HIDDEN_ARTIFACTS.length} hidden deep-space relics cataloged
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cosmic Codex"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto nexora-scroll space-y-4">
          {HIDDEN_ARTIFACTS.map((artifact, idx) => {
            const found = discoveredIds.includes(artifact.id);
            return (
              <div
                key={artifact.id}
                className="p-4 rounded-xl bg-[#0D1322] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono tabular-nums">0{idx + 1}.</span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: found ? artifact.accentColor : '#475569',
                      }}
                    />
                    <span>{found ? artifact.classification : 'Uncharted Anomaly'}</span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-white">
                    {found ? artifact.name : 'Undiscovered Relic'}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {found ? artifact.lore : `Sensor Hint: ${artifact.sectorHint}`}
                  </p>

                  {found && (
                    <p className="text-xs font-mono text-sky-300 pt-0.5">
                      {artifact.discoveryBonus}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {found ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWarpToArtifact(artifact.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Locate Relic</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-400 bg-white/5 border border-white/10 whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Explore Space</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 border-t border-white/10 bg-[#070A12] flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            Pan and zoom across sectors to spot faint beacon halos, then click to catalog.
          </span>
        </div>
      </div>
    </div>
  );
};
