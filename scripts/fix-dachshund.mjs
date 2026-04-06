/**
 * Widens the dachshund GLB in the X axis (body girth) to match a realistic
 * dachshund proportion: girth ≈ 30% of body length.
 *
 * Current state after initial processing:
 *   Body length (Z): 2.036   Body height (Y): 0.904   Body width (X): 0.443
 * Target X: 2.036 * 0.30 = 0.611  →  scale factor ≈ 1.38
 */
import { NodeIO } from '@gltf-transform/core';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PATH = path.resolve(__dirname, '../public/models/dachshund.glb');

const io  = new NodeIO();
const doc = await io.read(PATH).catch(e => {
  if (!e.message?.includes('KHR_materials_unlit')) throw e;
  return io.read(PATH);
});

for (const mesh of doc.getRoot().listMeshes()) {
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    if (!pos) continue;

    const count = pos.getCount();
    const el    = [0, 0, 0];

    // Measure current bounds
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
      pos.getElement(i, el);
      if (el[0] < minX) minX = el[0]; if (el[0] > maxX) maxX = el[0];
      if (el[1] < minY) minY = el[1]; if (el[1] > maxY) maxY = el[1];
      if (el[2] < minZ) minZ = el[2]; if (el[2] > maxZ) maxZ = el[2];
    }

    const szX = maxX - minX, szY = maxY - minY, szZ = maxZ - minZ;
    const cX  = (minX + maxX) / 2;
    console.log(`Prim (${count} verts): X=${szX.toFixed(3)}, Y=${szY.toFixed(3)}, Z=${szZ.toFixed(3)}`);

    // Only scale if X is still thin (< 35% of Z)
    if (szX >= szZ * 0.35) {
      console.log('  → Already wide enough, skipping.');
      continue;
    }

    const targetX = szZ * 0.30;
    const scale   = targetX / szX;
    console.log(`  → Scaling X by ${scale.toFixed(3)} (${szX.toFixed(3)} → ${targetX.toFixed(3)})`);

    for (let i = 0; i < count; i++) {
      pos.getElement(i, el);
      el[0] = cX + (el[0] - cX) * scale;
      pos.setElement(i, el);
    }
    console.log(`  → Done.`);
  }
}

await io.write(PATH, doc);
console.log(`\nSaved → ${PATH}`);
