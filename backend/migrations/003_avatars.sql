-- Аватарки для пользователей и каналов

ALTER TABLE users
    ADD COLUMN avatar_url VARCHAR(512);

ALTER TABLE channels
    ADD COLUMN avatar_url VARCHAR(512);
