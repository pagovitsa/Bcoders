export function Wave() {
  return (
    <svg className="brand-mark" aria-hidden="true" width="38" height="32" viewBox="0 0 38 32">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        d="M3 11 Q11 -2 19 6 T35 5 M3 19 Q11 6 19 14 T35 13 M3 27 Q11 14 19 22 T35 21"
      />
    </svg>
  )
}

const marks = {
  undo: <path d="M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v2" />,
  redo: <path d="m15 4 6 6-6 6m5-6H10a7 7 0 0 0-7 7v2" />,
  reset: <path d="M3 4v6h6M3.3 10a9 9 0 1 1 1.1 7" />,
  download: <path d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />,
  check: <path d="m5 12 4.5 4.5L19 7" strokeWidth="3" />,
  type: <path d="M4 8V5h16v3m-8-3v14m-4 0h8" />,
  drawing: (
    <>
      <path d="m13 5 6 6 3-3-6-6zM14 6 5 8 2 22l14-3 2-9M3 21l6-6" />
      <circle cx="10.5" cy="13.5" r="2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 2a10 10 0 0 0 0 20c4 0 1-3 1-5 0-4 9 0 9-6 0-5-5-9-10-9Z" />
      <path strokeWidth="3" d="M7 10h0m5-4h0m5 3h0M7 15h0" />
    </>
  ),
  rhythm: <path d="M3 10v4m4.5-9v14M12 2v20m4.5-15v10M21 9v6" />,
  tickets: (
    <g transform="rotate(-12 12 12)">
      <path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6ZM15 5v2m0 4v2m0 4v2M8 10h3m-3 4h2" />
    </g>
  ),
}

export function Icon({ name }: { name: keyof typeof marks }) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {marks[name]}
    </svg>
  )
}
