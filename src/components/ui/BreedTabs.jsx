import { BREED_REGISTRY } from '../../data/breeds';

export default function BreedTabs({ activeId, onSelect }) {
  const breeds = Object.values(BREED_REGISTRY);

  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {breeds.map(breed => {
        const active = breed.id === activeId;
        return (
          <button
            key={breed.id}
            onClick={() => onSelect(breed.id)}
            style={{
              background: active
                ? 'linear-gradient(135deg, rgba(255,109,0,0.25), rgba(255,23,68,0.15))'
                : 'rgba(255,255,255,0.04)',
              border: `1px solid ${active ? 'rgba(255,109,0,0.5)' : 'rgba(255,255,255,0.08)'}`,
              borderRadius: 999,
              color: active ? '#ff9a4d' : 'rgba(160,190,220,0.45)',
              fontSize: 9,
              fontWeight: active ? 700 : 400,
              letterSpacing: 1.8,
              fontFamily: 'inherit',
              padding: '6px 18px',
              cursor: 'pointer',
              textTransform: 'uppercase',
              transition: 'all 0.2s cubic-bezier(0.4,0,0.2,1)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              boxShadow: active ? '0 0 16px rgba(255,109,0,0.15), inset 0 1px 0 rgba(255,255,255,0.08)' : 'none',
            }}
          >
            {breed.name}
          </button>
        );
      })}
    </div>
  );
}
