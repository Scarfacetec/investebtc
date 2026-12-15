export function previewBrand(abc: boolean) {
  const base=abc ? "https://abc24horas.investebtc.com.br" : "https://investebtc.com.br";
  return {base,name:abc?"ABC 24 Horas":"InvesteBTC",image:`${base}/social/${abc?"abc24horas-v1":"investebtc-neon-v1"}.jpg`};
}

export function previewImage(source: string | null | undefined, abc: boolean, updatedAt?: string | null) {
  const brand=previewBrand(abc);
  try {
    if(!source?.trim())return brand.image;
    const url=new URL(source.trim(),brand.base);
    if(!["https:","http:"].includes(url.protocol))return brand.image;
    const signed=[...url.searchParams.keys()].some(key=>/signature|token|expires|policy|x-amz-/i.test(key));
    if(url.origin===brand.base && url.pathname==="/api/media" && updatedAt && !signed)url.searchParams.set("v",updatedAt);
    return url.toString();
  } catch {return brand.image;}
}

export function socialPreviewMeta({abc,title,description,path,image,imageAlt,article=false}:{abc:boolean;title:string;description:string;path:string;image?:string;imageAlt?:string;article?:boolean}) {
  const brand=previewBrand(abc);
  const picture=image||brand.image;
  return [
    {property:"og:title",content:title},{property:"og:description",content:description},
    {property:"og:site_name",content:brand.name},{property:"og:type",content:article?"article":"website"},
    {property:"og:url",content:new URL(path,brand.base).toString()},
    {property:"og:image",content:picture},{property:"og:image:secure_url",content:picture},
    {property:"og:image:alt",content:imageAlt||title},
    ...(picture===brand.image?[{property:"og:image:width",content:"1200"},{property:"og:image:height",content:"630"},{property:"og:image:type",content:"image/jpeg"}]:[]),
    {name:"twitter:card",content:"summary_large_image"},{name:"twitter:title",content:title},
    {name:"twitter:description",content:description},{name:"twitter:image",content:picture},{name:"twitter:image:alt",content:imageAlt||title},
  ];
}
