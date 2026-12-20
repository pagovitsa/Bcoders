export const pieces = [
  { width: 34, height: 46, wall: "#bcae94", title: "Αψίδα, καμπύλος βραχίονας με φωτεινή σφαίρα" },
  { width: 32, height: 28, wall: "#ad9d89", title: "Κώνος, κωνικό καπέλο με κάθετες πτυχές" },
  { width: 40, height: 36, wall: "#b2b29e", title: "Ίριδα, ξύλινα πέταλα γύρω από τη φωτεινή καρδιά" },
  { width: 54, height: 27, wall: "#c5b8a2", title: "Θόλος, ημισφαιρικό καπέλο με ορειχάλκινη στεφάνη" },
  { width: 24, height: 30, wall: "#ae9481", title: "Κυψέλη, κυλινδρικό φανάρι με εξαγωνικά ανοίγματα" },
  { width: 60, height: 38, wall: "#adafa2", title: "Τροχιά, δύο λοξοί δακτύλιοι γύρω από φωτεινή σφαίρα" },
];

type Props = { index: number; black: boolean; scale: boolean };
type Paint = (name: string) => string;

function Materials({ prefix, black, wall }: { prefix: string; black: boolean; wall: string }) {
  const [dark, mid, light, edge] = black
    ? ["#111210", "#33302c", "#646057", "#aaa190"]
    : ["#663617", "#b97537", "#e7ae6a", "#ffe4a3"];
  return (
    <defs>
      <linearGradient id={prefix + "wall"} x2=".95" y2=".6">
        <stop stopColor="#f3eadc" />
        <stop offset=".44" stopColor="#e2d7c6" />
        <stop offset="1" stopColor={wall} />
      </linearGradient>
      <filter id={prefix + "plaster"} x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <linearGradient id={prefix + "ash"}>
        <stop stopColor={mid} />
        <stop offset=".08" stopColor={light} />
        <stop offset=".24" stopColor={edge} />
        <stop offset=".44" stopColor={light} />
        <stop offset=".68" stopColor={mid} />
        <stop offset=".91" stopColor={dark} />
        <stop offset="1" stopColor={mid} />
      </linearGradient>
      <linearGradient id={prefix + "veneer"} x2=".25" y2=".98">
        <stop stopColor={light} />
        <stop offset=".18" stopColor={edge} />
        <stop offset=".46" stopColor={mid} />
        <stop offset=".93" stopColor={dark} />
        <stop offset="1" stopColor={light} />
      </linearGradient>
      <pattern id={prefix + "grain"} width="7" height="15" patternUnits="userSpaceOnUse">
        <path d="M.6 0C.6 7 2 6 .6 15M2 0Q1 3 2 6T2 15M3.3 0Q4 14 3.3 15M6 0C6 3 4 9 6 15"
          fill="none" stroke="#351807" strokeWidth=".095" opacity=".37" />
        <path d="M1 0Q2.8 12 1 15M4 1Q4.8 8 4 13M6.3 0Q5.5 11 6.3 15"
          fill="none" stroke="#fff4d3" strokeWidth=".09" opacity=".36" />
      </pattern>
      <linearGradient id={prefix + "brass"}>
        <stop stopColor="#70401d" />
        <stop offset=".14" stopColor="#d5a155" />
        <stop offset=".32" stopColor="#fff3b9" />
        <stop offset=".55" stopColor="#c98f40" />
        <stop offset=".83" stopColor="#68401c" />
        <stop offset="1" stopColor="#f2bc62" />
      </linearGradient>
      <radialGradient id={prefix + "opal"} cx=".43" cy=".4" r=".61">
        <stop stopColor="#fffffd" />
        <stop offset=".57" stopColor="#fff9de" />
        <stop offset=".84" stopColor="#ffe4a5" />
        <stop offset="1" stopColor="#efae65" />
      </radialGradient>
      <radialGradient id={prefix + "halo"}>
        <stop stopColor="#fffbe5" />
        <stop offset=".34" stopColor="#ffe6aa" stopOpacity=".76" />
        <stop offset="1" stopColor="#ffde9a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={prefix + "shadow"}>
        <stop stopColor="#2b180c" stopOpacity=".89" />
        <stop offset=".56" stopColor="#4a2d17" stopOpacity=".46" />
        <stop offset="1" stopColor="#462709" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={prefix + "side"}>
        <stop stopColor="#2c160c" stopOpacity=".66" />
        <stop offset=".22" stopColor="#ffe69d" stopOpacity=".07" />
        <stop offset=".52" stopColor="#ffe69d" stopOpacity="0" />
        <stop offset="1" stopColor="#210e06" stopOpacity=".8" />
      </linearGradient>
      <pattern id={prefix + "cells"} width="6" height="3.46" patternUnits="userSpaceOnUse">
        <path d="M1.5 .38H3.1L3.88 1.73L3.1 3.08H1.5L.72 1.73Z
          M3.72 0L4.5 1.35H6.1L6.88 0M3.72 3.46L4.5 2.11H6.1L6.88 3.46
          M-2.28 0L-1.5 1.35H.1L.88 0M-2.28 3.46L-1.5 2.11H.1L.88 3.46"
          fill="#fff0bd" stroke="#7d481e" strokeWidth=".12" />
      </pattern>
    </defs>
  );
}

