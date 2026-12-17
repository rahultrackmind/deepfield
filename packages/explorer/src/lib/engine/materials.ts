/**
 * Shaders for the Solar System explorer. All support the logarithmic depth
 * buffer, which lets one scene hold a 100 m space station and a 4.5 billion km orbit.
 */
import * as THREE from 'three';

const LOGV = { pars: '#include <common>\n#include <logdepthbuf_pars_vertex>', main: '\n#include <logdepthbuf_vertex>\n' };
const LOGF = { pars: '#include <logdepthbuf_pars_fragment>', main: '\n#include <logdepthbuf_fragment>\n' };

const VERT = `${LOGV.pars}
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; ${LOGV.main} }`;

/** Lit planet or moon: texture × sunlight, soft terminator, optional rim light from the atmosphere. */
export function planetMaterial(map: THREE.Texture | null, colour: THREE.Color): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map }, uHasMap: { value: map ? 1 : 0 }, uColour: { value: colour },
      uSun: { value: new THREE.Vector3() }, uAmbient: { value: 0.015 },
      uRim: { value: new THREE.Color(0, 0, 0) }, uRimStrength: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: `${LOGF.pars}
      uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uColour; uniform vec3 uSun; uniform float uAmbient;
      uniform vec3 uRim; uniform float uRimStrength;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){ ${LOGF.main}
        vec3 N = normalize(vN), L = normalize(uSun - vW), V = normalize(cameraPosition - vW);
        vec3 albedo = uHasMap > .5 ? texture2D(uMap, vUv).rgb : uColour;
        float nl = dot(N, L);
        float lit = smoothstep(-0.06, 0.25, nl) * max(nl, 0.0) * 1.05 + smoothstep(-0.06, 0.02, nl) * 0.02;
        vec3 c = albedo * (lit + uAmbient);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * smoothstep(-0.2, 0.4, nl);
        c += uRim * rim * uRimStrength;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Earth: day map, city lights on the night side, ocean glint, soft terminator. */
export function earthMaterial(day: THREE.Texture, night: THREE.Texture | null, spec: THREE.Texture | null): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uDay: { value: day }, uNight: { value: night }, uSpec: { value: spec }, uHasNight: { value: night ? 1 : 0 }, uHasSpec: { value: spec ? 1 : 0 }, uSun: { value: new THREE.Vector3() } },
    vertexShader: VERT,
    fragmentShader: `${LOGF.pars}
      uniform sampler2D uDay, uNight, uSpec; uniform float uHasNight, uHasSpec; uniform vec3 uSun;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){ ${LOGF.main}
        vec3 N = normalize(vN), L = normalize(uSun - vW), V = normalize(cameraPosition - vW);
        float nl = dot(N, L);
        vec3 day = texture2D(uDay, vUv).rgb;
        float lit = smoothstep(-0.08, 0.3, nl) * max(nl, 0.0) * 1.1;
        vec3 c = day * (lit + 0.01);
        if (uHasSpec > .5) {
          float water = texture2D(uSpec, vUv).r;
          vec3 H = normalize(L + V);
          c += vec3(1.0, 0.95, 0.85) * pow(max(dot(N, H), 0.0), 60.0) * water * 0.55 * step(0.0, nl);
        }
        if (uHasNight > .5) {
          vec3 lights = texture2D(uNight, vUv).rgb;
          c += lights * vec3(1.0, 0.82, 0.55) * 1.4 * smoothstep(0.05, -0.2, nl);
        }
        // twilight band
        c += vec3(0.9, 0.45, 0.2) * 0.06 * exp(-abs(nl) * 18.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Cloud layer: alpha from the cloud map, lit by the Sun, invisible on the night side. */
export function cloudMaterial(clouds: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: clouds }, uSun: { value: new THREE.Vector3() } },
    vertexShader: VERT, transparent: true, depthWrite: false,
    fragmentShader: `${LOGF.pars}
      uniform sampler2D uMap; uniform vec3 uSun; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){ ${LOGF.main}
        vec3 N = normalize(vN), L = normalize(uSun - vW);
        float a = texture2D(uMap, vUv).r;
        float nl = dot(N, L);
        float lit = smoothstep(-0.1, 0.3, nl) * max(nl, 0.0) + 0.01;
        gl_FragColor = vec4(vec3(lit), a * 0.9);
      }`,
  });
}

