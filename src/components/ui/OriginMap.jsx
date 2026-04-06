import { useMemo } from 'react';
import { feature } from 'topojson-client';
import countriesJson from 'world-atlas/countries-110m.json';

// ISO 3166-1 numeric (as string) to highlight
const HIGHLIGHT_IDS = {
  uk:      '826',
  germany: '276',
};

// Approximate centroids [lon, lat] for label placement
const CENTROIDS = {
  uk:      [-2.5, 54.2],
  germany: [10.4, 51.2],
};

const W = 480, H = 320;
// Europe-focused viewport
const LON_MIN = -12, LON_MAX = 38;
const LAT_MIN = 35,  LAT_MAX = 71;

// Web-Mercator projection, clamped to Europe viewport
function merc(lon, lat) {
  const latRad    = lat * Math.PI / 180;
  const latMinRad = LAT_MIN * Math.PI / 180;
  const latMaxRad = LAT_MAX * Math.PI / 180;
  const yOf = l => Math.log(Math.tan(Math.PI / 4 + l / 2));
  const yMax = yOf(latMaxRad), yMin = yOf(latMinRad);
  const x = (lon - LON_MIN) / (LON_MAX - LON_MIN) * W;
  const y = (1 - (yOf(latRad) - yMin) / (yMax - yMin)) * H;
  return [x, y];
}

function ringToD(ring) {
  return ring.map(([lon, lat], i) => {
    // Skip coords outside +/- 360 (degenerate world-atlas artefacts)
    if (Math.abs(lon) > 360 || Math.abs(lat) > 90) return '';
    const [x, y] = merc(lon, lat);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).filter(Boolean).join('') + 'Z';
}

function geoToD(geometry) {
  if (!geometry) return '';
  if (geometry.type === 'Polygon') {
    return geometry.coordinates.map(ringToD).join(' ');
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.flatMap(poly => poly.map(ringToD)).join(' ');
  }
  return '';
}

// Countries to render — filter to Europe + nearby to keep SVG fast
const VISIBLE_IDS = new Set([
  '8','20','40','56','70','100','112','191','196','203','208','233','246','250',
  '276','288','300','348','352','372','380','428','440','442','470','492','498',
  '499','528','578','616','620','642','703','705','724','752','756','762','792',
  '804','826','831','832','833',
]);

export default function OriginMap({ highlight, label }) {
  const { features, hlPath, hlCentroid } = useMemo(() => {
    const all = feature(countriesJson, countriesJson.objects.countries);
    const visible = all.features.filter(f => VISIBLE_IDS.has(f.id));
    const hlId   = HIGHLIGHT_IDS[highlight];
    const hlFeat = all.features.find(f => f.id === hlId);
    const hlPath = hlFeat ? geoToD(hlFeat.geometry) : '';
    const hlCentroid = CENTROIDS[highlight] ? merc(...CENTROIDS[highlight]) : null;
    return { features: visible, hlPath, hlCentroid };
  }, [highlight]);

  const hlId     = HIGHLIGHT_IDS[highlight];
  const hlColor  = '#ff6d00';
  const hlFill   = 'rgba(255,109,0,0.2)';
  const bgFill   = '#04080f';
  const cFill    = '#0c1e30';
  const cStroke  = '#193650';

  // Graticule lines (every 10° lon, every 5° lat over Europe)
  const graticules = useMemo(() => {
    const lines = [];
    for (let lon = -10; lon <= 35; lon += 10) {
      const [x1, y1] = merc(lon, LAT_MAX - 0.1);
      const [x2, y2] = merc(lon, LAT_MIN + 0.1);
      lines.push(<line key={`v${lon}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0b1e30" strokeWidth={0.5} />);
    }
    for (let lat = 40; lat <= 70; lat += 10) {
      const [x1, y] = merc(LON_MIN, lat);
      const [x2]    = merc(LON_MAX, lat);
      lines.push(<line key={`h${lat}`} x1={x1} y1={y} x2={x2} y2={y} stroke="#0b1e30" strokeWidth={0.5} />);
    }
    return lines;
  }, []);

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', borderRadius: 6, display: 'block', background: bgFill, border: '1px solid #1a3050' }}
      >
        <defs>
          <filter id="hlGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="euroClip"><rect width={W} height={H} /></clipPath>
        </defs>

        <g clipPath="url(#euroClip)">
          {graticules}

          {/* All visible countries */}
          {features.map(f => {
            const isHl = f.id === hlId;
            const d = geoToD(f.geometry);
            if (!d) return null;
            return (
              <path
                key={f.id}
                d={d}
                fill={isHl ? hlFill : cFill}
                stroke={isHl ? hlColor : cStroke}
                strokeWidth={isHl ? 1.5 : 0.7}
                filter={isHl ? 'url(#hlGlow)' : undefined}
              />
            );
          })}

          {/* Centroid label */}
          {hlCentroid && (
            <text
              x={hlCentroid[0]}
              y={hlCentroid[1]}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={hlColor}
              fontSize={8}
              fontFamily="'JetBrains Mono', monospace"
              letterSpacing={2}
              fontWeight={700}
              style={{ pointerEvents: 'none' }}
            >
              {highlight?.toUpperCase()}
            </text>
          )}
        </g>
      </svg>

      {label && (
        <div style={{ fontSize: 9, color: '#3a5868', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 6 }}>
          {label}
        </div>
      )}
    </div>
  );
}
