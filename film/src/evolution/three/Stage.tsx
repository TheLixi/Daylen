import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ShaderPass, ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';

export type V3 = [number, number, number];

/** Frame-driven camera: applied inside the render loop so every frame is deterministic. */
export const Cam = ({ pos, target, fov = 32, roll = 0, up }: { pos: V3; target: V3; fov?: number; roll?: number; up?: V3 }) => {
  const ref = useRef({ pos, target, fov, roll, up });
  ref.current = { pos, target, fov, roll, up };
  useFrame(({ camera }) => {
    const c = camera as THREE.PerspectiveCamera;
    const { pos: p, target: t, fov: f, roll: r, up } = ref.current;
    c.position.set(p[0], p[1], p[2]);
    if (up) c.up.set(up[0], up[1], up[2]);
    else c.up.set(Math.sin(r), Math.cos(r), 0);
    c.lookAt(t[0], t[1], t[2]);
    if (c.fov !== f) {
      c.fov = f;
      c.updateProjectionMatrix();
    }
  }, -1);
  return null;
};

/**
 * The post-processing composer attaches its passes in effects that run after the canvas's
 * first advance(); re-advance once everything is mounted, for every frame, before capture.
 */
const Settle = () => {
  const frame = useCurrentFrame();
  const advance = useThree((s) => s.advance);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const h = delayRender('settle composer');
    let id2: ReturnType<typeof setTimeout> | undefined;
    const id = setTimeout(() => {
      advance(performance.now());
      // Force the (software) GPU to finish this frame before the screenshot: a 1-px readback
      // blocks until every queued draw (transmission, bloom) has landed in the drawing buffer.
      // Without it, heavy glass frames were sometimes captured while the canvas was still blank.
      const ctx = gl.getContext();
      ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
      ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, new Uint8Array(4));
      ctx.finish();
      id2 = setTimeout(() => continueRender(h), 0);
    }, 0);
    return () => {
      clearTimeout(id);
      if (id2) clearTimeout(id2);
      continueRender(h);
    };
  }, [frame, advance, gl]);
  return null;
};

/**
 * A single NaN/Inf pixel (an over-bright half-float highlight, a degenerate normal) is smeared
 * over the whole frame by the bloom mip chain and blacks out the canvas. Scrub them first.
 */
const makeSanitize = () =>
  new ShaderPass(
    new THREE.ShaderMaterial({
      uniforms: { inputBuffer: { value: null } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform sampler2D inputBuffer; varying vec2 vUv;
        void main() {
          vec4 c = texture2D(inputBuffer, vUv);
          if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
          gl_FragColor = min(max(c, vec4(0.0)), vec4(64.0));
        }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
    'inputBuffer',
  );

/** Studio light for metal and glass: thin strip lights give clean specular lines, not blocks. */
export const Studio = ({ intensity = 1, warm = 0 }: { intensity?: number; warm?: number }) => (
  <Environment resolution={512} frames={1}>
    <color attach="background" args={['#020308']} />
    <Lightformer form="rect" intensity={4.5 * intensity} color="#ffffff" position={[0, 6, -2]} scale={[16, 0.3, 1]} rotation-x={Math.PI / 2} />
    <Lightformer form="rect" intensity={3.2 * intensity} color="#9beeff" position={[-6, 0, 1]} scale={[0.35, 14, 1]} rotation-y={Math.PI / 2} />
    <Lightformer form="rect" intensity={3.6 * intensity} color="#3d86ff" position={[6, 0, -1]} scale={[0.35, 14, 1]} rotation-y={-Math.PI / 2} />
    <Lightformer form="rect" intensity={2.2 * intensity} color={warm > 0 ? '#ffe7c8' : '#e8f8ff'} position={[3, 3, 6]} scale={[6, 0.25, 1]} rotation-z={0.5} />
    <Lightformer form="rect" intensity={1.4 * intensity} color="#00c8ff" position={[-3, -4, 5]} scale={[7, 0.2, 1]} rotation-z={-0.3} />
  </Environment>
);

export const Stage = ({
  children,
  bloom = 0.9,
  threshold = 1.0,
  vignette = 0.55,
  bg = '#05070c',
  exposure = 1,
  tone = false,
  post = true,
}: {
  children: ReactNode;
  bloom?: number;
  threshold?: number;
  vignette?: number;
  bg?: string;
  exposure?: number;
  /** AgX tone mapping for pure-3D shots; off where real UI must keep its exact colours. */
  tone?: boolean;
  post?: boolean;
}) => {
  const { width, height } = useVideoConfig();
  const sanitize = useMemo(makeSanitize, []);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      dpr={1}
      camera={{ position: [0, 0, 20], fov: 32, near: 0.05, far: 400 }}
      gl={{ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', toneMappingExposure: exposure }}
      linear={false}
      onCreated={({ gl }) => { gl.transmissionResolutionScale = 0.5; }}
    >
      <color attach="background" args={[bg]} />
      {children}
      {post && <Settle />}
      {post && (
        <EffectComposer multisampling={0}>
          <primitive object={sanitize} />
          <Bloom mipmapBlur intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.18} radius={0.72} />
          {tone ? <ToneMapping mode={ToneMappingMode.AGX} /> : <Vignette eskil={false} offset={0.22} darkness={0} />}
          <Vignette eskil={false} offset={0.22} darkness={vignette} />
        </EffectComposer>
      )}
    </ThreeCanvas>
  );
};
