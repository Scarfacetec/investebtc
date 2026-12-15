import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/cidade/$slug")({
  loader: ({ params }) => { throw redirect({ to: "/mercado/$slug", params: { slug: params.slug }, statusCode: 301 }); },
  component: () => null,
});