function Body({ index, paint }: { index: number; paint: Paint }) {
  const ash = paint("ash");
  const grain = paint("grain");
  const brass = paint("brass");
  const opal = paint("opal");
  const veneer = paint("veneer");
  const halo = paint("halo");
  const shadow = paint("shadow");
  if (index === 0) {
    const arm = "M3 42V13C3 5.3 8 0 15.5 0S28 5.3 28 13H24.1C24.1 7.6 20.7 4 15.5 4S7 7.6 7 13V42Z";
    return (
      <>
        <ellipse cx="22" cy="45.4" rx="26" ry="3.8" fill={shadow} />
        <ellipse cx="12" cy="45" rx="14" ry="1.8" fill={shadow} />
        <path d="M0 42H24V44A12 2 0 0 1 0 44Z" fill={ash} />
        <ellipse cx="12" cy="42" rx="12" ry="2.1" fill={veneer} />
        <ellipse cx="7" cy="42" rx="7" ry="1.3" fill={shadow} />
        <path d={arm} fill={ash} />
        <path d={arm} fill={grain} />
        <path d="M4.6 41V13C4.6 6.2 9 1.6 15.5 1.6S26.6 6.2 26.6 13" fill="none"
          stroke="#49240f" opacity=".45" strokeWidth="1.05" />
        <path d="M3.5 41V13C3.5 5.6 8.3 .5 15.5 .5S27.5 5.6 27.5 13" fill="none"
          stroke="#fff7d1" opacity=".65" strokeWidth=".16" />
        <rect x="2.65" y="39.4" width="4.7" height="2.8" rx=".4" fill={brass} />
        <circle cx="26" cy="22.5" r="15" fill={halo} />
        <rect x="23.6" y="12" width="4.8" height="4" rx=".5" fill={brass} />
        <circle cx="26" cy="23" r="8" fill={opal} />
        <path d="M22 15.9Q26 15.1 30 15.9L28.6 14.5H23.4Z" fill={brass} />
      </>
    );
  }
  if (index === 1) {
    const cone = "M12 3H20L32 25H0Z";
    return (
      <>
        <rect x="14" width="4" height="5" rx=".75" fill={brass} />
        <path d={cone} fill={ash} />
        <path d={cone} fill={grain} />
        <ellipse cx="16" cy="25" rx="16" ry="3" fill={veneer} />
        {Array.from({ length: 19 }, (_, j) => {
          const x = Number((16 - 16 * Math.cos((j + 1) * Math.PI / 20)).toFixed(3));
          const y = Number((25 + 3 * Math.sin((j + 1) * Math.PI / 20)).toFixed(3));
          const top = 12 + x / 4;
          return (
            <g key={j}>
              <path d={`M${top} 3L${x} ${y - .45}`} stroke="#301c0e" strokeWidth=".37" opacity=".6" />
              <path d={`M${top + .09} 3L${x + .16} ${y - .55}`} stroke="#fff2c2" strokeWidth=".13" opacity=".88" />
            </g>
          );
        })}
        <ellipse cx="16" cy="3" rx="4" ry=".55" fill={brass} />
        <ellipse cx="16" cy="25" rx="15.68" ry="2.68" fill={brass} />
        <ellipse cx="16" cy="24.95" rx="15.35" ry="2.41" fill={opal} />
        <ellipse cx="16" cy="25" rx="19" ry="5" fill={halo} opacity=".7" />
      </>
    );
  }
  if (index === 2) {
    const petal = "M20 24C10 24 0 16 0 5C11 4 18 10 20 24Z";
    return (
      <>
        <ellipse cx="26" cy="35.2" rx="23" ry="3" fill={shadow} />
        <ellipse cx="20" cy="35.1" rx="11" ry="1.5" fill={shadow} />
        <ellipse cx="20" cy="34.4" rx="10" ry="1.6" fill={ash} />
        <path d="M10 34Q19 33 19 29V21H21V29Q21 33 30 34Q20 36 10 34" fill={brass} />
        <path d="M20 0C8 8 11 18 20 24C29 18 32 8 20 0Z" fill={ash} />
        <circle cx="20" cy="13" r="15" fill={halo} />
        <circle cx="20" cy="13" r="8.6" fill={opal} />
        {[false, true].map((mirror) => (
          <g key={String(mirror)} transform={mirror ? "translate(40 0) scale(-1 1)" : undefined}>
            <path d={petal} fill={veneer} />
            <path d={petal} fill={grain} />
            <path d="M0 5Q17 10 20 24Q7 17 0 5" fill={ash} />
            <path d="M0 5Q17 10 20 24" fill="none" stroke="#ffdfa1" strokeWidth=".2" />
            <path d="M2 17Q12 11 20 22V24Q8 24 2 17" fill={veneer} />
          </g>
        ))}
        <path d="M20 24C14 22 12 13 20 8C28 13 26 22 20 24" fill={ash} />
        <path d="M20 24C14 22 12 13 20 8C28 13 26 22 20 24" fill={grain} />
        <path d="M20 8Q18 16 20 24" stroke="#ffedb5" opacity=".75" strokeWidth=".16" fill="none" />
        <rect x="17" y="23.1" width="6" height="1.35" rx=".5" fill={brass} />
      </>
    );
  }
  if (index === 3) {
    const dome = "M0 23C0 10 12 1.8 27 1.8S54 10 54 23A27 4 0 0 1 0 23";
    return (
      <>
        <rect x="24.7" width="4.6" height="3" rx=".8" fill={brass} />
        <path d={dome} fill={ash} />
        <path d={dome} fill={grain} />
        {[-1, -.75, -.4, 0, .4, .75, 1].map((k) => (
          <path key={k} d={`M27 1.8Q${27 + k * 23} 4 ${27 + k * 26} 23`} fill="none"
            stroke="#331707" strokeWidth=".11" opacity=".46" />
        ))}
        <ellipse cx="27" cy="23" rx="27" ry="4" fill={veneer} />
        <ellipse cx="27" cy="23" rx="26.6" ry="3.61" fill={brass} />
        <ellipse cx="27" cy="23" rx="25.95" ry="3.12" fill={opal} />
        <ellipse cx="27" cy="23" rx="30" ry="7" fill={halo} opacity=".64" />
      </>
    );
  }
  if (index === 4) {
    return (
      <>
        <ellipse cx="18" cy="29.2" rx="21" ry="3.4" fill={shadow} />
        <ellipse cx="12" cy="29.3" rx="14" ry="1.5" fill={shadow} />
        <ellipse cx="12" cy="26.9" rx="10" ry="3.1" fill={brass} />
        <path d="M0 2H24V26A12 2.4 0 0 1 0 26Z" fill={ash} />
        <path d="M0 2H24V26A12 2.4 0 0 1 0 26Z" fill={grain} />
        <rect x=".3" y="3" width="23.4" height="21.4" fill={paint("cells")} />
        <rect y="3" width="24" height="21.4" fill={paint("side")} />
        <path d="M0 24V25Q12 29 24 25V24Q12 27.5 0 24" fill={ash} />
        <path d="M.12 24Q12 27.5 23.88 24" stroke={brass} strokeWidth=".26" fill="none" />
        <ellipse cx="12" cy="2" rx="12" ry="2" fill={veneer} />
        <ellipse cx="12" cy="2" rx="10.6" ry="1.4" fill={brass} />
        <ellipse cx="12" cy="2" rx="10.2" ry="1.12" fill={opal} />
        <ellipse cx="12" cy="14" rx="13" ry="16" fill={halo} opacity=".23" />
      </>
    );
  }
  const orbit = "M0 28C0 17 37 4 50 4C56 4 60 6 60 10C60 21 23 34 10 34C4 34 0 32 0 28Z";
  return (
    <>
      <rect x="29.5" width="1" height="17" rx=".35" fill={brass} />
      <rect x="28.5" y="1" width="3" height="4.2" rx=".6" fill={ash} />
      <path d="M5 8C5 -6 55 18 55 31C55 36 51 38 46 38C31 38 5 18 5 8Z
        M8 8C8 16 33 35 46 35C51 35 52 33 52 31C52 22 8 0 8 8Z" fill={ash} fillRule="evenodd" />
      <path d={orbit + "M2.8 28C2.8 21 36 7 50 7Q57.2 7 57.2 10C57.2 17 24 31 10 31Q2.8 31 2.8 28Z"}
        fill={veneer} fillRule="evenodd" />
      <circle cx="30" cy="19" r="19" fill={halo} />
      <circle cx="30" cy="19" r="9" fill={opal} />
      <path d="M5 8C5 18 31 38 46 38C51 38 55 36 55 31Q54 35 46 35C33 35 8 16 8 8Z" fill={ash} />
      <path d="M6.5 8C6.5 17 32 36.5 46 36.5Q53 36.5 53.5 31" fill="none" stroke={grain} strokeWidth="2.4" />
      <path d="M0 28C0 32 4 34 10 34C23 34 60 21 60 10L57.2 10C57.2 17 24 31 10 31Q2.8 31 2.8 28Z"
        fill={ash} />
      <path d="M1.5 28Q2 32.5 10 32.5C24 32.5 58.5 19 58.5 10" stroke={grain} strokeWidth="2" fill="none" />
      <path d="M1 29Q3 32 10 32C24 32 58 18 58 10" stroke={brass} strokeWidth=".35" fill="none" />
    </>
  );
}

