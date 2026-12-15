import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";
import {MetaTokenGuide} from "../components/admin/MetaTokenGuide";

afterEach(() => {cleanup(); vi.unstubAllGlobals();});
it("provides official read-only instructions for the portal's Facebook Login flow without requesting credentials", () => {
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  const {container} = render(<MetaTokenGuide />);
  expect(screen.getByRole("heading", {name: /Passo a passo do zero/})).toBeInTheDocument();
  expect(screen.getByRole("heading", {name: /Crie o aplicativo: os cliques/})).toBeInTheDocument();
  expect(screen.getByRole("heading", {name: /cadastro gratuito como desenvolvedor/})).toBeInTheDocument();
  expect(screen.getAllByText("me/accounts?fields=id,name,access_token,tasks", {selector: "code"})[0]).toBeInTheDocument();
  expect(screen.getByText("ID_DA_PAGINA?fields=instagram_business_account")).toBeInTheDocument();
  expect(screen.getByText("instagram_content_publish")).toBeInTheDocument();
  expect(container.textContent).toContain("Este painel armazena os tokens, mas não executa automaticamente a troca");
  expect(container.querySelectorAll("input")).toHaveLength(0);
  const download = screen.getByRole("link", {name: "Baixar passo a passo em PDF"});
  expect(download).toHaveAttribute("href", "/downloads/guia-tokens-facebook-instagram.pdf");
  expect(download).toHaveAttribute("download", "guia-tokens-facebook-instagram.pdf");
  for (const link of screen.getAllByRole("link")) {
    if (link === download) continue;
    const url = new URL(link.getAttribute("href")!);
    expect(url.protocol).toBe("https:");
    expect(["developers.facebook.com", "www.facebook.com", "business.facebook.com", "business-auth.facebook.com", "www.instagram.com", "help.instagram.com"]).toContain(url.hostname);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(url.href).not.toContain("%20");
  }
  expect(fetcher).not.toHaveBeenCalled();
});
