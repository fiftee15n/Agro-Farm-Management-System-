CREATE TABLE farms (
  id          uuid PRIMARY KEY,
  name        text NOT NULL,
  country     text NOT NULL DEFAULT 'BD',
  currency    text NOT NULL DEFAULT 'BDT',
  maund_kg    numeric(6,3) NOT NULL DEFAULT 40,
  -- Goes up by one for every change in the farm. Phones use it to ask "what is new?"
  sync_seq    integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             uuid PRIMARY KEY,
  farm_id        uuid NOT NULL REFERENCES farms(id),
  name           text NOT NULL,
  phone          text NOT NULL UNIQUE,
  password_hash  text NOT NULL,
  role           text NOT NULL DEFAULT 'owner',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);

-- The farm is part of the key, so an ID from one farm can never point at another farm's row.
CREATE TABLE sheds (
  farm_id     uuid NOT NULL REFERENCES farms(id),
  id          uuid NOT NULL,
  rev         integer NOT NULL,
  deleted     boolean NOT NULL DEFAULT false,
  name        text NOT NULL,
  capacity    integer,
  note        text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (farm_id, id)
);
CREATE UNIQUE INDEX sheds_name ON sheds (farm_id, lower(name)) WHERE NOT deleted;
CREATE INDEX sheds_rev ON sheds (farm_id, rev);

-- Remembers every entry already saved, so sending twice never saves twice.
CREATE TABLE sync_log (
  farm_id     uuid NOT NULL REFERENCES farms(id),
  op_id       uuid NOT NULL,
  rev         integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (farm_id, op_id)
);

CREATE TABLE audit_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  farm_id     uuid NOT NULL REFERENCES farms(id),
  user_id     uuid NOT NULL REFERENCES users(id),
  entity      text NOT NULL,
  entity_id   uuid NOT NULL,
  action      text NOT NULL,
  before      jsonb,
  after       jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_entity ON audit_log (farm_id, entity, entity_id);
