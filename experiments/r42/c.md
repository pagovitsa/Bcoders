Design a boutique architecture portfolio for Lintel Studio. Use the shared CSS and one Next.js component under 1800 JSX characters. Render only the selected page from the page prop. Backticks below name exact data-testid values.

On #home show the studio name, an h1 `headline` and a `project` link to #item. On #item describe a courtyard house on Syros. Include a visibly labelled text input `edit` and a `preview` link to #finish. On #finish show the same h1 `headline`, a short project caption and a `back` link to #home.

Use const [value,save]=useStore(). Show the raw stored string in the input, initially empty. Save every edit locally. Both headlines display that string exactly or Courtyard House when empty. Keep edits across reloads and tabs.
