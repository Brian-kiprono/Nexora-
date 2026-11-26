import * as THREE from 'three';
import { PlanetData } from '../data/universeData';

const GLSL_NOISE_3D = /* glsl */ `
vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float val = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 5; i++) {
    val += amp * snoise(p * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return val;
}
`;

export function createNebulaSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vDir;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 d = normalize(vDir);
        // Galactic plane band tilted slightly
        float band = exp(-abs(d.y * 2.1 + d.x * 0.35) * 2.4);

        float n1 = fbm(d * 2.2 + vec3(uTime * 0.004, 0.0, -uTime * 0.003));
        float n2 = fbm(d * 4.5 - vec3(1.7, uTime * 0.005, 3.1));
        float filament = smoothstep(0.15, 0.72, abs(n2));

        vec3 baseVoid = vec3(0.015, 0.02, 0.042);
        vec3 deepIndigo = vec3(0.055, 0.075, 0.19);
        vec3 cosmicCyan = vec3(0.04, 0.22, 0.34);
        vec3 warmAmberDust = vec3(0.26, 0.11, 0.06);

        vec3 col = baseVoid;
        col = mix(col, deepIndigo, clamp((n1 * 0.5 + 0.5) * 0.75 + band * 0.45, 0.0, 1.0));
        col += cosmicCyan * band * smoothstep(0.0, 0.7, n1) * 0.45;
        col += warmAmberDust * band * filament * 0.38;

        // Subtle dark dust absorption lanes
        float dust = smoothstep(0.2, 0.65, fbm(d * 6.0 + 4.2));
        col *= (1.0 - dust * band * 0.45);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        float twinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);
        vAlpha = twinkle;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / -mvPosition.z), 1.0, 14.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float core = exp(-dist * dist * 22.0);
        float halo = smoothstep(0.5, 0.05, dist) * 0.45;
        float alpha = (core + halo) * vAlpha;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.6), alpha);
      }
    `,
  });
}

export function createStarPhotosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 p = vLocalPos * 3.8;
        float t = uTime * 0.18;
        float n1 = fbm(p + vec3(t, -t * 0.6, t * 0.4));
        float n2 = fbm(p * 2.4 - vec3(t * 1.3, t * 0.7, 0.0));
        float granules = clamp(n1 * 0.65 + n2 * 0.45 + 0.5, 0.0, 1.0);

        // Sunspot regions
        float spots = smoothstep(0.72, 0.92, snoise(vLocalPos * 2.1 + vec3(0.0, t * 0.2, 0.0)));

        vec3 darkSpot = vec3(0.65, 0.14, 0.02);
        vec3 deepOrange = vec3(1.15, 0.38, 0.04);
        vec3 brightGold = vec3(1.75, 1.05, 0.25);
        vec3 hotCore = vec3(2.3, 1.95, 1.25);

        vec3 col = mix(deepOrange, brightGold, smoothstep(0.2, 0.72, granules));
        col = mix(col, hotCore, smoothstep(0.7, 0.98, granules));
        col = mix(col, darkSpot, spots * 0.72);

        // Solar limb brightening/darkening edge warmth
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
        float limb = pow(1.0 - ndv, 2.2);
        col = mix(col, vec3(1.6, 0.55, 0.12), limb * 0.45);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createAtmosphereMaterial(
  colorHex: string,
  intensity = 1.0,
  isStarCorona = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uStarPos: { value: new THREE.Vector3(0, 0, 0) },
      uIsCorona: { value: isStarCorona ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform vec3 uStarPos;
      uniform float uIsCorona;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // BackSide normal points away from camera on outer rim
        float rim = clamp(0.62 - dot(-vWorldNormal, viewDir), 0.0, 1.0);
        float fresnel = pow(rim, uIsCorona > 0.5 ? 2.6 : 3.2);

        float sunFactor = 1.0;
        if (uIsCorona < 0.5) {
          vec3 lightDir = normalize(uStarPos - vWorldPos);
          sunFactor = smoothstep(-0.35, 0.55, dot(vWorldNormal, lightDir)) * 0.85 + 0.15;
        }

        float alpha = fresnel * sunFactor * uIntensity * (uIsCorona > 0.5 ? 1.15 : 0.92);
        gl_FragColor = vec4(uColor * (1.2 + fresnel * 0.5), clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

export function createPlanetSurfaceMaterial(planet: PlanetData): THREE.ShaderMaterial {
  const { defaultShaderParams: p } = planet;
  const archetypeIndex =
    planet.archetype === 'oceanic'
      ? 0
      : planet.archetype === 'volcanic'
        ? 1
        : planet.archetype === 'bioluminescent'
          ? 2
          : planet.archetype === 'gas_giant'
            ? 3
            : planet.archetype === 'crystalline'
              ? 4
              : 5;

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uStarPos: { value: new THREE.Vector3(0, 0, 0) },
      uPrimaryColor: { value: new THREE.Color(planet.primaryColor) },
      uSecondaryColor: { value: new THREE.Color(planet.secondaryColor) },
      uTertiaryColor: { value: new THREE.Color(planet.tertiaryColor) },
      uAccentColor: { value: new THREE.Color(planet.accentColor) },
      uNoiseScale: { value: p.noiseScale },
      uDisplacement: { value: p.displacement },
      uSecondaryIntensity: { value: p.secondaryIntensity },
      uTerminatorShift: { value: 0.0 },
      uAudioPulse: { value: 0.0 },
      uArchetype: { value: archetypeIndex },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uNoiseScale;
      uniform float uDisplacement;
      uniform float uSecondaryIntensity;
      uniform float uAudioPulse;
      uniform int uArchetype;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElevation;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 dir = normalize(position);
        vLocalPos = dir;

        float disp = 0.0;
        if (uArchetype == 0) {
          // Oceanic continents
          float n = fbm(dir * uNoiseScale + vec3(1.2));
          disp = max(0.0, n - 0.02) * uDisplacement;
        } else if (uArchetype == 1) {
          // Volcanic sharp ridges
          float n = abs(fbm(dir * uNoiseScale));
          disp = (1.0 - n) * uDisplacement * 0.75;
        } else if (uArchetype == 2) {
          // Bioluminescent terrain
          float n = fbm(dir * uNoiseScale + vec3(3.4));
          disp = smoothstep(-0.1, 0.6, n) * uDisplacement;
        } else if (uArchetype == 4) {
          // Crystalline angular plates
          float n = abs(snoise(dir * uNoiseScale * 1.3));
          disp = floor(n * 5.0) / 5.0 * uDisplacement;
        } else if (uArchetype == 5) {
          // Cymatic standing waves driven by frequency & audio pulse
          float wave1 = sin(dir.y * (8.0 + uNoiseScale * 2.5) + uTime * 2.4);
          float wave2 = cos((dir.x + dir.z) * (6.0 + uNoiseScale * 2.0) - uTime * 1.9);
          float cym = (wave1 * wave2) * (0.45 + uAudioPulse * 1.4);
          disp = cym * uDisplacement * 0.55;
        }

        vElevation = disp;
        vec3 displacedPos = position + normal * disp;
        vec4 wp = modelMatrix * vec4(displacedPos, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uStarPos;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform vec3 uTertiaryColor;
      uniform vec3 uAccentColor;
      uniform float uNoiseScale;
      uniform float uDisplacement;
      uniform float uSecondaryIntensity;
      uniform float uTerminatorShift;
      uniform float uAudioPulse;
      uniform int uArchetype;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElevation;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 p = normalize(vLocalPos);
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uStarPos - vWorldPos);

        // Allow optional terminator phase shift in Veridia's experiment
        float c = cos(uTerminatorShift);
        float s = sin(uTerminatorShift);
        vec3 Lshifted = normalize(vec3(L.x * c - L.z * s, L.y, L.x * s + L.z * c));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 H = normalize(Lshifted + V);

        float ndl = dot(N, Lshifted);
        float diffuse = smoothstep(-0.12, 0.85, ndl);
        float nightMask = smoothstep(0.18, -0.32, ndl);

        vec3 albedo = uPrimaryColor;
        vec3 emissive = vec3(0.0);
        float specularStrength = 0.15;
        float shininess = 24.0;

        if (uArchetype == 0) {
          // AETHERIS: Oceanic + Continents + Polar Caps
          float n = fbm(p * uNoiseScale + vec3(1.2));
          float detail = fbm(p * uNoiseScale * 3.5);
          float landMask = smoothstep(0.02, 0.09, n);
          float shore = smoothstep(-0.04, 0.03, n) * (1.0 - smoothstep(0.03, 0.11, n));
          float mountain = smoothstep(0.28, 0.62, n + detail * 0.2);
          float ice = smoothstep(0.74, 0.9, abs(p.y) + n * 0.14);

          vec3 deepOcean = uPrimaryColor * 0.72;
          vec3 shallowOcean = mix(uPrimaryColor, uAccentColor, 0.42);
          vec3 oceanCol = mix(deepOcean, shallowOcean, smoothstep(-0.45, 0.02, n));

          vec3 landCol = mix(uSecondaryColor, uTertiaryColor, mountain);
          landCol = mix(landCol, vec3(0.88, 0.84, 0.74), shore * 0.55);

          albedo = mix(oceanCol, landCol, landMask);
          albedo = mix(albedo, vec3(0.92, 0.96, 1.0), ice);

          specularStrength = mix(0.65, 0.08, landMask);
          shininess = mix(48.0, 12.0, landMask);
          emissive = vec3(0.01, 0.025, 0.045) * (1.0 - landMask) * nightMask;
        } else if (uArchetype == 1) {
          // PYROS IV: Tectonic Crust + Glowing Magma Fissures
          float crust = fbm(p * uNoiseScale + vec3(0.0, uTime * 0.02, 0.0));
          float ridge = 1.0 - abs(snoise(p * uNoiseScale * 1.9 + crust * 0.8));
          float magma = pow(clamp(ridge, 0.0, 1.0), 3.6 - uSecondaryIntensity * 1.6);
          float pulse = 0.82 + 0.18 * sin(uTime * 2.2 + crust * 6.0);

          vec3 basalt = mix(uPrimaryColor, vec3(0.22, 0.16, 0.16), smoothstep(-0.3, 0.5, crust));
          albedo = basalt;

          vec3 lavaColor = mix(uSecondaryColor, uTertiaryColor, smoothstep(0.45, 0.92, magma));
          emissive = lavaColor * magma * (1.35 + uSecondaryIntensity * 1.45) * pulse;
          specularStrength = 0.18;
          shininess = 18.0;
        } else if (uArchetype == 2) {
          // VERIDIA: Lush Canopies + Night-Side Bioluminescence
          float n = fbm(p * uNoiseScale + vec3(3.4));
          float canopy = smoothstep(-0.05, 0.2, n);
          float veinNoise = 1.0 - abs(snoise(p * uNoiseScale * 3.8 + n * 1.2));
          float bioNetwork = pow(clamp(veinNoise, 0.0, 1.0), 4.5) * smoothstep(-0.25, 0.45, n);
          float wave = 0.65 + 0.35 * sin(uTime * 2.0 + p.y * 8.0 + n * 4.0);

          vec3 abyssalSea = uPrimaryColor;
          vec3 forestCol = mix(uSecondaryColor, vec3(0.24, 0.62, 0.45), smoothstep(0.1, 0.65, n));
          albedo = mix(abyssalSea, forestCol, canopy);

          vec3 bioGlow = mix(uAccentColor, uTertiaryColor, smoothstep(0.3, 0.8, veinNoise));
          emissive = bioGlow * bioNetwork * nightMask * (1.2 + uSecondaryIntensity * 2.2) * wave;
          specularStrength = mix(0.45, 0.1, canopy);
          shininess = 32.0;
        } else if (uArchetype == 3) {
          // CHRONOS IX: Zonal Jet Streams + Great Anticyclonic Vortex
          float warp = fbm(p * uNoiseScale * 1.1 + vec3(uTime * 0.04, 0.0, -uTime * 0.03));
          float bands = sin((p.y + warp * 0.22 * uSecondaryIntensity) * (10.0 + uNoiseScale * 2.2));
          float fineBands = sin((p.y * 28.0 + warp * 1.8));

          // Swirling Storm Vortex at mid-latitude
          vec3 stormCenter = normalize(vec3(0.65, -0.25, 0.7));
          float distStorm = distance(p, stormCenter);
          float vortex = exp(-distStorm * distStorm * 28.0);
          float swirl = fbm(p * 8.0 + vec3(sin(uTime * 0.4), cos(uTime * 0.4), 0.0));

          vec3 col = mix(uPrimaryColor, uSecondaryColor, bands * 0.5 + 0.5);
          col = mix(col, uTertiaryColor, smoothstep(0.3, 0.9, fineBands * 0.5 + 0.5) * 0.45);
          col = mix(col, vec3(0.85, 0.72, 1.0), vortex * (0.55 + swirl * 0.35));

          albedo = col;
          specularStrength = 0.22;
          shininess = 16.0;
          emissive = uAccentColor * vortex * 0.14;
        } else if (uArchetype == 4) {
          // OBSIDIAN VAULT: Faceted Metallic Obsidian + Encrypted Fault Lines
          float facet = abs(snoise(p * uNoiseScale * 1.3));
          float grid = abs(snoise(p * uNoiseScale * 3.4));
          float faultLine = smoothstep(0.06, 0.0, grid) * (0.65 + 0.35 * sin(uTime * 2.5 + facet * 5.0));

          albedo = mix(uPrimaryColor, uSecondaryColor, smoothstep(0.15, 0.85, facet));
          emissive = uTertiaryColor * faultLine * (1.2 + uSecondaryIntensity * 1.8);
          specularStrength = 0.88;
          shininess = 64.0;
        } else {
          // LUMINA: Iridescent Opal + Standing Cymatic Wave Harmonics
          float cym = sin(p.y * (8.0 + uNoiseScale * 2.5) + uTime * 2.4)
                    * cos((p.x + p.z) * (6.0 + uNoiseScale * 2.0) - uTime * 1.9);
          float nodalLines = smoothstep(0.18, 0.0, abs(cym));
          float shimmer = fbm(p * 3.0 + vec3(uTime * 0.15));

          vec3 opal = mix(uPrimaryColor, uSecondaryColor, shimmer * 0.5 + 0.5);
          opal = mix(opal, uTertiaryColor, smoothstep(0.1, 0.8, cym * 0.5 + 0.5) * 0.55);
          albedo = opal;

          emissive = mix(uSecondaryColor, uTertiaryColor, 0.7) * nodalLines * (0.45 + uAudioPulse * 1.8 + uSecondaryIntensity * 0.6);
          specularStrength = 0.72;
          shininess = 46.0;
        }

        // Blinn-Phong specular + ambient starfill
        float spec = pow(max(dot(N, H), 0.0), shininess) * specularStrength * diffuse;
        // Subtle Fresnel rim from galactic light
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.5);

        vec3 ambient = albedo * 0.11;
        vec3 lit = ambient + albedo * diffuse * 1.15 + vec3(1.0, 0.97, 0.92) * spec * 0.65 + uAccentColor * fresnel * 0.12 + emissive;

        gl_FragColor = vec4(lit, 1.0);
      }
    `,
  });
}

