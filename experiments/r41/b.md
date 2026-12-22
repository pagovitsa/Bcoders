Build an observatory slot planner as one default-exported Next.js client component in at most 1700 JSX characters. Import only React. Include a heading, visible labels with minutes, and a short explanation of the result.

Use these exact data-testid values. Three number inputs are `window` (available minutes, initially 95), `slot` (minutes per observation, 20), and `gap` (telescope adjustment, 5). Button `plan` calculates the maximum complete observations and unused minutes. Allow a gap only between observations. If none fit, all minutes remain unused.

Show exactly `N slots | M min left` in visible `result`, using digits and always “slots”. Show `Invalid` for blanks, fractions, nonpositive window or slot, or negative gap. Start with `Ready`. Button `reset` restores all defaults and `Ready`.
