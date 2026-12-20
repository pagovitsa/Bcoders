# pine · Γραφείο σχεδιασμού

## Κατανομή και πρόσβαση

Three product teams in two waves. Each team pairs an illustrator with the person designing and building the entire experience around the illustration. The second wave reads the first wave’s work, adapts the layout to what was actually drawn and reports any mismatches to the GM. No direct dispatches between workers.

| Team | Wave 1 | Wave 2 | Integration |
|---|---|---|---|
| Νήμα | 1 · Lamp.tsx, six designs and scale comparison | 4 · Studio.tsx, style.css, catalogue and basket UI | GM · model.ts, stock, persistence and totals |
| Ίχνος | 2 · Print.tsx, original two-ink block print | 5 · Studio.tsx, style.css, booking planner and preparation quantities | GM · model.ts, group transactions and persistence |
| Περίγειο | 3 · Sky.tsx, three moving compositions and geometry guides | 6 · Studio.tsx, style.css, curation and controls | GM · review geometry, responsive sizing and motion |

Everyone has full portfolio visibility. All six must read COMMON.md, shop.md, book.md, art.md and this whole plan. Everyone may also read all six numbered packets now. All Wave 2 workers may read all three named Wave 1 files in entries/pine/{shop/Lamp.tsx,book/Print.tsx,art/Sky.tsx} and plans/pine/note-1.md through note-3.md. At minimum read your teammate’s output and note. Flag any issue across projects in your own note with a concrete suggestion. Do not edit peers’ work. Nothing from neighboring studios or other experiments is in scope.

All paths here and in the packets are relative to experiments/studio, under the workspace root. Only PowerShell Get-Content -Encoding utf8 -LiteralPath for assigned inputs or applicable installed skills, and tools.apply_patch for writing assigned files. No directory listing, execution, counting scripts, tool-based checks, agents, tests, network or browsing. Central runner alone uses the installed ubuntu-vm skill for every check, test, build and browser action in Ubuntu. Local synthetic data only. No requests, submissions, deployment, package changes or customer contact.

Keep all source to at most 400 nonempty readable lines per worker, combined across files. Leave room for counting uncertainty. Normal concise CSS rules are fine. No minification. One proposal per person, plans/pine/note-N.md, outside source budget. Give rationale, rejected alternative, risk, a specific test and any cross-project observation. Distinguish proposals from checks actually run. Project skill preferences apply where relevant, including ponytail full for ordinary components, lite for inventory and money, frontend-ui-engineering and vercel-react-best-practices. The studio contract controls the environment and limits.

## Shared technical decisions

COMMON.md and the three briefs are binding. The product folders are built separately. Use only React and relative imports within your product. No shared source between folders. No imports of style.css anywhere. Studio.tsx starts with 'use client' and default exports function Studio(). Illustrator components live under that boundary. Use deterministic SVG geometry, unique definition IDs, real text and native controls. Use the exact data-testid strings. Do not style all SVGs indiscriminately. Thin unstyled glyphs can disappear on phones. Check mentally for contrast, line lengths and active states at 320px. Let controls wrap and avoid horizontal overflow. Provide a real focus outline even on icon controls. Use Greek product copy only. No contestant name, implementation notes, English navigation, fabricated testimonials or remote fonts. Use local system stacks with Greek support.

The GM will supply the two model.ts files during integration. The following contracts are fixed. Wave 2 should import them now, without creating stubs. All amounts passed to euros are integer cents. Its output includes the euro sign and Greek decimal separator. Both hooks expose warning, an empty string on success or a short user-facing Greek sentence for invalid or unavailable local storage. Render it conditionally. Committed lines or groups only are persisted. Nothing in the UI needs to call localStorage.

## Νήμα · Φως και κλίμακα

An editorial lighting catalogue. Warm chalk page, aubergine ink, deep wine actions, muted clay and oyster studio backgrounds. Fine custom line mark, big sculptural Greek serif wordmark, compact clean sans product data. Show the lamps at generous scale in the first fold, avoid a detached hero. Keep the basket directly on the page, with a compact persistent summary that can take the user to the lines. Natural materials and black finishes should both catch the light.

Team 1 → 4, named exports from ./Lamp

    Lamp({ index, finish }: { index: number, finish: number })
    Scale({ finishes }: { finishes: number[] })

