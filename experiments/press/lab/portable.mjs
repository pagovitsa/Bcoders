// Standalone companion for file://, using the exact same React studio as the Next build.
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const {outputFiles} = await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client';
      import Studio from './app/studio/Studio';
      createRoot(document.getElementById('root')).render(<Studio/>);`,
    loader:"tsx", resolveDir:process.cwd(),
  },
  jsx:"automatic", target:"es2020", define:{"process.env.NODE_ENV":'"production"'},
  bundle:true, write:false, minify:true, legalComments:"inline"
});
const css = await readFile("app/studio/style.css", "utf8");
const escapeTag = text => text.replace(/<\/(script|style)/gi, "<\\/$1");
await writeFile("index.html", `<!doctype html>
<html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Κύμα • Εργαστήριο αφίσας</title><style>${escapeTag(css)}</style>
<body><div id="root"></div><script>${escapeTag(outputFiles[0].text)}</script></body></html>`);
