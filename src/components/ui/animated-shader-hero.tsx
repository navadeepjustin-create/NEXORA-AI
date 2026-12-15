"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedShaderHeroProps {
  variant?: "hero" | "ambient";
  className?: string;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_intensity;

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

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 2.03;
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    float t = u_time * 0.14;
    vec2 q = vec2(fbm(p * 1.45 + vec2(t, t * 0.6)), fbm(p * 1.45 + vec2(-t * 0.8, t * 0.5)));
    vec2 r = vec2(fbm(p * 1.85 + 1.8 * q + vec2(1.7, 9.2)), fbm(p * 1.85 + 1.8 * q + vec2(8.3, 2.8)));
    float f = fbm(p * 1.4 + 2.1 * r);

    float horizon = exp(-abs(p.y + 0.15 * sin(p.x * 1.6 + t * 2.0)) * 2.1);
    float radial = exp(-length(p - vec2(0.0, -0.05)) * 1.15);

    vec3 deepBlack = vec3(0.02, 0.02, 0.02);
    vec3 orange = vec3(1.0, 0.54, 0.0);
    vec3 amber = vec3(1.0, 0.76, 0.28);
    vec3 goldHighlight = vec3(1.0, 0.88, 0.54);

    float energy = clamp((f * 0.7 + horizon * 0.55) * radial, 0.0, 1.0);
    vec3 col = deepBlack;
    col = mix(col, orange, smoothstep(0.18, 0.65, energy) * 0.75 * u_intensity);
    col = mix(col, amber, smoothstep(0.45, 0.85, energy) * 0.65 * u_intensity);
    col += goldHighlight * pow(smoothstep(0.62, 1.0, energy), 2.0) * 0.42 * u_intensity;

    float vignette = smoothstep(1.35, 0.25, length(uv - 0.5) * 1.4);
    col *= mix(0.65, 1.0, vignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AnimatedShaderHero({
  variant = "hero",
  className = "",
}: AnimatedShaderHeroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl =
        (canvas.getContext("webgl", {
          alpha: false,
          antialias: false,
          powerPreference: "low-power",
        }) as WebGLRenderingContext | null) ??
        (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      FRAGMENT_SHADER
    );
    if (!vertexShader || !fragmentShader) {
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFailed(true);
      return;
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      setWebglFailed(true);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    const resolutionLoc = gl.getUniformLocation(program, "u_resolution");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const intensityLoc = gl.getUniformLocation(program, "u_intensity");

    const intensity = variant === "hero" ? 1.0 : 0.45;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const maxDpr = rect.width < 768 ? 1.15 : 1.5;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl?.viewport(0, 0, width, height);
      }
    };

    resize();

    let rafId = 0;
    let visible = true;
    const start = performance.now();

    const draw = (now: number) => {
      if (!gl) return;
      const elapsed = (now - start) / 1000;
      gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform1f(intensityLoc, intensity);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reducedMotion && visible) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw(start);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && !reducedMotion) {
      observer = new IntersectionObserver(
        (entries) => {
          const isInView = entries[0]?.isIntersecting ?? true;
          if (isInView && !visible) {
            visible = true;
            rafId = window.requestAnimationFrame(draw);
          } else if (!isInView) {
            visible = false;
            window.cancelAnimationFrame(rafId);
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas);
    }

    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      observer?.disconnect();
      if (gl) {
        gl.deleteBuffer(buffer);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
        gl.deleteProgram(program);
      }
    };
  }, [variant]);

  const fallbackGradient =
    variant === "hero"
      ? "radial-gradient(ellipse 85% 60% at 50% 42%, rgba(255,138,0,0.30) 0%, rgba(255,194,71,0.12) 38%, rgba(5,5,5,0.96) 78%), #050505"
      : "radial-gradient(circle at 25% 20%, rgba(255,138,0,0.16) 0%, rgba(255,194,71,0.06) 35%, transparent 72%), #050505";

  return (
    <div
      aria-hidden="true"
      data-webgl-fallback={webglFailed ? "true" : "false"}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ background: fallbackGradient }}
    >
      {!webglFailed && (
        <canvas
          ref={canvasRef}
          className="h-full w-full opacity-95"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-[var(--bg)]" />
    </div>
  );
}
