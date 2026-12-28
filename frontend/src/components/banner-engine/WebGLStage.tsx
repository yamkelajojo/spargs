"use client";

import { useEffect, useRef } from "react";
import type { ShaderPreset } from "./types";

/**
 * Dependency-free WebGL backdrop for the banner engine.
 *
 * Each preset is a tiny full-screen fragment shader (raw WebGL1, no three.js
 * needed at runtime). The canvas only draws while it is on screen and the tab
 * is visible, and reduced-motion visitors get a single still frame. When WebGL
 * is unavailable the CSS fallback backdrop underneath simply stays visible.
 */

interface WebGLStageProps {
  preset: ShaderPreset;
  accentHex?: string;
  secondaryHex?: string;
  className?: string;
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const COMMON_GLSL = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_pointer;
uniform vec3 u_accent;
uniform vec3 u_secondary;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

const FRAGMENT_SHADERS: Record<ShaderPreset, string> = {
  "volumetric-obsidian": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec3 col = mix(vec3(0.018, 0.042, 0.088), vec3(0.004, 0.014, 0.036), smoothstep(0.0, 1.0, uv.y));
  col += u_secondary * 0.14 * exp(-length(p - vec2(0.32 * aspect, -0.05)) * 1.6);

  vec2 lampA = vec2((0.28 + u_pointer.x * 0.10) * aspect, 0.62);
  vec2 dA = p - lampA;
  float angleA = atan(dA.x, -dA.y);
  float coneA = exp(-pow(angleA * 2.4, 2.0)) * smoothstep(0.65, -0.55, p.y);
  float hazeA = 0.78 + 0.22 * noise(uv * 5.0 + vec2(u_time * 0.12, -u_time * 0.08));
  col += mix(vec3(0.18, 0.52, 0.98), u_secondary * 1.5, 0.45) * coneA * hazeA * 0.48;

  vec2 lampB = vec2((0.68 - u_pointer.x * 0.06) * aspect, 0.35 + u_pointer.y * 0.06);
  float glowB = exp(-length(p - lampB) * 1.85);
  col += u_accent * glowB * 0.62;

  float horizon = smoothstep(0.24, 0.225, uv.y);
  float horizonLine = exp(-abs(uv.y - 0.23) * 75.0) * smoothstep(-0.2, 0.65, uv.x);
  col = mix(col, col * 0.58 + u_accent * 0.05 * exp(-abs(uv.x - 0.72) * 3.0), horizon);
  col += mix(vec3(0.45, 0.75, 1.0), u_accent, 0.55) * horizonLine * 0.42;

  col += (hash(uv * u_res + fract(u_time)) - 0.5) * 0.015;
  gl_FragColor = vec4(col, 1.0);
}
`,

  "sunlit-dapple": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  vec3 topCol = vec3(0.985, 0.976, 0.956);
  vec3 botCol = vec3(0.925, 0.952, 0.980);
  vec3 col = mix(botCol, topCol, uv.y);

  vec2 rot = vec2(uv.x * 0.82 + uv.y * 0.57, -uv.x * 0.57 + uv.y * 0.82);
  float blinds = sin((rot.x * 16.0) + u_pointer.x * 0.45 + sin(u_time * 0.28) * 0.25);
  float dapple = smoothstep(-0.15, 0.65, blinds) * (0.65 + 0.35 * noise(rot * 5.5 + u_time * 0.08));

  float sunMask = smoothstep(0.15, 0.95, uv.x) * smoothstep(0.05, 0.95, uv.y);
  vec3 warmSun = mix(vec3(1.0, 0.95, 0.86), u_accent, 0.14);
  col = mix(col, col * 0.945, (1.0 - dapple) * 0.48 * sunMask);
  col += warmSun * dapple * sunMask * 0.11;

  float halo = exp(-length((uv - vec2(0.73 + u_pointer.x * 0.03, 0.52 - u_pointer.y * 0.03)) * vec2(1.4, 1.0)) * 2.5);
  col = mix(col, mix(vec3(1.0), u_accent, 0.16), halo * 0.55);

  gl_FragColor = vec4(col, 1.0);
}
`,

  "kinetic-halftone": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 center = vec2(0.72 + u_pointer.x * 0.03, 0.50 - u_pointer.y * 0.03);
  vec2 d = (uv - center) * vec2(aspect, 1.0);
  float r = length(d);
  float ang = atan(d.y, d.x);

