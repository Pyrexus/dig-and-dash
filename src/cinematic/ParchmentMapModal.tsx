import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { LAYERS, type LayerId } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { createParchmentTexture } from './parchmentTexture';

function ScrollMapMesh({
  exploredSegments,
  depth,
}: {
  exploredSegments: number[];
  depth: number;
}) {
  const texture = useMemo(
    () => createParchmentTexture(exploredSegments, depth),
    [exploredSegments, depth],
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <>
      <color attach="background" args={['#090d14']} />
      <ambientLight intensity={0.9} color="#ffe4bd" />
      <directionalLight position={[2, 4, 4]} intensity={1.4} color="#ffdba8" />

      <group rotation={[-0.14, 0, 0]}>
        <mesh>
          <planeGeometry args={[6.4, 4.0]} />
          <meshStandardMaterial map={texture} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-3.25, 0, 0.08]}>
          <cylinderGeometry args={[0.14, 0.14, 4.25, 16]} />
          <meshStandardMaterial color="#4a2b16" roughness={0.7} />
        </mesh>
        <mesh position={[3.25, 0, 0.08]}>
          <cylinderGeometry args={[0.14, 0.14, 4.25, 16]} />
          <meshStandardMaterial color="#4a2b16" roughness={0.7} />
        </mesh>
      </group>
      <OrbitControls
        enablePan={false}
        minDistance={2.8}
        maxDistance={7.4}
        maxPolarAngle={Math.PI / 1.8}
        minPolarAngle={Math.PI / 3.5}
      />
    </>
  );
}

export default function ParchmentMapModal() {
  const exploredSegments = useGameStore((s) => s.exploredSegments);
  const depth = useGameStore((s) => s.depth);
  const setMapOpen = useGameStore((s) => s.setMapOpen);

  const handleJump = (layerId: LayerId) => {
    soundEngine.playUiClick();
    gameBus.emit('game:jump-layer', { layerId });
    setMapOpen(false);
  };

  return (
    <div className="map-modal-backdrop" role="dialog" aria-modal="true" aria-label="Full 3D Parchment Map">
      <div className="map-modal-shell">
        <div className="map-modal-header">
          <div>
            <h2>Mount Veyra Parchment Chart</h2>
            <p>Drag to tilt the 3D scroll · Current Depth: {depth}m / 1,000m</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              soundEngine.playUiClick();
              setMapOpen(false);
            }}
          >
            Close [M / Esc]
          </button>
        </div>

        <div className="map-canvas-wrap">
          <Canvas camera={{ position: [0, 0.5, 5.1], fov: 44 }} dpr={[1, 1.5]}>
            <ScrollMapMesh exploredSegments={exploredSegments} depth={depth} />
          </Canvas>
        </div>

        <div className="map-demo-bar">
          <span className="map-demo-label">Judge Demo Layer Jump (F1–F4):</span>
          <div className="map-demo-buttons">
            {LAYERS.map((l, i) => (
              <button
                key={l.id}
                type="button"
                className="btn-chip"
                style={{ borderColor: l.palette.accent }}
                onClick={() => handleJump(l.id)}
              >
                F{i + 1} · {l.name} ({l.depthStart}m)
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
