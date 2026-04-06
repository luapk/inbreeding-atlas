export const BREED_REGISTRY = {

  "english-bulldog": {
    id:       "english-bulldog",
    name:     "English Bulldog",
    file:     "/models/english-bulldog.glb",
    citation: "Bannasch et al. 2021 · Pedersen et al. 2016 · O'Neill et al. 2019",
    baseStats: { coi: 0.40, life: 8.4, hip: 73.8 },

    cameraPos:    [0, 0.3, 1.8],
    cameraTarget: [0.42, 0, 0],
    modelOffset:  [0.56, 0, 0],  // shift right so model clears the left panel
    modelScale:   1.0,

    originLabel:     "England, United Kingdom",
    originHighlight: "uk",
    history: "Originally bred in 13th-century England for bull-baiting — a blood sport where dogs gripped and pinned bulls by the nose. When Parliament outlawed bull-baiting in 1835, the breed pivoted to companionship. Victorian show culture then aggressively selected for the flattened face, massive head, and low-slung body visible today. Photographs from the 1890s show an animal markedly different from the modern show dog; skull compression has accelerated dramatically under 20th-century kennel club standards.",
    breedingReason: "Bull-baiting demanded a wide jaw, low centre of gravity, and pain tolerance. The flat face was selected for perceived bite leverage and as an aesthetic marker of 'toughness.' Today these traits persist purely through conformation show standards — the breed's original function was abolished almost 200 years ago. No health-linked selection pressure exists within the closed studbook to reverse the morphological drift.",

    // Zone map: nZ 0=tail→1=nose, nY 0=paws→1=head-top, nXc=dist from centreline
    // Order matters — first match wins. Calibrated to English Bulldog GLB geometry.
    zoneMap(nX, nY, nZ) {
      const nXc = Math.abs(nX - 0.5);
      // ── Head (nZ > 0.68) ────────────────────────────────────────────────────
      // Ocular: lateral mid-face pocket — distinct from cranium above, jaw below
      if (nZ > 0.70 && nZ < 0.91 && nY > 0.44 && nY < 0.68 && nXc > 0.10) return 1;
      // Skull: cranium + broad brachycephalic face above jaw line
      if (nZ > 0.68 && nY > 0.50) return 0;
      // Mandible: lower jaw and muzzle underside
      if (nZ > 0.65 && nY < 0.48) return 2;
      // ── Rear (nZ < 0.30) ────────────────────────────────────────────────────
      // Reproductive: low rear belly / perineum
      if (nZ < 0.38 && nY < 0.26 && nXc < 0.28) return 7;
      // Coxofemoral: rear haunches up to mid-height
      if (nZ < 0.30 && nY > 0.22 && nY < 0.72) return 6;
      // ── Dorsal spine ────────────────────────────────────────────────────────
      if (nY > 0.70 && nZ > 0.05 && nZ < 0.70) return 3;
      if (nZ < 0.07 && nY > 0.32) return 3; // screw tail
      // ── Mid-body ────────────────────────────────────────────────────────────
      // Cardiopulmonary: ribcage sides and front chest
      if (nZ > 0.28 && nZ < 0.70 && nY > 0.28 && nY < 0.70) return 4;
      // ── Limbs & skin (default) ──────────────────────────────────────────────
      return 5;
    },

    params: {
      // All values are fractions of the bounding-box dimension at Gen 10.
      skullCompress: 0.03,
      skullWiden:    0.06,
      skullDome:     0.04,
      eyeProtrusion: 0.09,
      jawExtension:  0.06,
      jawWiden:      0.04,
      spineHump:     0.04,
      chestBarrel:   0.08,
      hipSplay:      0.07,
    },

    // Breed-specific projection model
    // g = generation (0–10); returns live stats used by the stats bar
    project(g) {
      return {
        year: 2024 + Math.round(g * 3),
        // COI: starts 0.40 (Pedersen 2016 F estimate); ΔF ≈ 1/(2Ne), Ne≈50
        coi:  Math.min(0.95, 0.40  + g * 0.028 + g * g * 0.002),
        // Life: 8.4yr median (O'Neill 2019 VetCompass); morbidity +10% per ΔCOI 0.40
        life: Math.max(2.5,  8.4   - g * 0.42  - g * g * 0.015),
        // BOAS surgical rate: 50% at baseline; rises with brachycephalic index
        boas: Math.min(99,   50    + g * 3.8   + g * g * 0.15),
        // Obligate C-section: >80% at baseline; approaches 99%
        csec: Math.min(99,   80    + g * 1.5   + g * g * 0.08),
        // Hip dysplasia: 73.8% (OFA, highest of any evaluated breed)
        hip:  Math.min(99,   73.8  + g * 2.0   + g * g * 0.1),
      };
    },

    // Drives the stats bar — each breed can show different metrics
    stats: [
      { label: "COI",       val: p => (p.coi * 100).toFixed(0) + "%",  color: p => p.coi  > 0.60 ? "#ff1744" : "#ff6d00" },
      { label: "Life Exp.", val: p => p.life.toFixed(1) + "yr",         color: p => p.life < 5    ? "#ff1744" : "#ff6d00" },
      { label: "BOAS Risk", val: p => p.boas.toFixed(0) + "%",          color: p => p.boas > 80   ? "#ff1744" : "#ff6d00" },
      { label: "C-Sec Rate",val: p => p.csec.toFixed(0) + "%",          color: _  => "#ff1744"                            },
      { label: "Hip Dys.",  val: p => p.hip.toFixed(0)  + "%",          color: p => p.hip  > 90   ? "#ff1744" : "#ff6d00" },
    ],

    zones: [
      { id: 0, label: "Brachycephalic Skull",  sev: 0.95,
        conds: ["BOAS", "Stenotic nares", "Elongated soft palate"],
        desc: "Skull compressed to ~50% natural length. Over 50% require surgery to breathe. The brachycephalic index — skull width ÷ skull length — exceeds 0.90 in show-line Bulldogs." },
      { id: 1, label: "Ocular Region",         sev: 0.70,
        conds: ["Cherry eye", "Entropion", "Corneal ulcers"],
        desc: "Shallow orbits and deep skin folds cause chronic corneal exposure. Medial canthal entropion affects >40% of individuals examined in UK primary-care practices." },
      { id: 2, label: "Mandible & Dentition",  sev: 0.65,
        conds: ["Dental overcrowding", "Class III malocclusion"],
        desc: "Shortened maxilla drives extreme undershot bite. Periodontal disease affects the majority by 3 years old. 42% of Bulldogs in one study had missing or supernumerary teeth." },
      { id: 3, label: "Vertebral Column",      sev: 0.80,
        conds: ["Hemivertebrae", "IVDD", "Spina bifida"],
        desc: "78% have at least one malformed (hemivertebra) spinal segment. The 'screw tail' is a visible expression of sacrocaudal dysgenesis — a spinal birth defect, not a cosmetic trait." },
      { id: 4, label: "Cardiopulmonary",       sev: 0.72,
        conds: ["Pulmonic stenosis", "Tracheal hypoplasia"],
        desc: "Congenital heart defects are overrepresented. Tracheal diameter is often one-third of normal; combined with the elongated soft palate, this creates a functionally collapsed upper airway." },
      { id: 5, label: "Integumentary",         sev: 0.55,
        conds: ["Skin fold pyoderma", "Atopic dermatitis"],
        desc: "Excessive skin folds trap moisture and bacteria, producing chronic secondary infections. Immune dysregulation from high inbreeding (DLA diversity critically low; Pedersen 2016) drives atopy." },
      { id: 6, label: "Coxofemoral Joint",     sev: 0.75,
        conds: ["Hip dysplasia (73.8%)", "Patellar luxation"],
        desc: "73.8% radiographic hip dysplasia — the highest prevalence of any breed evaluated by the OFA. Structural conformational selection (low-slung, wide-set stance) drives acetabular shallowing." },
      { id: 7, label: "Reproductive",          sev: 0.90,
        conds: ["Dystocia", "Obligate C-section (>80%)"],
        desc: "The breed cannot reproduce without surgical intervention. Macrocephalic pups cannot pass through the pelvis. >80% of litters require C-section today; this proportion is projected to reach 99%." },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  "dachshund": {
    id:       "dachshund",
    name:     "Dachshund",
    file:     "/models/dachshund.glb",
    citation: "Bergknut et al. 2012 · O'Neill et al. 2020 · Packer et al. 2016",
    baseStats: { coi: 0.20, life: 12.7, hip: 18.5 },

    cameraPos:    [0, 0.0, 2.08],
    cameraTarget: [0.48, -0.05, 0],
    modelOffset:  [0.48, -0.05, 0],  // shift right + slightly down for long low body
    modelScale:   1.35,              // 35% larger — long dog needs to fill the viewport

    originLabel:     "Germany (Bavaria & Rhineland)",
    originHighlight: "germany",
    history: "Developed in 16th-century Germany — the name literally translates as 'badger dog' (Dachs = badger, Hund = dog). Hunters selectively bred dogs with extremely short legs and elongated bodies to pursue badgers, foxes, and rabbits into underground burrows. The FGF4 retrogene (CDDY) that causes the breed's characteristic chondrodystrophy — and its catastrophic spinal disease — was deliberately selected because it produced the compact limbs ideal for burrow work. The breed gained a written standard in 1879; since then, body proportions have been further exaggerated beyond any hunting function.",
    breedingReason: "The chondrodystrophic phenotype (CDDY mutation) was selected because abnormally short, curved limbs allowed passage through narrow badger setts. The same mutation causes Hansen Type I disc herniation — premature calcification of intervertebral discs — giving Dachshunds a 24.6% lifetime IVDD incidence and a 10–12× higher paralysis risk than mixed-breed dogs. Miniaturisation (the 'miniature' lines) further concentrates the genetic bottleneck, elevating COI and reducing the breed's already-limited MHC diversity.",

    // Zone map calibrated to Dachshund GLB geometry.
    // Key difference from Bulldog: spine zone dominates (IVDD critical);
    // skull is proportionally smaller; body is long and low.
    zoneMap(nX, nY, nZ) {
      const nXc = Math.abs(nX - 0.5);
      // ── Head (nZ > 0.80 in this longer model) ───────────────────────────────
      // Ocular: lateral mid-face — small distinct eye region
      if (nZ > 0.82 && nZ < 0.94 && nY > 0.46 && nY < 0.68 && nXc > 0.10) return 1;
      // Skull: cranium (not brachycephalic — smaller zone than bulldog)
      if (nZ > 0.80 && nY > 0.50) return 0;
      // Mandible: lower jaw / snout
      if (nZ > 0.78 && nY < 0.46) return 2;
      // ── Rear ────────────────────────────────────────────────────────────────
      // Reproductive: low rear belly
      if (nZ < 0.30 && nY < 0.25 && nXc < 0.25) return 7;
      // Coxofemoral: rear haunches
      if (nZ < 0.22 && nY > 0.20 && nY < 0.70) return 6;
      // ── Dorsal spine — THE dominant zone for IVDD ───────────────────────────
      // Runs the full length of the back (nY > 0.65 = top of body)
      if (nY > 0.65 && nZ > 0.05 && nZ < 0.82) return 3;
      if (nZ < 0.06 && nY > 0.35) return 3; // tail base
      // ── Mid-body ────────────────────────────────────────────────────────────
      // Cardiopulmonary: ribcage
      if (nZ > 0.25 && nZ < 0.80 && nY > 0.30 && nY < 0.65) return 4;
      // ── Limbs & skin (default) ──────────────────────────────────────────────
      return 5;
    },

    params: {
      // Dachshund: minimal skull/jaw deformation; pronounced spinal hump (IVDD)
      skullCompress: 0.01,
      skullWiden:    0.02,
      skullDome:     0.01,
      eyeProtrusion: 0.03,
      jawExtension:  0.02,
      jawWiden:      0.01,
      spineHump:     0.12,   // KEY — IVDD-driven progressive kyphosis
      chestBarrel:   0.05,
      hipSplay:      0.06,
    },

    project(g) {
      return {
        year: 2024 + Math.round(g * 3),
        // COI: baseline ~0.20; accelerates with closed studbook (miniature lines)
        coi:  Math.min(0.95, 0.20  + g * 0.022 + g * g * 0.002),
        // Life: 12.7yr (O'Neill 2020 VetCompass); IVDD and neurological decline
        life: Math.max(3.0,  12.7  - g * 0.55  - g * g * 0.02),
        // IVDD: 24.6% lifetime incidence baseline (Bergknut 2012);
        // risk accelerates as chondrodystrophic phenotype intensifies
        ivdd: Math.min(99,   25    + g * 5.5   + g * g * 0.3),
        // C-section: ~15% baseline (mostly natural whelping; exceptions with large pups)
        csec: Math.min(99,   15    + g * 1.2   + g * g * 0.05),
        // Hip dysplasia: 18.5% OFA baseline
        hip:  Math.min(99,   18.5  + g * 2.5   + g * g * 0.15),
      };
    },

    stats: [
      { label: "COI",       val: p => (p.coi * 100).toFixed(0) + "%",  color: p => p.coi  > 0.50 ? "#ff1744" : "#ff6d00" },
      { label: "Life Exp.", val: p => p.life.toFixed(1) + "yr",         color: p => p.life < 8    ? "#ff1744" : "#ff6d00" },
      { label: "IVDD Risk", val: p => p.ivdd.toFixed(0) + "%",          color: p => p.ivdd > 60   ? "#ff1744" : "#ff6d00" },
      { label: "C-Sec Rate",val: p => p.csec.toFixed(0) + "%",          color: _  => "#ff6d00"                            },
      { label: "Hip Dys.",  val: p => p.hip.toFixed(0)  + "%",          color: p => p.hip  > 70   ? "#ff1744" : "#ff6d00" },
    ],

    zones: [
      { id: 0, label: "Brachycephalic Skull",  sev: 0.28,
        conds: ["Minimal brachycephaly", "Nasal fold irritation (wire-hair)"],
        desc: "Dachshunds are not significantly brachycephalic. Some miniature varieties show mild nasal fold issues. Severity score reflects low baseline compared to extreme brachycephalic breeds." },
      { id: 1, label: "Ocular Region",         sev: 0.62,
        conds: ["cord1-PRA", "Cataracts", "Glaucoma"],
        desc: "Progressive Retinal Atrophy (cord1-PRA) affects ~6% of miniature long-haired Dachshunds. The mutation (C820A in RPGRIP1) causes photoreceptor degeneration, leading to blindness by 5–8 years." },
      { id: 2, label: "Mandible & Dentition",  sev: 0.32,
        conds: ["Periodontal disease", "Retained deciduous teeth"],
        desc: "Dental disease is common in small breeds. Dachshunds' narrow, elongated jaws predispose to retained deciduous teeth and periodontal disease, particularly in miniature varieties." },
      { id: 3, label: "Vertebral Column",      sev: 0.90,
        conds: ["IVDD (Hansen Type I)", "Chondrodystrophy", "Paralysis"],
        desc: "The FGF4 retrogene (CDDY) causes both short limbs and accelerated disc calcification — 24.6% lifetime IVDD incidence (Bergknut 2012). Hansen Type I disc herniation at the thoracolumbar junction (T11–L3) is the leading cause of acute paralysis. Miniature Dachshunds are 10–12× more likely to develop IVDD than mixed-breed dogs." },
      { id: 4, label: "Cardiopulmonary",       sev: 0.42,
        conds: ["Mitral valve disease", "Patent ductus arteriosus"],
        desc: "Miniature Dachshunds have elevated prevalence of mitral valve disease. Long-term inbreeding amplifies autosomal recessive cardiac defects. Obesity — common in the breed — compounds cardiopulmonary stress." },
      { id: 5, label: "Integumentary",         sev: 0.40,
        conds: ["Pattern baldness", "Acanthosis nigricans", "Atopic dermatitis"],
        desc: "Dachshund-specific pattern baldness (progressive post-auricular alopecia) is genetically linked. Acanthosis nigricans (darkening skin folds at axillae) is documented exclusively in the breed. Immune dysregulation from inbreeding drives atopy." },
      { id: 6, label: "Coxofemoral Joint",     sev: 0.45,
        conds: ["Hip dysplasia (18.5%)", "Luxating patella"],
        desc: "18.5% radiographic hip dysplasia (OFA data). Though substantially lower than Bulldogs, the elongated chondrodystrophic frame places asymmetric loading on the pelvis, accelerating joint degeneration." },
      { id: 7, label: "Reproductive",          sev: 0.50,
        conds: ["Dystocia risk", "Cryptorchidism"],
        desc: "Mostly natural whelping but prolonged gestation and large litter variation cause dystocia. Cryptorchidism (retained testicle) is overrepresented relative to mixed breeds — an inbreeding-associated trait." },
    ],
  },

};
