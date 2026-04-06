// Calculates the genetic degradation over time
export function projectGen(g, baseStats) {
  // We can eventually map these to baseStats for different breeds, 
  // but here is the exact math from your original Bulldog model:
  return {
    gen: g,
    year: 2024 + Math.round(g * 3),
    coi: Math.min(0.95, 0.40 + g * 0.028 + g * g * 0.002),
    life: Math.max(2.5, 8.4 - g * 0.42 - g * g * 0.015),
    boas: Math.min(99, 50 + g * 3.8 + g * g * 0.15),
    csec: Math.min(99, 80 + g * 1.5 + g * g * 0.08),
    hip: Math.min(99, 73.8 + g * 2.0 + g * g * 0.1),
  };
}

// Color and Label helpers for the UI
export function sevColor(s){
  if(s>0.85)return[1,0.09,0.27];
  if(s>0.7)return[1,0.43,0];
  if(s>0.55)return[1,0.84,0];
  if(s>0.4)return[0.46,1,0.01];
  return[0,0.9,1];
}

export function sevHex(s){
  return '#'+sevColor(s).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}

export function sevLbl(s){
  return s>0.85 ? "CRITICAL" : s>0.7 ? "SEVERE" : s>0.55 ? "HIGH" : s>0.4 ? "MOD" : "LOW";
}