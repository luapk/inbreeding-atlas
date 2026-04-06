import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import DogModel from './DogModel';

// Moves the camera to the breed's preferred position without remounting the Canvas.
function CameraRig({ position, target }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(...position);
    camera.lookAt(...target);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position[0], position[1], position[2], target[0], target[1], target[2]]);
  return null;
}

export default function Viewport({ breed, gen, selectedZone, onZoneHover }) {
  const camPos    = breed.cameraPos    ?? [0, 0.3, 1.8];
  const camTarget = breed.cameraTarget ?? [0, 0,   0  ];

  return (
    <div style={{ width: "100%", height: "100%", cursor: "grab" }}>
      <Canvas camera={{ position: camPos, fov: 55 }}>
        <ambientLight intensity={0.8} />

        <CameraRig position={camPos} target={camTarget} />

        <Suspense fallback={null}>
          <DogModel
            breed={breed}
            gen={gen}
            selectedZone={selectedZone}
            onZoneHover={onZoneHover}
          />
        </Suspense>

        <OrbitControls
          autoRotate
          autoRotateSpeed={0.6}
          enablePan={false}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.8}
          target={camTarget}
        />
      </Canvas>
    </div>
  );
}
