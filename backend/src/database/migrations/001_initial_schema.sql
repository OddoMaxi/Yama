-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name  VARCHAR(50)  NOT NULL,
  avatar_url    TEXT,
  role          VARCHAR(20)  NOT NULL DEFAULT 'user',
  is_active     BOOLEAN      NOT NULL DEFAULT true,
  last_seen_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);

-- Refresh tokens
CREATE TABLE refresh_tokens (
  id         UUID PRIMARY KEY,
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_revoked BOOLEAN     NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);

-- Friendships
CREATE TABLE friendships (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT friendships_no_self CHECK (requester_id != addressee_id),
  CONSTRAINT friendships_unique_pair UNIQUE (requester_id, addressee_id)
);

CREATE INDEX idx_friendships_addressee ON friendships (addressee_id);
CREATE INDEX idx_friendships_status ON friendships (status);

-- Devices (extensible: supports mobile + GPS trackers + browsers)
CREATE TABLE devices (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         VARCHAR(100) NOT NULL,
  type         VARCHAR(30)  NOT NULL DEFAULT 'mobile',
  model        VARCHAR(100),
  push_token   VARCHAR(500),
  metadata     JSONB,
  is_active    BOOLEAN      NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_devices_user_id ON devices (user_id);

-- Location history (append-only, high volume)
CREATE TABLE locations (
  id          BIGSERIAL   PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id   UUID        REFERENCES devices(id) ON DELETE SET NULL,
  latitude    DOUBLE PRECISION NOT NULL,
  longitude   DOUBLE PRECISION NOT NULL,
  accuracy    REAL,
  altitude    REAL,
  speed       REAL,
  heading     REAL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_locations_user_recorded ON locations (user_id, recorded_at DESC);
CREATE INDEX idx_locations_recorded_at ON locations (recorded_at DESC);

-- Last known location per user+device (upserted, low-latency reads)
CREATE TABLE user_last_locations (
  user_id     UUID             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id   UUID             NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  latitude    DOUBLE PRECISION NOT NULL,
  longitude   DOUBLE PRECISION NOT NULL,
  accuracy    REAL,
  altitude    REAL,
  speed       REAL,
  heading     REAL,
  recorded_at TIMESTAMPTZ      NOT NULL,
  updated_at  TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, device_id)
);

CREATE INDEX idx_last_locations_user ON user_last_locations (user_id);

-- Auto-partition location history by month (range partitioning prep)
-- Run CREATE TABLE locations_YYYY_MM PARTITION OF locations FOR VALUES FROM (...) TO (...)
-- per month in production. Skipped here for portability.

-- Cleanup expired refresh tokens (call via pg_cron or scheduled job)
-- DELETE FROM refresh_tokens WHERE expires_at < NOW() OR is_revoked = true;
