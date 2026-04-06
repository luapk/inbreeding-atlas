/**
 * Interactive 3D globe using @react-three/fiber.
 * Country borders are rendered as THREE.Line objects on a sphere surface.
 * The highlighted country glows in amber; the globe auto-rotates and is
 * draggable. A pulsing dot marks the breed's origin centroid.
 */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { feature } from 'topojson-client';
import countriesJson from 'world-atlas/countries-50m.json';

const HIGHLIGHT_IDS = { uk: '826', germany: '276' };

// Where the globe faces on first load
const LOOK_AT = {
  uk:      { lat: 54, lon:  -2 },
  germany: { lat: 51, lon:  10 },
};

const R = 1.0;

function latLonToVec3(lat, lon, r = R) {
  const phi   = (90 - lat)  * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
     r * Math.cos(phi),
     r * Math.sin(phi) * Math.sin(theta),
  );
}

function ringToPoints(coords) {
  return coords.map(([lon, lat]) => latLonToVec3(lat, lon, R * 1.002));
}

function makeLineObjects(features, hlId) {
  const bgMat  = new THREE.LineBasicMaterial({ color: '#162d44' });
  const hlMat  = new THREE.LineBasicMaterial({ color: '#ff6d00' });
  const lines  = [];

  for (const f of features) {
    const isHl   = f.id === hlId;
    const mat    = isHl ? hlMat : bgMat;
    const coords = f.geometry.type === 'Polygon'
      ? f.geometry.coordinates
      : f.geometry.type === 'MultiPolygon'
        ? f.geometry.coordinates.flat(1)
        : [];

    for (const ring of coords) {
      const pts = ringToPoints(ring);
      if (pts.length < 2) continue;
      const geo  = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, mat);
      lines.push({ obj: line, isHl });
    }
  }
  return lines;
}

function GlobeScene({ highlight }) {
  const groupRef  = useRef();
  const hlId      = HIGHLIGHT_IDS[highlight];

  const { lines, dotPos } = useMemo(() => {
    const all   = feature(countriesJson, countriesJson.objects.countries);
    const lines = makeLineObjects(all.features, hlId);
    const look  = LOOK_AT[highlight];
    const dotPos = look ? latLonToVec3(look.lat, look.lon, R * 1.015) : null;
    return { lines, dotPos };
  }, [hlId, highlight]);

  // Face the target country on load
  const initialY = useMemo(() => {
    const look = LOOK_AT[highlight];
    return look ? -(look.lon + 180) * (Math.PI / 180) : 0;
  }, [highlight]);

  // Auto-rotate slowly
  useFrame((_, dt) => {
    if (groupRef.current) groupRef.current.rotation.y += dt * 0.10;
  });

  return (
    <group ref={groupRef} rotation={[0, initialY, 0]}>
      {/* Dark sphere backdrop */}
      <mesh>
        <sphereGeometry args={[R, 48, 48]} />
        <meshBasicMaterial color="#040c18" side={THREE.BackSide} />
      </mesh>

      {/* Very subtle lat/lon grid */}
      <mesh>
        <sphereGeometry args={[R * 0.999, 24, 24]} />
        <meshBasicMaterial color="#0a1a2c" wireframe transparent opacity={0.18} />
      </mesh>

      {/* Country borders — primitives */}
      {lines.map(({ obj }, i) => (
        <primitive key={i} object={obj} />
      ))}

      {/* Origin dot */}
      {dotPos && (
        <mesh position={dotPos}>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshBasicMaterial color="#ff6d00" />
        </mesh>
      )}
    </group>
  );
}

export default function GlobeMap({ highlight, label }) {
  return (
    <div>
      <div style={{
        width: '100%', aspectRatio: '16/9',
        borderRadius: 10, overflow: 'hidden',
        border: '1px solid #1a3050',
        background: '#04080f',
      }}>
        <Canvas
          camera={{ position: [0, 0, 2.6], fov: 38 }}
          gl={{ antialias: true, alpha: false }}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <GlobeScene highlight={highlight} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate={false}
            minPolarAngle={Math.PI * 0.2}
            maxPolarAngle={Math.PI * 0.8}
          />
        </Canvas>
      </div>

      {label && (
        <div style={{ fontSize: 9, color: '#3a5868', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 7 }}>
          {label}
        </div>
      )}
    </div>
  );
}
