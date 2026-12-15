import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react";
import {afterEach, beforeEach, expect, it, vi} from "vitest";
const mocks = vi.hoisted(() => ({test: vi.fn(), save: vi.fn()}));
vi.mock("../lib/social-connections.functions", () => ({getAdminSocialConnections: vi.fn(), testAdminSocialConnection: mocks.test, saveAdminSocialConnection: mocks.save}));
import {ConnectionForm} from "../routes/_authenticated/admin.conexoes-sociais";

const connection = {platform: "facebook" as const, accountId: "123", tokenConfigured: true, enabled: true, displayName: "Investe BTC", updatedAt: null, source: "existing" as const};
function form() {
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  render(<QueryClientProvider client={client}><ConnectionForm connection={connection} canSave /></QueryClientProvider>);
  return client;
}
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);
it("never prefills the token and tests access using the saved credential without publishing", async () => {
  mocks.test.mockResolvedValue({displayName: "Investe BTC"});
  form();
  const token = screen.getByLabelText("Token de acesso");
  expect(token).toHaveValue("");
  expect(token).toHaveAttribute("type", "password");
  fireEvent.click(screen.getByRole("button", {name: "Testar acesso"}));
  await waitFor(() => expect(mocks.test).toHaveBeenCalledWith({data: {platform: "facebook", accountId: "123", token: "", enabled: true}}));
  expect(await screen.findByRole("status")).toHaveTextContent("Nenhuma postagem foi criada");
  expect(mocks.save).not.toHaveBeenCalled();
});
it("clears a newly entered token after saving and caches only metadata", async () => {
  const result = {connections: [{...connection, source: "saved", updatedAt: "2026-12-03T12:00:00Z"}], canSave: true};
  mocks.save.mockResolvedValue(result);
  const client = form(), token = screen.getByLabelText("Token de acesso");
  fireEvent.change(token, {target: {value: "new-private-token"}});
  fireEvent.click(screen.getByRole("button", {name: "Salvar conexão"}));
  await waitFor(() => expect(token).toHaveValue(""));
  expect(mocks.save).toHaveBeenCalledWith({data: {platform: "facebook", accountId: "123", token: "new-private-token", enabled: true}});
  expect(JSON.stringify(client.getQueryData(["admin-social-connections"]))).not.toContain("new-private-token");
});
