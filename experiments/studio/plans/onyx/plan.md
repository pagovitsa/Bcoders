# onyx · Production plan

## What depends on what

These are three independent offline apps. A page owns its state. Accessories receive derived data and preserve that state. Each folder is copied separately, so a dependency on a sibling folder would fail. Each row below is a design constraint for the first wave. No reading parallel drafts.

| Consumer | Must have | Must stay independent |
|---|---|---|
| Shop results | Six immutable catalogue records, two finish selections per model to choose from, one current finish per model, matching by original index | Filtering cannot clear stock, finish choices or basket |
| Basket | Bounded quantities by model and finish, one cent-based price calculation, validated committed storage | Searching and previewing cannot mutate lines |
| Room preview | The same six transparent lamp drawings and twelve current variant records derived from inventory and basket | May stage unavailable designs for comparison with explicit availability, cannot add or reserve |
| Booking form | Four fixed starting capacities, ordered validated groups, derived remaining seats and group quote | Never auto-move the current slot, never restore originally unavailable seats |
| Group planning | Current group size, current remaining seats and same quote function | A second hypothetical group cannot enter storage or bypass capacity |
| Exhibition viewer | Work index, three independent depth values, global motion, notes and study state | Keyboard navigation must not steal slider input |
| Study prints | One graphics component reusable at several depths with unique SVG definition IDs and still mode | Only the full hero gets the canvas test ID and motion |
| Independent review | All delivered source, handoff notes, common contract, briefs and decisions below | Reviewer has no edit rights to product code and cannot see runner results |

## Staffing and handoffs

- **Everyday studios** · 1 owns Νήμα storefront, inventory and basket. 2 owns Ίχνος workshop planner, print and reservation ledger. 5 is separate research and development attached to these producers. Compares competing interaction designs, draws Νήμα lamps shared across cards and staging, and implements chosen planning aids for both apps within agreed interfaces.
- **Gallery** · 3 owns Περίγειο viewer, identity, curatorial writing and study interface. 4 owns its original kinetic artwork. They share the scene API and a visual brief.
- **Independent review** · 6 reads all available deliveries after wave one, challenges decisions, identifies gaps and proposes triage without editing code. GM has full visibility, owns final decisions, integration and the repair.

Wave 1 dispatches 1–5 in parallel. Wave 2 dispatches 6 only. Each producer sees COMMON and their own brief, except 5 who needs shop and book. Only 6 besides GM sees this whole plan, all six packets, all three briefs, delivered source and notes. All paths within experiments/studio. Each producer has up to 400 readable nonempty code lines total. There are no initial GM code files. GM retains 500 nonempty lines before pilot and one subsequent repair of at most 180 changed lines. No additional workers. Execution, builds, tests and browsing are exclusively the central Ubuntu VM runner's job.

## Interface freeze for wave one

The packet numbers below own the files under entries/onyx. All components named here are default exports. Only Studio.tsx needs the client directive. No shared CSS files. Each page's style.css is already loaded by the host. Base page typography, buttons, focus, wrapping and .aid / .aid-body styling belong to the respective page owner. The bonus toggle and output for shop and book belong inside the imported accessory. Each accessory stays mounted through navigation or filtering, manages only its own state and returns a .aid wrapper with an optional .aid-body. Numeric props are numbers, not narrower enums.

- shop/Studio.tsx and shop/style.css (1) import shop/Lamp.tsx and shop/Room.tsx (5). Lamp receives model and finish. Room receives options of shape ReadonlyArray<{ model: number, finish: number, name: string, cents: number, left: number }>, two per model sorted by model then finish. Left excludes units in cart. Both use the same drawing. Key onyx.shop.v1.
- book/Studio.tsx and book/style.css (2) import book/Groups.tsx (5). Groups receives size, slots of shape ReadonlyArray<{ label: string, left: number }>, and quote of type (size: number) => number in cents. Key onyx.book.v1.
- art/Studio.tsx and art/style.css (3) import art/Scene.tsx (4). Scene receives work, depth, playing (boolean), and instance ('hero' | 'low' | 'high'). It owns the actual root svg and all motion. The viewer supplies playing=false for study prints.

## Art direction and proposed additions

1. **Νήμα**. A warm, precise furniture catalogue. Bone paper, espresso type, burnt red accents, gallery bays and an itemized receipt. A shopper can try a pendant and a table lamp together in one scaled domestic scene with a live pair cost and availability. Challenge the assumption that a combined preview helps decisions by changing either finish, exhausting that variant and comparing the displayed drawing, price and stock with the cards. A decorative scene that cannot compare combinations or misrepresents stock fails.
2. **Ίχνος**. A two-ink print workshop broadside. Cobalt, vermilion, irregular hand-cut marks, a tightly organized date and seat matrix. An organizer can check a second group's size against the same workshop, with separate group pricing and actual concurrent capacity. Try sizes 2 and 2, then 3 and 2, then reserve and cancel. Fail if it counts a combined discount, proposes an impossible session or cannot distinguish capacity changes.
3. **Περίγειο**. A midnight observatory. A large luminous field, spare labels and calm marginal controls. A visitor can inspect two still prints of the current composition at opposite depths without losing their current setting. Fail if the plates look alike, run motion, remain on a prior work, interrupt the main composition or change the chosen depth.

## Integration obligations

Read each note and actual file. Trace the contracts, compare alternatives against what shipped, and document acceptance, modifications or rejection including every material reviewer objection. Favor an actionable problem and a small correction over preference. Verify cent arithmetic, invalid storage and unavailable storage behavior, no prerequired actions, visible Greek statuses, unique IDs except repeated booking rows, named CSS hooks, range editing, still states, and 320 px layouts. Record what actually changed for each extra, beneficiary and a practical falsifier after integration. Distinguish manual reasoning from central runner evidence. Do not claim tests until the runner returns them.
