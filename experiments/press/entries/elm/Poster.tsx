import type { RefObject } from "react";
import type { Draft } from "./types";
import { Scene, inks } from "./Scenes";

type Ink = (typeof inks)[number];
type Line = { value: string; width: number };
const date = "18.07.2027";
const serif = "'Times New Roman', 'Liberation Serif', 'DejaVu Serif', serif";
const sans = "Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";

// Estimate the advance in ems even for SVG readers that ignore textLength.
function advance(cluster: string) {
  if (/^[\s.,!:'’‘|ijlιίϊΐ]/u.test(cluster)) return 0.37;
  if (/^[ΜΩΏωώWwMm@]/u.test(cluster)) return 1;
  if (/^[\p{Lu}πψφ]/u.test(cluster)) return 0.82;
  if (/^[\p{Ll}0-9]/u.test(cluster)) return 0.64;
  return 1.04;
}

function layout(value: string, limit: number): Line[] {
  const clusters = value.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
  const widths = clusters.map(advance);
  const width = widths.reduce((sum, w) => sum + w, 0);
  if (width <= limit) return [{ value, width }];

  // Prefer a nearby word break. Keep spaces and accents on their original side.
  let left = 0;
  let best = Infinity;
  let split = 0;
  let leftWidth = 0;
  for (let i = 1; i < clusters.length; i++) {
    left += widths[i - 1];
    const penalty = /[\s\-–—/]/u.test(clusters[i - 1]) ? 0 : width * 0.14;
    const cost = Math.abs(left - width / 2) + penalty;
    if (cost < best) {
      split = i;
      leftWidth = left;
      best = cost;
    }
  }
  return [
    { value: clusters.slice(0, split).join(""), width: leftWidth },
    { value: clusters.slice(split).join(""), width: width - leftWidth },
  ];
}

function Lettering({ lines, x, y, width, cap, headline, centered }: {
  lines: Line[];
  x: number;
  y: number;
  width: number;
  cap: number;
  headline?: boolean;
  centered?: boolean;
}) {
  if (!lines.some(line => line.value.trim())) return null;
  const highAccents = lines.some(line => /[ΐΰ\p{M}]/u.test(line.value));
  const height = highAccents ? cap * 0.86 : cap;
  const size = Math.min(height, width / Math.max(...lines.map(line => line.width)));
  const stretch = Math.min(1.34, height / size);
  const length = (line: Line) => Math.min(width, line.width * size * 1.06);
  const single = lines.length === 1;
  return (
    <text
      transform={`translate(${x} ${y}) scale(1 ${stretch})`}
      xmlSpace="preserve"
      textAnchor={centered ? "middle" : "start"}
      fontFamily={headline ? serif : sans}
      fontWeight="bold"
      fontSize={size}
      strokeWidth={size * (headline ? 0.022 : 0.009)}
      strokeLinejoin="round"
      letterSpacing={-size * (headline ? 0.045 : 0.028)}
      y={size * 0.28}
      textLength={single ? length(lines[0]) : undefined}
      lengthAdjust="spacingAndGlyphs"
    >
      {single ? lines[0].value : lines.map((line, i) => (
        <tspan key={i} x="0" y={size * (i * 1.12 - 0.28)}
          textLength={length(line)} lengthAdjust="spacingAndGlyphs">{line.value}</tspan>
      ))}
    </text>
  );
}

function MusicMark({ ink }: { ink: Ink }) {
  return (
    <g transform="translate(593 121) rotate(-8)" fill={ink.paper}>
      <path fill={ink.spot} d="M-86 7Q-89-59-22-79Q-73-57-86 7Z
        M-72-9Q-67-58-10-66Q-57-50-72-9Z
        M87-23Q97 60 17 81Q79 55 87-23Z
        M74 3Q67 54 7 67Q56 49 74 3Z
        M-70 30Q-69 49-50 52Q-70 52-74 76Q-74 54-94 51Q-73 48-70 30Z
        M56-88Q57-63 81-60Q58-60 53-34Q54-59 30-62Q53-63 56-88Z" />
      <path d="M-31-32L42-47L45 22C45 42 5 54 1 36C-2 23 19 10 34 15L31-19
        L-19-9L-17 42C-16 60-54 70-60 55C-65 41-44 27-29 32Z" />
      <path fill={ink.ground} d="M-24-23L31-36L31-32ZM-54 53Q-52 40-35 39Q-48 43-54 53Z
        M8 35Q8 23 27 21Q14 25 8 35Z" />
      <path d="M-47 4Q-47 16-37 17Q-48 18-49 31Q-50 18-60 16Q-49 15-47 4Z
        M9-89Q9-79 19-78Q9-77 7-66Q6-77-3-78Q7-79 9-89Z" />
    </g>
  );
}

function Imprint({ draft }: { draft: Draft }) {
  const ink = inks[draft.palette];
  const title = layout(draft.title, 7.5);
  const wide = title.some(line => line.width > 6);
  const venue = layout(draft.venue, 11);
  const stacked = venue.length > 1 || venue[0].width > 7;
  return (
    <g fill={ink.paper}>
      <g transform="translate(0 241)">
        <Scene art={draft.art} ink={ink} intensity={draft.intensity} />
      </g>
      {!wide && <MusicMark ink={ink} />}
      <g stroke={ink.paper}>
        <Lettering lines={title} headline x={26} y={128}
          width={wide ? 656 : 452} cap={title.length === 1 ? 194 : 92} />
        <Lettering lines={venue} centered={stacked} x={stacked ? 360 : 34}
          y={stacked ? 854 : 876} width={stacked ? 644 : 354}
          cap={venue.length === 1 ? 74 : 37} />
      </g>
      <text x={stacked ? 360 : 565} y={stacked ? 934 : 896}
        fontFamily={sans} fontSize={stacked ? 38 : 50} fontWeight="bold"
        letterSpacing="-1.5" textAnchor="middle" lengthAdjust="spacingAndGlyphs"
        textLength={stacked ? 196 : 244}>{date}</text>
      <path fill={ink.spot} d={stacked
        ? "M32 922L235 915L242 921ZM476 919L682 915L479 925Z"
        : "M417 851Q417 874 435 877Q415 878 412 904Q413 879 394 876Q414 875 417 851Z M447 916Q555 899 687 911Q556 908 447 916Z M533 922Q622 910 677 918Z"
      } />
    </g>
  );
}

export function Poster({ draft, svgRef }: {
  draft: Draft;
  svgRef: RefObject<SVGSVGElement | null>;
}) {
  const ink = inks[draft.palette];
  const print = <Imprint draft={draft} />;
  const label = draft.flyers ? "Τέσσερα φυλλάδια συναυλίας" : "Αφίσα συναυλίας";
  return (
    <svg ref={svgRef} data-testid="poster" xmlns="http://www.w3.org/2000/svg"
      width={720} height={960} viewBox="0 0 720 960" role="img"
      aria-label={`${label} · ${draft.title} · ${draft.venue} · ${date}`}>
      <rect width="720" height="960" fill={ink.ground} />
      {draft.flyers ? (
        <>
          {[[0, 0], [360, 0], [0, 480], [360, 480]].map(([x, y]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(.5)`}>{print}</g>
          ))}
          <g stroke={ink.paper}>
            <path d="M360 0V960 M0 480H720" strokeWidth=".65" strokeDasharray="3 5" />
            <path d="M360 0V9 M360 951V960 M0 480H9 M711 480H720 M350 480H370 M360 470V490" strokeWidth="1.5" />
          </g>
        </>
      ) : print}
    </svg>
  );
}
