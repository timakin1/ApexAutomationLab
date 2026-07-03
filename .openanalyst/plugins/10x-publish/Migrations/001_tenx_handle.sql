create table if not exists tenx_handle_state (
  key text primary key,
  value_json text not null,
  updated_at integer not null
);

create table if not exists tenx_handle_chat (
  id text primary key,
  role text not null,
  content text not null,
  created_at integer not null
);

create table if not exists tenx_handle_version (
  id text primary key,
  label text not null,
  state_json text not null,
  created_at integer not null
);
