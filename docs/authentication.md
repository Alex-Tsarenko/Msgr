# Аутентификация

## Обзор

Аутентификация реализована на основе имени пользователя и пароля. Сессия хранится в HTTP cookie.

## Схема работы

```
  Клиент                          Сервер                         БД
    │                               │                             │
    │  POST /api/auth/login         │                             │
    │  { username, password }       │                             │
    │──────────────────────────────►│                             │
    │                               │  SELECT * FROM users        │
    │                               │  WHERE username = $1        │
    │                               │────────────────────────────►│
    │                               │◄────────────────────────────│
    │                               │                             │
    │                               │  Проверка пароля            │
    │                               │                             │
    │  Set-Cookie: session=...      │                             │
    │◄──────────────────────────────│                             │
    │                               │                             │
    │  GET /api/chats               │                             │
    │  Cookie: session=...          │                             │
    │──────────────────────────────►│                             │
    │                               │  Валидация сессии           │
    │  200 OK [...]                 │                             │
    │◄──────────────────────────────│                             │
```

## Cookie

| Параметр   | Значение                          |
|:-----------|:----------------------------------|
| Имя        | `session` (или настраиваемое)     |
| HttpOnly   | `true`                            |
| Secure     | `true` (в production)             |
| SameSite   | `Strict`                          |
| Path       | `/`                               |
| Max-Age    | Настраиваемый (по умолчанию 24ч)  |

## Хэширование паролей

Пароли хранятся в базе данных в хэшированном виде. Рекомендуемый алгоритм — **bcrypt**:

```typescript
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
}
```

## Middleware авторизации

Все защищённые маршруты проходят через Guard, который проверяет наличие и валидность cookie:

```typescript
@Injectable()
export class AuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest();
        const session = request.cookies?.session;

        if (!session) {
            throw new UnauthorizedException();
        }

        // Проверка сессии в хранилище
        const user = this.sessionStore.get(session);
        if (!user) {
            throw new UnauthorizedException();
        }

        request.user = user;
        return true;
    }
}
```

## Регистрация

1. Клиент отправляет `POST /api/auth/register` с `username` и `password`
2. Сервер проверяет, что `username` не занят
3. Пароль хэшируется через bcrypt
4. Запись создаётся в таблице `users`
5. Автоматически создаётся сессия и устанавливается cookie

## Выход

1. Клиент отправляет `POST /api/auth/logout`
2. Сервер удаляет сессию из хранилища
3. Cookie удаляется из ответа

## Безопасность

- **HttpOnly cookie** — предотвращает доступ к сессии из JavaScript (защита от XSS)
- **SameSite: Strict** — защита от CSRF
- **bcrypt** — защита от перебора паролей при утечке базы
- **Rate limiting** — рекомендуется ограничить количество попыток входа
