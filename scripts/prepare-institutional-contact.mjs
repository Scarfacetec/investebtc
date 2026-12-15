import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const raw=await readFile('pages-before-cookies-2026-11-16.json','utf8');
const backup=JSON.parse(raw.slice(raw.indexOf('[')))[0].results;
const titles={cookies:'Política de Cookies',expediente:'Expediente',publicidade:'Anuncie na InvesteBTC',privacidade:'Política de Privacidade',termos:'Termos de Uso'};
const quote=value=>`'${String(value).replaceAll("'","''")}'`;
const stamp=new Date().toISOString();
const statements=[];
for(const [slug,title] of Object.entries(titles)){
 const old=backup.find(p=>p.slug===slug);if(!old)throw new Error(`Missing existing page: ${slug}`);
 const content=await readFile(`content/pages/${slug}.html`,'utf8');
 const dom=new JSDOM(content);if(dom.window.document.querySelector('script,iframe,h1'))throw new Error(`Invalid institutional content: ${slug}`);
 dom.window.close();
 statements.push(`UPDATE pages SET title=${quote(title)},content=${quote(content)},updated_at=${quote(stamp)} WHERE id=${quote(old.id)} AND portal='investebtc' AND slug=${quote(slug)} AND placement='footer' AND updated_at=${quote(old.updated_at)} AND content=${quote(old.content)};`);
}
await writeFile('institutional-contact-2026-11-16.sql',statements.join('\n\n'));
console.log('Prepared five guarded updates, preserving IDs, footer placement, and Sobre.');
