export default function GenerationSlider({ gen, setGen, year }) {
  const pct = (gen / 10) * 100;

  return (
    <div style={{ minWidth: 260 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <span style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(160,195,225,0.5)' }}>
          Generation <span style={{ color: '#c8dcea', fontWeight: 700 }}>{gen}</span>
        </span>
        <span style={{ fontSize: 9, letterSpacing: 1, color: '#ff6d00', fontWeight: 600 }}>
          Est. {year}
        </span>
      </div>

      {/* Track */}
      <div style={{ position: 'relative', height: 4, borderRadius: 999, background: 'rgba(255,255,255,0.08)', cursor: 'pointer' }}>
        {/* Fill */}
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: `${pct}%`,
          borderRadius: 999,
          background: 'linear-gradient(90deg, #ff6d00, #ff1744)',
          boxShadow: '0 0 8px rgba(255,109,0,0.5)',
          transition: 'width 0.1s',
        }} />
        {/* Native range — invisible, sits on top for interaction */}
        <input
          type="range"
          min="0" max="10" step="1"
          value={gen}
          onChange={e => setGen(Number(e.target.value))}
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            opacity: 0, cursor: 'pointer', margin: 0,
          }}
        />
      </div>

      {/* Tick marks */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
        {Array.from({ length: 11 }, (_, i) => (
          <div key={i} style={{
            width: 1, height: i % 5 === 0 ? 5 : 3,
            background: i <= gen ? 'rgba(255,109,0,0.6)' : 'rgba(255,255,255,0.12)',
            transition: 'background 0.1s',
          }} />
        ))}
      </div>
    </div>
  );
}
