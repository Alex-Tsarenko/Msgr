# Frontend

## Стек

| Технология                  | Назначение                        |
|:----------------------------|:----------------------------------|
| Vue.js 3 Composition API    | Реактивный UI                     |
| CDN-подключение             | Без сборки и бандлера             |
| Vanilla CSS                 | Стилизация                        |
| EventSource API             | Приём SSE-событий от backend      |

## Структура

```
frontend/
├── index.html          # Точка входа, подключение Vue через CDN
├── css/
│   └── style.css       # Глобальные стили
└── js/
    ├── app.js          # Инициализация Vue-приложения, список чатов/каналов, поиск
    ├── components/
    │   ├── ChatWindow.js   # Окно переписки
    │   ├── MessageInput.js # Поле ввода сообщения
    │   ├── LoginForm.js    # Форма входа/регистрации
    │   ├── ChatList.js     # (не подключён, логика в app.js)
    │   └── ChannelList.js  # (не подключён, логика в app.js)
    └── services/
        ├── api.js      # HTTP-запросы к backend (fetch)
        └── sse.js      # Подключение к SSE-потоку
```

## Подключение Vue через CDN

```html
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Мессенджер</title>
    <link rel="stylesheet" href="/css/style.css">
</head>
<body>
    <div id="app"></div>

    <script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
    <script src="/js/services/api.js"></script>
    <script src="/js/services/sse.js"></script>
    <script src="/js/components/LoginForm.js"></script>
    <script src="/js/components/ChatWindow.js"></script>
    <script src="/js/components/MessageInput.js"></script>
    <script src="/js/app.js"></script>
</body>
</html>
```

## Сервис API

Все HTTP-запросы выполняются через `fetch` с `credentials: 'include'` для передачи cookie. Реализован как объект `Api`:

```js
const Api = {
    async request(method, url, body = null) {
        const options = {
            method,
            credentials: 'include',
            headers: {},
        };
        if (body) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);
        if (!response.ok) {
            const err = new Error(response.statusText);
            err.status = response.status;
            try { err.data = await response.json(); } catch (_) {}
            throw err;
        }
        const text = await response.text();
        return text ? JSON.parse(text) : null;
    },

    login(username, password) {
        return this.request('POST', '/api/auth/login', { username, password });
    },
    // ... остальные методы: register, logout, me, getUsers,
    //     getChats, createChat, deleteChat, getChatMessages, sendChatMessage,
    //     getChannels, createChannel, joinChannel, leaveChannel,
    //     getChannelMessages, sendChannelMessage
};
```

## SSE-подключение

Реализован как объект `SSE` с методами `connect()`, `disconnect()`, `on(event, handler)`, `off(event, handler)`:

```js
const SSE = {
    _source: null,
    _handlers: {},
    _reconnectTimer: null,

    connect() {
        this.disconnect();
        this._source = new EventSource('/api/events', { withCredentials: true });

        this._source.addEventListener('new_message', (e) => {
            this._emit('new_message', JSON.parse(e.data));
        });

        this._source.onerror = () => {
            this._source.close();
            this._reconnectTimer = setTimeout(() => this.connect(), 3000);
        };
    },

    disconnect() { /* ... */ },
    on(event, handler) { /* ... */ },
    off(event, handler) { /* ... */ },
};
```

При потере соединения выполняется автоматическое переподключение через 3 секунды.

## Состояние приложения

Основное реактивное состояние Vue-приложения:

| Переменная     | Тип              | Описание                            |
|:---------------|:-----------------|:------------------------------------|
| `user`            | `Object \| null` | Текущий авторизованный пользователь   |
| `chats`           | `Array`          | Список личных чатов                   |
| `channels`        | `Array`          | Список каналов                        |
| `users`           | `Array`          | Список всех пользователей              |
| `activeChat`      | `Object \| null` | Текущий открытый чат/канал            |
| `messages`        | `Array`          | Сообщения текущего чата/канала        |
| `loadingMessages` | `Boolean`        | Флаг загрузки сообщений               |
| `sidebarOpen`     | `Boolean`        | Состояние боковой панели               |
| `searchQuery`     | `String`         | Текст поиска пользователей/каналов    |

## Маршрутизация

Поскольку приложение загружается через CDN без роутера, навигация реализуется через реактивное состояние — переключение между экранами (логин, список чатов, окно чата) управляется переменными `user` и `activeChat`.
