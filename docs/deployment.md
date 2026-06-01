# Развёртывание

## Требования

| Компонент    | Версия    |
|:-------------|:----------|
| Node.js      | 18+       |
| npm          | 9+        |
| PostgreSQL   | 14+       |

## Переменные окружения

Создайте файл `.env` в директории `backend/`:

```env
# База данных
DB_HOST=localhost
DB_PORT=5432
DB_NAME=msgr
DB_USER=postgres
DB_PASSWORD=your_password

# Сервер
PORT=3000
HOST=0.0.0.0

# Сессии
SESSION_SECRET=your_secret_key
SESSION_MAX_AGE=86400

# Окружение
NODE_ENV=production
```

## Локальная разработка

### 1. Подготовка базы данных

```bash
# Создание базы данных
createdb -U postgres msgr

# Инициализация схемы
psql -U postgres -d msgr -f init.sql
```

### 2. Установка зависимостей

```bash
cd backend
npm install
```

### 3. Запуск в режиме разработки

```bash
npm run start:dev
```

Сервер запустится с hot-reload на `http://localhost:3000`.

## Production

### 1. Сборка и запуск

```bash
cd backend
npm install --production
npm start
```

### 2. Systemd-сервис (Linux)

```ini
[Unit]
Description=Msgr Server
After=network.target postgresql.service

[Service]
Type=simple
User=msgr
WorkingDirectory=/opt/msgr/backend
EnvironmentFile=/opt/msgr/backend/.env
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable msgr
sudo systemctl start msgr
```

### 3. Nginx reverse proxy

```nginx
server {
    listen 80;
    server_name msgr.example.com;

    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # SSE — отключаем буферизацию
    location /api/events {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Connection        '';
        proxy_buffering    off;
        proxy_cache        off;
        proxy_read_timeout 86400s;
    }
}
```

### 4. Docker (опционально)

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --production

COPY backend/ .

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB:       msgr
      POSTGRES_USER:     postgres
      POSTGRES_PASSWORD: your_password
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"

  app:
    build: .
    depends_on:
      - db
    environment:
      DB_HOST:         db
      DB_PORT:         5432
      DB_NAME:         msgr
      DB_USER:         postgres
      DB_PASSWORD:     your_password
      PORT:            3000
      SESSION_SECRET:  your_secret_key
    ports:
      - "3000:3000"

volumes:
  pgdata:
```

```bash
docker-compose up -d
```

## Проверка работоспособности

```bash
# Проверка подключения к БД
psql -U postgres -d msgr -c "SELECT 1"

# Проверка статуса сервера (получение списка каналов)
curl -v http://localhost:3000/api/channels
```
