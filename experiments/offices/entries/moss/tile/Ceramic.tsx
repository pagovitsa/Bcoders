import { useId } from "react";

export const palette = [
  { name: "Κοβάλτιο", color: "#183f6d" },
  { name: "Πηλός", color: "#c34f2c" },
  { name: "Πεύκο", color: "#087875" },
  { name: "Ώχρα", color: "#e5a02f" },
];

export const initial = [
  0, 2, 2, 2, 2, 0,
  2, 3, 1, 1, 3, 2,
  2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2,
  2, 3, 1, 1, 3, 2,
  0, 2, 2, 2, 2, 0,
];

// Each corner carries a quarter of the flower at a four-way join.
const bloom = `
  M0 0H17Q16 16 0 17Z
  M0 25Q36 54 0 93Z M25 0Q54 36 93 0Z
  M17 17Q76 16 84 84Q16 76 17 17Z
  M30 30Q64 31 69 69Q31 64 30 30Z
  M41 41Q57 42 57 57Q42 57 41 41Z`;

const stem = `
  M5 0H77Q54 33 5 0Z
  M100 48C65 48 51 15 7 23Q36 78 100 65Z
  M100 83Q52 89 21 58Q48 100 100 97Z
  M8 77Q22 77 23 92Q8 92 8 77Z`;

const bud = `
  M0 0H17Q16 16 0 17Z
  M0 27Q25 47 0 84Z M27 0Q47 25 84 0Z
  M100 48C66 48 76 34 25 25C34 76 48 66 48 100H65Q64 64 100 65Z
  M100 83Q83 83 83 100H97Q97 97 100 97Z`;

const star = `
  M50 4L62 25L83 17L75 38L96 50L75 62L83 83L62 75L50 96
  L38 75L17 83L25 62L4 50L25 38L17 17L38 25Z
  M50 26L74 50L50 74L26 50Z M50 41L59 50L50 59L41 50Z`;

const quadrant = [
  [[bloom, ""], [stem, ""], [bud, "translate(100 0) scale(-1 1)"]],
  [[stem, "matrix(0 1 1 0 0 0)"], [star, ""], [stem, "matrix(0 -1 -1 0 100 100)"]],
  [[bud, "translate(0 100) scale(1 -1)"], [stem, "rotate(180 50 50)"], [bloom, "rotate(180 50 50)"]],
];

type Piece = { index: number; ink: number };

function Face({ index, ink }: Piece) {
  const x = index % 6;
  const y = Math.floor(index / 6);
  const [path, turn] = quadrant[Math.min(y, 5 - y)][Math.min(x, 5 - x)];
  const reflect = `matrix(${x < 3 ? 1 : -1} 0 0 ${y < 3 ? 1 : -1} ${x < 3 ? 0 : 100} ${y < 3 ? 0 : 100})`;
  return (
    <g>
      <rect width="100" height="100" fill={palette[ink].color} />
      <g transform={reflect}>
        <path d={path} transform={turn || undefined} fill="#fff2d6" fillRule="evenodd" />
      </g>
      <path d="M1 99V1H99" stroke="#fff9e2" strokeOpacity=".36" strokeWidth="2" fill="none" />
      <path d="M1 99H99V1" stroke="#331907" strokeOpacity=".24" strokeWidth="2" fill="none" />
      <rect x=".6" y=".6" width="98.8" height="98.8" rx="3" stroke="#efe2c8" strokeWidth="1.2" fill="none" />
    </g>
  );
}

export function Stamp(props: Piece) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <Face {...props} />
    </svg>
  );
}

export function Repeat({ cells }: { cells: number[] }) {
  const motif = useId();
  return (
    <svg data-testid="repeat" viewBox="0 0 1800 1800" role="img"
      aria-label="Το σχέδιό σου σε τρεις σειρές των τριών επαναλήψεων">
      <defs>
        <g id={motif}>
          {cells.map((ink, i) => (
            <g key={i} transform={`translate(${i % 6 * 100} ${Math.floor(i / 6) * 100})`}>
              <Face index={i} ink={ink} />
            </g>
          ))}
        </g>
      </defs>
      {Array.from({ length: 9 }, (_, i) => (
        <use key={i} href={`#${motif}`} x={i % 3 * 600} y={Math.floor(i / 3) * 600} />
      ))}
    </svg>
  );
}
