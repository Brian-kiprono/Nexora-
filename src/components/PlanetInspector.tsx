import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Music,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { PLANETS, PlanetData, PlanetShaderParams } from '../data/universeData';
import { cosmicAudio } from '../audio/cosmicAudio';

interface PlanetInspectorProps {
  planet: PlanetData;
  shaderParams: PlanetShaderParams;
  onUpdateShaderParams: (planetId: string, params: PlanetShaderParams) => void;
  onAetherisRelayChange: (inclinationDeg: number, phaseDeg: number) => void;
  onVeridiaExperimentChange: (terminatorShiftDeg: number, bioIntensity: number) => void;
  onChronosExperimentChange: (ringDispersion: number, stormIntensity: number) => void;
  onObsidianCipherChange: (anglesDeg: [number, number, number], manual: boolean) => void;
  onLuminaPulse: (intensity: number, frequencyScale: number) => void;
  onSelectPlanet: (planetId: string) => void;
  onClose: () => void;
}

type InspectorTab = 'overview' | 'experiment' | 'shader';

const LUMINA_NOTES = [
  { hz: 432, label: '432 Hz · Root', scale: 2.2 },
  { hz: 528, label: '528 Hz · Harmonic', scale: 3.1 },
  { hz: 639, label: '639 Hz · Resonance', scale: 4.0 },
  { hz: 741, label: '741 Hz · Clarity', scale: 4.9 },
  { hz: 852, label: '852 Hz · Crown', scale: 5.8 },
];

