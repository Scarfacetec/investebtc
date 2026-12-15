import {afterEach,describe,expect,it,vi} from 'vitest';
import {MetaApiError,publishDueSocialPosts,publishReadyInstagramContainer} from '../lib/social-publishing.server';

afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
describe('Instagram media processing before publishing',()=>{
 it('waits for the same container to finish before publishing once',async()=>{
  const read=vi.fn().mockResolvedValueOnce({status_code:'IN_PROGRESS'}).mockResolvedValueOnce({status_code:'IN_PROGRESS'}).mockResolvedValue({status_code:'FINISHED'});
  const publish=vi.fn().mockResolvedValue({id:'published-id'}),wait=vi.fn().mockResolvedValue(undefined);
  expect(await publishReadyInstagramContainer(read,publish,wait)).toBe('published-id');
  expect(read).toHaveBeenCalledTimes(3);expect(wait).toHaveBeenCalledTimes(2);expect(publish).toHaveBeenCalledOnce();
  expect(read.mock.invocationCallOrder[2]).toBeLessThan(publish.mock.invocationCallOrder[0]);
 });
 it.each(['ERROR','EXPIRED','PUBLISHED',undefined])('does not publish a container in state %s',async status_code=>{
  const publish=vi.fn();
  await expect(publishReadyInstagramContainer(async()=>({status_code,status:'Image download failed'}),publish,async()=>{})).rejects.toThrow();
  expect(publish).not.toHaveBeenCalled();
 });
 it('bounds checks instead of publishing while processing remains pending',async()=>{
  const read=vi.fn().mockResolvedValue({status_code:'IN_PROGRESS'}),publish=vi.fn();
  await expect(publishReadyInstagramContainer(read,publish,async()=>{})).rejects.toThrow('ainda está processando');
  expect(read).toHaveBeenCalledTimes(5);expect(publish).not.toHaveBeenCalled();
 });
 it('rechecks and retries the explicit 9007/2207027 not-ready error only once',async()=>{
  const read=vi.fn().mockResolvedValue({status_code:'FINISHED'}),wait=vi.fn().mockResolvedValue(undefined);
  const publish=vi.fn().mockRejectedValueOnce(new MetaApiError('not ready',9007,2207027)).mockResolvedValue({id:'published-id'});
  expect(await publishReadyInstagramContainer(read,publish,wait)).toBe('published-id');
  expect(read).toHaveBeenCalledTimes(2);expect(publish).toHaveBeenCalledTimes(2);expect(wait).toHaveBeenCalledOnce();
 });
 it.each([new MetaApiError('Token expired',190),new MetaApiError('Identity confirmation',368,4854002),new MetaApiError('Other media error',9007,99),new Error('Network timeout')])('does not retry uncertain, identity or permission failure: %s',async error=>{
  const publish=vi.fn().mockRejectedValue(error);
  await expect(publishReadyInstagramContainer(async()=>({status_code:'FINISHED'}),publish,async()=>{})).rejects.toThrow(error);
  expect(publish).toHaveBeenCalledOnce();
 });
 it('does not mistake a container ID for a confirmed published media ID',async()=>{
  await expect(publishReadyInstagramContainer(async()=>({status_code:'FINISHED'}),async()=>({}),async()=>{})).rejects.toThrow('não confirmou');
 });
 it('limits external requests and leaves remaining jobs queued',async()=>{
  vi.useFakeTimers();
  const rows=Array.from({length:8},(_,i)=>({id:`queue-${i}`,platform:'instagram',post_id:`post-${i}`,title:'Bitcoin',excerpt:null,content:'<p>Texto</p>',cover_url:'/image.jpg',instagram_image_url:null,slug:`noticia-${i}`,published_at:'2026-11-01T00:00:00Z',tag:null,category_name:'Criptomoedas'}));
  const writes:unknown[][]=[];
  const db={prepare:(sql:string)=>{let params:unknown[]=[];return {bind(...values:unknown[]){params=values;return this;},async all(){return {results:sql.includes('FROM users')||sql.includes('FROM social_connection_settings')?[]:rows};},async first(){return sql.startsWith('INSERT INTO social_publication_locks')?{token:params[1]}:{status:'queued'};},async run(){if(sql.includes('SET status=?'))writes.push(params);return {success:true,meta:{}};}};},batch:vi.fn()};
  let container=0;const checks=new Map<string,number>();
  const fetcher=vi.fn(async(url:string,init:RequestInit)=>{
   if(url.endsWith('/media'))return Response.json({id:`container-${++container}`});
   if(url.includes('fields=status_code')){const id=new URL(url).pathname;const n=(checks.get(id)||0)+1;checks.set(id,n);expect(init.headers).toEqual({authorization:'Bearer test-token'});return Response.json({status_code:n<3?'IN_PROGRESS':'FINISHED'});}
   if(url.endsWith('/media_publish'))return Response.json({id:`published-${container}`});
   throw new Error('Unexpected request');
  });
  vi.stubGlobal('fetch',fetcher);
  const work=publishDueSocialPosts({DB:db as any,INSTAGRAM_ACCOUNT_ID:'123',INSTAGRAM_ACCESS_TOKEN:'test-token'});
  await vi.runAllTimersAsync();await work;
  expect(fetcher).toHaveBeenCalledTimes(30);
  expect(writes).toHaveLength(6);expect(writes.every(values=>values[0]==='published')).toBe(true);
  expect(writes.some(values=>values[0]==='failed')).toBe(false);
 });
});
