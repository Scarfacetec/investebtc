import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, expect, it} from "vitest";
import {InstagramCaptionPreview} from "../components/admin/InstagramCaptionPreview";
import {instagramCaption} from "../lib/instagram-caption";

afterEach(cleanup);
it("shows the exact generated caption and updates it when the article's topic changes", () => {
  const post = {title: "Banco do Brasil altera cartões de crédito", excerpt: "Clientes relatam mudanças.", content: "", slug: "banco-cartoes", category_name: "Economia", tag: null};
  const {rerender} = render(<InstagramCaptionPreview post={post} />);
  const preview = screen.getByLabelText("Legenda automática do Instagram");
  expect(preview).toHaveValue(instagramCaption(post));
  expect(preview).toHaveAttribute("readonly");
  const updated = {...post, title: "Ethereum e Bitcoin sobem", category_name: "Criptomoedas"};
  rerender(<InstagramCaptionPreview post={updated} />);
  expect(preview).toHaveValue(instagramCaption(updated));
  expect(screen.getByText(`${instagramCaption(updated).length}/2200 caracteres`)).toBeInTheDocument();
});
