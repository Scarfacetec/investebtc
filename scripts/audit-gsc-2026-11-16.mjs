import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const folder='//SERVIDOR-GRAVAC/Downloads/https___investebtc.com.br_-Coverage-Drilldown-2026-11-16';
const csv=await readFile(`${folder}/Tabela.csv`,'utf8');
const urls=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1).map(line=>line.split(',')[0]);
const get=async(url)=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
  const type=response.headers.get('content-type');
  const result={url,status:response.status,finalUrl:response.url,type,xRobots:response.headers.get('x-robots-tag')};
  if(type?.includes('text/html')){
    const window=new JSDOM(await response.text()).window;
    const document=window.document;
    const main=document.querySelector('main');
    const body=document.querySelector('main .article-body');
    const links=[...main?.querySelectorAll('a[href*="/noticias/"]')??[]].map(e=>new URL(e.getAttribute('href'),url).href);
    const plain=element=>element?.textContent.replace(/\s+/g,' ').trim()||'';
    Object.assign(result,{title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href,
      robots:[...document.querySelectorAll('meta[name="robots"]')].map(e=>e.content),
      description:document.querySelector('meta[name="description"]')?.content,
      h1:[...document.querySelectorAll('h1')].map(plain),
      newsLinks:new Set(links).size,bodyWords:body?plain(body).split(/\s+/).length:null,
      body:plain(body)||plain(main).slice(0,260),emptyListing:plain(main).includes('Ainda não há notícias')});
    window.close();
  }else await response.arrayBuffer();
  return result;
};
const results=[];
for(let i=0;i<urls.length;i+=3){
  results.push(...await Promise.all(urls.slice(i,i+3).map(async url=>{try{return await get(url)}catch(e){return{url,error:e.message}}})));
}
const sitemap=await fetch('https://investebtc.com.br/sitemap.xml',{signal:AbortSignal.timeout(25000)});
const sitemapBody=await sitemap.text();
const robots=await fetch('https://investebtc.com.br/robots.txt',{signal:AbortSignal.timeout(25000)}).then(r=>r.text());
for(const result of results)result.inSitemap=sitemapBody.includes(`<loc>${result.url}</loc>`);
await writeFile('gsc-audit-2026-11-16.json',JSON.stringify({checkedAt:new Date().toISOString(),sitemapStatus:sitemap.status,robots,results},null,2));
console.log(JSON.stringify({sitemapStatus:sitemap.status,robots,results},null,2));
