-- Пересылка сообщений: ссылка на оригинальное сообщение
-- forwarded_from_type: 'chat' | 'channel'
-- forwarded_from_id: id записи из messages или channel_messages

ALTER TABLE messages
    ADD COLUMN forwarded_from_id   INTEGER,
    ADD COLUMN forwarded_from_type VARCHAR(16);

ALTER TABLE channel_messages
    ADD COLUMN forwarded_from_id   INTEGER,
    ADD COLUMN forwarded_from_type VARCHAR(16);
