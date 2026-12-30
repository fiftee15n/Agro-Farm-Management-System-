-- One table holds every kind of farm record. Its shape is checked by shared/model.ts before saving.
CREATE TABLE records (
  farm_id     uuid NOT NULL REFERENCES farms(id),
  entity      text NOT NULL,
  id          uuid NOT NULL,
  rev         integer NOT NULL,
  deleted     boolean NOT NULL DEFAULT false,
  data        jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (farm_id, entity, id)
);
CREATE INDEX records_rev ON records (farm_id, rev);
-- A tag number belongs to one cow.
CREATE UNIQUE INDEX records_cow_tag ON records (farm_id, lower(data->>'tag')) WHERE entity = 'cows' AND NOT deleted;
