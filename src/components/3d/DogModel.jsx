import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useEffect, useRef } from 'react';
import { injectDeformationShader } from '../shaders/deformation';
import { sevColor } from '../ProjectionModel';

const _tmpColor = new THREE.Color();
function zoneColor(sev) {
  const [r, g, b] = sevColor(sev);
  _tmpColor.setRGB(r, g, b, THREE.SRGBColorSpace);
  return [_tmpColor.r, _tmpColor.g, _tmpColor.b];
}

// assignZone is now breed-specific — see breed.zoneMap() in breeds.js

// Collect the best single geometry from a GLTF result.
// Strategy: prefer named 'MainMesh', otherwise merge all mesh geometries.
function extractGeometry(nodes) {
  // Prefer the named node (works for bulldog)
  if (nodes.MainMesh?.isMesh) return nodes.MainMesh.geometry.clone();

  const meshes = Object.values(nodes).filter(n => n.isMesh && n.geometry);
  if (meshes.length === 0) return null;
  if (meshes.length === 1) return meshes[0].geometry.clone();

  // Multiple meshes — strip to position+normal only before merging so
  // attribute mismatches (UV sets, skinning data, etc.) don't cause failure.
  const stripped = meshes.map(m => {
    const src = m.geometry;
    const g   = new THREE.BufferGeometry();
    g.setAttribute('position', src.attributes.position.clone());
    if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone());
    if (src.index) g.setIndex(src.index.clone());
    // Apply node's local matrix so sub-meshes land in the right place
    if (m.matrix) g.applyMatrix4(m.matrix);
    return g;
  });

  try {
    const merged = mergeGeometries(stripped, false);
    return merged ?? stripped[0];
  } catch {
    return stripped[0];
  }
}

function ModelMesh({ breed, gen, selectedZone, onZoneHover }) {
  const gltf = useGLTF(breed.file);

  const flashStartRef = useRef(-1);
  const prevZoneRef   = useRef(null);

  useEffect(() => {
    if (selectedZone !== null && selectedZone !== prevZoneRef.current) {
      flashStartRef.current = performance.now() / 1000;
    }
    prevZoneRef.current = selectedZone;
  }, [selectedZone]);

  const { geo, uniforms } = useMemo(() => {
    const raw = extractGeometry(gltf.nodes);
    if (!raw) return { geo: null, uniforms: null };

    const g = raw;
    // Centre at world origin so camera target [0,0,0] frames it correctly
    g.computeBoundingBox();
    const center = new THREE.Vector3();
    g.boundingBox.getCenter(center);
    g.translate(-center.x, -center.y, -center.z);
    g.computeBoundingBox();

    const bb  = g.boundingBox;
    const sz  = new THREE.Vector3(); bb.getSize(sz);
    const ctr = new THREE.Vector3(); bb.getCenter(ctr);

    const sevByZone = {};
    breed.zones.forEach(z => { sevByZone[z.id] = z.sev; });

    const pos      = g.attributes.position;
    const colData  = new Float32Array(pos.count * 3);
    const zoneData = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const nX = (pos.getX(i) - bb.min.x) / sz.x;
      const nY = (pos.getY(i) - bb.min.y) / sz.y;
      const nZ = (pos.getZ(i) - bb.min.z) / sz.z;

      const zId        = breed.zoneMap(nX, nY, nZ);
      const sev        = sevByZone[zId] ?? 0.55;
      const [r, g2, b] = zoneColor(sev);

      colData[i * 3]     = r;
      colData[i * 3 + 1] = g2;
      colData[i * 3 + 2] = b;
      zoneData[i]        = zId;
    }

    g.setAttribute('color', new THREE.BufferAttribute(colData,  3));
    g.setAttribute('aZone', new THREE.BufferAttribute(zoneData, 1));

    const u = {
      uGen:           { value: 0 },
      uFlash:         { value: 1.0 },
      uSelectedZone:  { value: -1 },
      uBboxMin:       { value: bb.min.clone() },
      uBboxSize:      { value: sz.clone() },
      uBboxCenter:    { value: ctr.clone() },
      uSkullCompress: { value: breed.params.skullCompress  ?? 0 },
      uSkullWiden:    { value: breed.params.skullWiden     ?? 0 },
      uSkullDome:     { value: breed.params.skullDome      ?? 0 },
      uEyeProtrusion: { value: breed.params.eyeProtrusion  ?? 0 },
      uJawExtension:  { value: breed.params.jawExtension   ?? 0 },
      uJawWiden:      { value: breed.params.jawWiden       ?? 0 },
      uSpineHump:     { value: breed.params.spineHump      ?? 0 },
      uChestBarrel:   { value: breed.params.chestBarrel    ?? 0 },
      uHipSplay:      { value: breed.params.hipSplay       ?? 0 },
    };

    return { geo: g, uniforms: u };
  }, [gltf.nodes, breed]);

  useFrame(() => {
    if (!uniforms) return;
    uniforms.uGen.value          = gen / 10.0;
    uniforms.uSelectedZone.value = selectedZone !== null ? selectedZone : -1.0;

    if (flashStartRef.current >= 0) {
      const elapsed = performance.now() / 1000 - flashStartRef.current;
      if (elapsed < 0.8) {
        uniforms.uFlash.value = Math.max(0.05, 0.5 + 0.5 * Math.cos(elapsed * 2 * Math.PI / 0.4));
      } else {
        uniforms.uFlash.value = 1.0;
        flashStartRef.current = -1;
      }
    }
  });

  function handlePointerMove(e) {
    e.stopPropagation();
    if (!e.face || !geo) return;
    const zoneAttr = geo.attributes.aZone;
    if (!zoneAttr) return;
    onZoneHover?.(Math.round(zoneAttr.getX(e.face.a)), e.clientX, e.clientY);
  }

  if (!geo || !uniforms) return <FallbackBox />;

  const offset      = breed.modelOffset      ?? [0, 0, 0];
  const scale       = breed.modelScale       ?? 1;
  return (
    <group key={breed.id} position={offset} scale={scale}>
      {/* Invisible solid mesh — needed for pointer hit-testing (wireframe can't be raycasted) */}
      <mesh geometry={geo} onPointerMove={handlePointerMove} onPointerLeave={() => onZoneHover?.(null, 0, 0)}>
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Translucent fill — gives body depth and makes zone colours read clearly */}
      <mesh geometry={geo}>
        <meshBasicMaterial vertexColors transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Wireframe with deformation + zone dimming shaders */}
      <mesh geometry={geo}>
        <meshBasicMaterial
          vertexColors
          wireframe
          onBeforeCompile={(shader) => injectDeformationShader(shader, uniforms)}
        />
      </mesh>
    </group>
  );
}

export default function DogModel({ breed, gen, selectedZone, onZoneHover }) {
  return <ModelMesh breed={breed} gen={gen} selectedZone={selectedZone} onZoneHover={onZoneHover} />;
}

function FallbackBox() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#3a5868" wireframe />
    </mesh>
  );
}
