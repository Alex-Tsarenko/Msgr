# Мессенджер

Real-time мессенджер с поддержкой личных чатов и каналов.

## Стек

- **Backend**: NestJS 10 + Fastify, TypeScript, PostgreSQL (Raw SQL)
- **Frontend**: Vue.js 3 Composition API (CDN), vanilla CSS
- **Реальное время**: Server-Sent Events (SSE)
- **Аутентификация**: пароль на имя, хранится в cookie
- **База данных**: PostgreSQL 14+ через драйвер `pg`

## Запуск

Для разработки с hot-reload:
```bash
npm run start:dev
```

Для production:
```bash
cd server
npm install
npm start
```

