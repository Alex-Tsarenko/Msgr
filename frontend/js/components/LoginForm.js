const LoginForm = {
    template: `
        <div class="login-overlay">
            <div class="login-card">
                <div class="login-logo">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                </div>
                <h1 class="login-title">Мессенджер</h1>
                <p class="login-subtitle">{{ isRegister ? 'Создайте аккаунт' : 'Войдите в аккаунт' }}</p>

                <form @submit.prevent="submit" class="login-form">
                    <div class="input-group">
                        <label for="username">Имя пользователя</label>
                        <input
                            id="username"
                            v-model="username"
                            type="text"
                            placeholder="Введите имя"
                            autocomplete="username"
                            required
                            :disabled="loading"
                        />
                    </div>
                    <div class="input-group">
                        <label for="password">Пароль</label>
                        <input
                            id="password"
                            v-model="password"
                            type="password"
                            placeholder="Введите пароль"
                            autocomplete="current-password"
                            required
                            :disabled="loading"
                        />
                    </div>

                    <p v-if="error" class="login-error">{{ error }}</p>

                    <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
                        <span v-if="loading" class="spinner"></span>
                        {{ loading ? '' : (isRegister ? 'Зарегистрироваться' : 'Войти') }}
                    </button>
                </form>

                <p class="login-toggle">
                    {{ isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?' }}
                    <a href="#" @click.prevent="toggleMode">{{ isRegister ? 'Войти' : 'Зарегистрироваться' }}</a>
                </p>
            </div>
        </div>
    `,
    emits: ['login'],
    setup(props, { emit }) {
        const username = Vue.ref('');
        const password = Vue.ref('');
        const isRegister = Vue.ref(false);
        const loading = Vue.ref(false);
        const error = Vue.ref('');

        function toggleMode() {
            isRegister.value = !isRegister.value;
            error.value = '';
        }

        async function submit() {
            error.value = '';
            loading.value = true;
            try {
                const user = isRegister.value
                    ? await Api.register(username.value, password.value)
                    : await Api.login(username.value, password.value);
                emit('login', user);
            } catch (e) {
                if (e.status === 409) {
                    error.value = 'Пользователь с таким именем уже существует';
                } else if (e.status === 401) {
                    error.value = 'Неверное имя пользователя или пароль';
                } else {
                    error.value = 'Ошибка соединения с сервером';
                }
            } finally {
                loading.value = false;
            }
        }

        return { username, password, isRegister, loading, error, toggleMode, submit };
    },
};