export function Lamp({ index, black, scale }: Props) {
  const { width, height, wall, title } = pieces[index];
  const pendant = index % 2 === 1;
  const prefix = `lamp-${index}-`;
  const paint = (name: string) => `url(#${prefix}${name})`;
  // One model unit is one centimetre. Only the camera changes.
  const unit = scale ? 3.8 : Math.min(256 / width, (pendant ? 157 : 184) / height);
  const top = pendant ? 114 - unit * height / 2 : (scale ? 195 : 205) - unit * height;
  const name = `${title}, ${black ? "μαύρος" : "φυσικός"} φράξος`;
  return (
    <svg viewBox="0 0 320 236" preserveAspectRatio="xMidYMid meet" role="img"
      aria-label={scale ? `${name}, ${width} × ${height} εκ., κοινή κλίμακα` : name}
      style={{ display: "block", width: "100%", height: "auto" }}>
      <Materials prefix={prefix} black={black} wall={wall} />
      <rect width="320" height="236" fill={paint("wall")} />
      {!pendant && <rect y="169" width="320" height="67" fill="#ffefdb" opacity=".34" />}
      <ellipse cx="164" cy={pendant ? 197 : 181} rx="177" ry={pendant ? 121 : 83} fill={paint("halo")} />
      <rect width="320" height="236" filter={paint("plaster")} opacity=".14" />
      {pendant && <path d={`M160 0V${top + 2}`} stroke="#383026" strokeWidth="1.4" />}
      <g transform={`translate(${160 - width * unit / 2} ${top}) scale(${unit})`}>
        <Body index={index} paint={paint} />
      </g>
      {scale && (
        <g fill="#30291f">
          <path d="M16 213V221M16 217H54M35 214V217M54 213V221" stroke="#30291f" strokeWidth="1.5" />
          <text x="61" y="221" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="600">10 εκ.</text>
        </g>
      )}
    </svg>
  );
}
