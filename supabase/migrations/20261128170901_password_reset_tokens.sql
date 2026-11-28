create table if not exists password_reset_tokens (
	token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
	user_id uuid not null references users (id) on delete cascade,
	expires_at timestamptz not null,
	created_at timestamptz not null default now()
);

create index if not exists password_reset_tokens_user_idx on password_reset_tokens (user_id);
create index if not exists password_reset_tokens_expiry_idx on password_reset_tokens (expires_at);

alter table password_reset_tokens enable row level security;
