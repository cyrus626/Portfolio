// Faded dotted stars and rings behind the hero. Positions come from a fixed seed,
// so the pattern looks random but is identical on every visit.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 1000;
const H = 520;
const rand = rng(20261214);

const dots = Array.from({ length: 70 }, () => ({
  x: rand() * W,
  y: rand() * H,
  r: 0.8 + rand() * 2.2,
  o: 0.15 + rand() * 0.4,
  twinkle: rand() < 0.35,
  delay: rand() * 6,
}));

const sparkles = Array.from({ length: 7 }, () => ({
  x: 40 + rand() * (W - 80),
  y: 30 + rand() * (H * 0.8),
  s: 5 + rand() * 7,
  o: 0.35 + rand() * 0.35,
  delay: rand() * 6,
}));

const star = ({ x, y, s }) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;

export default function HeroDecor() {
  return (
    <svg className="hero-decor" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="850" cy="110" r="70" fill="currentColor" opacity="0.06" />
      <circle cx="850" cy="110" r="150" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1 11" strokeLinecap="round" opacity="0.5" />
      <circle cx="850" cy="110" r="100" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.18" />
      <circle cx="120" cy="440" r="220" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1 13" strokeLinecap="round" opacity="0.4" />
      <circle cx="120" cy="440" r="140" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.14" />
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.x.toFixed(1)}
          cy={d.y.toFixed(1)}
          r={d.r.toFixed(2)}
          fill="currentColor"
          className={d.twinkle ? "tw" : undefined}
          style={{ "--o": d.o, opacity: d.o, animationDelay: `${d.delay}s` }}
        />
      ))}
      {sparkles.map((s, i) => (
        <path key={i} d={star(s)} fill="currentColor" className="tw" style={{ "--o": s.o, opacity: s.o, animationDelay: `${s.delay}s` }} />
      ))}
    </svg>
  );
}
