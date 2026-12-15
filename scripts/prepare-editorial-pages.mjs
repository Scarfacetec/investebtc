import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const raw=await readFile('adsense-audit-backup-2026-11-30.json','utf8');
const pages=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1))[0].results;
const quote=value=>`'${String(value).replaceAll("'","''")}'`;
const stamp=new Date().toISOString();
const sql=[];
for(const slug of ['sobre','guia-bitcoin','calendario-economico']){
 const old=pages.find(p=>p.slug===slug);if(!old)throw new Error(`Missing existing page ${slug}`);
 const content=await readFile(`content/pages/${slug}.html`,'utf8');
 const dom=new JSDOM(content);if(dom.window.document.querySelector('script,iframe,h1')||/conteúdo em breve/i.test(content))throw new Error(`Invalid page ${slug}`);dom.window.close();
 sql.push(`UPDATE pages SET content=${quote(content)},updated_at=${quote(stamp)} WHERE id=${quote(old.id)} AND portal='investebtc' AND slug=${quote(slug)} AND content=${quote(old.content)} AND updated_at=${quote(old.updated_at)};`);
}
await writeFile('editorial-pages-2026-11-30.sql',sql.join('\n\n'));
console.log('Prepared three guarded updates; existing IDs and placements preserved.');
