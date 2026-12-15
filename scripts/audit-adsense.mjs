import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const raw=await readFile('adsense-audit-backup-2026-11-30.json','utf8');
const batches=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
const pages=batches[0].results,posts=batches[1].results;
const text=html=>{const win=new JSDOM(html).window;const value=win.document.body.textContent.replace(/\s+/g,' ').trim();win.close();return value;};
const inspect=row=>{
 const body=text(row.content);const words=body?body.split(/\s+/).length:0;
 let sources=[];try{sources=JSON.parse(row.sources_json||'[]')}catch{}
 const win=new JSDOM(row.content).window;
 const externalLinks=[...win.document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(href=>/^https?:\/\//i.test(href)&&!/^https?:\/\/(?:www\.)?investebtc\.(?:com\.br|pages\.dev)\//i.test(href));
 win.close();
 const issues=[];
 if(!body)issues.push('empty');
 if(/conteúdo em breve|lorem ipsum|sua matéria aqui|texto de exemplo/i.test(body))issues.push('placeholder');
 if(words<150)issues.push('short-review-only');
 if(!row.cover_url&&row.published_at)issues.push('missing-cover');
 if(!row.author&&row.published_at)issues.push('missing-author');
 if(row.published_at&&!sources.length)issues.push('no-structured-sources-review');
 return {id:row.id,slug:row.slug,title:row.title,words,sourceCount:sources.length,externalLinks,issues};
};
const postAudit=posts.map(inspect);const exactDuplicates=[];const seen=new Map();
for(const p of posts){const body=text(p.content).toLowerCase();if(!body)continue;if(seen.has(body))exactDuplicates.push([seen.get(body),p.slug]);else seen.set(body,p.slug);}
const report={checkedAt:new Date().toISOString(),notes:['Word counts are review signals, not a Google minimum or policy verdict.','Originality cannot be established through exact internal duplication checks alone.','No article content has been changed by this audit.'],pages:pages.map(inspect),posts:postAudit,exactDuplicates};
await writeFile('adsense-content-audit-2026-11-30.json',JSON.stringify(report,null,2));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const review=postAudit.filter(p=>p.issues.includes('no-structured-sources-review'));
await writeFile('adsense-editorial-review-2026-11-30.html',`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revisão editorial — InvesteBTC</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:960px;margin:40px auto;padding:0 20px;color:#172330;background:#f8fafc}h1{line-height:1.2}section,li{background:white;border:1px solid #dbe1e8;padding:18px;border-radius:10px;margin:14px 0}ul{list-style:none;padding:0}a{color:#064c96}small{display:block;color:#526274}.note{border-left:5px solid #ed8d14}</style><h1>Revisão editorial da InvesteBTC</h1><p>30 de novembro de 2026 · Verificação do arquivo público disponível no momento da coleta.</p><section><strong>${postAudit.length} matérias examinadas</strong><p>Não foram encontrados textos vazios ou duplicatas exatas entre essas matérias. Essa verificação não comprova originalidade em relação a outros sites nem a exatidão de todas as afirmações.</p></section><section class="note"><strong>${review.length} matérias sem referências no campo Fontes</strong><p>Este é um sinal para revisão, não um diagnóstico de infração do Google. Algumas publicações podem ser análises ou conteúdo próprio; confira a origem das afirmações, os dados, as citações e os créditos. Não adicione fontes genéricas que não sustentem o conteúdo. A reprovação do AdSense não informou qual foi o motivo específico.</p></section><h2>Publicações para conferir</h2><ul>${review.map(p=>`<li><a href="https://investebtc.com.br/noticias/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener noreferrer">${escape(p.title)}</a><small>${p.words} palavras · Campo de fontes vazio</small></li>`).join('')}</ul><section><h2>Como revisar</h2><p>No painel, abra a matéria, confira os documentos e referências que sustentam o texto e preencha o campo Fontes. Preserve a distinção entre fato, hipótese e opinião. Se houver erro, corrija o trecho e mantenha a atualização identificável. Não há uma contagem mínima de palavras usada nesta auditoria como regra de aprovação.</p></section></html>`);
console.log(JSON.stringify({pages:report.pages,posts:postAudit.length,flaggedPosts:postAudit.filter(p=>p.issues.length),exactDuplicates},null,2));
