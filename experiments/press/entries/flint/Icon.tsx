const marks = {
  wave: (
    <path stroke="none" fill="currentColor" d="
      M1 10C7 9 8 1 14 2Q19 2 23 9C19 7 17 7 15 8C10 10 7 16 1 10Z
      M1 14C8 19 11 8 18 9Q22 9 23 14C17 10 14 21 7 20Q3 20 1 14Z
      M8 22C15 22 17 14 23 16Q19 23 8 22Z"/>
  ),
  undo: <path d="M9 5 3 11l6 6M4 11h10a6.5 6.5 0 0 1 6.5 6.5V19"/>,
  redo: <path d="m15 5 6 6-6 6m5-6H10a6.5 6.5 0 0 0-6.5 6.5V19"/>,
  reset: <path d="M4 4v6h6M4.2 10a8.3 8.3 0 1 1 1.1 6.3"/>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>,
  check: <path strokeWidth="3" d="m5 12 4.5 4.5L19 7"/>,
  scissors: (
    <>
      <circle cx="6" cy="6" r="3.25"/>
      <circle cx="6" cy="18" r="3.25"/>
      <path d="M8.5 8.3 20 19M8.5 15.7 20 5"/>
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3"/>
      <path d="M7.5 3v4m9-4v4M3 10h18M8 15h.5m3.5 0h.5m3.5 0h.5"/>
    </>
  ),
  pin: (
    <>
      <path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/>
      <circle cx="12" cy="10" r="2.75"/>
    </>
  ),
  type: <path d="M4 8V5h16v3m-8-3v14m-4 0h8"/>,
  sound: <path d="M3 10v4m4.5-8v12M12 3v18m4.5-14v10M21 10v4"/>,
}

export function Icon({ name, size = 20 }: { name: keyof typeof marks; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
      stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {marks[name]}
    </svg>
  )
}
