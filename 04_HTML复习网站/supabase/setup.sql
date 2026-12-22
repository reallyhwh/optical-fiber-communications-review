-- 光纤通信复习网站：个人学习进度表
-- 在 Supabase Dashboard -> SQL Editor 中整段执行一次。

create table if not exists public.learning_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  progress_key text not null check (char_length(progress_key) between 1 and 160),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint learning_progress_pkey primary key (user_id, progress_key)
);

alter table public.learning_progress enable row level security;

drop policy if exists "Users can read their own learning progress" on public.learning_progress;
create policy "Users can read their own learning progress"
on public.learning_progress
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own learning progress" on public.learning_progress;
create policy "Users can insert their own learning progress"
on public.learning_progress
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own learning progress" on public.learning_progress;
create policy "Users can update their own learning progress"
on public.learning_progress
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own learning progress" on public.learning_progress;
create policy "Users can delete their own learning progress"
on public.learning_progress
for delete
to authenticated
using ((select auth.uid()) = user_id);

revoke all on table public.learning_progress from anon;\ngrant select, insert, update, delete on public.learning_progress to authenticated;