export function createCloudLayerMaterial(
  tintHex: string,
  opacity = 0.55
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uStarPos: { value: new THREE.Vector3(0, 0, 0) },
      uColor: { value: new THREE.Color(tintHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uStarPos;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${GLSL_NOISE_3D}

      void main() {
        vec3 p = normalize(vLocalPos);
        float n = fbm(p * 3.2 + vec3(uTime * 0.03, 0.0, -uTime * 0.02));
        float wisps = smoothstep(0.05, 0.58, n);

        vec3 L = normalize(uStarPos - vWorldPos);
        float light = smoothstep(-0.2, 0.75, dot(normalize(vWorldNormal), L)) * 0.88 + 0.12;

        gl_FragColor = vec4(uColor * light, wisps * uOpacity);
      }
    `,
  });
}

export function createPlanetaryRingMaterial(
  planetRadius: number,
  innerRadius: number,
  outerRadius: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStarPos: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetPos: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: planetRadius },
      uInnerRadius: { value: innerRadius },
      uOuterRadius: { value: outerRadius },
      uDispersion: { value: 0.5 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uStarPos;
      uniform vec3 uPlanetPos;
      uniform float uPlanetRadius;
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      uniform float uDispersion;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInnerRadius) / (uOuterRadius - uInnerRadius), 0.0, 1.0);

        // Multi-frequency radial ring structure + Cassini division
        float fine = 0.5 + 0.5 * sin(t * 95.0 + uTime * 0.25);
        float bands = 0.5 + 0.5 * sin(t * 24.0);
        float cassini = 1.0 - smoothstep(0.035, 0.0, abs(t - 0.62));
        float innerGap = 1.0 - smoothstep(0.022, 0.0, abs(t - 0.31));
        float edgeFade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.86, 1.0, t));

        float density = (0.35 + 0.45 * bands + 0.2 * fine) * cassini * innerGap * edgeFade;
        density *= mix(0.65, 1.15, uDispersion);

        // Ray-sphere shadow test from planet center relative to Helios Prime
        vec3 rayDir = normalize(uStarPos - vWorldPos);
        vec3 oc = vWorldPos - uPlanetPos;
        float b = dot(oc, rayDir);
        float c = dot(oc, oc) - uPlanetRadius * uPlanetRadius;
        float h = b * b - c;
        float shadow = 1.0;
        if (b < 0.0 && h > 0.0) {
          shadow = smoothstep(0.0, 0.6, 1.0 - sqrt(h) * 0.45) * 0.22 + 0.12;
        }

        vec3 iceColor = mix(vec3(0.45, 0.48, 0.78), vec3(0.85, 0.82, 0.98), bands);
        iceColor = mix(iceColor, vec3(0.65, 0.85, 1.0), fine * 0.25);

        gl_FragColor = vec4(iceColor * shadow, clamp(density * 0.78, 0.0, 0.85));
      }
    `,
  });
}
