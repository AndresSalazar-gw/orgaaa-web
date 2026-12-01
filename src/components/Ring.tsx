import * as stylex from '@stylexjs/stylex';

type RingProps = {
  p: number;
  r?: number;
  sw?: number;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .ring — el SVG se dimensiona con width/height = 2r + stroke + 1 (como ringSvg)
  root: {
    display: 'block',
    flex: 'none',
  },
  // Tamaño en px: r=9 sw=3 → 22px, igual que .island .ring
  box: (n: number) => ({
    width: n,
    height: n,
  }),
});

// ringSvg() dibuja un anillo de progreso en SVG. stroke-dashoffset controla cuánto se ve lleno.
export default function Ring({ p, r = 9, sw = 3, xstyle }: RingProps) {
  const C = 2 * Math.PI * r;
  const s = r * 2 + sw + 1;
  const c = s / 2;
  return (
    <svg
      viewBox={`0 0 ${s} ${s}`}
      width={s}
      height={s}
      {...stylex.props(st.root, st.box(s), xstyle)}
    >
      <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth={sw} />
      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="#EF7A35"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - p)}
        transform={`rotate(-90 ${c} ${c})`}
      />
    </svg>
  );
}
