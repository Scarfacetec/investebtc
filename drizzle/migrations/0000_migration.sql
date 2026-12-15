
create type public.app_role as enum ('admin','editor');
create type public.post_status as enum ('draft','published','scheduled');
create type public.banner_status as enum ('active','paused');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_first_admin after insert on auth.users
for each row execute function public.handle_first_admin();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public
as $$ select public.has_role(auth.uid(),'admin') $$;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.admin_exists() returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where role='admin') $$;
grant execute on function public.admin_exists() to anon, authenticated;

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0,
  active boolean not null default true,
  home_count int not null default 4,
  show_on_home boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read active categories" on public.categories for select using (active or public.is_admin());
create policy "admin write categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  region text not null default 'Alto Tietê',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.cities to anon, authenticated;
grant insert, update, delete on public.cities to authenticated;
grant all on public.cities to service_role;
alter table public.cities enable row level security;
create policy "public read cities" on public.cities for select using (active or public.is_admin());
create policy "admin write cities" on public.cities for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  cover_url text,
  cover_credit text,
  cover_caption text,
  author text not null default 'Redação Fato Notícias',
  category_id uuid references public.categories(id) on delete set null,
  city_id uuid references public.cities(id) on delete set null,
  status post_status not null default 'draft',
  published_at timestamptz,
  tag text,
  featured_position int,
  featured_until timestamptz,
  seo_title text,
  seo_description text,
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_pub_idx on public.posts(status, published_at desc);
create index posts_cat_idx on public.posts(category_id, published_at desc);
create index posts_city_idx on public.posts(city_id, published_at desc);
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant all on public.posts to service_role;
alter table public.posts enable row level security;
create policy "public read live posts" on public.posts for select
  using ((status in ('published','scheduled') and published_at is not null and published_at <= now()) or public.is_admin());
create policy "admin write posts" on public.posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger posts_updated before update on public.posts for each row execute function public.set_updated_at();

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  from_slug text not null unique,
  to_slug text not null,
  created_at timestamptz not null default now()
);
grant select on public.redirects to anon, authenticated;
grant insert, update, delete on public.redirects to authenticated;
grant all on public.redirects to service_role;
alter table public.redirects enable row level security;
create policy "public read redirects" on public.redirects for select using (true);
create policy "admin write redirects" on public.redirects for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.posts_slug_redirect() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.slug <> old.slug and old.status <> 'draft' then
    delete from public.redirects where from_slug = new.slug;
    insert into public.redirects(from_slug, to_slug) values (old.slug, new.slug)
      on conflict (from_slug) do update set to_slug = excluded.to_slug;
    update public.redirects set to_slug = new.slug where to_slug = old.slug;
  end if;
  return new;
end $$;
create trigger posts_slug_change after update of slug on public.posts for each row execute function public.posts_slug_redirect();

