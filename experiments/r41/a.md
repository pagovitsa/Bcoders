Build a print workshop order planner as one default-exported Next.js client component (JSX, at most 1700 characters, React imports only). Give the operator a heading, visible labels and keyboard-accessible controls.

Use these exact data-testid values. Number inputs `pages` per copy and `copies` start empty. A native select `sides` offers single-sided (value 1, default) and double-sided (value 2). The visible `result` starts at `Ready`.

Clicking the `plan` button replaces the result with exactly `Sheets N`. Each copy starts on fresh paper. Round pages divided by sides up per copy, then multiply by copies. Both number fields require integers from 1 through 999. For any invalid order, clicking Plan must instead show exactly `Invalid` in the result. The `reset` button restores all initial values and the result.
