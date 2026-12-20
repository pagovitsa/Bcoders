export default function Cover() {
  return (
    <header className="poster">
      <div className="imprint">
        <p>
          <svg width="37" height="28" viewBox="0 0 37 28" aria-hidden="true">
            <path d="M2 12v4m5-9v14m5-18v22m5-15v8m5-13v18m5-23v28m5-20v12m4-8v4"
              fill="none" stroke="currentColor" strokeWidth="3" />
          </svg>
          ΦΕΣΤΙΒΑΛ ΣΤΟ ΠΑΛΙΟ ΛΙΜΑΝΙ
        </p>
        <h1>Συχνότητα</h1>
        <p className="details">
          <b>18:00 – 21:00</b>
          <span>10′ με τα πόδια μεταξύ σκηνών</span>
        </p>
      </div>
      <svg className="harbour" viewBox="0 0 740 280" fill="currentColor" aria-hidden="true">
        <defs>
          <pattern id="halftone" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.25" />
          </pattern>
        </defs>
        <path fill="#ffe490" d="M631 66 367 0h-70l-54 74 388 1Z" />
        <g transform="translate(397 186)">
          {Array.from({ length: 35 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 5 - 85})`}
              d={i % 3 === 0 ? "M-2 -158h4l-1 -24h-2Z" : "M-1 -158h2v-11h-2Z"} />
          ))}
          <circle r="150" fill="#ff5369" />
          {[144, 139, 131, 127, 108, 104, 100, 96, 80, 74, 67].map(r => (
            <circle key={r} r={r} stroke="currentColor" strokeWidth={r === 108 ? 4 : 1.5} fill="none" />
          ))}
          <path fill="url(#halftone)" d="M0 0-148 -23A150 150 0 0 1-97 -114ZM0 0l132 -71A150 150 0 0 1 149 14Z" />
          <circle r="59" />
          <circle r="56" fill="#fff5ce" />
          <circle r="12" />
          <circle r="6" fill="#ffb534" />
        </g>
        <path d="M114 87q21 -8 34 4 8 -17 32 -17 -20 6 -29 27 -14 -13 -37 -14
          M177 49q12 -1 20 7 11 -10 23 -6 -12 1 -24 13 -7 -10 -19 -14
          M181 111q17 -6 22 1 5 -11 22 -13 -11 5 -20 21 -10 -9 -24 -9" />
        <g transform="translate(630 0)">
          <path d="M-25 199-13 81h26l25 118ZM-20 83V78h6V61h-4L-2 48V35h4v13l16 13h-4v17h6v5Z" />
          <path fill="#fff5ce" d="M-10 78V63h20v15ZM-10 87h18l3 13-23 13ZM-14 137l28-16 4 19-35 21Z" />
          <path fill="#ff5369" d="M-12 113l23-13 3 21-28 16ZM-17 161l35-21 4 21-41 22Z" />
          <path d="M-23 80V70h45v10M0 62v18" stroke="currentColor" strokeWidth="2" fill="none" />
        </g>
        <path d="M440 216l47-10 52-5v-17l17-12 17 12v7l23-5 10-12h63v-21l15-10 16 10v17l40-22v75Z" />
        <path d="M547 185h6v7h-6Zm134-28h6v9h-6Z" fill="#ffb534" />
        <path d="M129 200h215v8H129Z" />
        <path d="M152 206v16m52-16v16m52-16v16m52-16v16" stroke="currentColor" strokeWidth="8" />
        {[11, 23, 16, 44, 60, 33, 75, 38, 21, 51, 35, 18, 30, 11, 22, 6].map((h, i) => (
          <rect key={i} x={149 + 12 * i} y={201 - h} width="8" height={h} />
        ))}
        <path d="M0 280q108 -22 145 -58l26 -8h569v66Z" />
        <path fill="#ff5369" d="M241 218h302l-107 8h-87Zm44 15h208l-41 4H339Zm28 12h160l-75 7Zm25 15h96l-28 6Z" />
        <path fill="#fff5ce" d="M344 217h111l-47 7Zm9 15h83l-51 5Zm23 13h45l-33 3Z" />
        <g stroke="#ffb534" strokeWidth="3" fill="none">
          <path d="M152 235q12 10 24 0t24 0t24 0t24 0t24 0M554 232q12 10 24 0t24 0t24 0t24 0t24 0" />
          <path d="M115 263q12 10 24 0t24 0t24 0t24 0t24 0M487 260q12 10 24 0t24 0t24 0t24 0t24 0" />
        </g>
      </svg>
    </header>
  );
}
