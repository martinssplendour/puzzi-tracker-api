alter table public.companion_notifications
  add column if not exists dispatch_status text not null default 'pending' check (dispatch_status in ('pending','sent','failed')),
  add column if not exists dispatch_attempts int not null default 0,
  add column if not exists next_attempt_at timestamptz,
  add column if not exists dispatched_at timestamptz,
  add column if not exists last_error text,
  add column if not exists dispatch_channel text not null default 'in_app' check (dispatch_channel in ('in_app','webhook','email'));

create index if not exists idx_companion_notifications_due on public.companion_notifications (delivered, due_at);
create index if not exists idx_companion_notifications_retry on public.companion_notifications (dispatch_status, next_attempt_at);
