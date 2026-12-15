import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const base='https://investebtc.com.br';
const get=async path=>{const r=await fetch(`${base}${path}`,{signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,path);return new JSDOM(await r.text()).window;};
const plain=e=>e.textContent.replace(/\s+/g,' ').trim();
for(const slug of ['cookies','expediente','publicidade','privacidade','termos']){
 const win=await get(`/pagina/${slug}`);const d=win.document;const original=new JSDOM(await readFile(`content/pages/${slug}.html`,'utf8')).window;
 assert.equal(plain(d.querySelector('.article-body')),plain(original.document.body),slug);
 assert.equal(d.querySelector('link[rel="canonical"]').href,`${base}/pagina/${slug}`);
 assert.match(d.querySelector('meta[name="robots"]').content,/index,follow/);
 assert(d.querySelector('.article-body a[href^="https://wa.me/5511958524242"]'));
 assert.equal(d.querySelector('script[src*="googletagmanager"],script[src*="adsbygoogle"]'),null);
 assert(d.querySelector('footer a[href="/pagina/cookies"]'));assert(d.querySelector('footer a[href="/pagina/expediente"]'));
 console.log(`PASS ${slug}: complete editable content, contact, canonical, indexability, footer discovery and no eager Google tags.`);
 win.close();original.close();
}
const contact=await get('/contato?assunto=publicidade');
const form=contact.document.querySelector('form[aria-label="Contato pelo WhatsApp"]');
assert.equal(form.action,'https://wa.me/5511958524242');assert.equal(form.method,'get');assert.equal(form.target,'_blank');
assert.match(form.querySelector('input[name="text"]').value,/Publicidade/);contact.close();
const about=await get('/pagina/sobre');const oldAbout=new JSDOM(await readFile('content/pages/sobre.html','utf8')).window;
assert.equal(plain(about.document.querySelector('.article-body')),plain(oldAbout.document.body));about.close();oldAbout.close();
const sitemap=await fetch(`${base}/sitemap.xml`,{signal:AbortSignal.timeout(30000)});assert.equal(sitemap.status,200);const xml=await sitemap.text();
for(const slug of ['cookies','expediente','publicidade'])assert(xml.includes(`<loc>${base}/pagina/${slug}</loc>`));
console.log('PASS WhatsApp contact, complete Sobre and all institutional sitemap entries.');
