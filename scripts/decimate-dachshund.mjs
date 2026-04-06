/**
 * Decimates the dachshund GLB using Three.js mergeVertices + SimplifyModifier.
 * Target: ~90k triangles (matches English Bulldog density ~100k).
 *
 * Three.js works fine in Node.js — no DOM required for geometry operations.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SimplifyModifier } from 'three/examples/jsm/modifiers/SimplifyModifier.js';
import { NodeIO } from '@gltf-transform/core';
import { normals, prune } from '@gltf-transform/functions';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PATH = path.resolve(__dirname, '../public/models/dachshund.glb');

// ── 1. Load raw positions from GLB ───────────────────────────────────────────
const io  = new NodeIO();
const doc = await io.read(PATH).catch(e => {
  if (!e.message?.includes('KHR_materials_unlit')) throw e;
  return io.read(PATH);
});

const root   = doc.getRoot();
const meshes = root.listMeshes();
console.log(`Meshes: ${meshes.length}`);

const TARGET_TRIS = 95_000;
const simplifier  = new SimplifyModifier();

for (const mesh of meshes) {
  let primIdx = 0;
  for (const prim of mesh.listPrimitives()) {
    const posAttr = prim.getAttribute('POSITION');
    if (!posAttr) { primIdx++; continue; }

    const vertCount = posAttr.getCount();
    const inTris    = vertCount / 3;

    if (inTris < 5_000) { console.log(`Prim ${primIdx}: small mesh, skipping`); primIdx++; continue; }

    console.log(`Prim ${primIdx}: ${vertCount.toLocaleString()} verts, ${inTris.toLocaleString()} tris`);

    // ── 2. Read into Three.js BufferGeometry ─────────────────────────────────
    const positions = new Float32Array(vertCount * 3);
    const el = [0, 0, 0];
    for (let i = 0; i < vertCount; i++) {
      posAttr.getElement(i, el);
      positions[i * 3]     = el[0];
      positions[i * 3 + 1] = el[1];
      positions[i * 3 + 2] = el[2];
    }

    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // ── 3. Weld vertices → builds index buffer, creates manifold mesh ─────────
    console.log('  Welding...');
    geo = mergeVertices(geo, 1e-4);
    geo.computeVertexNormals();
    const weldedVerts = geo.attributes.position.count;
    const weldedTris  = geo.index.count / 3;
    console.log(`  After weld: ${weldedVerts.toLocaleString()} verts, ${weldedTris.toLocaleString()} tris`);

    if (weldedTris <= TARGET_TRIS) {
      console.log('  Already at target, skipping simplify.');
    } else {
      // ── 4. Simplify ──────────────────────────────────────────────────────────
      const removeVerts = geo.attributes.position.count - Math.round(TARGET_TRIS * geo.attributes.position.count / weldedTris);
      console.log(`  Simplifying (removing ${removeVerts.toLocaleString()} verts)...`);
      geo = simplifier.modify(geo, removeVerts);
      const finalTris = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
      console.log(`  After simplify: ${finalTris.toLocaleString()} tris`);
    }

    // ── 5. Write result back into gltf-transform document ────────────────────
    const newPos = geo.attributes.position.array;
    const newIdx = geo.index?.array;

    const newPosAccessor = doc.createAccessor()
      .setType('VEC3')
      .setArray(new Float32Array(newPos));

    // Clear old attributes
    for (const sem of prim.listSemantics()) prim.setAttribute(sem, null);

    prim.setAttribute('POSITION', newPosAccessor);

    if (newIdx) {
      const idxArray = newIdx.length > 65535
        ? new Uint32Array(newIdx)
        : new Uint16Array(newIdx);
      const idxAccessor = doc.createAccessor()
        .setType('SCALAR')
        .setArray(idxArray);
      prim.setIndices(idxAccessor);
    }

    console.log(`  Prim ${primIdx} done.`);
    primIdx++;
  }
}

// ── 6. Recompute normals + clean up ─────────────────────────────────────────
console.log('Recomputing normals...');
await doc.transform(normals({ overwrite: true }), prune());

await io.write(PATH, doc);

// ── 7. Verify ─────────────────────────────────────────────────────────────────
const doc2 = await io.read(PATH).catch(e => { if (!e.message?.includes('KHR')) throw e; });
let total = 0;
for (const m of doc2.getRoot().listMeshes())
  for (const p of m.listPrimitives()) {
    const idx = p.getIndices();
    const cnt = idx ? idx.getCount() / 3 : p.getAttribute('POSITION').getCount() / 3;
    total += cnt;
    console.log(`  Prim: ${Math.round(cnt).toLocaleString()} tris`);
  }
console.log(`\nFinal total: ~${Math.round(total).toLocaleString()} triangles`);
console.log(`Saved → ${PATH}`);
