import { beforeEach, describe, expect, it, vi } from "vitest";

const mock=vi.hoisted(()=>({user:vi.fn(),prepare:vi.fn(),first:vi.fn(),bind:vi.fn(),run:vi.fn(),hash:vi.fn()}));
vi.mock("@tanstack/react-start",()=>({createServerFn:()=>({
  handler:(fn:unknown)=>fn,
  inputValidator:(validate:(data:unknown)=>unknown)=>({handler:(fn:(args:{data:unknown})=>unknown)=>async(args:{data:unknown})=>fn({data:validate(args.data)})}),
})}));
vi.mock("../lib/auth.server",()=>({sessionUser:mock.user,hashPassword:mock.hash}));
vi.mock("../lib/cloudflare.server",()=>({bindings:()=>({DB:{prepare:mock.prepare}}),now:()=>"2026-11-16T12:00:00Z"}));
import { updateAdminUser } from "../lib/admin.functions";
const profile={id:"author-1",email:" Autor@Example.com ",displayName:"Nome atualizado",jobTitle:"Analista",instagramUrl:"https://instagram.com/autor",avatarUrl:"/api/media?key=authors%2Fphoto.webp",password:""};
const call=(data:unknown)=>(updateAdminUser as unknown as (args:{data:unknown})=>Promise<unknown>)({data});
describe("Editing authors",()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    mock.user.mockResolvedValue({id:"admin",role:"admin"});
    mock.first.mockResolvedValue({id:"author-1"});
    mock.run.mockResolvedValue({success:true});
    mock.hash.mockResolvedValue("salt:hashed-password");
    mock.bind.mockReturnThis();
    mock.prepare.mockReturnValue({bind:mock.bind,first:mock.first,run:mock.run});
  });
  it.each([null,{id:"editor",role:"editor",portal_access:"abc24horas"}])("requires an administrator before reading or writing profiles",async user=>{
    mock.user.mockResolvedValue(user);
    await expect(call(profile)).rejects.toThrow("Acesso não autorizado");
    expect(mock.prepare).not.toHaveBeenCalled();
  });
  it("updates the same author without rewriting passwords, roles, portal permissions or articles",async()=>{
    expect(await call({...profile,role:"admin",portal_access:"abc24horas"})).toEqual({id:"author-1"});
    expect(mock.prepare.mock.calls[1][0]).toBe("UPDATE users SET email=?,display_name=?,job_title=?,instagram_url=?,avatar_url=? WHERE id=?");
    expect(mock.bind).toHaveBeenLastCalledWith("autor@example.com",profile.displayName,profile.jobTitle,profile.instagramUrl,profile.avatarUrl,profile.id);
    expect(mock.hash).not.toHaveBeenCalled();
    expect(mock.run).toHaveBeenCalledTimes(1);
  });
  it("hashes an optional replacement password before storing it",async()=>{
    await call({...profile,password:"a-new-password"});
    expect(mock.hash).toHaveBeenCalledWith("a-new-password");
    expect(mock.bind).toHaveBeenLastCalledWith("autor@example.com",profile.displayName,profile.jobTitle,profile.instagramUrl,profile.avatarUrl,"salt:hashed-password",profile.id);
  });
  it("allows clearing optional signature fields",async()=>{
    await call({...profile,jobTitle:"",instagramUrl:"",avatarUrl:null});
    expect(mock.bind).toHaveBeenLastCalledWith("autor@example.com",profile.displayName,null,null,null,profile.id);
  });
  it("does not silently create a missing author",async()=>{
    mock.first.mockResolvedValue(null);
    await expect(call(profile)).rejects.toThrow("Autor não encontrado");
    expect(mock.run).not.toHaveBeenCalled();
  });
  it("reports duplicate email addresses",async()=>{
    mock.run.mockRejectedValue(new Error("D1_ERROR: UNIQUE constraint failed: users.email: SQLITE_CONSTRAINT"));
    await expect(call(profile)).rejects.toThrow("Já existe um usuário com este e-mail");
  });
  it.each([{email:"invalid"},{password:"short"},{instagramUrl:"javascript:alert(1)"},{avatarUrl:"data:image/png;base64,invalid"}])("rejects invalid profile data before database access",async invalid=>{
    await expect(call({...profile,...invalid})).rejects.toThrow();
    expect(mock.prepare).not.toHaveBeenCalled();
  });
});
