import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  HIDDEN_ARTIFACTS,
  PLANETS,
  PlanetShaderParams,
} from './data/universeData';
import { ProjectedLabel, UniverseEngine } from './universe/UniverseEngine';
import { cosmicAudio } from './audio/cosmicAudio';
import { TopBar } from './components/TopBar';
import { BottomDock } from './components/BottomDock';
import { PlanetInspector } from './components/PlanetInspector';
import { StarInspector } from './components/StarInspector';
import { CodexModal } from './components/CodexModal';

const STORAGE_KEY = 'nexora_discovered_artifacts_v1';

function loadDiscoveredArtifacts(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<UniverseEngine | null>(null);

  const [activeView, setActiveView] = useState<'system' | 'star' | 'planet' | 'artifact'>('system');
  const [selectedPlanetId, setSelectedPlanetId] = useState<string | null>(null);
  const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(() => loadDiscoveredArtifacts());
  const [discoveryBanner, setDiscoveryBanner] = useState<string | null>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [timeScale, setTimeScale] = useState(1.0);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [isCodexOpen, setIsCodexOpen] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<{
    id: string;
    name: string;
    type: 'planet' | 'star' | 'artifact';
  } | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [contextLost, setContextLost] = useState(false);

  const [shaderParamsMap, setShaderParamsMap] = useState<Record<string, PlanetShaderParams>>(() => {
    const map: Record<string, PlanetShaderParams> = {};
    PLANETS.forEach((p) => {
      map[p.id] = { ...p.defaultShaderParams };
    });
    return map;
  });

  const handleSelectPlanet = useCallback((planetId: string) => {
    setSelectedPlanetId(planetId);
    setSelectedArtifactId(null);
    setActiveView('planet');
    engineRef.current?.focusPlanet(planetId);
    cosmicAudio.playWarpWhoosh();
  }, []);

  const handleSelectStar = useCallback(() => {
    setSelectedPlanetId(null);
    setSelectedArtifactId(null);
    setActiveView('star');
    engineRef.current?.focusStar();
    cosmicAudio.playSelectChime(432);
  }, []);

  const handleSelectSystem = useCallback(() => {
    setSelectedPlanetId(null);
    setSelectedArtifactId(null);
    setActiveView('system');
    engineRef.current?.focusSystemView();
    cosmicAudio.playSelectChime(396);
  }, []);

  const handleDiscoverArtifact = useCallback((artifactId: string) => {
    setSelectedPlanetId(null);
    setSelectedArtifactId(artifactId);
    setActiveView('artifact');

    setDiscoveredIds((prev) => {
      const isNew = !prev.includes(artifactId);
      const next = isNew ? [...prev, artifactId] : prev;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      if (isNew) {
        const found = HIDDEN_ARTIFACTS.find((a) => a.id === artifactId);
        if (found) {
          setDiscoveryBanner(`Cataloged Relic: ${found.name}`);
          cosmicAudio.playDiscoveryChord();
        }
      } else {
        cosmicAudio.playSelectChime(528);
      }
      return next;
    });
  }, []);

  // Auto-dismiss discovery notification after 4.5s
  useEffect(() => {
    if (!discoveryBanner) return;
    const t = window.setTimeout(() => setDiscoveryBanner(null), 4500);
    return () => window.clearTimeout(t);
  }, [discoveryBanner]);

  // Mount Three.js UniverseEngine once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialFound = loadDiscoveredArtifacts();
    const engine = new UniverseEngine(
      container,
      {
        onSelectPlanet: (id) => {
          setSelectedPlanetId(id);
          setSelectedArtifactId(null);
          setActiveView('planet');
          cosmicAudio.playWarpWhoosh();
        },
        onSelectStar: () => {
          setSelectedPlanetId(null);
          setSelectedArtifactId(null);
          setActiveView('star');
          cosmicAudio.playSelectChime(432);
        },
        onDiscoverArtifact: handleDiscoverArtifact,
        onHoverTarget: setHoveredTarget,
        onLabelsUpdate: setLabels,
        onContextLost: () => setContextLost(true),
      },
      initialFound
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      cosmicAudio.dispose();
    };
  }, [handleDiscoverArtifact]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setCinemaMode((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isCodexOpen) {
          setIsCodexOpen(false);
        } else {
          handleSelectSystem();
        }
      } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (PLANETS[idx]) {
          handleSelectPlanet(PLANETS[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectPlanet, handleSelectSystem, isCodexOpen]);

  const selectedPlanet = useMemo(
    () => PLANETS.find((p) => p.id === selectedPlanetId) || null,
    [selectedPlanetId]
  );

  const selectedArtifact = useMemo(
    () => HIDDEN_ARTIFACTS.find((a) => a.id === selectedArtifactId) || null,
    [selectedArtifactId]
  );

  const handleToggleMute = () => {
    const nextMuted = cosmicAudio.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      cosmicAudio.playSelectChime(528);
    }
  };

  const handleTimeScaleChange = (scale: number) => {
    setTimeScale(scale);
    engineRef.current?.setTimeScale(scale);
  };

  const handleToggleOrbits = () => {
    setShowOrbits((prev) => {
      const next = !prev;
      engineRef.current?.setShowOrbits(next);
      return next;
    });
  };

  const handleUpdateShaderParams = (planetId: string, params: PlanetShaderParams) => {
    setShaderParamsMap((prev) => ({ ...prev, [planetId]: params }));
    engineRef.current?.updatePlanetShaderParams(planetId, params);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#06080E] text-slate-100">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Projected 3D Labels Layer */}
      {showLabels && !cinemaMode && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {labels.map((lbl) => {
            if (!lbl.visible) return null;
            const isSelected =
              (lbl.type === 'planet' && selectedPlanetId === lbl.id) ||
              (lbl.type === 'star' && activeView === 'star') ||
              (lbl.type === 'artifact' && selectedArtifactId === lbl.id);

            return (
              <div
                key={`${lbl.type}-${lbl.id}`}
                style={{
                  transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
                }}
                className="absolute top-0 left-0 will-change-transform"
              >
                <div
                  className={`flex flex-col items-center transition-opacity duration-150 ${
                    isSelected ? 'opacity-100' : 'opacity-80'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium tracking-wide whitespace-nowrap px-1.5 py-0.5 rounded bg-[#06080E]/75 border ${
                      isSelected
                        ? 'text-white border-white/25'
                        : 'text-slate-200 border-white/10'
                    }`}
                  >
                    {lbl.name}
                  </span>
                  <span
                    className="w-px h-2.5 mt-0.5"
                    style={{ backgroundColor: lbl.accentColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080E] p-6">
          <div className="max-w-md text-center space-y-3 bg-[#0D1322] border border-white/12 p-6 rounded-2xl">
            <h2 className="font-display text-xl font-semibold text-white">
              WebGL Context Interrupted
            </h2>
            <p className="text-sm text-slate-300">
              Your browser suspended the 3D graphics context. Reload the page to re-initialize the Nexora universe engine.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 cursor-pointer"
            >
              Reload Universe
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Bar */}
      {!cinemaMode && (
        <TopBar
          discoveredCount={discoveredIds.length}
          totalArtifacts={HIDDEN_ARTIFACTS.length}
          isMuted={isMuted}
          activeView={activeView}
          onToggleMute={handleToggleMute}
          onSelectSystem={handleSelectSystem}
          onSelectStar={handleSelectStar}
          onOpenCodex={() => setIsCodexOpen(true)}
          onToggleLabels={() => setShowLabels((v) => !v)}
          showLabels={showLabels}
        />
      )}

      {/* Discovery Toast Banner */}
      {discoveryBanner && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-xl bg-[#0B1220] border border-sky-400/40 shadow-2xl flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-xs font-medium text-white whitespace-nowrap">
            {discoveryBanner}
          </span>
        </div>
      )}

      {/* Subtle Hover Hint when pointing at an interactive 3D body */}
      {hoveredTarget && !cinemaMode && (
        <div className="fixed top-18 left-5 z-20 px-3 py-1.5 rounded-lg bg-[#090D16]/90 border border-white/12 text-xs text-slate-200 pointer-events-none">
          Click to inspect <span className="font-semibold text-white">{hoveredTarget.name}</span>
        </div>
      )}

      {/* Quiet System Overview Welcome Header (only in System View) */}
      {activeView === 'system' && !cinemaMode && !hoveredTarget && (
        <div className="fixed top-18 left-5 z-20 max-w-xs pointer-events-none space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white text-balance">
            Helios Prime System
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Drag to orbit, scroll to zoom, and click any planet or uncharted deep-space signal to explore.
          </p>
        </div>
      )}

      {/* Planet Dossier & Interactive Experiment Drawer */}
      {activeView === 'planet' && selectedPlanet && !cinemaMode && (
        <PlanetInspector
          planet={selectedPlanet}
          shaderParams={shaderParamsMap[selectedPlanet.id]}
          onUpdateShaderParams={handleUpdateShaderParams}
          onAetherisRelayChange={(inc, phase) =>
            engineRef.current?.setAetherisRelayState(inc, phase)
          }
          onVeridiaExperimentChange={(shift, bio) =>
            engineRef.current?.setVeridiaExperiment(shift, bio)
          }
          onChronosExperimentChange={(disp, storm) =>
            engineRef.current?.setChronosExperiment(disp, storm)
          }
          onObsidianCipherChange={(angles, manual) =>
            engineRef.current?.setObsidianCipherAngles(angles, manual)
          }
          onLuminaPulse={(intensity, scale) => {
            engineRef.current?.triggerLuminaCymaticPulse(intensity, scale);
            setShaderParamsMap((prev) => ({
              ...prev,
              lumina: { ...prev.lumina, noiseScale: scale },
            }));
          }}
          onSelectPlanet={handleSelectPlanet}
          onClose={handleSelectSystem}
        />
      )}

      {/* Helios Prime Inspector */}
      {activeView === 'star' && !cinemaMode && (
        <StarInspector onClose={handleSelectSystem} />
      )}

      {/* Discovered Artifact Inspector */}
      {activeView === 'artifact' && selectedArtifact && !cinemaMode && (
        <aside className="fixed top-18 right-5 z-30 w-[min(360px,92vw)] bg-[#090D16]/94 border border-white/12 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10">
            <div>
              <div className="text-xs text-sky-300 font-medium">
                Cataloged Relic · {selectedArtifact.classification}
              </div>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                {selectedArtifact.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleSelectSystem}
              aria-label="Close Relic Inspector"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              {selectedArtifact.lore}
            </p>
            <div className="text-xs font-mono text-emerald-300">
              {selectedArtifact.discoveryBonus}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsCodexOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/14 border border-white/10 transition-colors cursor-pointer"
              >
                Open Codex
              </button>
              <button
                type="button"
                onClick={handleSelectSystem}
                className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 transition-colors cursor-pointer"
              >
                System View
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomDock
        selectedPlanetId={selectedPlanetId}
        timeScale={timeScale}
        showOrbits={showOrbits}
        isCollapsed={cinemaMode}
        onSelectPlanet={handleSelectPlanet}
        onChangeTimeScale={handleTimeScaleChange}
        onToggleOrbits={handleToggleOrbits}
        onToggleCollapse={() => setCinemaMode((prev) => !prev)}
      />

      {/* Cosmic Codex Modal */}
      <CodexModal
        isOpen={isCodexOpen}
        discoveredIds={discoveredIds}
        onClose={() => setIsCodexOpen(false)}
        onWarpToArtifact={(id) => {
          engineRef.current?.discoverAndFocusArtifact(id);
        }}
      />
    </div>
  );
}
