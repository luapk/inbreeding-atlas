/**
 * Inflates the flat dachshund mesh to give it 3D depth.
 *
 * The original GLB was created as a 2D silhouette (extruded in Z by a tiny
 * amount). This script detects the flat axis, then displaces each vertex
 * outward from the mesh's Z centre in proportion to its XY proximity to the
 * body's centre-line, creating a smoothly rounded, organic shape.
 */
import { NodeIO } from '@gltf-transform/core';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC  = path.resolve(__dirname, '../public/models/dachshund.glb');
const DEST = path.resolve(__dirname, '../public/models/dachshund.glb');

const io       = new NodeIO();
const document = await io.read(SRC);

let modified = 0;

for (const mesh of document.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const posAttr = prim.getAttribute('POSITION');
    if (!posAttr) continue;

    const count = posAttr.getCount();

    // ── 1. Compute bounding box ─────────────────────────────────────────────
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    const szX = maxX - minX, szY = maxY - minY, szZ = maxZ - minZ;
    const cX  = (minX + maxX) / 2;
    const cY  = (minY + maxY) / 2;
    const cZ  = (minZ + maxZ) / 2;

    console.log(`Mesh "${mesh.getName()}": X=${szX.toFixed(3)}, Y=${szY.toFixed(3)}, Z=${szZ.toFixed(3)}`);

    // Only inflate if Z is thin relative to the other dimensions (flat mesh)
    if (szZ >= 0.25 * Math.min(szX, szY)) {
      console.log('  → Already has depth, skipping.');
      continue;
    }

    console.log('  → Flat mesh detected – inflating...');

    // ── 2. Inflate ──────────────────────────────────────────────────────────
    // Max bump = 22% of the shorter body dimension (X or Y).
    // Bump tapers off smoothly toward the silhouette edge (r²-based falloff).
    // Vertices on the +Z side go forward; -Z side go backward (lens shape).
    const maxBump = Math.min(szX, szY) * 0.22;

    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);

      // Normalised distance from the XY centre-line (0 = centre, 1 = edge)
      const dx = (x - cX) / (szX * 0.5);
      const dy = (y - cY) / (szY * 0.5);
      const r2 = Math.min(1, dx * dx * 0.4 + dy * dy); // squash X contribution
                                                         // so body stays wide

      const bump   = Math.pow(1 - r2, 1.4) * maxBump;
      const side   = z >= cZ ? 1 : -1;

      posAttr.setZ(i, z + side * bump);
    }

    modified++;
  }
}

if (modified === 0) {
  console.log('\nNo flat meshes found — file unchanged.');
} else {
  await io.write(DEST, document);
  console.log(`\nDone. ${modified} primitive(s) inflated → ${DEST}`);
}
