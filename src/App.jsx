import { useState, useCallback, useRef } from 'react';
import { BREED_REGISTRY } from './data/breeds';
import Viewport from './components/3d/Viewport';
import GenerationSlider from './components/ui/GenerationSlider';
import BreedTabs from './components/ui/BreedTabs';
import GlobeMap from './components/ui/GlobeMap';
import { sevHex, sevLbl } from './components/ProjectionModel';

// ─── Design tokens ────────────────────────────────────────────────────────────
const glass = {
  background: 'rgba(8, 14, 28, 0.78)',
  backdropFilter: 'blur(22px)',
  WebkitBackdropFilter: 'blur(22px)',
  border: '1px solid rgba(255, 255, 255, 0.07)',
};
const glassElevated = {
  ...glass,
  boxShadow: '0 24px 64px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
};
const glassPanel = {
  background: 'rgba(6, 11, 22, 0.88)',
  backdropFilter: 'blur(28px)',
  WebkitBackdropFilter: 'blur(28px)',
  border: '1px solid rgba(255,255,255,0.07)',
  boxShadow: '6px 0 48px rgba(0,0,0,0.6)',
};
const labelStyle = {
  fontSize: 8, letterSpacing: 2.5, textTransform: 'uppercase',
  color: 'rgba(160,195,225,0.4)', fontFamily: 'inherit',
};
const ACCENT   = '#ff6d00';
const DANGER   = '#ff1744';
const TEXT     = '#ccd8ea';
const TEXT_DIM = 'rgba(160,195,225,0.55)';

// ─── Panel action button ───────────────────────────────────────────────────────
function PanelBtn({ active, color = ACCENT, onClick, icon, children }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 7,
      background: active
        ? `linear-gradient(135deg, ${color}22, ${color}0d)`
        : 'rgba(255,255,255,0.04)',
      border: `1px solid ${active ? color + '55' : 'rgba(255,255,255,0.08)'}`,
      borderRadius: 10,
      color: active ? color : 'rgba(160,195,225,0.5)',
      fontSize: 9, fontWeight: active ? 700 : 400,
      letterSpacing: 1.8, textTransform: 'uppercase',
      fontFamily: 'inherit', padding: '8px 18px',
      cursor: 'pointer',
      transition: 'all 0.2s cubic-bezier(0.4,0,0.2,1)',
      backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
      boxShadow: active ? `0 0 20px ${color}1a` : 'none',
      whiteSpace: 'nowrap',
    }}>
      {icon && <span style={{ fontSize: 11, opacity: 0.9 }}>{icon}</span>}
      {children}
    </button>
  );
}

// ─── Stat chip ────────────────────────────────────────────────────────────────
function StatChip({ label, value, color }) {
  return (
    <div style={{
      ...glass,
      borderRadius: 12, padding: '6px 14px', minWidth: 72,
      boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
    }}>
      <div style={{ ...labelStyle, marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, color, fontFamily: 'inherit', lineHeight: 1 }}>{value}</div>
    </div>
  );
}

