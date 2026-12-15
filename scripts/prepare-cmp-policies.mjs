import {readFile,writeFile} from 'node:fs/promises';
const raw=await readFile(process.argv[2] || 'pages-before-google-cmp.json','utf8');
const backup=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1))[0].results;
const quote=value=>`'${String(value).replaceAll("'","''")}'`;
const stamp=new Date().toISOString();
const statements=[];
for(const slug of ['cookies','privacidade']){
 const old=backup.find(p=>p.slug===slug);if(!old)throw new Error(`Missing page ${slug}`);
 const content=await readFile(`content/pages/${slug}.html`,'utf8');
 statements.push(`UPDATE pages SET content=${quote(content)},updated_at=${quote(stamp)} WHERE id=${quote(old.id)} AND portal='investebtc' AND slug=${quote(slug)} AND placement='footer' AND updated_at=${quote(old.updated_at)} AND content=${quote(old.content)};`);
}
await writeFile('cmp-policies-2026-11-16.sql',statements.join('\n\n'));
console.log('Prepared two guarded policy updates.');
