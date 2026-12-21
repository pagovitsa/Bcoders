# Two synthetic briefs for the private Bcoders trial

Write two independent Greek interfaces, one page per product, not a landing page. Files harbor.tsx and mint.tsx in the assigned directory, plus one notes.md (max 200 words, decisions, reason, one risk per project). Max 14,000 UTF-8 bytes per TSX, including CSS. Strict TypeScript client component, begin with "use client", default-export function Studio, named imports only from react. Next.js 16.5.3 app router, React 19.3.1. No links to outside, no packages, no server, no image files/font downloads, no code generation or dynamic evaluation. Inline original SVG artwork and self-contained CSS encouraged. Body has margin zero. All work is local and synthetic. No secrets, communication, payments or changes to Bcoders. Use proper accessible HTML, responsive at 390×844 and 1440×900. No use of network, cookies, dialogs or navigation. Default state on fresh load. Priorities are usability and hierarchy (40), visual quality and responsive detail (30), useful original presentation (30). No conventional text explanation of the experiment in the app.

## harbor.tsx — Ανεμολόγιο

Day sail planning for a small Rhodes sailing club, for tomorrow. Three departures 08:15 Κάλλιθέα (3 places), 11:40 Λίνδος (2), 17:20 Σύμη (5). Use the correct spelling Καλλιθέα. Show all routes and availability. Choose one sailing, set a crew size (initial 1), make a single local hold then undo it. Initial sailing 08:15. Must never overbook. No reload persistence. Original maritime identity and a visual cue that clarifies the choice. Required data-testid contracts below.

- Three always visible buttons route0 route1 route2. Always visible seats0 seats1 seats2 showing the current available counts as digits only. Real buttons plus and minus. count digits only. Maintain crew size when switching. Allow 1 through 5 including sizes larger than the chosen sailing, disable applicable buttons at limits.
- A button hold, disabled when not enough seats. On click, deduct the right count once, disable hold, the crew and route controls, and show undo. On undo restore counts, keep the same sailing and crew, enable editing.
- Additional benefit common to all. When 3 or more people cannot fit on 11:40, display a visible, useful alternative in a single element with test id alternative containing 17:20 and Σύμη. This must not change the selection automatically.

## mint.tsx — Ρίζωμα

A playful indoor plant care desk. Three plants Φτέρη, Πόθος, Μονστέρα due today, today, tomorrow respectively. Show a way to narrow the list to pending tasks due today and return to all plants. Mark a plant watered and allow undo of that action. Include a helpful, original botanical visual for the task. No persistence on reload.

- Buttons today and all. Start in all and display all three. Visible plant0 plant1 plant2 containers under all, each including its name, with button water0 water1 water2 respectively for uncompleted items. Badge or counter pending is the digit count only of pending tasks due today (initial 2), independent of filter.
- Hide completed items from today. Keep them visibly completed in all with their water action hidden or disabled. undo reverses the most recent watering even in the current filter and stays available until no history is left. Restore the correct original due date. When today is empty show an explicit completion message with test id empty.
- Additional benefit common to all. A visible element with test id next updates to the name of the first remaining due-today plant in original order, independent of filter, or includes the word αύριο when today is complete.

Both products must be usable by keyboard. All required buttons are native button elements. Use data-testid, never depend on tests being present. Use natural Greek copy. No full stop or label needed in the digit-only elements.
