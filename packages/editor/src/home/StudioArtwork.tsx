import { MousePointer2 } from 'lucide-react';

// The selection and control points are decorations, never canvas hit targets.
export function StudioArtwork() {
  return <div className="studio-art" aria-hidden="true">
    <svg className="studio-bloom" viewBox="0 0 200 200" fill="none">
      <defs>
        <radialGradient id="petal" cx=".34" cy=".18" r=".84">
          <stop stopColor="#c2dfff"/><stop offset=".28" stopColor="#89b1ff"/>
          <stop offset=".66" stopColor="#356af0"/><stop offset=".95" stopColor="#204acf"/><stop offset="1" stopColor="#486bfb"/>
        </radialGradient>
        <radialGradient id="pollen" cx=".32" cy=".23" r=".85">
          <stop stopColor="#ffffff"/><stop offset=".44" stopColor="#eaf3ff"/><stop offset="1" stopColor="#9fc4ff"/>
        </radialGradient>
      </defs>
      <g transform="rotate(-15 96 98)">
        <rect x="27" y="29" width="138" height="138" stroke="#6087ff" strokeWidth="1.6"/>
        {[27,165].map(x => [29,167].map(y => <rect key={x+'-'+y} x={x-4} y={y-4} width="8" height="8" fill="white" stroke="#356af0" strokeWidth="1.6"/>))}
        <g className="studio-object">
          {Array.from({length: 8}, (_, i) => <ellipse key={i} cx="96" cy="56" rx="20" ry="27" transform={`rotate(${45*i} 96 98)`} fill="url(#petal)" />)}
          <circle cx="96" cy="98" r="26" fill="url(#pollen)"/>
          <path d="M87 91v5m17-5v5m-19 7q11 12 22 0" stroke="#173c92" strokeWidth="3.2" strokeLinecap="round"/>
        </g>
      </g>
      <MousePointer2 x="137" y="137" width="53" height="53" fill="#202228" stroke="white" strokeWidth={1.3} className="studio-object"/>
    </svg>
    <svg className="studio-coil" viewBox="0 0 200 200" fill="none">
      <defs>
        <linearGradient id="coil" x1="0" y1=".4" x2="1" y2=".65">
          <stop stopColor="#193da9"/><stop offset=".21" stopColor="#356af0"/><stop offset=".55" stopColor="#76acff"/>
          <stop offset=".83" stopColor="#d2eaff"/><stop offset="1" stopColor="#497bff"/>
        </linearGradient>
        <linearGradient id="sparkle" x1="0" y1="0" x2=".65" y2="1">
          <stop stopColor="#eedcff"/><stop offset=".55" stopColor="#aa82fa"/><stop offset="1" stopColor="#5c37d0"/>
        </linearGradient>
      </defs>
      <g className="studio-object" transform="rotate(34 102 96)">
        {Array.from({length: 84}, (_, i) => {
          const a = (i/83 - .5) * 2 * Math.PI;
          return <ellipse key={i} cx={102 + 52 * Math.sin(a)} cy={96 + 43 * Math.cos(a)}
            rx="29" ry="21" transform={`rotate(${-a*180/Math.PI+57} ${102 + 52 * Math.sin(a)} ${96 + 43 * Math.cos(a)})`}
            fill="url(#coil)" stroke="#2356ca" strokeOpacity=".48" strokeWidth=".7" />;
        })}
      </g>
      <path className="studio-object" d="M53 105Q57 106 57 110Q57 140 80 147Q86 150 80 153Q55 156 47 182Q44 189 42 181Q43 152 17 144Q11 141 18 139Q45 135 50 109Q51 105 53 105Z" fill="url(#sparkle)" />
    </svg>
  </div>;
}
