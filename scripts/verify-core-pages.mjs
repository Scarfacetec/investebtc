import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const base='https://investebtc.com.br';
const plain=element=>element.textContent.replace(/\s+/g,' ').trim();
const decodeEmail=hex=>{const bytes=hex.match(/../g).map(value=>parseInt(value,16));return bytes.slice(1).map(value=>String.fromCharCode(value^bytes[0])).join('');};
for(const slug of ['sobre-criptomoedas','privacidade','termos','sobre','guia-bitcoin']){
  const url=`${base}/pagina/${slug}`;
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,slug);
  const window=new JSDOM(await response.text()).window;
  const doc=window.document;
  // Cloudflare's public email obfuscation is decoded by its browser script.
  // Resolve the same public values here without executing page scripts or analytics.
  for(const element of doc.querySelectorAll('[data-cfemail]'))element.textContent=decodeEmail(element.getAttribute('data-cfemail'));
  for(const anchor of doc.querySelectorAll('a[href*="/cdn-cgi/l/email-protection#"]'))anchor.setAttribute('href',`mailto:${decodeEmail(anchor.getAttribute('href').split('#')[1])}`);
  const article=doc.querySelector('.article-body');
  assert(article,slug);
  const source=await readFile(`content/pages/${slug}.html`,'utf8');
  const sourceWindow=new JSDOM(source).window;
  assert.equal(plain(article),plain(sourceWindow.document.body),`Published body differs for ${slug}`);
  assert.equal(doc.querySelector('link[rel="canonical"]').href,url);
  assert.equal(doc.querySelectorAll('h1').length,1);
  {
    assert(doc.querySelector('meta[name="description"]').content.length>70);
    assert.equal(doc.querySelector('meta[property="og:url"]').content,url);
    assert.match(doc.querySelector('meta[name="robots"]').content,/index,follow/);
    const schemas=[...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(s=>{const parsed=JSON.parse(s.textContent);return parsed['@graph']??[parsed];});
    assert(schemas.some(s=>s['@type']===(slug==='sobre'?'AboutPage':'WebPage')&&s.url===url));
    assert(schemas.some(s=>s['@type']==='BreadcrumbList'));
    if(!['sobre-criptomoedas','guia-bitcoin'].includes(slug)){
      assert(article.querySelector('a[href^="https://wa.me/5511958524242"]'));
      assert(plain(article).includes('57.598.154/0001-44'));
    }
  }
  console.log(`PASS ${slug}: HTTP 200, original URL, complete content and initial HTML SEO verified`);
  sourceWindow.close();window.close();
}
const sitemap=await fetch(`${base}/sitemap.xml`,{signal:AbortSignal.timeout(30000)});
assert.equal(sitemap.status,200);
const xml=await sitemap.text();
for(const slug of ['sobre-criptomoedas','privacidade','termos'])assert(xml.includes(`<loc>${base}/pagina/${slug}</loc>`));
const weekly=await fetch(`${base}/analises/cripto-semanal`,{signal:AbortSignal.timeout(30000)});
assert.equal(weekly.status,200,'Guide weekly analysis link');
await weekly.arrayBuffer();
console.log('PASS sitemap entries and weekly-analysis internal link.');
