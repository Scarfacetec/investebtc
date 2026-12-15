import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(()=>({user:vi.fn(),prepare:vi.fn(),batch:vi.fn(),first:vi.fn(),all:vi.fn(),run:vi.fn()}));
vi.mock("@tanstack/react-start",()=>({createServerFn:()=>({inputValidator(){return this},handler(fn:unknown){return fn}})}));
vi.mock("../lib/auth.server",()=>({sessionUser:mock.user,hashPassword:vi.fn()}));
vi.mock("../lib/cloudflare.server",()=>({bindings:()=>({DB:{prepare:mock.prepare,batch:mock.batch}}),now:()=>"2026-11-14T16:00:00Z"}));
import { getAdminPosts, getAdminPostDetail, deleteAdminPost, saveAdminPost, getAdminContentMeta, getAdminUsers, getAdminTaxonomy, createAdminTaxonomy, deleteAdminTaxonomy } from "../lib/admin.functions";
const call = (fn:unknown,data?:unknown)=>(fn as (input:{data:unknown})=>Promise<unknown>)({data});
describe("ABC editor server permissions",()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    mock.user.mockResolvedValue({id:"abc-editor",email:"dixavier975@gmail.com",role:"editor",portal_access:"abc24horas"});
    const stmt={bind:vi.fn().mockReturnThis(),first:mock.first,all:mock.all,run:mock.run};
    mock.prepare.mockReturnValue(stmt); mock.all.mockResolvedValue({results:[{id:"abc-post"}]});
    mock.first.mockResolvedValue(null);
  });
  it("returns the scoped news list instead of undefined",async()=>{
    expect(await call(getAdminPosts)).toEqual([{id:"abc-post"}]);
    expect(mock.prepare.mock.calls[0][0]).toContain("WHERE p.portal=?");
  });
  it("limits metadata and detail to the editor portal",async()=>{
    await call(getAdminContentMeta);
    expect(mock.prepare.mock.calls[0][0]).toContain("WHERE portal=?");
    await call(getAdminPostDetail,{id:"other-post"});
    expect(mock.prepare.mock.calls.at(-1)![0]).toContain("AND portal=?");
  });
  it("rejects deletion and editing of a post outside the scope before writing",async()=>{
    await expect(call(deleteAdminPost,{id:"other-post"})).rejects.toThrow("acesso não autorizado");
    await expect(call(saveAdminPost,{id:"other-post"})).rejects.toThrow("acesso não autorizado");
    expect(mock.batch).not.toHaveBeenCalled();
  });
  it("keeps user management restricted to administrators",async()=>{
    await expect(call(getAdminUsers)).rejects.toThrow("Acesso não autorizado");
  });
  it("rejects a market belonging to the other portal",async()=>{
    mock.first.mockResolvedValueOnce({id:"abc-category"}).mockResolvedValueOnce(null);
    await expect(call(saveAdminPost,{categoryId:"abc-category",cityId:"btc-market",socialPlatforms:[]})).rejects.toThrow("Selecione uma cidade");
    expect(mock.batch).not.toHaveBeenCalled();
  });
  it("requires a selected portal even for administrator taxonomy reads and deletion",async()=>{
    mock.user.mockResolvedValue({id:"admin",role:"admin"});
    await call(getAdminTaxonomy,{portal:"investebtc"});
    expect(mock.prepare.mock.calls.every(([sql])=>sql.includes("WHERE portal=?"))).toBe(true);
    await call(deleteAdminTaxonomy,{table:"cities",id:"abc-city",portal:"investebtc"});
    expect(mock.prepare.mock.calls.at(-1)![0]).toContain("WHERE id=? AND portal=?");
  });
  it("assigns new classifications to the selected portal",async()=>{
    mock.user.mockResolvedValue({id:"admin",role:"admin"});
    await call(createAdminTaxonomy,{table:"categories",name:"Empregos",sortOrder:1,portal:"abc24horas"});
    expect(mock.prepare.mock.calls[0][0]).toContain("created_at,portal");
    expect(mock.prepare.mock.results[0].value.bind).toHaveBeenCalledWith(expect.any(String),"Empregos","abc24-empregos",1,expect.any(String),"abc24horas");
  });
  it("rejects cross-portal category assignments by an administrator",async()=>{
    mock.user.mockResolvedValue({id:"admin",role:"admin"});
    await expect(call(saveAdminPost,{portal:"investebtc",categoryId:"abc-category"})).rejects.toThrow("categoria deve pertencer");
    expect(mock.batch).not.toHaveBeenCalled();
  });
});
