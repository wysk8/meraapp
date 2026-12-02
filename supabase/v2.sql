-- MeraPela v2/v3 — tablas NUEVAS para hábitos y ajustes.
-- Solo AGREGA. No toca, borra ni cambia ninguna tabla o dato existente.
-- Se puede correr varias veces sin problema.
-- Cómo: Supabase → SQL Editor → New query → pegar todo → Run.
--
-- Si no se corre, la app igual funciona: hábitos y meta diaria se guardan
-- solo en el dispositivo y "Mi perfil" lo avisa.

-- Un registro = ese hábito se hizo ese día.
create table if not exists habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  habit text not null,          -- 'ejercicio' | 'estudio'
  date date not null,           -- día local (Bogotá), lo manda la app
  created_at timestamptz default now(),
  unique (user_id, habit, date)
);

-- Ajustes por usuario (clave/valor). Ej: meta_dinero_dia = 150000
create table if not exists user_settings (
  user_id uuid references auth.users(id) on delete cascade not null,
  key text not null,
  value text,
  updated_at timestamptz default now(),
  primary key (user_id, key)
);

alter table habit_logs enable row level security;
alter table user_settings enable row level security;

-- Cada usuario solo ve y edita lo suyo (igual que las demás tablas).
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'habit_logs' and policyname = 'own habit_logs') then
    create policy "own habit_logs" on habit_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'user_settings' and policyname = 'own user_settings') then
    create policy "own user_settings" on user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;
