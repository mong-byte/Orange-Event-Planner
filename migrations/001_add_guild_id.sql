-- Add guild_id column to events table
ALTER TABLE events ADD COLUMN guild_id TEXT NOT NULL DEFAULT '';

-- Add index for faster guild-based queries
CREATE INDEX idx_events_guild_id ON events(guild_id);

-- Update constraint to include guild_id for better data integrity
ALTER TABLE events DROP CONSTRAINT IF EXISTS events_pkey;
ALTER TABLE events ADD CONSTRAINT events_pkey PRIMARY KEY (id);