  vec3 base = mix(u_accent, u_accent * 0.82 + vec3(0.08, 0.0, 0.02), clamp(r * 0.95, 0.0, 1.0));
  float rays = smoothstep(0.15, 0.85, sin(ang * 18.0 - u_time * 0.65));
  base += vec3(1.0, 0.55, 0.18) * rays * 0.14 * smoothstep(0.05, 0.9, r);

  float wedge = smoothstep(0.46, 0.452, uv.x + uv.y * 0.14);
  vec3 cobalt = mix(u_secondary, vec3(0.0, 0.15, 0.36), uv.y);
  vec3 col = mix(base, cobalt, wedge * 0.94);

  vec2 gridUv = uv * vec2(aspect * 34.0, 34.0);
  vec2 cell = fract(gridUv) - 0.5;
  float dotRadius = clamp(0.36 - r * 0.28, 0.06, 0.34);
  float dotMask = smoothstep(dotRadius + 0.04, dotRadius - 0.04, length(cell));
  col = mix(col, col * 1.16 + vec3(0.06), dotMask * 0.26 * (1.0 - wedge * 0.6));

  col += vec3(1.0, 0.88, 0.62) * exp(-r * 3.1) * 0.36;

  gl_FragColor = vec4(col, 1.0);
}
`,

  "portal-beams": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec3 deepNavy = vec3(0.015, 0.082, 0.195);
  vec3 midBlue = u_secondary * 0.85;
  vec3 col = mix(deepNavy, midBlue, smoothstep(0.0, 1.0, uv.x * 0.7 + uv.y * 0.4));

  vec2 vp = vec2(0.72 + u_pointer.x * 0.05, 0.50 - u_pointer.y * 0.04);
  float lineFreq = abs(fract((uv.y - 0.5) * 9.0 + u_pointer.y * 0.12) - 0.5);
  float horizLines = smoothstep(0.04, 0.01, lineFreq) * smoothstep(0.28, 0.92, uv.x);
  float pulse = 0.55 + 0.45 * sin(uv.x * 10.0 - u_time * 1.4);
  col += u_accent * horizLines * pulse * 0.34;

  float d = length((uv - vp) * vec2(aspect * 0.75, 1.0));
  col += mix(vec3(0.15, 0.45, 0.95), u_accent, 0.35) * exp(-d * 2.1) * 0.52;

  gl_FragColor = vec4(col, 1.0);
}
`,

  "liquid-prism": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  float t = u_time * 0.25;

  vec2 p = uv * 2.6 + u_pointer * 0.18;
  float w1 = sin(p.x * 1.9 + t + sin(p.y * 1.7 - t * 0.8));
  float w2 = cos(p.y * 2.1 - t * 1.1 + sin(p.x * 1.4 + t));
  float caustic = smoothstep(-0.2, 0.95, (w1 + w2) * 0.5);

  vec3 baseDark = vec3(0.032, 0.078, 0.165);
  vec3 prismBlue = vec3(0.06, 0.34, 0.72);
  vec3 prismCyan = vec3(0.16, 0.76, 0.88);
  vec3 prismOrange = u_accent;

  vec3 col = mix(baseDark, prismBlue, 0.45 + 0.35 * uv.x);
  col += prismCyan * pow(caustic, 2.2) * 0.32;
  col += prismOrange * pow(smoothstep(0.25, 1.0, sin(p.x * 1.2 - p.y * 1.6 + t) * 0.5 + 0.5), 2.8) * 0.38 * smoothstep(0.2, 0.9, uv.x);

  float ribbon = exp(-abs((uv.y - 0.52) - sin(uv.x * 4.2 + t * 1.2) * 0.14) * 14.0);
  col += mix(vec3(0.75, 0.92, 1.0), prismOrange, uv.x) * ribbon * 0.24;

  gl_FragColor = vec4(col, 1.0);
}
`,

  "runway-curtain": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  float t = u_time * 0.18;

  vec3 base = mix(vec3(0.055, 0.062, 0.082), vec3(0.095, 0.105, 0.135), uv.y);

  float fold = sin(uv.x * 14.0 + sin(uv.y * 2.5 + t) * 0.8 + u_pointer.x * 0.6);
  float specular = pow(clamp(fold * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float stageMask = smoothstep(0.18, 0.88, uv.x);
  base += mix(vec3(0.24, 0.30, 0.42), u_accent * 0.72, 0.35) * specular * 0.24 * stageMask;

  float spot = exp(-length((uv - vec2(0.72 + u_pointer.x * 0.04, 0.55)) * vec2(1.3, 0.9)) * 2.3);
  base += mix(vec3(0.95, 0.88, 0.80), u_accent, 0.32) * spot * 0.30;

  base += (hash(uv * u_res + fract(u_time * 0.3)) - 0.5) * 0.022;
  gl_FragColor = vec4(base, 1.0);
}
`,

  "isometric-grid": `
${COMMON_GLSL}
void main() {
  vec2 uv = v_uv;
  vec3 col = mix(vec3(0.014, 0.068, 0.180), vec3(0.006, 0.024, 0.072), uv.y);

  vec2 p = (uv - vec2(0.68, 0.52)) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
  p += u_pointer * 0.04;
  float a = 0.523598;
  vec2 iso1 = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
  vec2 iso2 = vec2(p.x * cos(-a) - p.y * sin(-a), p.x * sin(-a) + p.y * cos(-a));

  float g1 = smoothstep(0.025, 0.0, abs(fract(iso1.y * 8.5) - 0.5));
  float g2 = smoothstep(0.025, 0.0, abs(fract(iso2.y * 8.5) - 0.5));
  float grid = max(g1, g2) * exp(-length(p) * 1.15);

  float scan = exp(-abs(uv.x - fract(u_time * 0.12)) * 12.0);
  col += vec3(0.16, 0.56, 0.98) * grid * 0.34;
  col += u_accent * grid * scan * 0.55;
  col += u_accent * exp(-length(p - vec2(0.05, -0.05)) * 2.2) * 0.30;

  gl_FragColor = vec4(col, 1.0);
}
`,
};