create table public.post_views (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index post_views_idx on public.post_views(created_at, post_id);
grant select on public.post_views to authenticated;
grant all on public.post_views to service_role;
alter table public.post_views enable row level security;
create policy "admin read views" on public.post_views for select to authenticated using (public.is_admin());

create or replace function public.register_view(_post_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.posts where id = _post_id and status in ('published','scheduled') and published_at <= now()) then
    insert into public.post_views(post_id) values (_post_id);
    update public.posts set view_count = view_count + 1 where id = _post_id;
  end if;
end $$;
grant execute on function public.register_view(uuid) to anon, authenticated;

create or replace function public.most_read(_days int, _limit int default 5)
returns table(id uuid, title text, slug text, cover_url text, views bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, p.slug, p.cover_url, count(v.id) as views
  from public.post_views v join public.posts p on p.id = v.post_id
  where v.created_at >= now() - make_interval(days => _days)
    and p.status in ('published','scheduled') and p.published_at <= now()
  group by p.id order by views desc limit _limit
$$;
grant execute on function public.most_read(int,int) to anon, authenticated;

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  advertiser text,
  image_url text not null,
  mobile_image_url text,
  link_url text,
  alt_text text not null default '',
  position text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  status banner_status not null default 'active',
  sort_order int not null default 0,
  notes text,
  is_sponsored boolean not null default true,
  new_tab boolean not null default true,
  impressions int not null default 0,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.banners to anon, authenticated;
grant insert, update, delete on public.banners to authenticated;
grant all on public.banners to service_role;
alter table public.banners enable row level security;
create policy "public read live banners" on public.banners for select
  using ((status = 'active' and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or public.is_admin());
create policy "admin write banners" on public.banners for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.register_banner_event(_banner_id uuid, _kind text) returns void language plpgsql security definer set search_path = public as $$
begin
  if _kind = 'click' then update public.banners set clicks = clicks + 1 where id = _banner_id;
  elsif _kind = 'impression' then update public.banners set impressions = impressions + 1 where id = _banner_id;
  end if;
end $$;
grant execute on function public.register_banner_event(uuid,text) to anon, authenticated;

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent boolean not null,
  unsubscribed boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, update, delete on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
alter table public.newsletter_subscribers enable row level security;
create policy "anyone subscribe" on public.newsletter_subscribers for insert with check (consent = true and length(email) <= 255);
create policy "admin manage subs" on public.newsletter_subscribers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'contato',
  name text not null,
  email text,
  phone text,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;
create policy "anyone send" on public.contact_messages for insert with check (length(message) <= 5000 and length(name) <= 120);
create policy "admin manage messages" on public.contact_messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.pages to anon, authenticated;
grant insert, update, delete on public.pages to authenticated;
grant all on public.pages to service_role;
alter table public.pages enable row level security;
create policy "public read pages" on public.pages for select using (true);
create policy "admin write pages" on public.pages for all to authenticated using (public.is_admin()) with check (public.is_admin());
create trigger pages_updated before update on public.pages for each row execute function public.set_updated_at();

create policy "public read media" on storage.objects for select using (bucket_id = 'media');
create policy "admin upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

insert into public.categories(name, slug, sort_order) values
('Suzano','suzano',1),('Alto Tietê','alto-tiete',2),('Polícia','policia',3),('Política','politica',4),
('Brasil','brasil',5),('Mundo','mundo',6),('Cotidiano','cotidiano',7),('Entretenimento','entretenimento',8),
('Viral','viral',9),('Esportes','esportes',10),('Economia','economia',11),('Saúde','saude',12),
('Educação','educacao',13),('Utilidade Pública','utilidade-publica',14);
insert into public.cities(name, slug, sort_order) values
('Suzano','suzano',1),('Mogi das Cruzes','mogi-das-cruzes',2),('Poá','poa',3),('Ferraz de Vasconcelos','ferraz-de-vasconcelos',4),
('Itaquaquecetuba','itaquaquecetuba',5),('Arujá','aruja',6),('Guararema','guararema',7),('Santa Isabel','santa-isabel',8),
('Salesópolis','salesopolis',9),('Biritiba Mirim','biritiba-mirim',10);
insert into public.pages(slug, title, content) values
('sobre','Sobre a Fato Notícias','<p>A Fato Notícias é um veículo de comunicação digital com mais de 10 anos de história, dedicado a levar informação, notícias e entretenimento à população de Suzano, do Alto Tietê, de todo o Brasil e do mundo.</p><p>O portal tem como compromisso informar com agilidade, credibilidade, responsabilidade e imparcialidade, valorizando principalmente os acontecimentos locais e regionais.</p><p>Além das notícias, a Fato Notícias dá voz à comunidade, divulga informações de utilidade pública, abre espaço para denúncias e sugestões e oferece oportunidades de publicidade para empresas, comércios, serviços e eventos.</p>'),
('publicidade','Anuncie na Fato Notícias','<p>Divulgue sua empresa, comércio, serviço ou evento para o público de Suzano e do Alto Tietê.</p><p>Fale com o comercial pelo WhatsApp <a href="https://wa.me/5511977178969">(11) 97717-8969</a>.</p>'),
('expediente','Expediente','<p>Fato Notícias — portal de notícias de Suzano e do Alto Tietê.</p><p>Contato comercial: (11) 97717-8969 · Instagram: @fatosuzano</p>'),
('privacidade','Política de Privacidade','<p>A Fato Notícias respeita a sua privacidade. Coletamos apenas os dados que você nos envia voluntariamente (como e-mail na newsletter ou mensagens no formulário de contato), usados exclusivamente para os fins informados.</p><p>Você pode solicitar a exclusão dos seus dados a qualquer momento pelos nossos canais de contato.</p>'),
('cookies','Política de Cookies','<p>Utilizamos cookies e armazenamento local estritamente necessários para o funcionamento do portal e para medir, de forma agregada, a audiência das matérias.</p>'),
('termos','Termos de Uso','<p>O conteúdo publicado na Fato Notícias é protegido. A reprodução é permitida desde que citada a fonte com link para a matéria original.</p>');
