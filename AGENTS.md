<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Fato Notícias architecture
- Public pages read data through server functions in src/lib/public.functions.ts using a publishable-key client; RLS decides visibility (scheduled posts go live when published_at <= now(), so no cron is needed).
- Admin pages live under src/routes/_authenticated/admin*; they use the browser client and the is_admin() RLS check. The first account that signs up becomes admin (DB trigger).
- Image uploads go to the private "media" bucket and are saved as 10-year signed URLs, because the workspace blocks public buckets.
- Article HTML is written only by admins (RLS) and rendered as-is; sanitize it if non-admin authors are ever added.
- Banner slot selection is centralized in the browser-safe banner-layout module so public placements share ordering and capacity rules.
