-- Daily Dive database schema (MySQL 8)
CREATE DATABASE IF NOT EXISTS daily_dive;
USE daily_dive;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  -- _ci = capital letters do not matter, so nobody can take "sahan" when "Sahan" exists (some hosts default to the opposite)
  username      VARCHAR(16)  CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,          -- "!" for Google players, who have no password
  google_id     VARCHAR(64)  NULL UNIQUE,       -- Google's permanent id for the person; empty for password players
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_stats (
  user_id      INT PRIMARY KEY,
  streak       INT NOT NULL DEFAULT 0,
  best_streak  INT NOT NULL DEFAULT 0,
  last_day     DATE NULL,
  played       INT NOT NULL DEFAULT 0,
  puzzles      INT NOT NULL DEFAULT 0,
  correct      INT NOT NULL DEFAULT 0,
  total_score  INT NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_results (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT  NOT NULL,
  day         DATE NOT NULL,
  score       INT  NOT NULL,
  correct     INT  NOT NULL,
  junk_wasted INT  NOT NULL DEFAULT 0,
  never_miss  BOOLEAN NOT NULL DEFAULT FALSE,
  env_id      VARCHAR(16) NOT NULL,
  rod_id      VARCHAR(16) NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_dive_per_day (user_id, day),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id    INT NOT NULL,
  badge_id   VARCHAR(16) NOT NULL,
  earned_day DATE NOT NULL,
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_gear (
  user_id INT PRIMARY KEY,
  rod_id  VARCHAR(16) NOT NULL DEFAULT 'bamboo',
  env_id  VARCHAR(16) NOT NULL DEFAULT 'pond',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- The day's 3 puzzles are fetched once from the Fish Game API and cached,
-- so every player gets the same set and answers are checked on the server.
CREATE TABLE IF NOT EXISTS daily_puzzles (
  day         DATE NOT NULL,
  idx         TINYINT NOT NULL,
  external_id VARCHAR(64),
  image_url   TEXT,
  solution    TINYINT NOT NULL,
  PRIMARY KEY (day, idx)
);
