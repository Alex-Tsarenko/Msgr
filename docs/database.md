# Схема базы данных

СУБД: **PostgreSQL 14+**  
Доступ: **Raw SQL** через драйвер `pg` (node-postgres)

## ER-диаграмма

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│    users     │       │  chat_participants│       │    chats     │
├──────────────┤       ├──────────────────┤       ├──────────────┤
│ id       PK  │◄──────│ user_id     FK   │       │ id       PK  │
│ username     │       │ chat_id     FK   │──────►│ type         │
│ password     │       │ joined_at        │       │ created_at   │
│ created_at   │       └──────────────────┘       └──────────────┘
└──────┬───────┘                                         │
       │                                                 │
       │       ┌──────────────────┐                      │
       │       │    messages      │                      │
       │       ├──────────────────┤                      │
       └──────►│ sender_id   FK   │                      │
               │ chat_id     FK   │◄─────────────────────┘
               │ id          PK   │
               │ text             │
               │ created_at       │
               └──────────────────┘

┌──────────────┐       ┌──────────────────┐
│   channels   │       │channel_members   │
├──────────────┤       ├──────────────────┤
│ id       PK  │◄──────│ channel_id  FK   │
│ name         │       │ user_id     FK   │──────► users
│ owner_id FK  │       │ joined_at        │
│ created_at   │       └──────────────────┘
└──────────────┘
       │
       │       ┌──────────────────┐
       └──────►│ channel_messages │
               ├──────────────────┤
               │ id          PK   │
               │ channel_id  FK   │
               │ sender_id   FK   │──────► users
               │ text             │
               │ created_at       │
               └──────────────────┘
```

## Таблицы

### `users`

| Столбец      | Тип                        | Ограничения              |
|:-------------|:---------------------------|:-------------------------|
| `id`         | `SERIAL`                   | `PRIMARY KEY`            |
| `username`   | `VARCHAR(64)`              | `NOT NULL`, `UNIQUE`     |
| `password`   | `VARCHAR(255)`             | `NOT NULL`               |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`          |

```sql
CREATE TABLE users (
    id         SERIAL PRIMARY KEY,
    username   VARCHAR(64)  NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
```

### `chats`

| Столбец      | Тип                        | Ограничения              |
|:-------------|:---------------------------|:-------------------------|
| `id`         | `SERIAL`                   | `PRIMARY KEY`            |
| `type`       | `VARCHAR(16)`              | `NOT NULL` (`direct`)    |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`          |

```sql
CREATE TABLE chats (
    id         SERIAL PRIMARY KEY,
    type       VARCHAR(16) NOT NULL DEFAULT 'direct',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### `chat_participants`

| Столбец     | Тип                        | Ограничения                      |
|:------------|:---------------------------|:---------------------------------|
| `chat_id`   | `INTEGER`                  | `REFERENCES chats(id)`          |
| `user_id`   | `INTEGER`                  | `REFERENCES users(id)`          |
| `joined_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`                  |

```sql
CREATE TABLE chat_participants (
    chat_id   INTEGER     NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    user_id   INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (chat_id, user_id)
);
```

### `messages`

| Столбец      | Тип                        | Ограничения                      |
|:-------------|:---------------------------|:---------------------------------|
| `id`         | `SERIAL`                   | `PRIMARY KEY`                    |
| `chat_id`    | `INTEGER`                  | `REFERENCES chats(id)`          |
| `sender_id`  | `INTEGER`                  | `REFERENCES users(id)`          |
| `text`       | `TEXT`                     | `NOT NULL`                       |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`                  |

```sql
CREATE TABLE messages (
    id         SERIAL PRIMARY KEY,
    chat_id    INTEGER     NOT NULL REFERENCES chats(id)  ON DELETE CASCADE,
    sender_id  INTEGER     NOT NULL REFERENCES users(id)  ON DELETE SET NULL,
    text       TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_chat_id ON messages(chat_id, created_at DESC);
```

### `channels`

| Столбец      | Тип                        | Ограничения                      |
|:-------------|:---------------------------|:---------------------------------|
| `id`         | `SERIAL`                   | `PRIMARY KEY`                    |
| `name`       | `VARCHAR(128)`             | `NOT NULL`, `UNIQUE`             |
| `owner_id`   | `INTEGER`                  | `REFERENCES users(id)`          |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`                  |

```sql
CREATE TABLE channels (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(128) NOT NULL UNIQUE,
    owner_id   INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
```

### `channel_members`

| Столбец      | Тип                        | Ограничения                        |
|:-------------|:---------------------------|:-----------------------------------|
| `channel_id` | `INTEGER`                  | `REFERENCES channels(id)`         |
| `user_id`    | `INTEGER`                  | `REFERENCES users(id)`            |
| `joined_at`  | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`                    |

```sql
CREATE TABLE channel_members (
    channel_id INTEGER     NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    user_id    INTEGER     NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (channel_id, user_id)
);
```

### `channel_messages`

| Столбец      | Тип                        | Ограничения                        |
|:-------------|:---------------------------|:-----------------------------------|
| `id`         | `SERIAL`                   | `PRIMARY KEY`                      |
| `channel_id` | `INTEGER`                  | `REFERENCES channels(id)`         |
| `sender_id`  | `INTEGER`                  | `REFERENCES users(id)`            |
| `text`       | `TEXT`                     | `NOT NULL`                         |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | `DEFAULT NOW()`                    |

```sql
CREATE TABLE channel_messages (
    id         SERIAL PRIMARY KEY,
    channel_id INTEGER     NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    sender_id  INTEGER     NOT NULL REFERENCES users(id)    ON DELETE SET NULL,
    text       TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_channel_messages_channel_id ON channel_messages(channel_id, created_at DESC);
```

## Инициализация

Полный скрипт инициализации базы данных объединяет все `CREATE TABLE` и `CREATE INDEX` из таблиц выше. Запустите его перед первым стартом приложения:

```bash
psql -U postgres -d msgr -f init.sql
```
