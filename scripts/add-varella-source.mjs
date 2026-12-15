import {readFile,writeFile} from 'node:fs/promises';
const html=await readFile('content/pages/sobre-criptomoedas.html','utf8');
const anchor=html.split('\n').find(line=>line.startsWith('<li><a href="https://www.gov.br/investidor/'));
const entry=html.split('\n').find(line=>line.includes('href="https://varellabitcoin.com.br/"'));
if(!anchor||!entry)throw new Error('Source reference not found.');
const quote=value=>`'${value.replaceAll("'","''")}'`;
const sql=`UPDATE pages SET content=replace(content,${quote(anchor)},${quote(`${anchor}\n${entry}`)}),updated_at=${quote(new Date().toISOString())} WHERE portal='investebtc' AND slug='sobre-criptomoedas' AND instr(content,${quote(anchor)})>0 AND instr(content,'https://varellabitcoin.com.br/')=0;`;
await writeFile('add-varella-source.sql',sql);
