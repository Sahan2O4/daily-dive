-- Sample players for the leaderboard. "!" is not a real password hash, so nobody can log in as them.
USE daily_dive;
INSERT IGNORE INTO users (id, username, password_hash) VALUES
  (1, 'Nimali', '!'),
  (2, 'Kasun',  '!'),
  (3, 'Ayesha', '!');
INSERT IGNORE INTO user_stats (user_id, played, total_score) VALUES (1, 4, 1620), (2, 6, 2410), (3, 2, 880);
INSERT IGNORE INTO user_gear (user_id) VALUES (1), (2), (3);

-- Older versions gave these players a public password. This closes those accounts.
UPDATE users SET password_hash = '!' WHERE password_hash = '$2a$10$2tC05MmkGIN7I.K2NJ50WevS3co3vjqAyMD90/yqduKyjt6VSwgYi';
