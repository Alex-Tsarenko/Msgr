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
                    <label class="chat-header-avatar" :class="{ 'channel-avatar': chat.type === 'channel', 'avatar-upload': chat.type === 'channel' }" :title="chat.type === 'channel' ? 'Изменить аватар канала' : ''">
                        <img v-if="chat.avatarUrl" :src="chat.avatarUrl" class="avatar-img" />
                        <span v-else>{{ chat.type === 'channel' ? '#' : chatTitle.charAt(0).toUpperCase() }}</span>
                        <input v-if="chat.type === 'channel'" type="file" accept="image/*" hidden @change="$emit('upload-channel-avatar', $event)" />
                    </label>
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
                        @mouseenter="hoveredMsg = msg.id"
                        @mouseleave="hoveredMsg = null"
                    >
                        <div v-if="msg.senderId !== currentUser.id" class="message-avatar">
                            <img v-if="getSenderAvatar(msg.senderId)" :src="getSenderAvatar(msg.senderId)" class="avatar-img" />
                            <span v-else>{{ getSenderName(msg.senderId).charAt(0).toUpperCase() }}</span>
                        </div>
                        <div class="message-bubble">
                            <div v-if="msg.forwardedFromId" class="forwarded-header">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="15 17 20 12 15 7"/><path d="M4 20v-5a4 4 0 0 1 4-4h12"/>
                                </svg>
                                <span>Переслано</span>
                            </div>
                            <span v-if="chat.type === 'channel' && msg.senderId !== currentUser.id" class="message-author">
                                {{ getSenderName(msg.senderId) }}
                            </span>
                            <span class="message-text">{{ msg.text }}</span>
                            <span class="message-time">{{ formatTime(msg.createdAt) }}</span>
                        </div>
                        <button
                            v-show="hoveredMsg === msg.id"
                            class="msg-action-btn"
                            @click.stop="openMsgMenu(msg, $event)"
                            title="Переслать"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="15 17 20 12 15 7"/><path d="M4 20v-5a4 4 0 0 1 4-4h12"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <div v-if="msgMenu" class="msg-context-menu" :style="{ top: msgMenu.y + 'px', left: msgMenu.x + 'px' }">
                    <div class="msg-context-item" @click="forwardMsg">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="15 17 20 12 15 7"/><path d="M4 20v-5a4 4 0 0 1 4-4h12"/>
                        </svg>
                        <span>Переслать</span>
                    </div>
                    <div class="msg-context-item" @click="copyLink">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                        </svg>
                        <span>Копировать ссылку</span>
                    </div>
                </div>

                <div v-if="showForwardModal" class="forward-modal-overlay" @click.self="showForwardModal = false">
                    <div class="forward-modal">
                        <div class="forward-modal-header">
                            <span>Переслать в...</span>
                            <button class="btn-icon" @click="showForwardModal = false">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            </button>
                        </div>
                        <div class="forward-modal-list">
                            <div
                                v-for="target in forwardTargets"
                                :key="target.id"
                                class="chat-item"
                                @click="doForward(target)"
                            >
                                <div class="chat-avatar" :class="{ 'channel-avatar': target.type === 'channel' }">
                                    {{ target.type === 'channel' ? '#' : target.name.charAt(0).toUpperCase() }}
                                </div>
                                <div class="chat-item-body">
                                    <span class="chat-item-name">{{ target.name }}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <message-input @send="sendMessage" />
            </template>
        </div>
    `,
    props: ['chat', 'messages', 'currentUser', 'users', 'loadingMessages', 'chats', 'channels'],
    emits: ['send', 'back', 'delete', 'forward', 'upload-channel-avatar'],
    setup(props, { emit }) {
        const messagesContainer = Vue.ref(null);
        const hoveredMsg = Vue.ref(null);
        const msgMenu = Vue.ref(null);
        const selectedMsg = Vue.ref(null);
        const showForwardModal = Vue.ref(false);

        const chatTitle = Vue.computed(() => {
            if (!props.chat) return '';
            if (props.chat.type === 'channel') return props.chat.name || 'Канал';
            if (props.chat.participants && props.currentUser) {
                const other = props.chat.participants.find(p => p.id !== props.currentUser.id);
                return other ? other.username : 'Чат';
            }
            return 'Чат';
        });

        const forwardTargets = Vue.computed(() => {
            const targets = [];
            if (props.chats) {
                for (const c of props.chats) {
                    const other = c.participants
                        ? c.participants.find(p => p.id !== props.currentUser.id)
                        : null;
                    targets.push({
                        id: c.id,
                        type: 'direct',
                        name: other ? other.username : 'Чат',
                    });
                }
            }
            if (props.channels) {
                for (const ch of props.channels) {
                    if (ch.joined) {
                        targets.push({ id: ch.id, type: 'channel', name: ch.name });
                    }
                }
            }
            return targets;
        });

        function getSenderName(senderId) {
            if (!props.users) return senderId;
            const u = props.users.find(u => u.id === senderId);
            return u ? u.username : senderId;
        }

        function getSenderAvatar(senderId) {
            if (!props.users) return null;
            const u = props.users.find(u => u.id === senderId);
            return u ? u.avatarUrl : null;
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

        function openMsgMenu(msg, event) {
            selectedMsg.value = msg;
            const rect = event.currentTarget.getBoundingClientRect();
            const container = messagesContainer.value?.getBoundingClientRect() || { top: 0, left: 0 };
            msgMenu.value = {
                x: rect.left - container.left,
                y: rect.bottom - container.top,
            };
        }

        function closeMsgMenu() {
            msgMenu.value = null;
            selectedMsg.value = null;
        }

        function forwardMsg() {
            showForwardModal.value = true;
            msgMenu.value = null;
        }

        function copyLink() {
            if (!selectedMsg.value || !props.chat) return;
            const fromType = props.chat.type === 'channel' ? 'channel' : 'chat';
            const link = `msgref:${fromType}:${selectedMsg.value.id}`;
            navigator.clipboard.writeText(link).catch(() => {});
            closeMsgMenu();
        }

        function doForward(target) {
            if (!selectedMsg.value || !props.chat) return;
            const fromType = props.chat.type === 'channel' ? 'channel' : 'chat';
            emit('forward', {
                fromId: selectedMsg.value.id,
                fromType,
                targetId: target.id,
                targetType: target.type,
            });
            showForwardModal.value = false;
            closeMsgMenu();
        }

        function handleClickOutside(e) {
            if (msgMenu.value) closeMsgMenu();
        }

        Vue.watch(() => props.messages, () => scrollToBottom(), { deep: true });
        Vue.watch(() => props.chat, () => scrollToBottom());

        Vue.onMounted(() => {
            scrollToBottom();
            document.addEventListener('click', handleClickOutside);
        });

        Vue.onUnmounted(() => {
            document.removeEventListener('click', handleClickOutside);
        });

        return {
            messagesContainer, chatTitle, getSenderName, getSenderAvatar, formatTime, sendMessage,
            hoveredMsg, msgMenu, selectedMsg, showForwardModal, forwardTargets,
            openMsgMenu, forwardMsg, copyLink, doForward,
        };
    },
};
