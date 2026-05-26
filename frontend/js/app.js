const { createApp, ref, reactive, computed, onMounted, watch } = Vue;

const app = createApp({
    setup() {
        const user = ref(null);
        const chats = ref([]);
        const channels = ref([]);
        const users = ref([]);
        const messages = ref([]);
        const activeChat = ref(null);
        const loadingMessages = ref(false);
        const sidebarOpen = ref(true);

        // --- Auth ---
        async function onLogin(u) {
            user.value = u;
            await loadData();
            SSE.connect();
            SSE.on('new_message', handleNewMessage);
        }

        async function logout() {
            try { await Api.logout(); } catch (_) {}
            SSE.disconnect();
            user.value = null;
            chats.value = [];
            channels.value = [];
            messages.value = [];
            activeChat.value = null;
        }

        // --- Data loading ---
        async function loadData() {
            try {
                const [c, ch, u] = await Promise.all([
                    Api.getChats(),
                    Api.getChannels(),
                    Api.getUsers(),
                ]);
                chats.value = c;
                channels.value = ch;
                users.value = u;
            } catch (e) {
                console.error('Failed to load data:', e);
            }
        }

        async function loadMessages() {
            if (!activeChat.value) return;
            loadingMessages.value = true;
            try {
                if (activeChat.value.type === 'channel') {
                    messages.value = await Api.getChannelMessages(activeChat.value.id);
                } else {
                    messages.value = await Api.getChatMessages(activeChat.value.id);
                }
            } catch (e) {
                console.error('Failed to load messages:', e);
                messages.value = [];
            } finally {
                loadingMessages.value = false;
            }
        }

        // --- Chat selection ---
        function selectChat(chat) {
            activeChat.value = { ...chat, type: 'direct' };
            loadMessages();
            if (window.innerWidth < 768) sidebarOpen.value = false;
        }

        function selectChannel(ch) {
            activeChat.value = { ...ch, type: 'channel' };
            loadMessages();
            if (window.innerWidth < 768) sidebarOpen.value = false;
        }

        function goBack() {
            activeChat.value = null;
            messages.value = [];
            sidebarOpen.value = true;
        }

        async function deleteActiveChat() {
            if (!activeChat.value) return;
            try {
                await Api.deleteChat(activeChat.value.id);
                activeChat.value = null;
                messages.value = [];
                sidebarOpen.value = true;
                const c = await Api.getChats();
                chats.value = c;
            } catch (e) {
                console.error('Failed to delete chat:', e);
            }
        }

        // --- Sending ---
        async function sendMessage(text) {
            if (!activeChat.value) return;
            try {
                let msg;
                if (activeChat.value.type === 'channel') {
                    msg = await Api.sendChannelMessage(activeChat.value.id, text);
                } else {
                    msg = await Api.sendChatMessage(activeChat.value.id, text);
                }
                if (msg) messages.value.push(msg);
            } catch (e) {
                console.error('Failed to send message:', e);
            }
        }

        // --- SSE handler ---
        function handleNewMessage(msg) {
            // Update messages if same chat is open
            if (activeChat.value) {
                const isSameChat =
                    (activeChat.value.type === 'direct' && msg.chatId === activeChat.value.id) ||
                    (activeChat.value.type === 'channel' && msg.channelId === activeChat.value.id);
                if (isSameChat) {
                    const exists = messages.value.some(m => m.id === msg.id);
                    if (!exists) messages.value.push(msg);
                }
            }
            // Always refresh chat list to update lastMessage
            loadData();
        }

        // --- Chat / Channel created ---
        async function onChatCreated() {
            const c = await Api.getChats();
            chats.value = c;
        }

        async function onChannelCreated() {
            const ch = await Api.getChannels();
            channels.value = ch;
        }

        // --- Auto-login ---
        onMounted(async () => {
            try {
                const me = await Api.me();
                if (me && me.id) {
                    user.value = me;
                    await loadData();
                    SSE.connect();
                    SSE.on('new_message', handleNewMessage);
                }
            } catch (_) {}
        });

        return {
            user,
            chats,
            channels,
            users,
            messages,
            activeChat,
            loadingMessages,
            sidebarOpen,
            onLogin,
            logout,
            selectChat,
            selectChannel,
            goBack,
            sendMessage,
            deleteActiveChat,
            onChatCreated,
            onChannelCreated,
        };
    },
    template: `
        <login-form v-if="!user" @login="onLogin" />

        <div v-else class="app-layout">
            <aside class="sidebar" :class="{ open: sidebarOpen }">
                <div class="sidebar-header">
                    <h2 class="sidebar-title">Мессенджер</h2>
                    <button class="btn-icon btn-logout" @click="logout" title="Выйти">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                    </button>
                </div>

                <div class="sidebar-user">
                    <div class="sidebar-user-avatar">{{ user.username.charAt(0).toUpperCase() }}</div>
                    <span class="sidebar-user-name">{{ user.username }}</span>
                </div>

                <div class="sidebar-content">
                    <chat-list
                        :chats="chats"
                        :active-chat="activeChat"
                        :current-user="user"
                        :users="users"
                        @select="selectChat"
                        @created="onChatCreated"
                    />
                    <channel-list
                        :channels="channels"
                        :active-chat="activeChat"
                        @select="selectChannel"
                        @created="onChannelCreated"
                    />
                </div>
            </aside>

            <main class="main-area">
                <chat-window
                    :chat="activeChat"
                    :messages="messages"
                    :current-user="user"
                    :users="users"
                    :loading-messages="loadingMessages"
                    @send="sendMessage"
                    @back="goBack"
                    @delete="deleteActiveChat"
                />
            </main>
        </div>
    `,
});

app.component('login-form', LoginForm);
app.component('chat-list', ChatList);
app.component('channel-list', ChannelList);
app.component('chat-window', ChatWindow);
app.component('message-input', MessageInput);

app.mount('#app');
