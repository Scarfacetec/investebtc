import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
const mock=vi.hoisted(()=>({update:vi.fn(),create:vi.fn(),invalidate:vi.fn(),toast:vi.fn()}));
vi.mock("@tanstack/react-router",()=>({createFileRoute:()=> (options:unknown)=>options}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>({data:[{id:"author-1",display_name:"Autora",email:"autora@example.com",job_title:"Redatora",instagram_url:"https://instagram.com/autora",avatar_url:"/photo.webp",role:"editor"}],isPending:false,isError:false}),useQueryClient:()=>({invalidateQueries:mock.invalidate})}));
vi.mock("../lib/admin.functions",()=>({getAdminUsers:vi.fn(),updateAdminUser:mock.update,createAdminUser:mock.create}));
vi.mock("sonner",()=>({toast:{success:mock.toast,error:mock.toast}}));
vi.mock("../components/admin/ImageField",()=>({ImageField:({value}:{value:string})=><img alt="Prévia da foto" src={value||"/empty.webp"}/>}));
import { UsersAdmin } from "../routes/_authenticated/admin.usuarios";
afterEach(cleanup);
beforeEach(()=>{vi.clearAllMocks();mock.update.mockResolvedValue({id:"author-1"});});
describe("Author edit form",()=>{
  it("loads existing details and updates the selected ID with a blank password",async()=>{
    render(<UsersAdmin/>);
    fireEvent.click(screen.getByRole("button",{name:"Editar autor Autora"}));
    expect(screen.getByLabelText("E-mail de acesso")).toHaveValue("autora@example.com");
    expect(screen.getByLabelText("Instagram")).toHaveValue("https://instagram.com/autora");
    expect(screen.getByLabelText("Nova senha (opcional)")).toHaveValue("");
    expect(screen.getByAltText("Prévia da foto")).toHaveAttribute("src","/photo.webp");
    fireEvent.change(screen.getByLabelText("Nome para a assinatura"),{target:{value:"Novo nome"}});
    fireEvent.submit(screen.getByRole("form",{name:"Editar autor"}));
    await waitFor(()=>expect(mock.update).toHaveBeenCalledWith({data:expect.objectContaining({id:"author-1",displayName:"Novo nome",password:"",avatarUrl:"/photo.webp"})}));
    expect(mock.create).not.toHaveBeenCalled();
    await waitFor(()=>expect(mock.invalidate).toHaveBeenCalledWith({queryKey:["signature-authors"]}));
  });
  it("cancels editing without saving or leaking author details to the creation form",()=>{
    render(<UsersAdmin/>);
    fireEvent.click(screen.getByRole("button",{name:"Editar autor Autora"}));
    fireEvent.click(screen.getByRole("button",{name:"Cancelar"}));
    expect(screen.getByRole("form",{name:"Novo editor"})).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail de acesso")).toHaveValue("");
    expect(mock.update).not.toHaveBeenCalled();
  });
});
