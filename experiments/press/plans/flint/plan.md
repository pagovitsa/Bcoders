# Κύμα · Αφίσες του Αιγαίου

A legible and inviting workshop around three signed prints. One edit changes the result directly. Beautiful on first load, even better in the musician's hands. Aegean modernist linocuts and the hierarchy of a gig bill inform this original direction. External references unavailable by design. Main deliverable is a printable concert poster and the bonus serves an actual street audience. Nothing online or public.

## Decisions and owners

1. Lead illustrator • Siren.tsx named Siren, a monumental singing profile against the sun. The most precious plate gets an entire artist turn. Earring, closed eye, flowing hair interlaced with waves. A dramatic warm focal point against the quiet interface.
2. Series illustrator • Scenes.tsx named Birds, Town. Fork-tailed swallows in dynamic spiral on bright paper, then dark architectural nocturne with stairs and reflected moon. Distinct compositions at thumbnail size.
3. Interface designer • Panel.tsx named Panel and style.css. Greek workshop header and tools, quiet dot-grid stage, warm white inspector, teal action. Art visible while editing, especially mobile. Real miniatures and stateful buttons. Owns every UI control, keyboard semantics and CSS.
4. Independent print director • Poster.tsx named Poster. Full brief visibility. Give each print memorable display type and enough room for arbitrary Greek. Owns bonus and reviews gaps across available work. Suggest concrete mitigations.
5. GM • spec.ts (shared interface only), series.ts, Icon.tsx, Studio.tsx and state/export utility if useful. Owns integration, all behavior and error handling. Submit focused fixes in remaining budget. One production pass then one repair.

Illustrators work in parallel. Interface designer independent of them. Print director starts after illustrators. Full visibility limited to GM and print director. Worker notes stay outside entry in work/press/flint-N.md. GM reads all before integration.

## Implementation contract

See ../../entries/flint/spec.ts for exact types. All modules directly in studio folder, React named exports except Studio default client entry. No extra CSS or dependencies.
- Each plate is a function ({colors,intensity}: ArtProps) returning <g> with opaque background, designed at 720×540, unscaled. No IDs, scripts, classes, references or CSS. Intensity 1..9 changes the composition appreciably and deterministically. Each poster and thumbnail uses the same component. Parent supplies clip viewport.
- ./series named plates = [{name:"Σειρήνα", Art:Siren}, {name:"Πτήση", Art:Birds}, {name:"Νύχτα", Art:Town}] and palettes (array of {name:string, colors:Ink}). Ordered inks paper/ink/red/gold. Δύση #FFEAC4 #141D43 #F25031 #FFB934. Πεύκο pale mint, deep forest, bright turquoise, lemon. Κύμα blush, midnight plum, cobalt, peach. Keep critical information in ink against paper or reverse.
- Poster({ draft, svgRef }: PosterProps) exports exactly root svg ref of 720×960 preview, no external styling. Panel({ draft, svgRef, edit, undo, redo, reset, download, status }: PanelProps) owns UI and renders Poster once. Status in Greek for local save, export feedback or failures. Undefined callbacks disable controls natively. Invalid fields inferred from !value.trim() and disable download. GM supplies <Icon name="..." size={20}/> named export from ./Icon, decorative currentColor SVG. Valid names wave (square logo), undo, redo, reset, download, check, scissors, calendar, pin, type, plus, minus, sound.
- GM manages serializable snapshots for edit(partial), undo, redo, reset and valid-only local persistence with storage fault tolerance. Start deterministic defaults, hydrate client only. Export XMLSerializer of displayed poster, preserving presentation attributes, via Blob and local URL cleanup.
- Creative tool «Αποκόμματα» toggles draft.slips. Eight detachable concert reminders below poster. Each carries the exact title, venue and 18.07.2027, rotated, with cut guides. Reflow print so the main event text remains easy to read. A poster for a rehearsal space or record shop gives passers-by something to take away. This uses the same full text and date already printed and works without internet or a phone.

## Independent review and falsification

GM reconciles each file with interfaces, edge cases and brief. Look for failure under corrupted or unavailable storage, invalid fields, XML-like strings, date/text continuity after reset + undo, 36 Ω or ά, 8 edits, stale redo, exported rendering distinct from preview, white on white palette or intensity extremes, invisible focus, controls obscured at 320px. Compare with print director's independent note and remove unnecessary complexity. Only runner conducts verification in Ubuntu VM and supplies build or browser evidence. One bounded repair if needed. No invented measurements or downloads.
