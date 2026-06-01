# Мессенджер

Real-time мессенджер с поддержкой личных чатов и каналов.

## Стек

- **Backend**: NestJS 10 + Fastify, TypeScript, PostgreSQL (Raw SQL)
- **Frontend**: Vue.js 3 Composition API (CDN), vanilla CSS
- **Реальное время**: Server-Sent Events (SSE)
- **Аутентификация**: пароль на имя, хранится в cookie
- **База данных**: PostgreSQL 14+ через драйвер `pg`

## Запуск
```bash
cd backend
cp .env.example .env   # настроить DB_PASSWORD, SESSION_SECRET
# createdb -U postgres msgr
# psql -U postgres -d msgr -f init.sql
# 
createdb msgr
psql -d msgr -f init.sql
npm install
```

## Миграции

```bash
cd backend
npm run migrate          # применить все новые миграции
npm run migrate:status   # показать текущую версию БД
```

Новые миграции добавляются в `backend/migrations/` с нумерацией `NNN_name.sql`.  
Версия хранится в таблице `schema_migrations`.

## Разработка

Для разработки с hot-reload:
```bash
npm run start:dev
```

Для production:
```bash
npm start
```

