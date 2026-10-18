-- Migration: Add user_id to trips table and set up indexes and foreign keys
-- Safe and non-destructive: uses IF NOT EXISTS and preserves existing data

DO $$
BEGIN
  -- Add user_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'trips' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE trips ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create index on user_id for fast queries by trip owner
CREATE INDEX IF NOT EXISTS idx_trips_user_id ON trips(user_id);
