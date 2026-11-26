import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  CENTRAL_STAR,
  HIDDEN_ARTIFACTS,
  PLANETS,
  PlanetData,
  PlanetShaderParams,
} from '../data/universeData';
import {
  createAtmosphereMaterial,
  createCloudLayerMaterial,
  createNebulaSkyMaterial,
  createPlanetSurfaceMaterial,
  createPlanetaryRingMaterial,
  createStarPhotosphereMaterial,
  createStarfieldMaterial,
} from './shaders';
import {
  createBioDomeArk,
  createContainmentArray,
  createHarmonicCrown,
  createHiddenArtifactModel,
  createObservatorySatellite,
  createThermalSpire,
} from './proceduralProps';

export interface ProjectedLabel {
  id: string;
  name: string;
  type: 'planet' | 'star' | 'artifact';
  x: number;
  y: number;
  visible: boolean;
  accentColor: string;
  discovered?: boolean;
}

export interface UniverseCallbacks {
  onSelectPlanet: (planetId: string) => void;
  onSelectStar: () => void;
  onDiscoverArtifact: (artifactId: string) => void;
  onHoverTarget: (target: { id: string; name: string; type: 'planet' | 'star' | 'artifact' } | null) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onContextLost: () => void;
}

interface PlanetRuntime {
  data: PlanetData;
  orbitAngle: number;
  pivot: THREE.Group;
  tiltGroup: THREE.Group;
  surfaceMesh: THREE.Mesh;
  surfaceMat: THREE.ShaderMaterial;
  atmosphereMat: THREE.ShaderMaterial;
  cloudMesh?: THREE.Mesh;
  cloudMat?: THREE.ShaderMaterial;
  ringMat?: THREE.ShaderMaterial;
  hitMesh: THREE.Mesh;
  orbitLine: THREE.Line;
  moons: Array<{ pivot: THREE.Group; speed: number }>;
  // Planet-specific props
  aetherisSat?: { group: THREE.Group; beamGroup: THREE.Group; inclination: number; phase: number };
  pyrosSpire?: THREE.Group;
  pyrosEmbers?: THREE.Points;
  veridiaArk?: THREE.Group;
  chronosRocklets?: {
    mesh: THREE.InstancedMesh;
    angles: Float32Array;
    radii: Float32Array;
    speeds: Float32Array;
    heights: Float32Array;
    scales: Float32Array;
    dispersion: number;
  };
  obsidianGimbals?: {
    group: THREE.Group;
    rings: THREE.Mesh[];
    manualMode: boolean;
    targetAngles: [number, number, number];
  };
  luminaCrown?: THREE.Group;
  audioPulse: number;
}

interface ArtifactRuntime {
  id: string;
  name: string;
  accentColor: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  orbitTargetId?: string;
  baseOffset: THREE.Vector3;
  discovered: boolean;
}

// Pre-allocated math objects for zero-GC render loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scaleVec = new THREE.Vector3();
const _color = new THREE.Color();

export class UniverseEngine {
  private container: HTMLElement;
  private callbacks: UniverseCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private starMesh!: THREE.Mesh;
  private starMat!: THREE.ShaderMaterial;
  private starCoronaMat!: THREE.ShaderMaterial;
  private starHitMesh!: THREE.Mesh;
  private starFlares!: THREE.Points;

  private nebulaMat!: THREE.ShaderMaterial;
  private starfieldMat!: THREE.ShaderMaterial;
  private mainBeltMesh!: THREE.InstancedMesh;
  private mainBeltAngles!: Float32Array;
  private mainBeltRadii!: Float32Array;
  private mainBeltHeights!: Float32Array;
  private mainBeltSpeeds!: Float32Array;
  private mainBeltScales!: Float32Array;

  private planets = new Map<string, PlanetRuntime>();
  private artifacts = new Map<string, ArtifactRuntime>();
  private clickableMeshes: THREE.Object3D[] = [];

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;

  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private timeScale = 1.0;
  private showOrbits = true;
  private isDisposed = false;
  private frameId = 0;

  // Camera focus state
  private focusMode: 'system' | 'star' | 'planet' | 'artifact' = 'system';
  private focusedId: string | null = null;
  private isTransitioning = false;
  private desiredCamOffset = new THREE.Vector3(0, 52, 118);
  private desiredTarget = new THREE.Vector3(0, 0, 0);
  private lastFocusWorldPos = new THREE.Vector3(0, 0, 0);

  private labelFrameCounter = 0;
  private discoveredIds = new Set<string>();

