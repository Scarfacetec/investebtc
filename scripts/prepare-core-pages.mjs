import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const backup=JSON.parse((await readFile('pages-before-2026-11-16.json','utf8')).replace(/^\uFEFF/,''))[0].results;
const titles={"sobre-criptomoedas":"Guia prático de criptomoedas",privacidade:"Política de Privacidade",termos:"Termos de Uso"};
const quote=value=>`'${String(value).replaceAll("'","''")}'`;
const updated=new Date().toISOString();
const statements=[];
for(const [slug,title] of Object.entries(titles)){
  const previous=backup.find(row=>row.slug===slug);
  if(!previous)throw new Error(`Missing existing page: ${slug}`);
  const html=await readFile(`content/pages/${slug}.html`,'utf8');
  const dom=new JSDOM(html);
  if(dom.window.document.querySelector('script,iframe,h1'))throw new Error(`Unexpected active content or duplicate H1: ${slug}`);
  console.log(`${slug}: ${dom.window.document.body.textContent.trim().split(/\s+/).length} words; placement ${previous.placement}; same ID ${previous.id}`);
  dom.window.close();
  statements.push(`UPDATE pages SET title=${quote(title)},content=${quote(html)},updated_at=${quote(updated)} WHERE id=${quote(previous.id)} AND portal='investebtc' AND slug=${quote(slug)} AND updated_at=${quote(previous.updated_at)} AND content=${quote(previous.content)};`);
}
await writeFile('core-pages-2026-11-16.sql',statements.join('\n\n'));
console.log('Prepared three guarded updates; the Sobre page is not changed.');
