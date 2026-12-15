import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { hasSocialPublicationError, SocialPublicationErrors } from "../components/admin/SocialPublicationErrors";

afterEach(cleanup);
const empty = {facebook_status: null, facebook_error: null, instagram_status: null, instagram_error: null};
describe("News list social delivery errors", () => {
  it("shows both failed networks and their own error details", () => {
    render(<SocialPublicationErrors post={{facebook_status: "failed", facebook_error: "Confirme sua identidade", instagram_status: "failed", instagram_error: "Mídia indisponível"}} />);
    const facebook = screen.getByText("Facebook: erro no envio");
    const instagram = screen.getByText("Instagram: erro no envio");
    fireEvent.click(facebook);
    fireEvent.click(instagram);
    expect(screen.getByText("Confirme sua identidade")).toBeInTheDocument();
    expect(screen.getByText("Mídia indisponível")).toBeInTheDocument();
  });
  it("includes missing configuration and supplies a useful fallback", () => {
    const post = {...empty, instagram_status: "configuration_required"};
    expect(hasSocialPublicationError(post)).toBe(true);
    render(<SocialPublicationErrors post={post} />);
    expect(screen.getByText("Instagram: configuração pendente")).toBeInTheDocument();
    expect(screen.getByText(/Abra a notícia/)).toBeInTheDocument();
  });
  it("does not flag unsent, queued or successfully published posts with collaboration warnings", () => {
    for (const status of [null, "queued", "published"]) {
      const post = {...empty, facebook_status: status, instagram_status: status, instagram_error: "Publicado sem um dos colaboradores"};
      expect(hasSocialPublicationError(post)).toBe(false);
      const {container, unmount} = render(<SocialPublicationErrors post={post} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });
});