  constructor(
    container: HTMLElement,
    callbacks: UniverseCallbacks,
    initialDiscovered: string[] = []
  ) {
    this.container = container;
    this.callbacks = callbacks;
    initialDiscovered.forEach((id) => this.discoveredIds.add(id));

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04060c);

    // Studio environment reflection for metallic satellites, rings, and crystals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.25, 1600);
    this.camera.position.set(0, 52, 118);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 320;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.75;

    // Cancel camera auto-fly transition when user manually grabs controls
    this.controls.addEventListener('start', () => {
      this.isTransitioning = false;
    });

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.46, // calibrated subtle glow
        0.52,
        0.82
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.buildLighting();
    this.buildSkyAndStars();
    this.buildCentralStar();
    this.buildMainAsteroidBelt();
    this.buildPlanets();
    this.buildHiddenArtifacts();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private buildLighting(): void {
    // Primary star point light from Helios Prime at (0,0,0)
    const starLight = new THREE.PointLight(0xfff1d6, 3.2, 420, 0.35);
    starLight.position.set(0, 0, 0);
    this.scene.add(starLight);

    // Cool/warm galactic fill
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0b1020, 0.38);
    this.scene.add(hemi);

    // Subtle rim light for metallic satellites & artifacts
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.45);
    rim.position.set(-90, 60, -100);
    this.scene.add(rim);
  }

  private buildSkyAndStars(): void {
    // Volumetric Nebula Sky Dome
    const skyGeo = new THREE.SphereGeometry(680, 48, 32);
    this.nebulaMat = createNebulaSkyMaterial();
    const skyDome = new THREE.Mesh(skyGeo, this.nebulaMat);
    this.scene.add(skyDome);

    // 3,200 Blackbody Twinkling Stars
    const starCount = 3200;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    const spectralPalette = [
      new THREE.Color(0x9bbcff), // O/B blue-white
      new THREE.Color(0xcad8ff), // A white-blue
      new THREE.Color(0xf8f7ff), // F crisp white
      new THREE.Color(0xfff4d6), // G solar yellow-white
      new THREE.Color(0xffd2a1), // K warm amber
      new THREE.Color(0xffb570), // M deep orange
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 240 + Math.random() * 340;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const col = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = 1.2 + Math.pow(Math.random(), 2.2) * 4.5;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starfieldMat = createStarfieldMaterial();
    this.starfieldMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    const stars = new THREE.Points(starGeo, this.starfieldMat);
    this.scene.add(stars);
  }

  private buildCentralStar(): void {
    const r = CENTRAL_STAR.radius;
    const starGeo = new THREE.SphereGeometry(r, 64, 64);
    this.starMat = createStarPhotosphereMaterial();
    this.starMesh = new THREE.Mesh(starGeo, this.starMat);
    this.scene.add(this.starMesh);

    // Outer Solar Corona Halo
    const coronaGeo = new THREE.SphereGeometry(r * 1.28, 48, 48);
    this.starCoronaMat = createAtmosphereMaterial('#FF9D2E', 1.18, true);
    const corona = new THREE.Mesh(coronaGeo, this.starCoronaMat);
    this.scene.add(corona);

    // Solar Flare Particles
    const flareCount = 260;
    const flarePos = new Float32Array(flareCount * 3);
    for (let i = 0; i < flareCount; i++) {
      const rad = r * (1.04 + Math.random() * 0.45);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      flarePos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      flarePos[i * 3 + 1] = rad * Math.cos(phi);
      flarePos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    }
    const flareGeo = new THREE.BufferGeometry();
    flareGeo.setAttribute('position', new THREE.BufferAttribute(flarePos, 3));
    const flareMat = new THREE.PointsMaterial({
      color: 0xffb74d,
      size: 0.28,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starFlares = new THREE.Points(flareGeo, flareMat);
    this.scene.add(this.starFlares);

    // Clickable proxy for star
    this.starHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.25, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.starHitMesh.userData = { targetType: 'star', id: CENTRAL_STAR.id, name: CENTRAL_STAR.name };
    this.scene.add(this.starHitMesh);
    this.clickableMeshes.push(this.starHitMesh);
  }

  private buildMainAsteroidBelt(): void {
    const count = 280;
    const rockGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
      metalness: 0.22,
    });

    this.mainBeltMesh = new THREE.InstancedMesh(rockGeo, rockMat, count);
    this.mainBeltMesh.frustumCulled = false;

    this.mainBeltAngles = new Float32Array(count);
    this.mainBeltRadii = new Float32Array(count);
    this.mainBeltHeights = new Float32Array(count);
    this.mainBeltSpeeds = new Float32Array(count);
    this.mainBeltScales = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      this.mainBeltAngles[i] = Math.random() * Math.PI * 2;
      this.mainBeltRadii[i] = 53.5 + (Math.random() - 0.5) * 6.5;
      this.mainBeltHeights[i] = (Math.random() - 0.5) * 2.8;
      this.mainBeltSpeeds[i] = 0.015 + Math.random() * 0.014;
      this.mainBeltScales[i] = 0.45 + Math.random() * 1.1;

      const shade = 0.45 + Math.random() * 0.45;
      _color.setRGB(shade * 0.9, shade * 0.92, shade);
      this.mainBeltMesh.setColorAt(i, _color);
    }

    this.updateMainBeltMatrices(0);
    this.mainBeltMesh.computeBoundingSphere();
    this.scene.add(this.mainBeltMesh);
  }

  private updateMainBeltMatrices(dt: number): void {
    for (let i = 0; i < this.mainBeltAngles.length; i++) {
      this.mainBeltAngles[i] += this.mainBeltSpeeds[i] * dt * this.timeScale;
      const a = this.mainBeltAngles[i];
      const r = this.mainBeltRadii[i];
      const s = this.mainBeltScales[i];

      _vec3A.set(Math.cos(a) * r, this.mainBeltHeights[i], Math.sin(a) * r);
      _euler.set(a * 1.7, a * 2.3, a * 0.8);
      _quat.setFromEuler(_euler);
      _scaleVec.set(s, s * 0.78, s * 1.15);
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.mainBeltMesh.setMatrixAt(i, _mat4);
    }
    this.mainBeltMesh.instanceMatrix.needsUpdate = true;
  }

  private buildPlanets(): void {
    PLANETS.forEach((planet) => {
      const pivot = new THREE.Group();
      this.scene.add(pivot);

      // Subtle hairline elliptical/circular orbit track
      const orbitPts: THREE.Vector3[] = [];
      const segments = 160;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        orbitPts.push(
          new THREE.Vector3(
            Math.cos(theta) * planet.orbitRadius,
            0,
            Math.sin(theta) * planet.orbitRadius
          )
        );
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
      const orbitMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(planet.accentColor),
        transparent: true,
        opacity: 0.2,
      });
      const orbitLine = new THREE.Line(orbitGeo, orbitMat);
      this.scene.add(orbitLine);

      // Axial tilt container
      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(planet.axialTiltDeg);
      pivot.add(tiltGroup);

      // Primary Planet Surface Mesh
      const sphereGeo = new THREE.SphereGeometry(planet.radius, 64, 64);
      const surfaceMat = createPlanetSurfaceMaterial(planet);
      const surfaceMesh = new THREE.Mesh(sphereGeo, surfaceMat);
      tiltGroup.add(surfaceMesh);

      // Atmospheric Fresnel Rim Scattering
      const atmoGeo = new THREE.SphereGeometry(planet.radius * 1.11, 48, 48);
      const atmosphereMat = createAtmosphereMaterial(
        planet.atmosphereColor,
        planet.defaultShaderParams.atmosphereIntensity,
        false
      );
      const atmoMesh = new THREE.Mesh(atmoGeo, atmosphereMat);
      tiltGroup.add(atmoMesh);

      // Optional Cloud Deck
      let cloudMesh: THREE.Mesh | undefined;
      let cloudMat: THREE.ShaderMaterial | undefined;
      if (planet.hasClouds) {
        const cloudGeo = new THREE.SphereGeometry(planet.radius * 1.032, 48, 48);
        cloudMat = createCloudLayerMaterial(
          planet.archetype === 'bioluminescent' ? '#A7F3D0' : '#F8FAFC',
          planet.defaultShaderParams.secondaryIntensity * 0.72
        );
        cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
        tiltGroup.add(cloudMesh);
      }

      // Optional Planetary Rings (Chronos IX)
      let ringMat: THREE.ShaderMaterial | undefined;
      let chronosRocklets: PlanetRuntime['chronosRocklets'];
      if (planet.hasRings && planet.ringInner && planet.ringOuter) {
        const ringGeo = new THREE.RingGeometry(planet.ringInner, planet.ringOuter, 128, 1);
        ringMat = createPlanetaryRingMaterial(
          planet.radius,
          planet.ringInner,
          planet.ringOuter
        );
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        tiltGroup.add(ringMesh);

        // 180 instanced ice rocklets inside Chronos IX's ring plane
        const count = 180;
        const rGeo = new THREE.OctahedronGeometry(0.085, 0);
        const rMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.45,
          metalness: 0.35,
        });
        const instMesh = new THREE.InstancedMesh(rGeo, rMat, count);
        instMesh.frustumCulled = false;

        const angles = new Float32Array(count);
        const radii = new Float32Array(count);
        const speeds = new Float32Array(count);
        const heights = new Float32Array(count);
        const scales = new Float32Array(count);

        for (let i = 0; i < count; i++) {
          angles[i] = Math.random() * Math.PI * 2;
          radii[i] = planet.ringInner + 0.2 + Math.random() * (planet.ringOuter - planet.ringInner - 0.4);
          speeds[i] = 0.22 + (1.0 - (radii[i] - planet.ringInner) / 4.0) * 0.25;
          heights[i] = (Math.random() - 0.5) * 0.16;
          scales[i] = 0.5 + Math.random() * 1.1;
        }
        tiltGroup.add(instMesh);

        chronosRocklets = {
          mesh: instMesh,
          angles,
          radii,
          speeds,
          heights,
          scales,
          dispersion: 0.5,
        };
      }

      // Moons
      const moons: Array<{ pivot: THREE.Group; speed: number }> = [];
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.85,
        metalness: 0.12,
      });
      for (let m = 0; m < planet.moonCount; m++) {
        const mPivot = new THREE.Group();
        mPivot.rotation.y = m * 2.1;
        mPivot.rotation.x = (m % 2 === 0 ? 1 : -1) * 0.14;
        const dist = planet.radius * (2.05 + m * 0.85);
        const moonMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.24 + m * 0.06, 24, 24),
          moonMat
        );
        moonMesh.position.set(dist, 0, 0);
        mPivot.add(moonMesh);
        pivot.add(mPivot);
        moons.push({ pivot: mPivot, speed: 0.45 - m * 0.14 });
      }

      // Archetype-Specific Composite Orbital Structures & Particle Systems
      let aetherisSat: PlanetRuntime['aetherisSat'];
      let pyrosSpire: THREE.Group | undefined;
      let pyrosEmbers: THREE.Points | undefined;
      let veridiaArk: THREE.Group | undefined;
      let obsidianGimbals: PlanetRuntime['obsidianGimbals'];
      let luminaCrown: THREE.Group | undefined;

      if (planet.id === 'aetheris') {
        const sat = createObservatorySatellite();
        sat.group.position.set(0, planet.radius * 1.48, 0);
        pivot.add(sat.group);
        aetherisSat = {
          group: sat.group,
          beamGroup: sat.beamGroup,
          inclination: 18,
          phase: 0,
        };
      } else if (planet.id === 'pyros-iv') {
        pyrosSpire = createThermalSpire();
        pyrosSpire.position.set(planet.radius * 1.42, 0.5, 0);
        pivot.add(pyrosSpire);

        // Volcanic ember particle plume
        const emberCount = 140;
        const ePos = new Float32Array(emberCount * 3);
        for (let i = 0; i < emberCount; i++) {
          const rad = planet.radius * (1.03 + Math.random() * 0.45);
          const t = Math.random() * Math.PI * 2;
          const p = Math.acos(2 * Math.random() - 1);
          ePos[i * 3] = rad * Math.sin(p) * Math.cos(t);
          ePos[i * 3 + 1] = rad * Math.cos(p);
          ePos[i * 3 + 2] = rad * Math.sin(p) * Math.sin(t);
        }
        const eGeo = new THREE.BufferGeometry();
        eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
        const eMat = new THREE.PointsMaterial({
          color: 0xff7b29,
          size: 0.14,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        pyrosEmbers = new THREE.Points(eGeo, eMat);
        pivot.add(pyrosEmbers);
      } else if (planet.id === 'veridia') {
        veridiaArk = createBioDomeArk();
        veridiaArk.position.set(-planet.radius * 1.5, 0.8, 0.9);
        pivot.add(veridiaArk);
      } else if (planet.id === 'obsidian-vault') {
        const gimbals = createContainmentArray(planet.radius);
        pivot.add(gimbals.group);
        obsidianGimbals = {
          group: gimbals.group,
          rings: gimbals.rings,
          manualMode: false,
          targetAngles: [0, 0, 0],
        };
      } else if (planet.id === 'lumina') {
        luminaCrown = createHarmonicCrown(planet.radius);
        pivot.add(luminaCrown);
      }

      // Clickable invisible proxy sphere
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(planet.radius * 1.45, 16, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { targetType: 'planet', id: planet.id, name: planet.name };
      pivot.add(hitMesh);
      this.clickableMeshes.push(hitMesh);

      const runtime: PlanetRuntime = {
        data: planet,
        orbitAngle: planet.initialAngle,
        pivot,
        tiltGroup,
        surfaceMesh,
        surfaceMat,
        atmosphereMat,
        cloudMesh,
        cloudMat,
        ringMat,
        hitMesh,
        orbitLine,
        moons,
        aetherisSat,
        pyrosSpire,
        pyrosEmbers,
        veridiaArk,
        chronosRocklets,
        obsidianGimbals,
        luminaCrown,
        audioPulse: 0,
      };

      // Initial orbit placement
      pivot.position.set(
        Math.cos(planet.initialAngle) * planet.orbitRadius,
        0,
        Math.sin(planet.initialAngle) * planet.orbitRadius
      );

      this.planets.set(planet.id, runtime);
    });
  }

  private buildHiddenArtifacts(): void {
    HIDDEN_ARTIFACTS.forEach((art) => {
      const group = createHiddenArtifactModel(art.id, art.accentColor);
      group.position.set(art.coordinates[0], art.coordinates[1], art.coordinates[2]);
      this.scene.add(group);

      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { targetType: 'artifact', id: art.id, name: art.name };
      group.add(hitMesh);
      this.clickableMeshes.push(hitMesh);

      this.artifacts.set(art.id, {
        id: art.id,
        name: art.name,
        accentColor: art.accentColor,
        group,
        hitMesh,
        orbitTargetId: art.orbitTargetId,
        baseOffset: new THREE.Vector3(...art.orbitOffset),
        discovered: this.discoveredIds.has(art.id),
      });
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('webglcontextlost', this.onWebglContextLost);
    window.addEventListener('resize', this.onResize);
  }

  private onWebglContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Dragging camera, not clicking

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData as {
        targetType: 'planet' | 'star' | 'artifact';
        id: string;
        name: string;
      };
      if (data.targetType === 'planet') {
        this.focusPlanet(data.id);
        this.callbacks.onSelectPlanet(data.id);
      } else if (data.targetType === 'star') {
        this.focusStar();
        this.callbacks.onSelectStar();
      } else if (data.targetType === 'artifact') {
        this.discoverAndFocusArtifact(data.id);
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 45) return;
    this.lastHoverCheck = now;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);

    if (hits.length > 0) {
      const data = hits[0].object.userData as {
        targetType: 'planet' | 'star' | 'artifact';
        id: string;
        name: string;
      };
      this.renderer.domElement.style.cursor = 'pointer';
      this.callbacks.onHoverTarget({ id: data.id, name: data.name, type: data.targetType });
    } else {
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverTarget(null);
    }
  };

  private onResize = (): void => {
    if (this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
    if (this.starfieldMat) {
      this.starfieldMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    }
  };

  // --- Public Camera & Scene Controls ---

  public focusSystemView(): void {
    this.focusMode = 'system';
    this.focusedId = null;
    this.desiredTarget.set(0, 0, 0);
    this.desiredCamOffset.set(0, 52, 118);
    this.isTransitioning = true;
  }

  public focusStar(): void {
    this.focusMode = 'star';
    this.focusedId = CENTRAL_STAR.id;
    this.desiredTarget.set(0, 0, 0);
    this.desiredCamOffset.set(0, 8, 26);
    this.isTransitioning = true;
  }

  public focusPlanet(planetId: string): void {
    const rt = this.planets.get(planetId);
    if (!rt) return;

    this.focusMode = 'planet';
    this.focusedId = planetId;
    this.lastFocusWorldPos.copy(rt.pivot.position);

    const viewDist = rt.data.hasRings ? rt.data.radius * 5.2 : rt.data.radius * 3.8;
    // Approach from an angled sunlit vantage point
    _vec3A.copy(rt.pivot.position).normalize();
    _vec3B.set(-_vec3A.z, 0.42, _vec3A.x).normalize();
    _vec3C
      .copy(_vec3A)
      .multiplyScalar(viewDist * 0.65)
      .addScaledVector(_vec3B, viewDist * 0.78);
    _vec3C.y = viewDist * 0.36;

    this.desiredCamOffset.copy(_vec3C);
    this.isTransitioning = true;
  }

  public discoverAndFocusArtifact(artifactId: string): void {
    const art = this.artifacts.get(artifactId);
    if (!art) return;

    if (!art.discovered) {
      art.discovered = true;
      this.discoveredIds.add(artifactId);
    }
    this.callbacks.onDiscoverArtifact(artifactId);

    this.focusMode = 'artifact';
    this.focusedId = artifactId;
    this.lastFocusWorldPos.copy(art.group.position);
    this.desiredCamOffset.set(3.2, 1.8, 4.2);
    this.isTransitioning = true;
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale;
  }

  public setShowOrbits(show: boolean): void {
    this.showOrbits = show;
    this.planets.forEach((rt) => {
      rt.orbitLine.visible = show;
    });
  }

  public updatePlanetShaderParams(planetId: string, params: PlanetShaderParams): void {
    const rt = this.planets.get(planetId);
    if (!rt) return;
    rt.surfaceMat.uniforms.uNoiseScale.value = params.noiseScale;
    rt.surfaceMat.uniforms.uDisplacement.value = params.displacement;
    rt.surfaceMat.uniforms.uSecondaryIntensity.value = params.secondaryIntensity;
    rt.atmosphereMat.uniforms.uIntensity.value = params.atmosphereIntensity;
    if (rt.cloudMat) {
      rt.cloudMat.uniforms.uOpacity.value = Math.min(0.85, params.secondaryIntensity * 0.75);
    }
  }

  public setAetherisRelayState(inclinationDeg: number, phaseDeg: number): void {
    const rt = this.planets.get('aetheris');
    if (!rt?.aetherisSat) return;
    rt.aetherisSat.inclination = inclinationDeg;
    rt.aetherisSat.phase = phaseDeg;
  }

  public setVeridiaExperiment(terminatorShiftDeg: number, bioIntensity: number): void {
    const rt = this.planets.get('veridia');
    if (!rt) return;
    rt.surfaceMat.uniforms.uTerminatorShift.value = THREE.MathUtils.degToRad(terminatorShiftDeg);
    rt.surfaceMat.uniforms.uSecondaryIntensity.value = bioIntensity;
  }

  public setChronosExperiment(ringDispersion: number, stormIntensity: number): void {
    const rt = this.planets.get('chronos-ix');
    if (!rt) return;
    if (rt.ringMat) {
      rt.ringMat.uniforms.uDispersion.value = ringDispersion;
    }
    if (rt.chronosRocklets) {
      rt.chronosRocklets.dispersion = ringDispersion;
    }
    rt.surfaceMat.uniforms.uSecondaryIntensity.value = stormIntensity;
  }

  public setObsidianCipherAngles(anglesDeg: [number, number, number], manual: boolean): void {
    const rt = this.planets.get('obsidian-vault');
    if (!rt?.obsidianGimbals) return;
    rt.obsidianGimbals.manualMode = manual;
    rt.obsidianGimbals.targetAngles = [
      THREE.MathUtils.degToRad(anglesDeg[0]),
      THREE.MathUtils.degToRad(anglesDeg[1]),
      THREE.MathUtils.degToRad(anglesDeg[2]),
    ];
  }

  public triggerLuminaCymaticPulse(intensity: number, frequencyScale: number): void {
    const rt = this.planets.get('lumina');
    if (!rt) return;
    rt.audioPulse = Math.max(rt.audioPulse, intensity);
    rt.surfaceMat.uniforms.uNoiseScale.value = frequencyScale;
  }

  // --- Main Render Loop ---

  private startLoop(): void {
    const tick = () => {
      if (this.isDisposed) return;

      const rawDelta = Math.min(this.clock.getDelta(), 0.05);
      this.elapsedTime += rawDelta;

      this.updateScene(rawDelta);

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateScene(dt: number): void {
    const simDt = dt * this.timeScale;

    // Update sky, stars & central star
    this.nebulaMat.uniforms.uTime.value = this.elapsedTime;
    this.starfieldMat.uniforms.uTime.value = this.elapsedTime;
    this.starMat.uniforms.uTime.value = this.elapsedTime;
    this.starMesh.rotation.y += dt * 0.04;
    this.starFlares.rotation.y -= dt * 0.06;

    // Update main asteroid belt
    this.updateMainBeltMatrices(dt);

    // Update planets
    this.planets.forEach((rt) => {
      rt.orbitAngle += rt.data.orbitSpeed * simDt;
      const x = Math.cos(rt.orbitAngle) * rt.data.orbitRadius;
      const z = Math.sin(rt.orbitAngle) * rt.data.orbitRadius;
      rt.pivot.position.set(x, 0, z);

      rt.surfaceMesh.rotation.y += rt.data.rotationSpeed * simDt;
      rt.surfaceMat.uniforms.uTime.value = this.elapsedTime;

      if (rt.cloudMesh && rt.cloudMat) {
        rt.cloudMesh.rotation.y += rt.data.rotationSpeed * 1.28 * simDt;
        rt.cloudMat.uniforms.uTime.value = this.elapsedTime;
      }

      if (rt.ringMat) {
        rt.ringMat.uniforms.uTime.value = this.elapsedTime;
        rt.ringMat.uniforms.uPlanetPos.value.copy(rt.pivot.position);
      }

      // Moons
      rt.moons.forEach((m) => {
        m.pivot.rotation.y += m.speed * simDt;
      });

      // Planet-specific animated structures
      if (rt.aetherisSat) {
        const inc = THREE.MathUtils.degToRad(rt.aetherisSat.inclination);
        const phase = THREE.MathUtils.degToRad(rt.aetherisSat.phase) + this.elapsedTime * 0.35;
        const satDist = rt.data.radius * 1.52;
        rt.aetherisSat.group.position.set(
          Math.cos(phase) * satDist,
          Math.sin(phase) * Math.sin(inc) * satDist,
          Math.sin(phase) * Math.cos(inc) * satDist
        );
        rt.aetherisSat.group.lookAt(rt.pivot.position);
      }

      if (rt.pyrosSpire) {
        const a = this.elapsedTime * 0.25;
        rt.pyrosSpire.position.set(
          Math.cos(a) * rt.data.radius * 1.44,
          0.4 + Math.sin(this.elapsedTime * 1.4) * 0.14,
          Math.sin(a) * rt.data.radius * 1.44
        );
        rt.pyrosSpire.lookAt(rt.pivot.position);
      }

      if (rt.pyrosEmbers) {
        rt.pyrosEmbers.rotation.y += dt * 0.18;
      }

      if (rt.veridiaArk) {
        const a = -this.elapsedTime * 0.22;
        rt.veridiaArk.position.set(
          Math.cos(a) * rt.data.radius * 1.48,
          Math.sin(a * 0.7) * 0.9,
          Math.sin(a) * rt.data.radius * 1.48
        );
        rt.veridiaArk.rotation.y += dt * 0.45;
      }

      if (rt.chronosRocklets) {
        const cr = rt.chronosRocklets;
        for (let i = 0; i < cr.angles.length; i++) {
          cr.angles[i] += cr.speeds[i] * simDt;
          const a = cr.angles[i];
          const r = cr.radii[i] * (0.92 + cr.dispersion * 0.16);
          const s = cr.scales[i];
          _vec3A.set(
            Math.cos(a) * r,
            cr.heights[i] * (0.4 + cr.dispersion * 1.6),
            Math.sin(a) * r
          );
          _euler.set(a * 1.5, a * 2.1, 0);
          _quat.setFromEuler(_euler);
          _scaleVec.set(s, s, s);
          _mat4.compose(_vec3A, _quat, _scaleVec);
          cr.mesh.setMatrixAt(i, _mat4);
        }
        cr.mesh.instanceMatrix.needsUpdate = true;
      }

      if (rt.obsidianGimbals) {
        const og = rt.obsidianGimbals;
        if (og.manualMode) {
          og.rings[0].rotation.x = THREE.MathUtils.damp(og.rings[0].rotation.x, og.targetAngles[0], 6, dt);
          og.rings[0].rotation.y = THREE.MathUtils.damp(og.rings[0].rotation.y, 0, 6, dt);
          og.rings[1].rotation.y = THREE.MathUtils.damp(og.rings[1].rotation.y, og.targetAngles[1], 6, dt);
          og.rings[1].rotation.x = THREE.MathUtils.damp(og.rings[1].rotation.x, 0, 6, dt);
          og.rings[2].rotation.z = THREE.MathUtils.damp(og.rings[2].rotation.z, og.targetAngles[2], 6, dt);
          og.rings[2].rotation.x = THREE.MathUtils.damp(og.rings[2].rotation.x, 0, 6, dt);
        } else {
          og.rings[0].rotation.x += dt * 0.42;
          og.rings[1].rotation.y -= dt * 0.35;
          og.rings[2].rotation.z += dt * 0.28;
        }
      }

      if (rt.luminaCrown) {
        rt.luminaCrown.rotation.y += dt * 0.22;
        rt.audioPulse = THREE.MathUtils.damp(rt.audioPulse, 0, 3.2, dt);
        rt.surfaceMat.uniforms.uAudioPulse.value = rt.audioPulse;

        rt.luminaCrown.children.forEach((child) => {
          const base = (child.userData.baseY as number) || 0;
          const phase = (child.userData.phase as number) || 0;
          child.position.y =
            base + Math.sin(this.elapsedTime * 2.4 + phase) * (0.14 + rt.audioPulse * 0.55);
        });
      }
    });

    // Update hidden artifacts
    this.artifacts.forEach((art) => {
      if (art.orbitTargetId) {
        const targetPlanet = this.planets.get(art.orbitTargetId);
        if (targetPlanet) {
          art.group.position.copy(targetPlanet.pivot.position).add(art.baseOffset);
        }
      }
      art.group.rotation.y += dt * 0.32;
      art.group.rotation.x = Math.sin(this.elapsedTime * 0.7) * 0.12;
      const halo = art.group.getObjectByName('artifactHalo');
      if (halo) {
        halo.lookAt(this.camera.position);
      }
    });

    // Update Camera Tracking & Damped Transitions
    this.updateCameraFocus(dt);

    if (this.controls.enableDamping) {
      this.controls.update();
    }

    // Throttle projected 2D screen label emission to every 2nd frame for smooth React HUD
    this.labelFrameCounter++;
    if (this.labelFrameCounter % 2 === 0) {
      this.emitProjectedLabels();
    }
  }

  private updateCameraFocus(dt: number): void {
    // Determine live anchor position of focused target
    _vec3A.set(0, 0, 0);
    if (this.focusMode === 'planet' && this.focusedId) {
      const rt = this.planets.get(this.focusedId);
      if (rt) _vec3A.copy(rt.pivot.position);
    } else if (this.focusMode === 'artifact' && this.focusedId) {
      const art = this.artifacts.get(this.focusedId);
      if (art) _vec3A.copy(art.group.position);
    }

    if (this.focusMode === 'planet' || this.focusMode === 'artifact') {
      // Carry camera & controls target along with orbiting planet's frame-to-frame motion
      _vec3B.subVectors(_vec3A, this.lastFocusWorldPos);
      this.camera.position.add(_vec3B);
      this.controls.target.add(_vec3B);
      this.lastFocusWorldPos.copy(_vec3A);
    }

    if (this.isTransitioning) {
      const desiredTargetWorld = _vec3A;
      const desiredCamWorld = _vec3C.copy(_vec3A).add(this.desiredCamOffset);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, desiredTargetWorld.x, 4.8, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, desiredTargetWorld.y, 4.8, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, desiredTargetWorld.z, 4.8, dt);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamWorld.x, 4.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamWorld.y, 4.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamWorld.z, 4.2, dt);

      if (this.camera.position.distanceTo(desiredCamWorld) < 0.15) {
        this.isTransitioning = false;
      }
    }
  }

  private emitProjectedLabels(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const labels: ProjectedLabel[] = [];

    // Central Star label
    _vec3A.set(0, CENTRAL_STAR.radius + 1.4, 0);
    _vec3A.project(this.camera);
    if (_vec3A.z < 1) {
      labels.push({
        id: CENTRAL_STAR.id,
        name: CENTRAL_STAR.name,
        type: 'star',
        x: ((_vec3A.x + 1) / 2) * width,
        y: (-(_vec3A.y - 1) / 2) * height,
        visible: true,
        accentColor: '#F59E0B',
      });
    }

    // Planet labels
    this.planets.forEach((rt) => {
      _vec3A.copy(rt.pivot.position);
      _vec3A.y += rt.data.radius + 1.1;
      _vec3A.project(this.camera);
      const inFront = _vec3A.z < 1 && _vec3A.z > -1;
      const sx = ((_vec3A.x + 1) / 2) * width;
      const sy = (-(_vec3A.y - 1) / 2) * height;
      const onScreen = sx > 40 && sx < width - 40 && sy > 50 && sy < height - 60;
      labels.push({
        id: rt.data.id,
        name: rt.data.name,
        type: 'planet',
        x: sx,
        y: sy,
        visible: inFront && onScreen,
        accentColor: rt.data.accentColor,
      });
    });

    // Discovered artifact labels (or close proximity ping)
    this.artifacts.forEach((art) => {
      const distToCam = this.camera.position.distanceTo(art.group.position);
      if (!art.discovered && distToCam > 28) return;
      _vec3A.copy(art.group.position);
      _vec3A.y += 1.5;
      _vec3A.project(this.camera);
      const inFront = _vec3A.z < 1 && _vec3A.z > -1;
      const sx = ((_vec3A.x + 1) / 2) * width;
      const sy = (-(_vec3A.y - 1) / 2) * height;
      const onScreen = sx > 40 && sx < width - 40 && sy > 50 && sy < height - 60;
      labels.push({
        id: art.id,
        name: art.discovered ? art.name : 'Uncharted Signal',
        type: 'artifact',
        x: sx,
        y: sy,
        visible: inFront && onScreen,
        accentColor: art.accentColor,
        discovered: art.discovered,
      });
    });

    this.callbacks.onLabelsUpdate(labels);
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('webglcontextlost', this.onWebglContextLost);
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
