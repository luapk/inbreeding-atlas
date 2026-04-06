/**
 * Rebuilds the dachshund GLB so it visually matches the bulldog:
 *  1. Weld duplicate vertices
 *  2. Simplify from 663k → ~90k triangles (matching bulldog density)
 *  3. Recompute normals
 *
 * Run: node scripts/rebuild-dachshund.mjs
 */
import { NodeIO } from '@gltf-transform/core';
import { weld, simplify, normals, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import path from 'path';
import { fileURLToPath } from 'url';

await MeshoptSimplifier.ready;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PATH = path.resolve(__dirname, '../public/models/dachshund.glb');

const io = new NodeIO();
const doc = await io.read(PATH).catch(e => {
  if (!e.message?.includes('KHR_materials_unlit')) throw e;
  return io.read(PATH);
});

// Count before
let before = 0;
for (const m of doc.getRoot().listMeshes())
  for (const p of m.listPrimitives())
    before += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
console.log(`Before: ~${Math.round(before).toLocaleString()} triangles`);

await doc.transform(
  // Remove exact duplicate vertices
  dedup(),
  // Weld nearby vertices to build manifold topology (required for simplify)
  weld({ tolerance: 0.0001 }),
  // Simplify to ~90k triangles — matches English Bulldog density
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.14, error: 0.003 }),
  // Recompute smooth normals on the decimated mesh
  normals({ overwrite: true }),
  // Strip unused data
  prune(),
);

// Count after
let after = 0;
for (const m of doc.getRoot().listMeshes())
  for (const p of m.listPrimitives())
    after += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
console.log(`After:  ~${Math.round(after).toLocaleString()} triangles`);

await io.write(PATH, doc);
console.log(`Saved → ${PATH}`);