function hexToVec3(hex: string): [number, number, number] {
  const clean = (hex || "#F37021").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (full.length !== 6) return [0.95, 0.44, 0.13];
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [isNaN(r) ? 0.95 : r, isNaN(g) ? 0.44 : g, isNaN(b) ? 0.13 : b];
}

export function WebGLStage({
  preset,
  accentHex = "#F37021",
  secondaryHex = "#00468B",
  className = "",
}: WebGLStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef(hexToVec3(accentHex));
  const secondaryRef = useRef(hexToVec3(secondaryHex));
  accentRef.current = hexToVec3(accentHex);
  secondaryRef.current = hexToVec3(secondaryHex);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // jsdom has no WebGL (and logs a noisy "not implemented" error if asked).
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let visible = true;
    let tabVisible = typeof document === "undefined" ? true : document.visibilityState !== "hidden";

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(canvas);

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
        preserveDrawingBuffer: false,
      }) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl) {
      observer?.disconnect();
      return;
    }

    const compile = (type: number, source: string) => {
      const sh = gl!.createShader(type);
      if (!sh) return null;
      gl!.shaderSource(sh, source);
      gl!.compileShader(sh);
      if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
        gl!.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADERS[preset]);
    if (!vs || !fs) {
      observer?.disconnect();
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      observer?.disconnect();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      observer?.disconnect();
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, "a_pos");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uRes = gl.getUniformLocation(program, "u_res");
    const uPointer = gl.getUniformLocation(program, "u_pointer");
    const uAccent = gl.getUniformLocation(program, "u_accent");
    const uSecondary = gl.getUniformLocation(program, "u_secondary");

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr * 0.75));
      const h = Math.max(2, Math.floor(canvas.clientHeight * dpr * 0.75));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resize);
      ro.observe(canvas);
    }

    let rafId = 0;
    let disposed = false;
    const start = performance.now();

    const draw = (now: number) => {
      if (!gl || disposed) return;
      if (!visible || !tabVisible) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Start transparent so the CSS gradient backdrop underneath stays
      // visible when the shader draws nothing (or WebGL is unsupported).
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const elapsed = reducedMotion ? 1.5 : (now - start) * 0.001;
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uPointer, 0, 0);
      gl.uniform3fv(uAccent, accentRef.current);
      gl.uniform3fv(uSecondary, secondaryRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const frame = (now: number) => {
      if (disposed) return;
      draw(now);
      if (!reducedMotion) rafId = window.requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible && !reducedMotion && !disposed) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = window.requestAnimationFrame(frame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      ro?.disconnect();
      observer?.disconnect();
      gl!.deleteBuffer(buf);
      gl!.deleteProgram(program);
      gl!.deleteShader(vs);
      gl!.deleteShader(fs);
    };
  }, [preset]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`sp-webgl pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
