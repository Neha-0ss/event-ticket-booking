import { CategoryIcon } from './icons';

const GRADIENTS = {
  concert: ['#6d28d9', '#c026d3'],
  conference: ['#3730a3', '#7c3aed'],
  sports: ['#5b21b6', '#4338ca'],
  theatre: ['#86198f', '#5b21b6'],
};
const FALLBACK_GRADIENT = ['#6d28d9', '#4338ca'];

const BAR_HEIGHTS = [60, 110, 80, 150, 100, 170, 90, 130, 70, 160, 110, 140, 60, 120, 90, 150, 80, 130, 100, 60];
const DOTS = Array.from({ length: 60 }, (_, index) => ({
  x: 20 + (index % 10) * 40,
  y: 20 + Math.floor(index / 10) * 40,
}));
const ARC_RADII = [50, 100, 150, 200, 250];

// Each category gets its own decorative pattern drawn over the gradient.
function Pattern({ category }) {
  if (category === 'concert') {
    return (
      <g fill="#fff" fillOpacity="0.14">
        {BAR_HEIGHTS.map((height, index) => (
          <rect key={index} x={10 + index * 20} y={250 - height} width="10" height={height} rx="5" />
        ))}
      </g>
    );
  }
  if (category === 'conference') {
    return (
      <g fill="#fff" fillOpacity="0.22">
        {DOTS.map((dot, index) => (
          <circle key={index} cx={dot.x} cy={dot.y} r="3.5" />
        ))}
      </g>
    );
  }
  if (category === 'sports') {
    return (
      <g fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="2">
        {ARC_RADII.map((radius) => (
          <circle key={radius} cx="320" cy="250" r={radius} />
        ))}
      </g>
    );
  }
  if (category === 'theatre') {
    return (
      <g fill="#fff">
        <polygon points="200,-10 90,250 310,250" fillOpacity="0.12" />
        <polygon points="80,-10 -10,250 120,250" fillOpacity="0.07" />
        <polygon points="320,-10 280,250 410,250" fillOpacity="0.07" />
      </g>
    );
  }
  return null;
}

export default function EventPoster({ category, className = '', children }) {
  const [from, to] = GRADIENTS[category] ?? FALLBACK_GRADIENT;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 250"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <Pattern category={category} />
      </svg>
      <CategoryIcon category={category} className="absolute bottom-3 right-3 h-10 w-10 text-white/40" />
      {children}
    </div>
  );
}