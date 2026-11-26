export type PlanetArchetype =
  | 'oceanic'
  | 'volcanic'
  | 'bioluminescent'
  | 'gas_giant'
  | 'crystalline'
  | 'cymatic';

export interface PlanetShaderParams {
  noiseScale: number;
  displacement: number;
  atmosphereIntensity: number;
  secondaryIntensity: number; // clouds / magma glow / bio pulse / storm / iridescence / wave speed
}

export interface PlanetTelemetry {
  orbitalRadiusAU: string;
  surfaceTempK: string;
  gravityG: string;
  dayCycleHours: string;
  composition: string;
}

export interface PlanetData {
  id: string;
  index: number;
  name: string;
  designation: string;
  category: string;
  archetype: PlanetArchetype;
  accentColor: string;
  atmosphereColor: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  radius: number;
  orbitRadius: number;
  orbitSpeed: number;
  initialAngle: number;
  axialTiltDeg: number;
  rotationSpeed: number;
  hasClouds?: boolean;
  hasRings?: boolean;
  ringInner?: number;
  ringOuter?: number;
  moonCount: number;
  summary: string;
  highlights: string[];
  telemetry: PlanetTelemetry;
  experimentTitle: string;
  experimentSubtitle: string;
  defaultShaderParams: PlanetShaderParams;
}

export interface HiddenArtifactData {
  id: string;
  name: string;
  classification: string;
  sectorHint: string;
  coordinates: [number, number, number];
  orbitTargetId?: string; // optional anchor near a planet or star
  orbitOffset: [number, number, number];
  accentColor: string;
  lore: string;
  discoveryBonus: string;
}

export interface StarData {
  id: 'helios-prime';
  name: string;
  spectralClass: string;
  surfaceTempK: string;
  luminositySolar: string;
  massSolar: string;
  radius: number;
  summary: string;
}

export const CENTRAL_STAR: StarData = {
  id: 'helios-prime',
  name: 'Helios Prime',
  spectralClass: 'G2V Main-Sequence Yellow Dwarf',
  surfaceTempK: '5,840 K',
  luminositySolar: '1.14 L☉',
  massSolar: '1.03 M☉',
  radius: 7.2,
  summary:
    'The gravitational and radiative anchor of the Nexora system. Its convective photosphere drives real-time directional lighting, day-night terminators, and atmospheric Rayleigh scattering across six orbiting worlds.',
};

