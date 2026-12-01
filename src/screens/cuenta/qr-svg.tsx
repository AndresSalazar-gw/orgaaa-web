// qrSvg() dibuja un QR decorativo (no se puede escanear).
export default function QrSvg() {
  const cells: { x: number; y: number }[] = [];
  let x = 11;
  for (let i = 0; i < 21; i++) {
    for (let j = 0; j < 21; j++) {
      x = (x * 9301 + 49297) % 233280;
      const fixed = (i < 7 && j < 7) || (i < 7 && j > 13) || (i > 13 && j < 7);
      if (
        fixed
          ? (i % 6 === 0 || j % 6 === 0 || (i % 6 > 1 && i % 6 < 5 && j % 6 > 1 && j % 6 < 5)) &&
            !(i > 13 && j > 13)
          : x / 233280 > 0.52
      ) {
        cells.push({ x: j, y: i });
      }
    }
  }
  return (
    <svg viewBox="0 0 21 21" fill="#111" aria-hidden="true">
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" />
      ))}
    </svg>
  );
}
