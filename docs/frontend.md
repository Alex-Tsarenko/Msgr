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
    ├── app.js          # Инициализация Vue-приложения
    ├── components/
    │   ├── ChatList.js     # Список чатов и каналов
    │   ├── ChatWindow.js   # Окно переписки
    │   ├── MessageInput.js # Поле ввода сообщения
    │   ├── LoginForm.js    # Форма входа/регистрации
    │   └── ChannelList.js  # Список каналов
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
    <div id="app">
        <!-- Vue монтируется сюда -->
    </div>

    <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
    <script src="/js/services/api.js"></script>
    <script src="/js/services/sse.js"></script>
    <script src="/js/components/LoginForm.js"></script>
    <script src="/js/components/ChatList.js"></script>
    <script src="/js/components/ChatWindow.js"></script>
    <script src="/js/components/MessageInput.js"></script>
    <script src="/js/app.js"></script>
</body>
</html>
```

## Сервис API

Все HTTP-запросы выполняются через `fetch` с `credentials: 'include'` для передачи cookie:

```js
async function apiRequest(method, url, body = null) {
    const options = {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
    };
    if (body) options.body = JSON.stringify(body);

    const response = await fetch(url, options);
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
}
```

## SSE-подключение

```js
function connectSSE(onMessage) {
    const source = new EventSource('/api/events', {
        withCredentials: true,
    });

    source.addEventListener('new_message', (event) => {
        const message = JSON.parse(event.data);
        onMessage(message);
    });

    source.onerror = () => {
        source.close();
        setTimeout(() => connectSSE(onMessage), 3000);
    };

    return source;
}
```

При потере соединения выполняется автоматическое переподключение через 3 секунды.

## Состояние приложения

Основное реактивное состояние Vue-приложения:

| Переменная     | Тип              | Описание                            |
|:---------------|:-----------------|:------------------------------------|
| `user`         | `Object \| null` | Текущий авторизованный пользователь |
| `chats`        | `Array`          | Список личных чатов                 |
| `channels`     | `Array`          | Список каналов                      |
| `activeChat`   | `Object \| null` | Текущий открытый чат/канал          |
| `messages`     | `Array`          | Сообщения текущего чата/канала      |

## Маршрутизация

Поскольку приложение загружается через CDN без роутера, навигация реализуется через реактивное состояние — переключение между экранами (логин, список чатов, окно чата) управляется переменными `user` и `activeChat`.