/** Atmosphere glow: a slightly larger back-facing shell, brightest at the limb on the lit side. */
export function atmosphereMaterial(colour: [number, number, number], strength: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uColour: { value: new THREE.Color(...colour) }, uStrength: { value: strength }, uSun: { value: new THREE.Vector3() }, uCentre: { value: new THREE.Vector3() } },
    vertexShader: VERT, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `${LOGF.pars}
      uniform vec3 uColour, uSun, uCentre; uniform float uStrength; varying vec3 vN; varying vec3 vW;
      void main(){ ${LOGF.main}
        vec3 V = normalize(cameraPosition - vW), N = normalize(vW - uCentre), L = normalize(uSun - vW);
        float rim = pow(clamp(1.0 - abs(dot(V, N)), 0.0, 1.0), 2.2);
        float day = smoothstep(-0.35, 0.35, dot(N, L));
        gl_FragColor = vec4(uColour * rim * day * uStrength, 1.0);
      }`,
  });
}

/** The Sun: emissive photosphere with limb darkening, bright enough to bloom. */
export function sunMaterial(map: THREE.Texture | null): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uHasMap: { value: map ? 1 : 0 }, uTime: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: `${LOGF.pars}
      uniform sampler2D uMap; uniform float uHasMap, uTime; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){ ${LOGF.main}
        vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
        float mu = max(dot(N, V), 0.0);
        vec3 base = uHasMap > .5 ? texture2D(uMap, vUv + vec2(uTime * 0.0004, 0.0)).rgb : vec3(1.0, 0.75, 0.4);
        vec3 c = base * vec3(1.6, 1.35, 1.1) * (0.35 + 0.65 * pow(mu, 0.45));
        gl_FragColor = vec4(c * 1.8, 1.0);
      }`,
  });
}

/** Planetary rings: radial texture strip, darkened where the planet shadows them. */
export function ringMaterial(map: THREE.Texture, inner: number, outer: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uInner: { value: inner }, uOuter: { value: outer }, uSun: { value: new THREE.Vector3() }, uCentre: { value: new THREE.Vector3() }, uR: { value: 1 } },
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `${LOGV.pars}
      varying vec3 vW; varying vec3 vL;
      void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; ${LOGV.main} }`,
    fragmentShader: `${LOGF.pars}
      uniform sampler2D uMap; uniform float uInner, uOuter, uR; uniform vec3 uSun, uCentre; varying vec3 vW; varying vec3 vL;
      void main(){ ${LOGF.main}
        float r = length(vL.xz);
        float u = (r - uInner) / (uOuter - uInner);
        if (u < 0.0 || u > 1.0) discard;
        vec4 t = texture2D(uMap, vec2(u, 0.5));
        vec3 L = normalize(uSun - vW);
        // shadow: does the ray from this point towards the Sun pass through the planet?
        vec3 oc = vW - uCentre; float b = dot(oc, L); float c = dot(oc, oc) - uR * uR;
        float shadow = (b < 0.0 && b * b - c > 0.0) ? 0.08 : 1.0;
        gl_FragColor = vec4(t.rgb * shadow * 1.1, t.a * 0.95);
      }`,
  });
}

/** Sky: the Milky Way panorama (galactic coordinates), drawn behind everything. */
export function skyMaterial(map: THREE.Texture | null): THREE.ShaderMaterial {
  // ecliptic (scene) → galactic rotation, rows of (Rx(ε) · equatorial→galactic)ᵀ folded in JS
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uHasMap: { value: map ? 1 : 0 }, uToGal: { value: new THREE.Matrix3() }, uBright: { value: 1.0 } },
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uHasMap, uBright; uniform mat3 uToGal; varying vec3 vDir;
      void main(){
        vec3 g = normalize(uToGal * normalize(vDir));
        float l = atan(g.y, g.x), b = asin(clamp(g.z, -1., 1.));
        vec2 uv = vec2(0.5 - l / 6.2831853, 0.5 - b / 3.1415927);
        vec3 c = uHasMap > .5 ? texture2D(uMap, uv).rgb : vec3(0.0);
        gl_FragColor = vec4(c * uBright, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Soft radial glow texture for coronas and lens flares. */
export function glowTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
