// Export the same static React guide used on screen. No account forms or data.
// Run: node scripts/export-meta-token-guide.mjs
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";

await mkdir("tmp/pdfs", {recursive: true});
const source = await readFile("src/components/admin/MetaTokenGuide.tsx", "utf8");
const compiled = ts.transpileModule(source, {compilerOptions: {jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022}}).outputText;
const modulePath = resolve("tmp/pdfs/meta-token-guide.mjs");
await writeFile(modulePath, compiled, "utf8");
const {MetaTokenGuide} = await import(pathToFileURL(modulePath).href);
await writeFile("tmp/pdfs/meta-token-guide.html", renderToStaticMarkup(createElement(MetaTokenGuide)), "utf8");
console.log("Static guide exported for PDF generation; no account data included.");