// ─── Section heading inside panel ────────────────────────────────────────────
function PanelSection({ title, accent, children }) {
  return (
    <div style={{ marginTop: 22 }}>
      <div style={{ ...labelStyle, color: accent || 'rgba(160,195,225,0.35)', marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );
}

// ─── Zone row in clinical index ───────────────────────────────────────────────
function ZoneRow({ zone, isHovered, onClick }) {
  const hex = sevHex(zone.sev);
  return (
    <div onClick={onClick} style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 12px',
      borderRadius: 10,
      border: `1px solid ${isHovered ? hex + '44' : 'rgba(255,255,255,0.05)'}`,
      background: isHovered ? hex + '0d' : 'rgba(255,255,255,0.02)',
      marginBottom: 6, cursor: 'pointer',
      transition: 'all 0.18s cubic-bezier(0.4,0,0.2,1)',
    }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: TEXT, fontFamily: 'inherit' }}>{zone.label}</div>
        <div style={{ fontSize: 9, color: TEXT_DIM, marginTop: 2, fontFamily: 'inherit' }}>
          {zone.conds.slice(0, 2).join(' · ')}
        </div>
      </div>
      <div style={{
        fontSize: 8, fontWeight: 700, color: hex, letterSpacing: 1.2,
        background: hex + '18', borderRadius: 6, padding: '3px 8px',
        border: `1px solid ${hex}33`, fontFamily: 'inherit', whiteSpace: 'nowrap',
      }}>
        {sevLbl(zone.sev)}
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const [activeBreedId, setActiveBreedId] = useState('english-bulldog');
  const [gen, setGen]                     = useState(0);
  const [activePanel, setActivePanel]     = useState('history'); // 'history' | 'index' | null
  const [selectedZone, setSelectedZone]   = useState(null);
  const [hoveredZone, setHoveredZone]     = useState(null);
  const tooltipPos = useRef({ x: 0, y: 0 });

  const breed = BREED_REGISTRY[activeBreedId];
  const proj  = breed.project(gen);

  const handleZoneHover = useCallback((zoneId, x, y) => {
    if (zoneId !== null) tooltipPos.current = { x, y };
    setHoveredZone(zoneId);
  }, []);

  const activeZoneData  = selectedZone !== null ? breed.zones.find(z => z.id === selectedZone)  : null;
  const hoveredZoneData = hoveredZone  !== null ? breed.zones.find(z => z.id === hoveredZone)   : null;

  function switchBreed(id) {
    setActiveBreedId(id);
    setSelectedZone(null);
    setActivePanel('history');
  }

  function togglePanel(panel) {
    setActivePanel(p => p === panel ? null : panel);
    if (panel !== 'index') setSelectedZone(null);
  }

  const panelOpen = activePanel !== null;

  return (
    <div style={{
      width: '100vw', height: '100vh', overflow: 'hidden',
      background: 'radial-gradient(ellipse at 30% 20%, #0d1a2e 0%, #050b18 60%)',
      fontFamily: "'JetBrains Mono', monospace", color: TEXT,
      position: 'relative',
    }}>

      {/* ── FULL-SCREEN 3D CANVAS ── */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <Viewport breed={breed} gen={gen} selectedZone={selectedZone} onZoneHover={handleZoneHover} />
      </div>

      {/* ── HEADER BAR ── */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        ...glass,
        borderTop: 'none', borderLeft: 'none', borderRight: 'none',
        borderRadius: 0,
        padding: '10px 24px',
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ position: 'relative' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: DANGER, boxShadow: `0 0 12px ${DANGER}` }} />
            <div style={{ position: 'absolute', inset: -3, borderRadius: '50%', border: `1px solid ${DANGER}44`, animation: 'pulse 2s infinite' }} />
          </div>
          <div>
            <div style={{ ...labelStyle, fontSize: 7 }}>Inbreeding Depression</div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1,
              background: `linear-gradient(135deg, ${ACCENT}, ${DANGER})`,
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {breed.name}
            </div>
          </div>
        </div>

        <div style={{ width: 1, height: 30, background: 'rgba(255,255,255,0.07)', flexShrink: 0 }} />

        {/* Breed tabs */}
        <BreedTabs activeId={activeBreedId} onSelect={switchBreed} />

        <div style={{ flex: 1 }} />

        {/* Citation */}
        <div style={{ ...labelStyle, fontSize: 7.5, textAlign: 'right', maxWidth: 300, lineHeight: 1.7 }}>
          {breed.citation}
        </div>
      </header>

      {/* ── STATS CHIPS ── */}
      <div style={{
        position: 'fixed', top: 62, left: 0, right: 0, zIndex: 150,
        display: 'flex', gap: 8, padding: '10px 24px',
        pointerEvents: 'none',
      }}>
        {breed.stats.map(s => (
          <StatChip key={s.label} label={s.label} value={s.val(proj)} color={s.color(proj)} />
        ))}
      </div>

      {/* ── LEFT GLASS PANEL ── */}
      <div style={{
        position: 'fixed', top: 0, left: panelOpen ? 0 : -410, bottom: 0,
        width: 390, zIndex: 100,
        ...glassPanel,
        borderLeft: 'none', borderTop: 'none', borderBottom: 'none',
        transition: 'left 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Panel header */}
        <div style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginTop: 56, // clear the main header
        }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => setActivePanel('history')}
              style={{
                ...labelStyle,
                background: activePanel === 'history' ? 'rgba(0,180,216,0.12)' : 'transparent',
                border: `1px solid ${activePanel === 'history' ? 'rgba(0,180,216,0.35)' : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
                color: activePanel === 'history' ? '#00b4d8' : 'rgba(160,195,225,0.4)',
                fontFamily: 'inherit', transition: 'all 0.15s',
              }}
            >Breed Profile</button>
            <button
              onClick={() => { setActivePanel('index'); setSelectedZone(null); }}
              style={{
                ...labelStyle,
                background: activePanel === 'index' ? 'rgba(255,23,68,0.12)' : 'transparent',
                border: `1px solid ${activePanel === 'index' ? 'rgba(255,23,68,0.35)' : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
                color: activePanel === 'index' ? DANGER : 'rgba(160,195,225,0.4)',
                fontFamily: 'inherit', transition: 'all 0.15s',
              }}
            >Clinical Index</button>
          </div>
          <button onClick={() => setActivePanel(null)} style={{
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 8, color: 'rgba(160,195,225,0.4)', fontSize: 12,
            width: 28, height: 28, cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s',
          }}>✕</button>
        </div>

        {/* Panel scroll content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px 32px', scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}>

          {/* ── BREED HISTORY ── */}
          {activePanel === 'history' && (
            <div>
              <GlobeMap highlight={breed.originHighlight} label={breed.originLabel} />

              <PanelSection title="History">
                <p style={{ fontSize: 12, lineHeight: 1.75, color: TEXT_DIM, margin: 0 }}>{breed.history}</p>
              </PanelSection>

              <PanelSection title="Why Bred This Way" accent={ACCENT}>
                <div style={{
                  ...glass, borderRadius: 12, padding: '14px 16px',
                  borderLeft: `2px solid ${ACCENT}`,
                }}>
                  <p style={{ fontSize: 12, lineHeight: 1.75, color: TEXT_DIM, margin: 0 }}>{breed.breedingReason}</p>
                </div>
              </PanelSection>

              <PanelSection title="Sources">
                <div style={{ fontSize: 10, color: 'rgba(100,140,170,0.55)', lineHeight: 1.8 }}>{breed.citation}</div>
              </PanelSection>
            </div>
          )}

          {/* ── CLINICAL INDEX ── */}
          {activePanel === 'index' && (
            activeZoneData ? (
              <div>
                <button onClick={() => setSelectedZone(null)} style={{
                  background: 'none', border: 'none', color: TEXT_DIM,
                  fontSize: 10, cursor: 'pointer', padding: 0, marginBottom: 18,
                  fontFamily: 'inherit', letterSpacing: 1,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>← Back to index</button>

                <div style={{
                  ...glass, borderRadius: 14, padding: '16px',
                  borderTop: `2px solid ${sevHex(activeZoneData.sev)}`,
                  marginBottom: 18,
                }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: TEXT, marginBottom: 4 }}>{activeZoneData.label}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span style={{
                      fontSize: 8, fontWeight: 700, letterSpacing: 1.2,
                      color: sevHex(activeZoneData.sev),
                      background: sevHex(activeZoneData.sev) + '18',
                      border: `1px solid ${sevHex(activeZoneData.sev)}33`,
                      borderRadius: 6, padding: '2px 8px', fontFamily: 'inherit',
                    }}>{sevLbl(activeZoneData.sev)}</span>
                    <span style={{ ...labelStyle }}>{(activeZoneData.sev * 100).toFixed(0)}% severity</span>
                  </div>
                  <p style={{ fontSize: 12, lineHeight: 1.7, color: TEXT_DIM, margin: 0 }}>{activeZoneData.desc}</p>
                </div>

                <div style={{ ...labelStyle, marginBottom: 10 }}>Associated Conditions</div>
                {activeZoneData.conds.map(c => (
                  <div key={c} style={{
                    ...glass, borderRadius: 8, padding: '8px 12px', marginBottom: 6,
                    fontSize: 12, color: TEXT, display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                    <div style={{ width: 5, height: 5, borderRadius: '50%', background: sevHex(activeZoneData.sev), flexShrink: 0 }} />
                    {c}
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div style={{ ...labelStyle, marginBottom: 14 }}>
                  Hover the model · click to expand
                </div>
                {[...breed.zones].sort((a, b) => b.sev - a.sev).map(z => (
                  <ZoneRow
                    key={z.id}
                    zone={z}
                    isHovered={z.id === hoveredZone}
                    onClick={() => setSelectedZone(z.id)}
                  />
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* ── ZONE HOVER TOOLTIP ── */}
      {hoveredZoneData && (
        <div style={{
          position: 'fixed',
          left: tooltipPos.current.x + 18,
          top:  tooltipPos.current.y - 12,
          zIndex: 300, pointerEvents: 'none',
          ...glassElevated,
          borderRadius: 12, padding: '10px 14px', maxWidth: 230,
          borderTop: `2px solid ${sevHex(hoveredZoneData.sev)}`,
          animation: 'fadeIn 0.12s ease',
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: TEXT, marginBottom: 3 }}>{hoveredZoneData.label}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{
              fontSize: 8, fontWeight: 700, letterSpacing: 1, fontFamily: 'inherit',
              color: sevHex(hoveredZoneData.sev),
              background: sevHex(hoveredZoneData.sev) + '18',
              borderRadius: 5, padding: '2px 7px',
              border: `1px solid ${sevHex(hoveredZoneData.sev)}33`,
            }}>{sevLbl(hoveredZoneData.sev)}</span>
            <span style={{ ...labelStyle, fontSize: 7.5 }}>{(hoveredZoneData.sev * 100).toFixed(0)}%</span>
          </div>
          <div style={{ fontSize: 10, color: TEXT_DIM, lineHeight: 1.6 }}>
            {hoveredZoneData.conds.slice(0, 2).join(' · ')}
          </div>
          <div style={{ ...labelStyle, fontSize: 7, marginTop: 6, color: 'rgba(120,155,185,0.4)' }}>
            Click index to expand →
          </div>
        </div>
      )}

      {/* ── BOTTOM CONTROL BAR ── */}
      <div style={{
        position: 'fixed', bottom: 24,
        left: panelOpen ? 'calc(50% + 195px)' : '50%',
        transform: 'translateX(-50%)',
        transition: 'left 0.35s cubic-bezier(0.4,0,0.2,1)',
        zIndex: 200,
        ...glassElevated,
        borderRadius: 20,
        padding: '14px 20px',
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        <GenerationSlider gen={gen} setGen={setGen} year={proj.year} />

        <div style={{ width: 1, height: 36, background: 'rgba(255,255,255,0.07)', flexShrink: 0 }} />

        <div style={{ display: 'flex', gap: 8 }}>
          <PanelBtn
            active={activePanel === 'history'}
            color="#00b4d8"
            icon="◎"
            onClick={() => togglePanel('history')}
          >
            Breed Profile
          </PanelBtn>
          <PanelBtn
            active={activePanel === 'index'}
            color={DANGER}
            icon="⊕"
            onClick={() => togglePanel('index')}
          >
            Clinical Index
          </PanelBtn>
        </div>
      </div>

    </div>
  );
}
