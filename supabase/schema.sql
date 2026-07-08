create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  avatar_url text,
  plan text not null default 'free',
  credits integer not null default 5,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists filters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  prompt_template text not null,
  category text not null default 'Geral',
  is_premium boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  original_file_url text,
  generated_file_url text,
  storage_path text,
  storage_bucket text,
  prompt text not null,
  type text not null default 'image',
  status text not null default 'pending',
  provider text,
  credits_used integer not null default 1,
  original_file jsonb,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  provider text not null,
  package_id text,
  amount numeric(10,2) not null,
  credits_added integer not null,
  status text not null,
  external_payment_id text,
  external_preference_id text,
  created_at timestamptz not null default now()
);

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) not null,
  credits_per_month integer not null,
  benefits jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists users_email_idx on users (email);
create index if not exists filters_active_idx on filters (is_active);
create index if not exists generations_user_created_idx on generations (user_id, created_at desc);
create index if not exists payments_user_created_idx on payments (user_id, created_at desc);
create index if not exists admin_logs_created_idx on admin_logs (created_at desc);

insert into filters (name, description, prompt_template, category, is_premium, is_active) values
('Jogador de futebol', 'Visual profissional em estadio iluminado.', 'Transforme a pessoa em jogador de futebol profissional, com uniforme moderno e estadio lotado ao fundo.', 'Esporte', false, true),
('Anime', 'Rosto em estilo anime detalhado.', 'Transforme a foto em estilo anime moderno, mantendo identidade e expressao.', 'Estilo', false, true),
('Pixar/3D cartoon', 'Aparencia 3D cartoon cinematografica.', 'Crie uma versao 3D cartoon cinematografica, amigavel e colorida, mantendo tracos principais.', 'Estilo', false, true),
('Luxo neon', 'Brilho, moda e fundo neon.', 'Crie um filtro de luxo com brilho sutil, fundo neon e acabamento de editorial de moda.', 'Social', false, true),
('Maquiagem realista', 'Pele realista e maquiagem bonita.', 'Aplique maquiagem elegante e realista, com pele natural e iluminacao suave.', 'Beleza', false, true)
on conflict do nothing;

alter table payments add column if not exists checkout_url text;
alter table payments add column if not exists paid_at timestamptz;


alter table payments add column if not exists external_preference_id text;
