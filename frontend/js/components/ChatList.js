const ChatList = {
    template: `
        <div class="chat-list">
            <div class="sidebar-section-header">
                <span>Личные чаты</span>
                <button class="btn-icon" @click="showNewChat = !showNewChat" title="Новый чат">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                </button>
            </div>

            <div v-if="showNewChat" class="new-chat-panel">
                <select v-model="selectedUserId" class="select-user">
                    <option value="" disabled>Выберите пользователя</option>
                    <option v-for="u in availableUsers" :key="u.id" :value="u.id">{{ u.username }}</option>
                </select>
                <button class="btn btn-small btn-primary" @click="createChat" :disabled="!selectedUserId">Создать</button>
            </div>

            <div v-if="chats.length === 0" class="sidebar-empty">Нет чатов</div>

            <div
                v-for="chat in chats"
                :key="chat.id"
                class="chat-item"
                :class="{ active: activeChat && activeChat.id === chat.id && activeChat.type === 'direct' }"
                @click="$emit('select', chat)"
            >
                <div class="chat-avatar">{{ chatName(chat).charAt(0).toUpperCase() }}</div>
                <div class="chat-item-body">
                    <div class="chat-item-top">
                        <span class="chat-item-name">{{ chatName(chat) }}</span>
                        <span v-if="chat.lastMessage" class="chat-item-time">{{ formatTime(chat.lastMessage.createdAt) }}</span>
                    </div>
                    <p v-if="chat.lastMessage" class="chat-item-last">{{ chat.lastMessage.text }}</p>
                </div>
            </div>
        </div>
    `,
    props: ['chats', 'activeChat', 'currentUser', 'users'],
    emits: ['select', 'created'],
    setup(props, { emit }) {
        const showNewChat = Vue.ref(false);
        const selectedUserId = Vue.ref('');

        const availableUsers = Vue.computed(() => {
            if (!props.users || !props.currentUser) return [];
            const chatUserIds = new Set();
            props.chats.forEach(c => {
                if (c.participants) {
                    c.participants.forEach(p => chatUserIds.add(p.id));
                }
            });
            return props.users.filter(u => u.id !== props.currentUser.id && !chatUserIds.has(u.id));
        });

        function chatName(chat) {
            if (!chat.participants || !props.currentUser) return 'Чат';
            const other = chat.participants.find(p => p.id !== props.currentUser.id);
            return other ? other.username : 'Чат';
        }

        function formatTime(iso) {
            if (!iso) return '';
            const d = new Date(iso);
            const now = new Date();
            if (d.toDateString() === now.toDateString()) {
                return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
            }
            return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
        }

        async function createChat() {
            if (!selectedUserId.value) return;
            try {
                const chat = await Api.createChat(Number(selectedUserId.value));
                selectedUserId.value = '';
                showNewChat.value = false;
                emit('created', chat);
            } catch (e) {
                console.error('Failed to create chat:', e);
            }
        }

        return { showNewChat, selectedUserId, availableUsers, chatName, formatTime, createChat };
    },
};