export const PLANETS: PlanetData[] = [
  {
    id: 'aetheris',
    index: 1,
    name: 'Aetheris',
    designation: 'NX-01 · Terra-Oceanic',
    category: 'Spatial Computing & Architecture',
    archetype: 'oceanic',
    accentColor: '#38BDF8',
    atmosphereColor: '#38BDF8',
    primaryColor: '#0A3B6E',
    secondaryColor: '#2E7D5B',
    tertiaryColor: '#D8CDB8',
    radius: 2.35,
    orbitRadius: 21,
    orbitSpeed: 0.11,
    initialAngle: 0.65,
    axialTiltDeg: 23.4,
    rotationSpeed: 0.16,
    hasClouds: true,
    moonCount: 1,
    summary:
      'An archipelago super-earth sculpted by multi-octave simplex terrain, specular bathymetry, and an independent drifting cloud deck. An orbital geodesic relay tracks telemetry beams above its upper troposphere.',
    highlights: [
      'Procedural continental heightmaps with bathymetric ocean depth shading',
      'Independent spherical cloud layer with dynamic shadow terminator falloff',
      'Six-part orbiting geodesic observatory satellite with live laser telemetry lock',
    ],
    telemetry: {
      orbitalRadiusAU: '1.04 AU',
      surfaceTempK: '289 K',
      gravityG: '1.08 g',
      dayCycleHours: '26.4 h',
      composition: 'Silicate Crust · N₂/O₂ Envelope',
    },
    experimentTitle: 'Orbital Relay Calibration',
    experimentSubtitle:
      'Tune the geodesic satellite inclination and beam phase to lock onto three planetary ground stations.',
    defaultShaderParams: {
      noiseScale: 2.4,
      displacement: 0.12,
      atmosphereIntensity: 1.0,
      secondaryIntensity: 0.68,
    },
  },
  {
    id: 'pyros-iv',
    index: 2,
    name: 'Pyros IV',
    designation: 'NX-02 · Magma Tectonic',
    category: 'Generative Shaders & Simulation',
    archetype: 'volcanic',
    accentColor: '#F59E0B',
    atmosphereColor: '#FB7185',
    primaryColor: '#191418',
    secondaryColor: '#FF4D00',
    tertiaryColor: '#FFD166',
    radius: 2.05,
    orbitRadius: 33,
    orbitSpeed: 0.082,
    initialAngle: 2.4,
    axialTiltDeg: 8.2,
    rotationSpeed: 0.12,
    moonCount: 0,
    summary:
      'A tidally stressed volcanic world fractured by Voronoi tectonic plates. Superheated magma fissures pulse beneath cooled basaltic crust while thermal ash plumes rise through a crimson haze.',
    highlights: [
      'Real-time GLSL Voronoi fissure synthesis with thermal convection pulses',
      'Volcanic ember particle system rising along radial surface normals',
      'Orbiting thermal extraction spire hovering above the equatorial rift',
    ],
    telemetry: {
      orbitalRadiusAU: '0.72 AU',
      surfaceTempK: '1,180 K',
      gravityG: '0.94 g',
      dayCycleHours: '41.2 h',
      composition: 'Basalt Mantle · Sulfur Dioxide Plumes',
    },
    experimentTitle: 'Tectonic Shader Reactor',
    experimentSubtitle:
      'Modulate GLSL Voronoi fracture scale, magma convection energy, and ash plume velocity in real time.',
    defaultShaderParams: {
      noiseScale: 3.6,
      displacement: 0.16,
      atmosphereIntensity: 1.05,
      secondaryIntensity: 0.78,
    },
  },
  {
    id: 'veridia',
    index: 3,
    name: 'Veridia',
    designation: 'NX-03 · Bioluminescent Ark',
    category: 'Bio-Systems & Generative Ecology',
    archetype: 'bioluminescent',
    accentColor: '#34D399',
    atmosphereColor: '#10B981',
    primaryColor: '#0E332C',
    secondaryColor: '#187556',
    tertiaryColor: '#22D3EE',
    radius: 2.5,
    orbitRadius: 47,
    orbitSpeed: 0.06,
    initialAngle: 4.15,
    axialTiltDeg: 14.5,
    rotationSpeed: 0.14,
    hasClouds: true,
    moonCount: 2,
    summary:
      'A verdant world whose mycelial canopies and abyssal reefs ignite across the night hemisphere. Its GLSL shader calculates real-time solar terminator angles so bioluminescence blooms exclusively in shadow.',
    highlights: [
      'Dynamic day/night terminator shader driving night-side bioluminescent networks',
      'Orbiting Bio-Dome Ark station crafted with translucent glass & titanium rings',
      'Twin shepherd moons casting synchronized gravitational cadence',
    ],
    telemetry: {
      orbitalRadiusAU: '1.48 AU',
      surfaceTempK: '296 K',
      gravityG: '0.89 g',
      dayCycleHours: '31.0 h',
      composition: 'Organic Hydrosphere · Oxygenated Canopy',
    },
    experimentTitle: 'Bioluminescent Spore Pulse',
    experimentSubtitle:
      'Trigger harmonic mycelial resonance waves and shift terminator illumination across the biosphere.',
    defaultShaderParams: {
      noiseScale: 2.9,
      displacement: 0.1,
      atmosphereIntensity: 1.1,
      secondaryIntensity: 0.85,
    },
  },
  {
    id: 'chronos-ix',
    index: 4,
    name: 'Chronos IX',
    designation: 'NX-04 · Ringed Gas Giant',
    category: 'Precision Engineering & Data Systems',
    archetype: 'gas_giant',
    accentColor: '#A78BFA',
    atmosphereColor: '#818CF8',
    primaryColor: '#272954',
    secondaryColor: '#5B62B3',
    tertiaryColor: '#C4B5FD',
    radius: 3.65,
    orbitRadius: 65,
    orbitSpeed: 0.042,
    initialAngle: 1.35,
    axialTiltDeg: 26.7,
    rotationSpeed: 0.22,
    hasRings: true,
    ringInner: 4.8,
    ringOuter: 8.6,
    moonCount: 2,
    summary:
      'A colossal banded ice-giant encircled by crystalline Cassini-divided rings and 180 instanced orbital rocklets. Turbulent zonal jet streams and an anticyclonic vortex sweep continuously across its upper cloud deck.',
    highlights: [
      'Custom zonal jet-stream turbulence & anticyclonic storm shader',
      'Radial Cassini-division ring shader paired with 180 instanced ice asteroids',
      'Ring-skimmer telemetry beacon riding the outer shepherd resonance lane',
    ],
    telemetry: {
      orbitalRadiusAU: '4.92 AU',
      surfaceTempK: '124 K',
      gravityG: '2.35 g',
      dayCycleHours: '10.6 h',
      composition: 'Hydrogen-Helium · Silicate Ice Rings',
    },
    experimentTitle: 'Harmonic Ring Resonator',
    experimentSubtitle:
      'Adjust Keplerian ring velocity, storm vorticity, and instanced asteroid orbital dispersion.',
    defaultShaderParams: {
      noiseScale: 3.1,
      displacement: 0.04,
      atmosphereIntensity: 0.95,
      secondaryIntensity: 0.72,
    },
  },
  {
    id: 'obsidian-vault',
    index: 5,
    name: 'Obsidian Vault',
    designation: 'NX-05 · Crystalline Core',
    category: 'Cryptography & Security Architecture',
    archetype: 'crystalline',
    accentColor: '#60A5FA',
    atmosphereColor: '#6366F1',
    primaryColor: '#0A0F1D',
    secondaryColor: '#1E293B',
    tertiaryColor: '#38BDF8',
    radius: 2.15,
    orbitRadius: 82,
    orbitSpeed: 0.032,
    initialAngle: 5.2,
    axialTiltDeg: 5.0,
    rotationSpeed: 0.09,
    moonCount: 1,
    summary:
      'A high-density metallic-obsidian planet encased inside a kinetic three-axis gimbal containment array. Sharp tectonic facets catch studio environment reflections while indigo energy veins trace encrypted fault lines.',
    highlights: [
      'Anisotropic faceted obsidian shader with glowing quantum fault lines',
      'Three counter-rotating brushed titanium & gold containment gimbal rings',
      'Interactive 3D cipher alignment puzzle directly controlling the orbital rings',
    ],
    telemetry: {
      orbitalRadiusAU: '7.15 AU',
      surfaceTempK: '78 K',
      gravityG: '1.72 g',
      dayCycleHours: '54.8 h',
      composition: 'Carbon-Titanium Lattice · Cryo-Core',
    },
    experimentTitle: 'Quantum Key Cipher Lock',
    experimentSubtitle:
      'Align the three orbital containment gimbals to zero-phase resonance to decrypt the core vault.',
    defaultShaderParams: {
      noiseScale: 4.2,
      displacement: 0.22,
      atmosphereIntensity: 1.0,
      secondaryIntensity: 0.75,
    },
  },
  {
    id: 'lumina',
    index: 6,
    name: 'Lumina',
    designation: 'NX-06 · Cymatic Resonance World',
    category: 'Sound Design & Experiential Media',
    archetype: 'cymatic',
    accentColor: '#FBBF24',
    atmosphereColor: '#FCD34D',
    primaryColor: '#4A3219',
    secondaryColor: '#D97706',
    tertiaryColor: '#FEF3C7',
    radius: 2.55,
    orbitRadius: 99,
    orbitSpeed: 0.025,
    initialAngle: 3.1,
    axialTiltDeg: 11.8,
    rotationSpeed: 0.13,
    moonCount: 1,
    summary:
      'An iridescent opal-gold world sculpted by standing acoustic waves. Twelve harmonic monoliths orbit in a sacred dodecagonal crown, translating Web Audio frequencies directly into live GLSL vertex cymatics.',
    highlights: [
      'Real-time GLSL standing-wave vertex displacement driven by audio frequencies',
      'Twelve orbiting harmonic monolith resonators in dodecagonal symmetry',
      'Built-in Web Audio polyphonic harmonic synthesizer coupled to 3D geometry',
    ],
    telemetry: {
      orbitalRadiusAU: '10.6 AU',
      surfaceTempK: '215 K',
      gravityG: '1.12 g',
      dayCycleHours: '19.5 h',
      composition: 'Piezoelectric Quartz · Noble Gas Halo',
    },
    experimentTitle: 'Cymatic Planetary Synthesizer',
    experimentSubtitle:
      'Play live harmonic frequencies via Web Audio API and watch standing waves sculpt Lumina in 3D.',
    defaultShaderParams: {
      noiseScale: 2.8,
      displacement: 0.18,
      atmosphereIntensity: 1.15,
      secondaryIntensity: 0.65,
    },
  },
];

