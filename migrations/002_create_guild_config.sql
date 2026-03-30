-- Create guild_config table for server-specific settings
CREATE TABLE guild_config (
  guild_id TEXT PRIMARY KEY,
  announcement_channel_id TEXT NOT NULL,
  private_channel_category_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX idx_guild_config_guild_id ON guild_config(guild_id);

-- Create trigger to update updated_at automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_guild_config_updated_at BEFORE UPDATE ON guild_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
