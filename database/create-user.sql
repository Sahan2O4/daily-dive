-- For hosting: a MySQL account that can only read and write the game's rows.
-- It cannot drop tables or see other databases, so a break-in does far less damage than with root.
-- 1. Replace PUT-A-LONG-PASSWORD-HERE.  2. Run this as root.  3. Put the same name and password in backend/.env.
CREATE USER IF NOT EXISTS 'daily_dive_app'@'localhost' IDENTIFIED BY 'PUT-A-LONG-PASSWORD-HERE';
GRANT SELECT, INSERT, UPDATE, DELETE ON daily_dive.* TO 'daily_dive_app'@'localhost';
