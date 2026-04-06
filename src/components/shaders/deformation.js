/**
 * Injects research-grounded deformation and zone-dimming into a Three.js shader.
 *
 * Zone IDs (match breeds.js):
 *   0 Skull  1 Eyes  2 Jaw  3 Spine  4 Chest  5 Skin  6 Hips  7 Reproductive
 *
 * Coordinate convention (normalised to bounding box, 0–1):
 *   nZ 0=tail  1=nose   nY 0=paws  1=head-top   nX 0=left  1=right (0.5=centre)
 */
export const injectDeformationShader = (shader, uniforms) => {
  // Merge every custom uniform into the compiled shader
  Object.assign(shader.uniforms, uniforms);

  // ── Vertex shader ─────────────────────────────────────────────────────────

  // 1. Declare custom attributes / varyings / uniforms
  shader.vertexShader = shader.vertexShader.replace(
    '#include <common>',
    `#include <common>
    attribute float aZone;
    varying  float vZone;

    uniform float uGen;
    uniform vec3  uBboxMin;
    uniform vec3  uBboxSize;
    uniform vec3  uBboxCenter;

    // Per-zone deformation magnitudes (breed params)
    uniform float uSkullCompress;
    uniform float uSkullWiden;
    uniform float uSkullDome;
    uniform float uEyeProtrusion;
    uniform float uJawExtension;
    uniform float uJawWiden;
    uniform float uSpineHump;
    uniform float uChestBarrel;
    uniform float uHipSplay;
    `
  );

  // 2. Zone-specific vertex displacements
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    vZone = aZone;
    float t = uGen; // 0.0 (Gen 0 / 2024) → 1.0 (Gen 10 / ~2054)

    // Normalise to bounding-box [0, 1] space
    float nX    = (position.x - uBboxMin.x) / uBboxSize.x;
    float nY    = (position.y - uBboxMin.y) / uBboxSize.y;
    float nZ    = (position.z - uBboxMin.z) / uBboxSize.z;
    float nXsgn = sign(position.x - uBboxCenter.x); // −1 left / +1 right

    // ── Zone 0: Brachycephalic Skull ────────────────────────────────────────
    // Snout tip crushed inward on Z; cranium widens on X; dome rises on Y.
    // Models continued selection for extreme brachycephaly (BOAS risk >50%).
    if (aZone < 0.5) {
      float snout = smoothstep(0.78, 1.00, nZ);            // only the snout tip
      transformed.z -= t * uSkullCompress * uBboxSize.z * snout;
      transformed.x += t * uSkullWiden    * uBboxSize.x * nXsgn * nZ;
      transformed.y += t * uSkullDome     * uBboxSize.y * smoothstep(0.72, 1.0, nY);
    }

    // ── Zone 1: Ocular Region ───────────────────────────────────────────────
    // Eyes protrude forward and laterally as orbits become shallower.
    // Shallow orbits → cherry eye, corneal ulcers (O'Neill 2019).
    if (aZone >= 0.5 && aZone < 1.5) {
      transformed.z += t * uEyeProtrusion * uBboxSize.z * 0.65;
      transformed.x += t * uEyeProtrusion * uBboxSize.x * nXsgn * 0.50;
    }

    // ── Zone 2: Mandible & Dentition ────────────────────────────────────────
    // Shortened maxilla drives undershot prognathism; jaw also widens.
    // Class III malocclusion worsens as skull-to-jaw ratio increases.
    if (aZone >= 1.5 && aZone < 2.5) {
      transformed.z += t * uJawExtension * uBboxSize.z;
      transformed.x += t * uJawWiden     * uBboxSize.x * nXsgn;
    }

    // ── Zone 3: Vertebral Column ────────────────────────────────────────────
    // Progressive kyphosis: sine-curve dorsal hump peaks mid-spine.
    // Screw tail: corkscrew rotation grows at the caudal tip.
    // 78% of Bulldogs have ≥1 hemivertebra (Ingman et al. 2021).
    if (aZone >= 2.5 && aZone < 3.5) {
      // Kyphotic hump — sine peaks at mid-spine
      float spineT = clamp((nZ - 0.08) / (0.72 - 0.08), 0.0, 1.0);
      transformed.y += t * uSpineHump * uBboxSize.y * sin(spineT * PI);

      // Screw tail — tight spiral at the caudal stub
      if (nZ < 0.08) {
        float tailT = clamp(1.0 - nZ / 0.08, 0.0, 1.0);
        float angle = t * PI * tailT; // up to 180° at Gen 10 tip
        float cx = uBboxCenter.x, cy = uBboxCenter.y;
        float ox = transformed.x - cx;
        float oy = transformed.y - cy;
        transformed.x = cx + ox * cos(angle) - oy * sin(angle);
        transformed.y = cy + ox * sin(angle) + oy * cos(angle);
      }
    }

    // ── Zone 4: Cardiopulmonary ─────────────────────────────────────────────
    // Barrel chest: rib cage expands laterally via sine-profiled bulge.
    // Tracheal hypoplasia correlates with thoracic barrel conformation.
    if (aZone >= 3.5 && aZone < 4.5) {
      float chestT = clamp((nZ - 0.30) / (0.72 - 0.30), 0.0, 1.0);
      transformed.x += t * uChestBarrel * uBboxSize.x * nXsgn * sin(chestT * PI);
    }

    // ── Zone 5: Integumentary ───────────────────────────────────────────────
    // No isolated displacement; skin follows global depression + fold depth
    // increases implicitly as skull widens and body shrinks.

    // ── Zone 6: Coxofemoral Joint ───────────────────────────────────────────
    // Hip splay: femoral heads move laterally; pelvis drops slightly.
    // OFA: 73.8% radiographic dysplasia — highest of any evaluated breed.
    if (aZone >= 5.5 && aZone < 6.5) {
      transformed.x += t * uHipSplay * uBboxSize.x * nXsgn;
      transformed.y -= t * uHipSplay * 0.30 * uBboxSize.y;
    }

    // ── Zone 7: Reproductive ────────────────────────────────────────────────
    // Descends with pelvic floor; head size prevents vaginal delivery.
    // >80% obligate C-section; approaches 99% at Gen 10 projection.
    if (aZone >= 6.5) {
      transformed.y -= t * uHipSplay * 0.25 * uBboxSize.y;
    }

    // ── Global: inbreeding depression — 6% body-size reduction at Gen 10 ───
    // Documented across mammals: inbred individuals are smaller (Falconer 1989).
    // Bannasch et al. 2021 regression: body weight predicts morbidity (P<0.0001).
    float shrink = 1.0 - t * 0.06;
    transformed = uBboxCenter + (transformed - uBboxCenter) * shrink;
    `
  );

  // ── Fragment shader: zone-selection dimming ───────────────────────────────
  // When a zone is selected in the index panel, all other zones dim to ~8%.

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <common>',
    `#include <common>
    uniform float uSelectedZone;
    uniform float uFlash;
    varying float vZone;
    `
  );

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <output_fragment>',
    `if (uSelectedZone >= 0.0) {
      if (abs(vZone - uSelectedZone) > 0.5) {
        // Non-selected zones: dim to 8%
        outgoingLight *= 0.08;
      } else {
        // Selected zone: driven by flash animation (1.0 when idle, pulses on select)
        outgoingLight *= uFlash;
      }
    }
    #include <output_fragment>
    `
  );
};
