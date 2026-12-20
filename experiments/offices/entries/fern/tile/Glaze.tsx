const pigments = ["#f6dfb4", "#194c86", "#bd492d", "#146761"]

export default function Glaze({ index, color }: { index: number, color: number }) {
  const row = Math.floor(index / 6)
  const column = index % 6
  // Four local origins meet at the centre of each 2×2 rosette.
  const angle = row % 2 ? (column % 2 ? 0 : 90) : (column % 2 ? 270 : 180)
  const ground = pigments[color]
  const slip = pigments[color === 0 ? 1 : 0]
  const jewel = pigments[[3, 2, 1, 2][color]]
  const middle = Math.floor(row / 2) === 1 && Math.floor(column / 2) === 1

  return (
    <g>
      <rect width="100" height="100" fill={ground} />
      <g transform={`rotate(${angle} 50 50)`} fill={slip}>
        <path d="M0 86A86 86 0 0 0 86 0" fill="none" stroke={slip} strokeWidth="4" />
        <path d="M21 0Q41 23 76 0Z M0 21Q23 41 0 76Z" />
        <path d="M34 0L49 4L66 0Z M0 34L4 49L0 66Z" fill={jewel} />
        {middle ? (
          <path d="M12 12L45 18L42 30L55 55L30 42L18 45Z" />
        ) : (
          <path d="M12 12Q55 12 55 55Q12 55 12 12" />
        )}
        <path d="M21 21L39 30L46 46L30 39Z" fill={ground} />
        <circle cx="35" cy="35" r="4" fill={jewel} />
        <path d="M0 25L7 12L16 16L12 7L25 0H0Z" />
        <path d="M0 10L7 7L10 0H0Z" fill={jewel} />
        <path d="M61 100Q88 88 100 61V100Z" />
        <path d="M80 100L87 87L100 80V100Z" fill={jewel} />
        <circle cx="32" cy="64" r="4" />
        <circle cx="64" cy="32" r="4" />
      </g>
      <path d="M0 0H92Q40 15 0 75Z" fill="white" opacity=".055" />
      <path d="M2 98V2H98" fill="none" stroke="white" strokeWidth="3" opacity=".21" />
      <path d="M2 98H98V2" fill="none" stroke="#351606" strokeWidth="3" opacity=".24" />
      <rect x="1" y="1" width="98" height="98" rx="3" fill="none" stroke="#ecdbb9" strokeWidth="2" />
    </g>
  )
}