export const HIDDEN_ARTIFACTS: HiddenArtifactData[] = [
  {
    id: 'voyager-probe',
    name: 'Aurelia Deep Probe',
    classification: 'Autonomous Reconnaissance Craft',
    sectorHint: 'Drifting along the outer asteroid belt beyond Veridia’s orbit.',
    coordinates: [52, 6.5, -24],
    orbitOffset: [52, 6.5, -24],
    accentColor: '#F59E0B',
    lore: 'Launched centuries before the Nexora cartographic survey, Aurelia still transmits faint gold-foil calibration pulses from the mid-system debris field.',
    discoveryBonus: 'Telemetry Archivist Signal Logged',
  },
  {
    id: 'obsidian-monolith',
    name: 'Null-Point Monolith',
    classification: 'Pre-System Geometric Slab',
    sectorHint: 'Suspended high above the ecliptic plane near the indigo nebula.',
    coordinates: [-44, 18, -58],
    orbitOffset: [-44, 18, -58],
    accentColor: '#818CF8',
    lore: 'A razor-edged 1:4:9 obsidian prism etched with self-luminous lattice runes that maintain exact zero angular momentum relative to Helios Prime.',
    discoveryBonus: 'Harmonic Resonance Key Acquired',
  },
  {
    id: 'chrono-astrolabe',
    name: 'Chrono-Astrolabe Relic',
    classification: 'Orbital Armillary Instrument',
    sectorHint: 'Trailing the outer shepherd lane of Chronos IX.',
    coordinates: [0, 0, 0],
    orbitTargetId: 'chronos-ix',
    orbitOffset: [12.5, 4.2, -9.5],
    accentColor: '#A78BFA',
    lore: 'An intricate concentric brass-and-titanium gyroscope calibrated to Chronos IX’s orbital precession, preserving an unbroken celestial clock.',
    discoveryBonus: 'Keplerian Ephemeris Synchronized',
  },
  {
    id: 'dyson-relay',
    name: 'Helios Corona Relay',
    classification: 'Solar Photonic Collector',
    sectorHint: 'Skimming close inside Aetheris’s orbit near the solar corona.',
    coordinates: [-12.5, 3.2, 8.0],
    orbitOffset: [-12.5, 3.2, 8.0],
    accentColor: '#38BDF8',
    lore: 'Six hexagonal photonic petals harvest intense solar flux directly from Helios Prime’s convective corona, beaming power outward across the system.',
    discoveryBonus: 'Solar Flux Telemetry Unlocked',
  },
  {
    id: 'crystal-spore',
    name: 'Elysian Prism Spore',
    classification: 'Bioluminescent Exo-Crystal',
    sectorHint: 'Floating in the deep outer reaches past Lumina’s trajectory.',
    coordinates: [78, -9.5, 68],
    orbitOffset: [78, -9.5, 68],
    accentColor: '#34D399',
    lore: 'A self-assembling crystalline seed pod radiating soft emerald-cyan harmonics—evidence of panspermic life bridging Veridia and the outer void.',
    discoveryBonus: 'Exo-Ecology Specimen Cataloged',
  },
];
