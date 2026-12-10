// The Nodelike observatory: a sundial drawn by signed distance fields.
// One fragment shader ray-marches a masonry gnomon, its stair, and the two
// hour arcs it casts a shadow on, after the instruments at Jaipur. The sun
// travels in the plane the arcs lie in, so the shadow edge sweeps the scale
// the way it does on the real thing.

export const VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// The print: three inks, from the shadow of the basalt, through cold stone, to
// lit brass, and a dither a little over one step wide so the slow night
// gradient never bands. Shared by the scene and by the live build-up.
const PRINT = `
uniform vec3 uShadow;
uniform vec3 uStone;
uniform vec3 uBrass;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

vec3 printed(float l) {
    l = clamp(l, 0.0, 1.0);
    vec3 a = mix(uShadow, uStone, smoothstep(0.0, 0.52, l));
    vec3 col = mix(a, uBrass, smoothstep(0.34, 1.0, l));
    float d1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float d2 = hash12(gl_FragCoord.yx + 71.37);
    return col + (d1 + d2 - 1.0) * (1.6 / 255.0);
}`;

export const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2  uRes;
uniform vec3  uRo;         // eye
uniform vec3  uTa;         // look-at
uniform float uFl;         // focal length, in frame heights
uniform float uRefAspect;  // the frame the composition was drawn for
uniform vec2  uShift;      // re-centre the composition, in frame heights
uniform vec3  uSun;        // unit vector toward the sun
uniform float uExposure;
uniform float uSky;        // 0 = deep dusk sky, 1 = pale daylight sky
uniform int   uAA;
uniform float uKey;        // sun strength
uniform float uFill;       // sky and bounce strength
uniform float uGamma;      // contrast of the print
uniform float uSpin;       // how far the sky has turned about the pole, radians
uniform float uBurn;       // darkroom burn toward the foot of the frame
uniform float uStars;
uniform float uWet;        // how much the paving mirrors the sky
uniform sampler2D uHist;   // the live plate so far
uniform float uBlend;      // 0 prints straight to the sheet; otherwise this pass's share of the build-up
uniform vec2  uJitter;     // where inside the pixel this pass looks
${PRINT}

const float CA = 0.8910065;   // cos 27 deg, the latitude of the dial
const float SA = 0.4539905;
const float TA = 0.5095254;
const vec3  HYP = vec3(0.0, SA, CA);    // along the gnomon's edge, rising north
const vec3  UPV = vec3(0.0, CA, -SA);   // square to it, in the meridian
const float TOE = -8.0;
const float BACK = 8.0;
const float TW = 0.5;                   // half thickness of the gnomon wall
const float RUN = 0.36;
const float RISE = 0.1834291;           // RUN * tan 27
const vec3  QC = vec3(0.0, 4.4, 0.6354);// centre of the hour arcs, on the edge
const float QR = 4.6;                   // their radius
const float QW = 1.15;                  // half width of the arc band

float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
        f.z);
}
float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return s;
}

float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

// A flight of steps: the union of quarter planes whose corners sit on the slope.
float sdStairs(vec2 q) {
    float n = floor(q.x / RUN);
    float d = 1e5;
    for (int i = -1; i <= 1; i++) {
        float k = n + float(i);
        vec2 e = q - vec2(k * RUN, (k + 1.0) * RISE);
        vec2 w = vec2(-e.x, e.y);
        d = min(d, length(max(w, 0.0)) + min(max(w.x, w.y), 0.0));
    }
    return d;
}

float sdGnomon(vec3 p) {
    float slope = p.y * CA - (p.z - TOE) * SA;
    float body = max(max(abs(p.x) - TW, slope - 0.30), p.z - BACK);
    float chan = max(abs(p.x) - (TW - 0.15), -sdStairs(vec2(p.z - TOE, p.y)));
    return max(body, -chan);
}

float sdArcs(vec3 p) {
    vec3 q = p - QC;
    float s = dot(q, HYP), v = dot(q, UPV);
    float r = length(vec2(q.x, v));
    float d = max(max(abs(s) - QW, QR - r), max(abs(q.x) - (QR + 0.75), v));
    // an arched doorway through each outer pier
    float ax = abs(q.x) - 4.36;
    float door = min(max(abs(ax) - 0.46, abs(v + 4.3) - 1.1), length(vec2(ax, v + 3.2)) - 0.46);
    return max(d, -door);
}