export const PlanetInspector: React.FC<PlanetInspectorProps> = ({
  planet,
  shaderParams,
  onUpdateShaderParams,
  onAetherisRelayChange,
  onVeridiaExperimentChange,
  onChronosExperimentChange,
  onObsidianCipherChange,
  onLuminaPulse,
  onSelectPlanet,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');

  // Experiment 1: Aetheris Orbital Relay
  const [relayInclination, setRelayInclination] = useState(18);
  const [relayPhase, setRelayPhase] = useState(40);

  // Experiment 3: Veridia Bioluminescence
  const [terminatorShift, setTerminatorShift] = useState(0);
  const [bioBloom, setBioBloom] = useState(0.85);

  // Experiment 4: Chronos Ring Resonator
  const [ringDispersion, setRingDispersion] = useState(0.5);
  const [stormVorticity, setStormVorticity] = useState(0.72);

  // Experiment 5: Obsidian Cipher Lock
  const [cipherAngles, setCipherAngles] = useState<[number, number, number]>([15, 160, 290]);
  const [cipherManual, setCipherManual] = useState(false);

  // Experiment 6: Lumina Cymatic Synth
  const [lastPlayedNote, setLastPlayedNote] = useState<number | null>(null);
  const [harmonicDepth, setHarmonicDepth] = useState(0.65);

  useEffect(() => {
    setActiveTab('overview');
    setCipherManual(false);
  }, [planet.id]);

  // Derived scores for interactive puzzles
  const aetherisLockPct = Math.max(
    0,
    Math.round(
      100 -
        (Math.abs(relayInclination - 34) * 1.4 + Math.abs(relayPhase - 140) * 0.45)
    )
  );
  const aetherisLocked = aetherisLockPct >= 92;

  const obsidianTargets: [number, number, number] = [45, 90, 135];
  const obsidianDelta =
    Math.abs(cipherAngles[0] - obsidianTargets[0]) +
    Math.abs(cipherAngles[1] - obsidianTargets[1]) +
    Math.abs(cipherAngles[2] - obsidianTargets[2]);
  const obsidianUnlocked = cipherManual && obsidianDelta <= 18;

  const currentIdx = PLANETS.findIndex((p) => p.id === planet.id);
  const prevPlanet = PLANETS[(currentIdx - 1 + PLANETS.length) % PLANETS.length];
  const nextPlanet = PLANETS[(currentIdx + 1) % PLANETS.length];

  const handleShaderField = (key: keyof PlanetShaderParams, val: number) => {
    onUpdateShaderParams(planet.id, { ...shaderParams, [key]: val });
  };

  const renderExperiment = () => {
    switch (planet.id) {
      case 'aetheris':
        return (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0D1322] border border-white/10 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Telemetry Lock</span>
                <span className="font-mono text-sky-300 tabular-nums">{aetherisLockPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${aetherisLockPct}%`,
                    backgroundColor: aetherisLocked ? '#34D399' : '#38BDF8',
                  }}
                />
              </div>
              <p className="text-xs text-slate-400 pt-1">
                {aetherisLocked
                  ? 'Signal locked onto all 3 Aetheris ground stations.'
                  : 'Align satellite inclination near 34° and phase near 140°.'}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Orbital Inclination</span>
                  <span className="font-mono text-sky-300 tabular-nums">{relayInclination}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={85}
                  value={relayInclination}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setRelayInclination(v);
                    onAetherisRelayChange(v, relayPhase);
                  }}
                  className="nexora-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Beam Phase Angle</span>
                  <span className="font-mono text-sky-300 tabular-nums">{relayPhase}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={relayPhase}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setRelayPhase(v);
                    onAetherisRelayChange(relayInclination, v);
                  }}
                  className="nexora-slider w-full"
                />
              </div>
            </div>
          </div>
        );

      case 'pyros-iv':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Dormant Crust', scale: 2.2, disp: 0.08, glow: 0.35 },
                { label: 'Active Rift', scale: 3.6, disp: 0.16, glow: 0.78 },
                { label: 'Supervolcano', scale: 5.2, disp: 0.25, glow: 1.25 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onUpdateShaderParams(planet.id, {
                      ...shaderParams,
                      noiseScale: preset.scale,
                      displacement: preset.disp,
                      secondaryIntensity: preset.glow,
                    })
                  }
                  className="px-2.5 py-2 rounded-lg text-xs font-medium bg-[#0D1322] hover:bg-white/10 text-slate-200 border border-white/10 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Voronoi Fracture Scale</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {shaderParams.noiseScale.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1.4}
                  max={6.5}
                  step={0.1}
                  value={shaderParams.noiseScale}
                  onChange={(e) => handleShaderField('noiseScale', parseFloat(e.target.value))}
                  className="nexora-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Magma Convection Output</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {(shaderParams.secondaryIntensity * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.4}
                  step={0.05}
                  value={shaderParams.secondaryIntensity}
                  onChange={(e) =>
                    handleShaderField('secondaryIntensity', parseFloat(e.target.value))
                  }
                  className="nexora-slider w-full"
                />
              </div>
            </div>
          </div>
        );

      case 'veridia':
        return (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Solar Terminator Shift</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {terminatorShift}°
                </span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={5}
                value={terminatorShift}
                onChange={(e) => {
                  const deg = Number(e.target.value);
                  setTerminatorShift(deg);
                  onVeridiaExperimentChange(deg, bioBloom);
                }}
                className="nexora-slider w-full"
              />
              <p className="text-xs text-slate-400 mt-1">
                Sweep the night hemisphere into view to reveal mycelial bioluminescence.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Bioluminescent Bloom</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {(bioBloom * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.6}
                step={0.05}
                value={bioBloom}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setBioBloom(v);
                  onVeridiaExperimentChange(terminatorShift, v);
                }}
                className="nexora-slider w-full"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setTerminatorShift(145);
                setBioBloom(1.45);
                onVeridiaExperimentChange(145, 1.45);
                cosmicAudio.playSelectChime(639);
              }}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ignite Night-Side Spore Wave</span>
            </button>
          </div>
        );

      case 'chronos-ix':
        return (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Ring Ice Dispersion</span>
                <span className="font-mono text-violet-300 tabular-nums">
                  {(ringDispersion * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={ringDispersion}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setRingDispersion(v);
                  onChronosExperimentChange(v, stormVorticity);
                }}
                className="nexora-slider w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Jet-Stream Vorticity</span>
                <span className="font-mono text-violet-300 tabular-nums">
                  {(stormVorticity * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.5}
                step={0.05}
                value={stormVorticity}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setStormVorticity(v);
                  onChronosExperimentChange(ringDispersion, v);
                }}
                className="nexora-slider w-full"
              />
            </div>

            <p className="text-xs text-slate-400">
              180 instanced ice rocklets and the Cassini ring shader update live as dispersion shifts.
            </p>
          </div>
        );

      case 'obsidian-vault':
        return (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0D1322] border border-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Cipher Target: 45° / 90° / 135°</span>
                {obsidianUnlocked ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Decrypted
                  </span>
                ) : (
                  <span className="font-mono text-sky-300 tabular-nums">
                    Delta {obsidianDelta}°
                  </span>
                )}
              </div>
            </div>

            {(['Outer Ring', 'Solar Gimbal', 'Core Ring'] as const).map((label, idx) => (
              <div key={label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">{label}</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {cipherAngles[idx]}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={5}
                  value={cipherAngles[idx]}
                  onChange={(e) => {
                    const next: [number, number, number] = [...cipherAngles] as [
                      number,
                      number,
                      number,
                    ];
                    next[idx] = Number(e.target.value);
                    setCipherAngles(next);
                    setCipherManual(true);
                    onObsidianCipherChange(next, true);
                  }}
                  className="nexora-slider w-full"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setCipherManual(false);
                onObsidianCipherChange(cipherAngles, false);
              }}
              className="w-full py-2 px-3 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-white/6 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            >
              Resume Free Gimbal Spin
            </button>
          </div>
        );

      case 'lumina':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              {LUMINA_NOTES.map((note) => (
                <button
                  key={note.hz}
                  type="button"
                  onClick={() => {
                    setLastPlayedNote(note.hz);
                    cosmicAudio.playCymaticNote(note.hz, harmonicDepth);
                    onLuminaPulse(1.0, note.scale);
                  }}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    lastPlayedNote === note.hz
                      ? 'bg-amber-400/20 text-amber-200 border-amber-400/45'
                      : 'bg-[#0D1322] hover:bg-white/8 text-slate-200 border-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Music className="w-3.5 h-3.5 text-amber-300" />
                    <span>{note.label}</span>
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    Play Tone
                  </span>
                </button>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300">Harmonic Overtone Depth</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {(harmonicDepth * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={harmonicDepth}
                onChange={(e) => setHarmonicDepth(parseFloat(e.target.value))}
                className="nexora-slider w-full"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <aside className="fixed top-18 right-5 bottom-24 z-30 w-[min(400px,92vw)] bg-[#090D16]/94 border border-white/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10 shrink-0">
        <div>
          <div className="text-xs text-slate-400 font-medium">
            {planet.designation} · {planet.category}
          </div>
          <h2 className="font-display text-2xl font-bold text-white mt-0.5 flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: planet.accentColor }}
            />
            <span>{planet.name}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Planet Inspector"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="px-5 pt-3 pb-2 border-b border-white/8 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#05070D] border border-white/8">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'experiment', label: 'Experiment' },
              { id: 'shader', label: 'Shader Lab' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white/12 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="p-5 overflow-y-auto nexora-scroll flex-1 space-y-5">
        {activeTab === 'overview' && (
          <>
            <p className="text-sm text-slate-300 leading-relaxed">{planet.summary}</p>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <h3 className="text-xs font-semibold text-slate-200">
                Architectural Highlights
              </h3>
              <ul className="space-y-1.5">
                {planet.highlights.map((item) => (
                  <li key={item} className="text-xs text-slate-400 leading-relaxed flex gap-2">
                    <span style={{ color: planet.accentColor }}>·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
              <div>
                <div className="text-xs text-slate-400">Orbital Radius</div>
                <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                  {planet.telemetry.orbitalRadiusAU}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Mean Surface Temp</div>
                <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                  {planet.telemetry.surfaceTempK}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Surface Gravity</div>
                <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                  {planet.telemetry.gravityG}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Rotation Period</div>
                <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                  {planet.telemetry.dayCycleHours}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-slate-400">Composition</div>
                <div className="font-mono text-xs text-slate-200 mt-0.5">
                  {planet.telemetry.composition}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'experiment' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                {planet.experimentTitle}
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {planet.experimentSubtitle}
              </p>
            </div>
            {renderExperiment()}
          </div>
        )}

        {activeTab === 'shader' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Sliders className="w-3.5 h-3.5 text-sky-400" />
                <span>Live GLSL Uniforms</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateShaderParams(planet.id, planet.defaultShaderParams)}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Noise Frequency</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {shaderParams.noiseScale.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={6.5}
                  step={0.1}
                  value={shaderParams.noiseScale}
                  onChange={(e) => handleShaderField('noiseScale', parseFloat(e.target.value))}
                  className="nexora-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Terrain Relief</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {shaderParams.displacement.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={0.35}
                  step={0.01}
                  value={shaderParams.displacement}
                  onChange={(e) => handleShaderField('displacement', parseFloat(e.target.value))}
                  className="nexora-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Atmosphere Scattering</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {(shaderParams.atmosphereIntensity * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.8}
                  step={0.05}
                  value={shaderParams.atmosphereIntensity}
                  onChange={(e) =>
                    handleShaderField('atmosphereIntensity', parseFloat(e.target.value))
                  }
                  className="nexora-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Secondary Layer Intensity</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {(shaderParams.secondaryIntensity * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.5}
                  step={0.05}
                  value={shaderParams.secondaryIntensity}
                  onChange={(e) =>
                    handleShaderField('secondaryIntensity', parseFloat(e.target.value))
                  }
                  className="nexora-slider w-full"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Travel Bar */}
      <div className="px-5 py-3 border-t border-white/10 bg-[#060910] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onSelectPlanet(prevPlanet.id)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>{prevPlanet.name}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'experiment' ? 'overview' : 'experiment')}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
          style={{ backgroundColor: planet.accentColor }}
        >
          {activeTab === 'experiment' ? 'View Dossier' : 'Open Experiment'}
        </button>

        <button
          type="button"
          onClick={() => onSelectPlanet(nextPlanet.id)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <span>{nextPlanet.name}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
