import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PAL = {
  ice: '#CFE3F2', chilli: '#E5341D', yolk: '#FFB800', nori: '#14261F',
  noodle: '#FFE39A', white: '#FFFDF6', fur: '#FFF8EC', wood: '#E39A4B', woodDark: '#A85A2A',
  leaf: '#4FA35A', leafPale: '#CDE8A0', pork: '#F0A58A', porkFat: '#FFE9DA', pink: '#FF8FB4',
  orange: '#F08A2C', broth: '#E08A2A',
};

export const shared = {
  uLight: { value: new THREE.Vector3(-0.5, 0.75, 0.65).normalize() },
  uInk: { value: new THREE.Color(PAL.nori) },
  uRes: { value: new THREE.Vector2(1, 1) },
  uLine: { value: 2.6 },  // outline thickness in CSS px
  uDot: { value: 7 },     // halftone cell in device px
};

export const toonChunk = /* glsl */ `
  uniform vec3 uLight;
  uniform float uDot;
  // Three flat bands with a printed halftone edge between light and shade
  vec3 toon(vec3 base, vec3 n, vec3 v, float gloss) {
    float l = dot(n, uLight);
    vec3 shade = base * vec3(0.66, 0.56, 0.74) + vec3(0.012, 0.01, 0.03);
    vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
    float dotd = length(fract(g) - 0.5);
    float edge = smoothstep(0.30, -0.04, l) * 0.72;
    float w = fwidth(dotd) * 0.8 + 0.001;
    float ht = 1.0 - smoothstep(edge - w, edge + w, dotd);
    float k = max(ht * step(l, 0.32), 1.0 - smoothstep(-0.06, -0.03, l));
    vec3 c = mix(base, shade, k);
    float s = dot(n, normalize(uLight + v));
    c = mix(c, vec3(1.0), smoothstep(0.955, 0.965, s) * gloss * 0.92);
    float rim = 1.0 - max(dot(n, v), 0.0);
    c = mix(c, min(base * 1.25 + 0.08, 1.0), smoothstep(0.66, 0.70, rim) * step(0.1, l) * 0.55);
    return c;
  }
`;

// aCol.rgb = colour, aCol.a = gloss (0..1) or 2 for unlit / glowing
export const toonMaterial = new THREE.ShaderMaterial({
  uniforms: { uLight: shared.uLight, uDot: shared.uDot },
  vertexShader: /* glsl */ `
    attribute vec4 aCol;
    varying vec4 vCol; varying vec3 vN; varying vec3 vV;
    void main() {
      vCol = aCol;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalMatrix * normal; vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    ${toonChunk}
    varying vec4 vCol; varying vec3 vN; varying vec3 vV;
    void main() {
      vec3 c = vCol.a > 1.5 ? vCol.rgb : toon(vCol.rgb, normalize(vN), normalize(vV), vCol.a);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});

// Inverted hull, extruded in screen space so the ink keeps a constant width
export const inkMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uInk: shared.uInk, uRes: shared.uRes, uLine: shared.uLine },
  vertexShader: /* glsl */ `
    attribute vec3 aSmooth;
    uniform vec2 uRes; uniform float uLine;
    void main() {
      vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * aSmooth);
      vec2 d = normalize(n.xy + 1e-5) * min(1.0, length(n.xy) * 1.6);
      clip.xy += d * uLine * 2.0 / uRes * clip.w;
      clip.z += 0.0004 * clip.w;
      gl_Position = clip;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk;
    void main() { gl_FragColor = vec4(uInk, 1.0);
      #include <colorspace_fragment>
    }`,
});

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Build one mergeable part: geometry + colour + transform. */
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, gloss = 0 } = {}) {
  const g = geo.clone();
  g.clearGroups(); g.morphAttributes = {};
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const sc = Array.isArray(s) ? s : [s, s, s];
  _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...sc));
  g.applyMatrix4(_m);
  if (_m.determinant() < 0) { // keep winding correct for mirrored parts
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  }
  const n = g.attributes.position.count, col = new Float32Array(n * 4);
  _c.set(color);
  for (let i = 0; i < n * 4; i += 4) { col[i] = _c.r; col[i + 1] = _c.g; col[i + 2] = _c.b; col[i + 3] = gloss; }
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 4));
  // Averaged normals, so outlines don't split at hard edges
  // Corners are matched on a 1/2000 grid, packed into one number (strings were 5x slower)
  const P = g.attributes.position.array, M = g.attributes.normal.array, ids = new Map(), own = new Uint32Array(n), sum = new Float32Array(n * 3);
  let next = 0;
  for (let i = 0, o = 0; i < n; i++, o += 3) {
    const k = ((Math.round(P[o] * 2e3) + 65536) * 131072 + Math.round(P[o + 1] * 2e3) + 65536) * 131072 + Math.round(P[o + 2] * 2e3) + 65536;
    let id = ids.get(k); if (id === undefined) ids.set(k, (id = next++));
    own[i] = id; sum[id * 3] += M[o]; sum[id * 3 + 1] += M[o + 1]; sum[id * 3 + 2] += M[o + 2];
  }
  const sm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const q = own[i] * 3, l = Math.hypot(sum[q], sum[q + 1], sum[q + 2]) || 1;
    sm[i * 3] = sum[q] / l; sm[i * 3 + 1] = sum[q + 1] / l; sm[i * 3 + 2] = sum[q + 2] / l;
  }
  g.setAttribute('aSmooth', new THREE.BufferAttribute(sm, 3));
  return g;
}

export const merge = (...parts) => mergeGeometries(parts.flat(Infinity));

/** A cel-shaded mesh plus its ink outline: two draw calls whatever the part count. */
export function Ink({ geo, outline = true, children, ref, ...props }) {
  return (
    <group ref={ref} {...props}>
      <mesh geometry={geo} material={toonMaterial} />
      {outline && <mesh geometry={geo} material={inkMaterial} />}
      {children}
    </group>
  );
}