float sdCylY(vec3 p, float r, float h) {
    vec2 d = vec2(length(p.xz) - r, abs(p.y) - h);
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

// The little domed kiosk at the head of the stair.
float sdKiosk(vec3 p) {
    vec3 q = p - vec3(0.0, 8.50, 7.25);
    float d = sdBox(q - vec3(0.0, -0.30, 0.0), vec3(TW, 0.32, 0.75));
    vec3 c = vec3(abs(q.x) - 0.37, q.y - 0.52, abs(q.z) - 0.55);
    d = min(d, sdCylY(c, 0.055, 0.50));
    d = min(d, sdBox(q - vec3(0.0, 1.07, 0.0), vec3(0.56, 0.05, 0.76)));
    vec3 dq = q - vec3(0.0, 1.12, 0.0);
    dq.z *= 0.78;
    d = min(d, max(length(dq) - 0.46, -dq.y));
    d = min(d, sdCylY(q - vec3(0.0, 1.78, 0.0), 0.022, 0.22));
    return d;
}

float sdPlinth(vec3 p) {
    float a = sdBox(p - vec3(0.0, 0.0, 0.4), vec3(8.6, 0.30, 10.9));
    float b = sdBox(p - vec3(0.0, 0.0, 0.4), vec3(9.1, 0.20, 11.4));
    float c = sdBox(p - vec3(0.0, 0.0, 0.4), vec3(9.6, 0.10, 11.9));
    return min(a, min(b, c));
}

// Everything that stands on the ground. The ground itself is a plane, solved exactly.
const vec3  BC = vec3(0.0, 3.0, 0.4);    // bounding sphere of the whole instrument
const float BR = 16.6;

float mapD(vec3 p) {
    return min(min(min(sdGnomon(p), sdArcs(p)), sdPlinth(p)), sdKiosk(p));
}

// Where a ray is inside the bounding sphere: x = entry, y = exit (y < x when it misses).
vec2 boundSpan(vec3 ro, vec3 rd) {
    vec3 oc = ro - BC;
    float b = dot(oc, rd);
    float c = dot(oc, oc) - BR * BR;
    float h = b * b - c;
    if (h < 0.0) return vec2(1.0, -1.0);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
}
float mapAll(vec3 p) { return min(mapD(p), p.y); }

vec3 calcNormal(vec3 p) {
    const vec2 e = vec2(1.0, -1.0) * 0.0012;
    return normalize(e.xyy * mapAll(p + e.xyy) + e.yyx * mapAll(p + e.yyx) + e.yxy * mapAll(p + e.yxy) + e.xxx * mapAll(p + e.xxx));
}

float march(vec3 ro, vec3 rd, float tmax) {
    vec2 span = boundSpan(ro, rd);
    if (span.y < span.x) return -1.0;
    float t = max(span.x, 0.05);
    tmax = min(tmax, span.y);
    for (int i = 0; i < 150; i++) {
        float d = mapD(ro + rd * t);
        if (d < 0.0004 + 0.00035 * t) return t;
        t += d * 0.92;
        if (t > tmax) break;
    }
    return -1.0;
}

float shadow(vec3 ro, vec3 rd) {
    vec2 span = boundSpan(ro, rd);
    if (span.y < max(span.x, 0.0)) return 1.0;
    float res = 1.0, t = max(span.x, 0.03), ph = 1e10;
    float tend = span.y;
    for (int i = 0; i < 80; i++) {
        float h = mapD(ro + rd * t);
        if (h < 0.0006) return 0.0;
        float y = h * h / (2.0 * ph);
        float d = sqrt(max(h * h - y * y, 0.0));
        res = min(res, 26.0 * d / max(0.0001, t - y));
        ph = h;
        t += clamp(h, 0.012, 3.0);
        if (t > tend) break;
    }
    res = clamp(res, 0.0, 1.0);
    return res * res * (3.0 - 2.0 * res);
}

float calcAO(vec3 p, vec3 n) {
    float o = 0.0, s = 1.0;
    for (int i = 0; i < 5; i++) {
        float h = 0.03 + 0.2 * float(i);
        o += (h - mapAll(p + n * h)) * s;
        s *= 0.72;
    }
    return clamp(1.0 - 1.35 * o, 0.0, 1.0);
}

// Stars are fixed to a sphere that turns about the gnomon's edge, which points at the pole.
float starField(vec3 rd, float px) {
    float c = cos(uSpin), s = sin(uSpin);
    vec3 d = rd * c + cross(HYP, rd) * s + HYP * dot(HYP, rd) * (1.0 - c);
    float lum = 0.0;
    for (int layer = 0; layer < 2; layer++) {
        float n = layer == 0 ? 230.0 : 84.0;
        vec3 q = d * n + float(layer) * 17.3;
        vec3 i = floor(q), f = fract(q);
        float h = hash13(i + 0.37);
        float thresh = layer == 0 ? 0.90 : 0.965;
        if (h > thresh) {
            vec3 o = 0.25 + 0.5 * vec3(hash13(i + 1.3), hash13(i + 2.7), hash13(i + 4.1));
            float r = length(f - o) / n;                    // radians from the star
            float mag = (h - thresh) / (1.0 - thresh);
            float size = px * (layer == 0 ? 0.85 + 0.35 * mag : 1.25 + 0.6 * mag);
            lum += (layer == 0 ? 0.14 + 0.70 * mag * mag : 0.50 + 1.0 * mag) * (1.0 - smoothstep(0.0, size, r));
        }
    }
    float pole = length(rd - HYP);
    lum += 1.25 * (1.0 - smoothstep(0.0, px * 1.7, pole));
    return lum;
}

float skyLum(vec3 rd) {
    float h = max(rd.y, 0.0);
    float toward = 0.5 + 0.5 * dot(normalize(rd.xz + vec2(1e-5)), normalize(uSun.xz));
    float glow = pow(toward, 2.0);
    float dusk = (0.014 + 0.075 * exp(-h * 4.5) + 0.34 * exp(-h * 14.0) + 0.70 * exp(-h * 55.0)) * (0.80 + 0.40 * glow);
    float day = mix(0.90, 1.25, pow(h, 0.5)) * (0.95 + 0.05 * glow);
    float l = mix(dusk, day, uSky);
    // a far ridge, lost in the haze
    float az = atan(rd.x, rd.z);
    float ridge = 0.010 + 0.022 * vnoise(vec3(az * 5.0, 3.1, 0.0)) + 0.008 * vnoise(vec3(az * 17.0, 9.4, 0.0));
    float m = 1.0 - smoothstep(-0.0010, 0.0010, rd.y - ridge);
    return mix(l, mix(0.20, l * 0.86, uSky), m);
}

float shade(vec3 ro, vec3 rd) {
    float tg = rd.y < -1e-4 ? -ro.y / rd.y : 1e5;
    float tmax = min(tg, 260.0);
    float t = march(ro, rd, tmax);
    float sky = skyLum(rd);
    bool ground = false;
    if (t < 0.0) {
        if (tg > 259.0) {
            float spx = 1.0 / (uFl * max(uRes.y, uRes.x / uRefAspect));
            return sky + uStars * starField(rd, spx) * smoothstep(0.05, 0.30, rd.y);
        }
        t = tg;
        ground = true;
    }
    vec3 p = ro + rd * t;
    vec3 n = ground ? vec3(0.0, 1.0, 0.0) : calcNormal(p);
    float px = t / (uFl * max(uRes.y, uRes.x / uRefAspect));  // one pixel, in world units

    float alb = 0.58;
    float gloss = 0.0;
    float refl = 0.0;
    if (ground) {
        vec2 g = (p.xz + vec2(0.8, 0.0)) / 1.6;
        vec2 f = abs(fract(g) - 0.5);
        float edge = (0.5 - max(f.x, f.y)) * 1.6;
        float w = max(px * 1.6 / max(-rd.y, 0.02), 0.010);
        float joint = 1.0 - smoothstep(0.0, w, edge);
        joint *= clamp(0.035 / w, 0.0, 1.0);
        float slab = hash12(floor(g));
        alb = 0.30 + 0.035 * (slab - 0.5) * clamp(0.5 / w, 0.0, 1.0) - 0.16 * joint;
        alb *= 0.90 + 0.20 * fbm(vec3(p.xz * 0.35, 1.7));
        gloss = 0.35;
        vec3 rr = vec3(rd.x, -rd.y, rd.z);
        float fres = 0.03 + 0.97 * pow(1.0 - max(-rd.y, 0.0), 5.0);
        float mir = skyLum(rr);
        float th = march(p + vec3(0.0, 0.01, 0.0), rr, 80.0);
        if (th > 0.0) {
            vec3 hp = p + rr * th;
            vec3 hn = calcNormal(hp);
            mir = 0.62 * (uKey * max(dot(hn, uSun), 0.0) * 0.55 + uFill * 0.10);
        }
        refl = uWet * fres * (1.0 - joint) * mir;
    } else {
        vec3 q = p - QC;
        float s = dot(q, HYP), v = dot(q, UPV);
        float r = length(vec2(q.x, v));
        float mott = fbm(p * 1.3) - 0.5;
        float streak = fbm(vec3(p.x * 3.0, p.y * 0.35, p.z * 3.0)) - 0.5;
        alb = 0.64 + 0.14 * mott + 0.10 * streak * smoothstep(0.2, 0.9, abs(n.x) + abs(n.z));
        if (abs(r - QR) < 0.03 && abs(s) < QW + 0.01 && v < 0.02) {
            // the marble scale: every degree cut at the rims, hours cut right across
            float deg = degrees(atan(q.x, -v));
            float aw = max(degrees(px / QR) * 1.2, 0.05);
            float rim = abs(s) / QW;
            float d1 = abs(fract(deg + 0.5) - 0.5);
            float d5 = abs(fract(deg / 5.0 + 0.5) - 0.5) * 5.0;
            float d15 = abs(fract(deg / 15.0 + 0.5) - 0.5) * 15.0;
            float cut = 0.0;
            cut = max(cut, (1.0 - smoothstep(0.0, aw, d1 - 0.06)) * step(0.86, rim) * clamp(0.22 / aw, 0.0, 1.0));
            cut = max(cut, (1.0 - smoothstep(0.0, aw, d5 - 0.08)) * step(0.72, rim) * clamp(0.6 / aw, 0.0, 1.0));
            cut = max(cut, (1.0 - smoothstep(0.0, aw, d15 - 0.11)));
            float lw = max(px * 1.2, 0.006);
            cut = max(cut, 1.0 - smoothstep(0.0, lw, abs(abs(s) - QW * 0.72) - 0.008));
            alb = mix(0.80 + 0.06 * mott, 0.24, 0.85 * cut);
            gloss = 0.25;
        } else if (n.y > 0.9 && abs(p.x) < TW - 0.14 && p.y > 0.3) {
            alb *= 1.12;  // worn treads
        }
    }

    float ndl = max(dot(n, uSun), 0.0);
    float sh = ndl > 0.0 ? shadow(p + n * 0.006, uSun) : 0.0;
    float ao = calcAO(p, n);
    float skyFill = (0.5 + 0.5 * n.y) * mix(0.085, 0.34, uSky);
    float bounce = (0.5 - 0.5 * n.y) * mix(0.16, 0.22, uSky) * clamp(uSun.y * 2.2, 0.2, 1.0);
    float back = max(dot(n, normalize(vec3(-uSun.x, 0.0, -uSun.z))), 0.0) * mix(0.03, 0.09, uSky)
        + (1.0 - abs(n.y)) * mix(0.060, 0.0, uSky);
    float lum = alb * (uKey * ndl * sh + uFill * (skyFill + bounce + back) * ao);
    vec3 hv = normalize(uSun - rd);
    lum += gloss * sh * pow(max(dot(n, hv), 0.0), 60.0) * 0.9;
    lum += refl;

    float fog = 1.0 - exp(-t * mix(0.0085, 0.0058, uSky));
    vec3 flat_ = normalize(vec3(rd.x, 0.0, rd.z));
    lum = mix(lum, skyLum(flat_), fog);
    return lum;
}

void main() {
    float frame = max(uRes.y, uRes.x / uRefAspect);
    vec3 fw = normalize(uTa - uRo);
    vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(rt, fw);
    float acc = 0.0;
    for (int j = 0; j < uAA; j++) {
        for (int i = 0; i < uAA; i++) {
            vec2 off = (vec2(float(i), float(j)) + 0.5) / float(uAA) - 0.5;
            vec2 uv = (gl_FragCoord.xy + off + uJitter - 0.5 * uRes) / frame + uShift;
            vec3 rd = normalize(uFl * fw + uv.x * rt + uv.y * up);
            acc += shade(uRo, rd);
        }
    }
    float lum = acc / float(uAA * uAA);
    lum = pow(1.0 - exp(-lum * uExposure), uGamma);
    vec2 c = (gl_FragCoord.xy - 0.5 * uRes) / uRes;
    lum *= 1.0 - mix(0.70, 0.10, uSky) * dot(c, c);
    lum *= 1.0 - uBurn * smoothstep(-0.12, -0.5, c.y);
    if (uBlend > 0.0) {
        float was = texelFetch(uHist, ivec2(gl_FragCoord.xy), 0).r;
        outColor = vec4(mix(was, clamp(lum, 0.0, 1.0), uBlend), 0.0, 0.0, 1.0);
        return;
    }
    outColor = vec4(printed(lum), 1.0);
}`;

// Shows the build-up: one texel in, one printed pixel out.
const SHOW = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uHist;
${PRINT}

void main() {
    outColor = vec4(printed(texelFetch(uHist, ivec2(gl_FragCoord.xy), 0).r), 1.0);
}`;

const DEG = Math.PI / 180;
const CA = Math.cos(27 * DEG), SA = Math.sin(27 * DEG);

/** Direction to the sun for an hour angle (degrees, 0 = noon, negative = morning) and declination. */
export function sunAt(hourAngle, declination = 0) {
    const h = hourAngle * DEG, d = declination * DEG;
    const up = [0, CA, -SA], hyp = [0, SA, CA];
    const v = [
        Math.cos(d) * Math.sin(h),
        Math.cos(d) * Math.cos(h) * up[1] + Math.sin(d) * hyp[1],
        Math.cos(d) * Math.cos(h) * up[2] + Math.sin(d) * hyp[2],
    ];
    const n = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / n, v[1] / n, v[2] / n];
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export const DEFAULT_VIEW = {
    ro: [0, 1.35, -27],
    ta: [0, 5.6, 0],
    fl: 1.5,
    refAspect: 2.2,
    shift: [0, -0.02],
    hour: -50,
    decl: -12,
    exposure: 1.5,
    sky: 0,
    // The three inks: the stone keeps its cold, and only what the light reaches gilds.
    shadow: "#07080b",
    stone: "#4a4f5d",
    brass: "#e9c97e",
    aa: 1,
    key: 2.9,
    fill: 1.25,
    gamma: 1.12,
    burn: 0.55,
    stars: 1.0,
    wet: 1.0,
};

const HOLD = 14; // passes the live plate remembers: enough to smooth every edge, short enough to follow the light

// A low-discrepancy walk over the pixel, so a few passes cover it evenly.
const halton = (i, base) => {
    let f = 1, r = 0;
    for (; i > 0; i = Math.floor(i / base)) {
        f /= base;
        r += f * (i % base);
    }
    return r;
};

/**
 * `render` prints one finished frame, as the still plates are made.
 * `develop` is for the live plate: each call adds one cheap pass, looking at a
 * different point inside every pixel, to a running average, so the picture
 * settles to the quality of the stills without ever paying for it in one frame.
 */
export function createObservatory(canvas, { keepBuffer = false } = {}) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: keepBuffer });
    if (!gl) return null;
    const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader compile failed");
        return s;
    };
    const link = (frag) => {
        const p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
        gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "program link failed");
        return p;
    };
    const names = (p, map) => Object.fromEntries(Object.entries(map).map(([key, name]) => [key, gl.getUniformLocation(p, name)]));

    const scene = link(FRAG);
    const U = names(scene, {
        res: "uRes", ro: "uRo", ta: "uTa", fl: "uFl", ref: "uRefAspect", shift: "uShift", sun: "uSun", exp: "uExposure",
        sky: "uSky", shadow: "uShadow", stone: "uStone", brass: "uBrass", aa: "uAA", key: "uKey", fill: "uFill", gamma: "uGamma",
        spin: "uSpin", burn: "uBurn", stars: "uStars", wet: "uWet", hist: "uHist", blend: "uBlend", jitter: "uJitter",
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const inks = (at, v) => {
        gl.uniform3fv(at.shadow, hex(v.shadow));
        gl.uniform3fv(at.stone, hex(v.stone));
        gl.uniform3fv(at.brass, hex(v.brass));
    };
    const pass = (v, blend, jitter) => {
        gl.useProgram(scene);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.res, canvas.width, canvas.height);
        gl.uniform3fv(U.ro, v.ro);
        gl.uniform3fv(U.ta, v.ta);
        gl.uniform1f(U.fl, v.fl);
        gl.uniform1f(U.ref, v.refAspect);
        gl.uniform2fv(U.shift, v.shift);
        gl.uniform3fv(U.sun, v.sun ?? sunAt(v.hour, v.decl));
        gl.uniform1f(U.exp, v.exposure);
        gl.uniform1f(U.sky, v.sky);
        inks(U, v);
        gl.uniform1i(U.aa, v.aa);
        gl.uniform1f(U.key, v.key);
        gl.uniform1f(U.fill, v.fill);
        gl.uniform1f(U.gamma, v.gamma);
        gl.uniform1f(U.spin, (v.spin ?? v.hour) * DEG);
        gl.uniform1f(U.burn, v.burn);
        gl.uniform1f(U.stars, v.stars);
        gl.uniform1f(U.wet, v.wet);
        gl.uniform1i(U.hist, 0);
        gl.uniform1f(U.blend, blend);
        gl.uniform2fv(U.jitter, jitter);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // The build-up lives in two half-float sheets that take turns being read and written.
    let show = null;
    let S = null;
    let sheets = [];
    let passes = 0;
    const lay = () => {
        for (const sheet of sheets) {
            gl.deleteTexture(sheet.tex);
            gl.deleteFramebuffer(sheet.fbo);
        }
        sheets = [0, 1].map(() => {
            const tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, canvas.width, canvas.height, 0, gl.RED, gl.HALF_FLOAT, null);
            for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
            for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
            const fbo = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            return { tex, fbo, w: canvas.width, h: canvas.height };
        });
        const whole = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        passes = 0;
        return whole;
    };
    const canBuild = () => {
        if (show) return true;
        if (show === false) return false;
        if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return (show = false);
        if (!lay()) return (show = false);
        show = link(SHOW);
        S = names(show, { hist: "uHist", shadow: "uShadow", stone: "uStone", brass: "uBrass" });
        return true;
    };

    return {
        gl,
        render(view) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            pass({ ...DEFAULT_VIEW, ...view }, 0, [0, 0]);
        },
        develop(view) {
            if (!canBuild()) return this.render(view);
            if (sheets[0].w !== canvas.width || sheets[0].h !== canvas.height) lay();
            const v = { ...DEFAULT_VIEW, ...view };
            const [from, to] = passes % 2 ? [sheets[1], sheets[0]] : sheets;
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, from.tex);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
            const k = (passes % 16) + 1;
            pass(v, 1 / Math.min(passes + 1, HOLD), [halton(k, 2) - 0.5, halton(k, 3) - 0.5]);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.bindTexture(gl.TEXTURE_2D, to.tex);
            gl.useProgram(show);
            gl.uniform1i(S.hist, 0);
            inks(S, v);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            passes++;
        },
        /** Passes folded into the live plate since it was last laid out. */
        get passes() {
            return passes;
        },
        destroy() {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        },
    };
}
