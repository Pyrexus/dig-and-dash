import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { STORY } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { createParchmentTexture } from './parchmentTexture';

interface IntroCinematic3DProps {
  onComplete: () => void;
}

function UnrollingScrollScene({ onFinish }: { onFinish: () => void }) {
  const { camera } = useThree();
  const scrollRef = useRef<THREE.Group>(null);
  const parchmentMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const mountainRef = useRef<THREE.Group>(null);
  const progress = useRef({ unroll: 0.08 });

  const texture = useMemo(() => createParchmentTexture([0, 1, 2], 0), []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // GSAP camera choreography:
  // 1) Unroll parchment map to fill screen
  // 2) Sweep across map toward Mount Veyra
  // 3) Zoom into the miniature 3D mountain & dive straight into the glowing cave mouth
  useEffect(() => {
    camera.position.set(0, 2.8, 5.4);
    camera.lookAt(0, 0, 0);

    const tl = gsap.timeline({
      onComplete: () => {
        onFinish();
      },
    });

    tl.to(progress.current, {
      unroll: 1,
      duration: 2.6,
      ease: 'power2.out',
    })
      .to(
        camera.position,
        {
          x: -0.9,
          y: 1.8,
          z: 4.1,
          duration: 3.1,
          ease: 'sine.inOut',
        },
        0.5,
      )
      .to(camera.position, {
        x: -1.15,
        y: 0.72,
        z: 2.05,
        duration: 3.0,
        ease: 'power2.inOut',
      })
      .to(camera.position, {
        x: -1.18,
        y: 0.32,
        z: 0.35,
        duration: 2.3,
        ease: 'power3.in',
      });

    return () => {
      tl.kill();
    };
  }, [camera, onFinish]);

  useFrame((state) => {
    if (scrollRef.current) {
      scrollRef.current.scale.x = progress.current.unroll;
      scrollRef.current.rotation.x = -0.22 + Math.sin(state.clock.elapsedTime * 0.6) * 0.02;
    }
    if (mountainRef.current) {
      mountainRef.current.scale.setScalar(Math.max(0.01, (progress.current.unroll - 0.3) / 0.7));
    }
    camera.lookAt(-1.18 * Math.max(0, 1 - camera.position.z / 5.4), 0.25, 0);
  });

  return (
    <>
      <color attach="background" args={['#090d14']} />
      <fog attach="fog" args={['#090d14', 4.5, 13]} />
      <ambientLight intensity={0.75} color="#ffdcb0" />
      <directionalLight position={[2.5, 5, 4]} intensity={1.7} color="#ffe3b3" />
      <pointLight position={[-1.18, 0.38, 0.55]} intensity={2.4} color="#7ef7c4" distance={3.5} />

      <Sparkles count={45} scale={[7, 3, 4]} size={2.2} speed={0.35} color="#ffd580" />

      <group ref={scrollRef} position={[0, 0, 0]}>
        {/* Coffee-brown parchment scroll plane */}
        <mesh receiveShadow>
          <planeGeometry args={[6.4, 4.0, 24, 16]} />
          <meshStandardMaterial
            ref={parchmentMatRef}
            map={texture}
            roughness={0.86}
            metalness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Wooden scroll rollers on left and right */}
        <mesh position={[-3.25, 0, 0.08]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 4.25, 16]} />
          <meshStandardMaterial color="#4a2b16" roughness={0.7} />
        </mesh>
        <mesh position={[3.25, 0, 0.08]}>
          <cylinderGeometry args={[0.14, 0.14, 4.25, 16]} />
          <meshStandardMaterial color="#4a2b16" roughness={0.7} />
        </mesh>

        {/* Miniature 3D Mount Veyra rising right out of the parchment map */}
        <group ref={mountainRef} position={[-1.18, 0.12, 0.06]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.25, 0.42]}>
            <coneGeometry args={[0.78, 1.05, 6]} />
            <meshStandardMaterial color="#3c2a1e" roughness={0.92} flatShading />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0.4, 0]} position={[0.45, -0.05, 0.28]}>
            <coneGeometry args={[0.48, 0.65, 5]} />
            <meshStandardMaterial color="#4f3726" roughness={0.9} flatShading />
          </mesh>
          {/* Glowing dark cave mouth */}
          <mesh position={[0, -0.05, 0.22]}>
            <circleGeometry args={[0.21, 16]} />
            <meshBasicMaterial color="#04080d" />
          </mesh>
          <Float speed={2.4} floatIntensity={0.08}>
            <mesh position={[0, -0.04, 0.25]}>
              <ringGeometry args={[0.18, 0.24, 24]} />
              <meshBasicMaterial color="#8affc1" transparent opacity={0.75} />
            </mesh>
          </Float>
        </group>
      </group>
    </>
  );
}

export default function IntroCinematic3D({ onComplete }: IntroCinematic3DProps) {
  const [beatIdx, setBeatIdx] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    let elapsed = 0;
    STORY.introBeats.forEach((beat, idx) => {
      if (idx > 0) {
        timers.push(window.setTimeout(() => setBeatIdx(idx), elapsed));
      }
      elapsed += beat.durationMs;
    });
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const currentBeat = STORY.introBeats[Math.min(beatIdx, STORY.introBeats.length - 1)];

  return (
    <div className="cinematic-overlay" role="region" aria-label="Dig and Dash intro story">
      <Canvas dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <UnrollingScrollScene onFinish={onComplete} />
      </Canvas>

      <div className="cinematic-caption-box">
        <span className="cinematic-tag">{currentBeat.title}</span>
        <p className="cinematic-caption">{currentBeat.caption}</p>
      </div>

      <button
        type="button"
        className="btn-ghost skip-intro-btn"
        onClick={() => {
          soundEngine.unlock();
          soundEngine.playUiClick();
          onComplete();
        }}
      >
        Skip Intro ⏭
      </button>
    </div>
  );
}
