export default function Emblem() {
  return (
    <svg className="emblem" viewBox="0 0 174 114" aria-hidden="true" fill="none">
      <defs>
        <pattern id="sun-rays" patternUnits="userSpaceOnUse" width="5" height="5">
          <path d="M-1 1L1-1M-1 6L6-1M4 6L6 4" stroke="var(--orange)" strokeWidth="2" />
        </pattern>
      </defs>
      <circle cx="87" cy="50" r="48" fill="url(#sun-rays)" />
      <g fill="currentColor">
        <path d="M4 44L87 12l83 32H4Zm17-3h132L87 16Z" fillRule="evenodd" />
        <path d="M27 39L87 19l60 20H27Z" />
        <path d="M10 46h154v4H10zm4 6h146v46H14zM10 100h154v4H10zm-5 6h164v3H5z" />
      </g>
      <circle cx="87" cy="31" r="5" fill="var(--paper)" />
      {[22, 68, 114].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 98V76a19 19 0 0 1 38 0v22Z" fill="var(--paper)" />
          <path d="M-4 96V76a23 23 0 0 1 46 0v20" stroke="var(--paper)" strokeWidth=".8" />
        </g>
      ))}
      <g fill="currentColor">
        <path d="M25 86h32l-7 6H32Zm2-2 15-21v21Zm17-15 10 15H44Z" />
        <path d="M25 95q4-3 8 0t8 0 8 0 8 0" stroke="currentColor" strokeWidth="1.7" fill="none" />
        <rect x="71" y="71" width="32" height="21" rx="2" />
        <path d="M78 72l4-5h10l4 5Z" />
        <circle cx="87" cy="81.5" r="9" fill="var(--paper)" />
        <circle cx="87" cy="81.5" r="7" />
        <circle cx="87" cy="81.5" r="4" fill="var(--orange)" />
        <circle cx="99" cy="75" r="1.5" fill="var(--paper)" />
        <path d="M126 64h14l-2 7c17 10-1 16-1 22l3 2h-14l3-2c0-6-18-12-1-22Z" />
        <path d="M128 70c-11-6-12 8-5 11m15-11c11-6 12 8 5 11"
          fill="none" stroke="currentColor" strokeWidth="2.3" />
        <path d="M122 77h22m-21 6h20" stroke="var(--paper)" strokeWidth="1.5" />
        <path d="M123 80h20" stroke="var(--orange)" strokeWidth="2" />
      </g>
    </svg>
  )
}
