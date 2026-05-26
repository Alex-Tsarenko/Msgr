const ChatWindow = {
    template: `
        <div class="chat-window">
            <div v-if="!chat" class="chat-empty">
                <div class="chat-empty-icon">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                </div>
                <p>Выберите чат для начала переписки</p>
            </div>

            <template v-else>
                <div class="chat-header">
                    <button class="btn-icon btn-back" @click="$emit('back')" title="Назад">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="15 18 9 12 15 6"/>
                        </svg>
                    </button>
                    <div class="chat-header-avatar" :class="{ 'channel-avatar': chat.type === 'channel' }">
                        {{ chat.type === 'channel' ? '#' : chatTitle.charAt(0).toUpperCase() }}
                    </div>
                    <div class="chat-header-info">
                        <span class="chat-header-name">{{ chatTitle }}</span>
                        <span v-if="chat.type === 'channel'" class="chat-header-sub">канал</span>
                    </div>
                    <button class="btn-icon btn-delete" @click="$emit('delete')" title="Удалить чат" style="margin-left:auto">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>

                <div class="chat-messages" ref="messagesContainer">
                    <div v-if="loadingMessages" class="chat-loading">
                        <span class="spinner"></span>
                    </div>
                    <div
                        v-for="msg in messages"
                        :key="msg.id"
                        class="message"
                        :class="{ 'message-own': msg.senderId === currentUser.id }"
                    >
                        <div class="message-bubble">
                            <span v-if="chat.type === 'channel' && msg.senderId !== currentUser.id" class="message-author">
                                {{ getSenderName(msg.senderId) }}
                            </span>
                            <span class="message-text">{{ msg.text }}</span>
                            <span class="message-time">{{ formatTime(msg.createdAt) }}</span>
                        </div>
                    </div>
                </div>

                <message-input @send="sendMessage" />
            </template>
        </div>
    `,
    props: ['chat', 'messages', 'currentUser', 'users', 'loadingMessages'],
    emits: ['send', 'back', 'delete'],
    setup(props, { emit }) {
        const messagesContainer = Vue.ref(null);

        const chatTitle = Vue.computed(() => {
            if (!props.chat) return '';
            if (props.chat.type === 'channel') return props.chat.name || 'Канал';
            if (props.chat.participants && props.currentUser) {
                const other = props.chat.participants.find(p => p.id !== props.currentUser.id);
                return other ? other.username : 'Чат';
            }
            return 'Чат';
        });

        function getSenderName(senderId) {
            if (!props.users) return senderId;
            const u = props.users.find(u => u.id === senderId);
            return u ? u.username : senderId;
        }

        function formatTime(iso) {
            if (!iso) return '';
            return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        }

        function scrollToBottom() {
            Vue.nextTick(() => {
                const el = messagesContainer.value;
                if (el) el.scrollTop = el.scrollHeight;
            });
        }

        function sendMessage(text) {
            emit('send', text);
        }

        Vue.watch(() => props.messages, () => scrollToBottom(), { deep: true });
        Vue.watch(() => props.chat, () => scrollToBottom());

        Vue.onMounted(() => scrollToBottom());

        return { messagesContainer, chatTitle, getSenderName, formatTime, sendMessage };
    },
};