Lamp renders one responsive landscape SVG at its intrinsic aspect ratio. Scale renders a complete responsive comparison figure with its own visible Greek names and heights for all six, using the active finishes. Worker 1 documents its dimensions or class needs in note-1. Worker 4 owns the toggle and benefit wrapper. The comparison remains accessible without any search or selection. Include a sentence explaining that heights refer to the lamp bodies without suspension cables. Disprove its value if different heights display at the same scale of illustration, if black selection is lost or if the comparison cannot be read on a phone.

GM → 4, named exports from ./model

    lamps: { name: string, category: 'table' | 'hang', stock: [number, number] }[]
    price(i: number, v: number): number
    euros(cents: number): string
    useBasket(): {
      quantity: (i: number, v: number) => number
      adjust: (i: number, v: number, delta: 1 | -1) => void
      lines: { i: number, v: number, qty: number }[]
      count: number, subtotal: number, shipping: number, total: number
      warning: string
    }

4 owns a six-element finishes array in the original product order, category, query and bonus state. Pass original product indexes through filtering. The model enforces variant stock and shipping. Buttons must also disable correctly based on quantity and lamps[i].stock[v].

## Ίχνος · Το εργαστήριο της παλίρροιας

A tactile printmaking poster beside a compact, highly usable reservation sheet. Warm stock #f6efdb, dense indigo #172953, vermilion ink #c44325. One large marine linocut, bold condensed or closely spaced sans headings and monospaced numbers. A clear date, a 2×2 matrix of sessions and one direct booking action. The layout must feel printed, practical and unrelated to the shop. On phones make the artwork a shallow masthead and give the schedule priority.

Team 2 → 5, named export from ./Print

    Print({ compact }: { compact: boolean })

Two static, responsive SVG compositions of the same print, portrait and wide. 5 renders both in CSS-controlled wrappers, showing only the one appropriate to the viewport. Unique IDs across both versions. All functional text lives in HTML.

GM → 5, named exports from ./model

    sessions: { day: string, time: string }[]
    euros(cents: number): string
    usePlanner(): {
      slot: number, chooseSlot: (i: number) => void
      size: number, chooseSize: (n: number) => void
      left: number[], quote: number, fits: boolean
      reserve: () => void, cancel: (id: number) => void
      bookings: { id: number, slot: number, size: number, cents: number }[]
      warning: string
    }

day is 'Σάββατο 12' or 'Κυριακή 13'. time is '10:00' or '14:00'. 5 shows month and year clearly and owns bonus state. The preparation list computes one carving plate and three sheets per person. Distinguish confirmed totals from the selected group's extra supplies, only including the latter as a proposal if the group fits. This lets one organizer pack materials from these local reservations without counting previously occupied seats. Disprove its value if a cancellation leaves surplus in the totals or a sold-out session contributes a proposed group.

## Περίγειο · Νυχτερινή τομή

A dark, edge-to-edge digital exhibition with a cinematic, almost square moving image, airy type, bone text and restrained instrument-like controls. A quiet edge for title and notes. No boxed dashboard, random star wallpaper, glass cards or auto-carousel. The image is the experience.

Team 3 → 6, named exports from ./Sky

    Sky({ index, depth, playing, guides }: {
      index: number, depth: number, playing: boolean, guides: boolean
    })
    reading(index: number, depth: number): string

Only Sky owns the actual svg[data-testid=canvas], all its geometry and all animation. 3 documents the viewBox, backgrounds, titles, motifs, movement and the measured quantity per work in note-3. 6 owns every control, the text and all state. The bonus reveals the actual construction lines on the image and a Greek measured interpretation from reading in benefit. Visitors can see how the depth slider constructs each work even with motion paused. Disprove its value if the interpretation or lines do not change with depth and work, if the lines obscure the work, or if the overlay resumes motion.

## Integration and evaluation

GM reviews notes, resolves seams, supplies both models and documents decisions. Planned central Ubuntu checks include strict static export, hydration, keyboard focus, 320px and wide viewports, every core interaction, malformed or blocked storage and reversibility of the bonuses. Stress cases include rapid repeated cart additions at the limit, filtering after adding, simultaneous-looking identical groups with one cancellation, full-slot selection retention, arrow keys on the range, and stationary SVGs across navigation under reduced motion. No results are claimed during planning.
