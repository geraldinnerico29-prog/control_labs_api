BEGIN;

ALTER TABLE incidents
  ALTER COLUMN equipment_id DROP NOT NULL,
  ADD COLUMN room_id UUID REFERENCES rooms(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT incidents_one_target CHECK ((equipment_id IS NULL) <> (room_id IS NULL));

CREATE INDEX idx_incidents_room_status ON incidents(room_id, estado);

COMMIT;
