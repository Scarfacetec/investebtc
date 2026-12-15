import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const base='https://investebtc.com.br';const checks=[];
const get=async path=>{const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(30000)});return response;};
const pass=(check,details={})=>{checks.push({check,...details});console.log(`PASS ${check}`);};
const ads=await get('/ads.txt');assert.equal(ads.status,200);assert.equal((await ads.text()).trim(),'google.com, pub-7192404808117122, DIRECT, f08c47fec0942fa0');pass('ads.txt accessible with publisher ID');
const robots=await get('/robots.txt');assert.equal(robots.status,200);const rules=await robots.text();assert.match(rules,/Allow: \/api\/media/);assert.match(rules,/Disallow: \/admin/);assert.match(rules,/Sitemap: https:\/\/investebtc.com.br\/sitemap-index.xml/);pass('robots protects admin and permits article images');
const root=await get('/');assert.equal(root.status,200);const rootWin=new JSDOM(await root.text()).window;const rootDoc=rootWin.document;
assert.equal(rootDoc.querySelector('meta[name="google-adsense-account"]').content,'ca-pub-7192404808117122');
assert.equal(rootDoc.querySelector('link[rel="canonical"]').href,`${base}/`);
assert.equal(rootDoc.querySelector('script[src*="adsbygoogle"],script[src*="googletagmanager"]'),null);
for(const slug of ['sobre','privacidade','cookies','termos','expediente','publicidade'])assert(rootDoc.querySelector(`footer a[href="/pagina/${slug}"]`));
const articles=[...new Set([...rootDoc.querySelectorAll('a[href^="/noticias/"]')].map(a=>a.getAttribute('href')))].slice(0,3);assert(articles.length===3);rootWin.close();pass('initial HTML has publisher verification, canonical, editorial links and no eager tracking');
for(const path of ['/sitemap.xml','/sitemap-news.xml','/sitemap-index.xml']){
 const response=await get(path);assert.equal(response.status,200,path);assert.match(response.headers.get('content-type'),/xml/);
 const xml=new JSDOM(await response.text(),{contentType:'text/xml'}).window;
 assert.equal(xml.document.querySelector('parsererror'),null);xml.close();pass(`valid public XML ${path}`);
}
for(const path of articles){
 const response=await get(path);assert.equal(response.status,200,path);const win=new JSDOM(await response.text()).window;const d=win.document;
 assert.equal(d.querySelector('link[rel="canonical"]').href,`${base}${path}`);
 assert(d.querySelector('.article-body').textContent.trim().length>300);
 for(const name of ['og:title','og:description','og:image','og:url'])assert(d.querySelector(`meta[property="${name}"]`)?.content,name);
 const graphs=[...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(el=>{const parsed=JSON.parse(el.textContent);return parsed['@graph']||[parsed];});assert(graphs.some(g=>g['@type']==='NewsArticle'));
 const image=d.querySelector('meta[property="og:image"]').content;assert.match(image,/^https:\/\//);
 const media=await fetch(image,{method:'HEAD',signal:AbortSignal.timeout(30000)});assert.equal(media.status,200,image);assert.match(media.headers.get('content-type'),/^image\//);win.close();pass('article metadata and public sharing image',{path});
}
for(const path of ['/admin','/auth']){
 const admin=await get(path);const adminWin=new JSDOM(await admin.text()).window;
 assert([...adminWin.document.querySelectorAll('meta[name="robots"]')].some(el=>/noindex/.test(el.content))||/noindex/.test(admin.headers.get('x-robots-tag')||''));
 assert.equal(admin.headers.get('cache-control'),'private, no-store');
 assert.equal(adminWin.document.querySelector('script[src*="adsbygoogle"],script[src*="googletagmanager"]'),null);adminWin.close();pass(`${path} excluded from indexing and eager Google scripts`);
}
await writeFile('adsense-public-verification-2026-11-30.json',JSON.stringify({checkedAt:new Date().toISOString(),checks,limitations:['Account approval and real European consent dialog depend on Google and require separate verification.','Public HTML checks do not certify editorial accuracy or legal compliance.']},null,2));
