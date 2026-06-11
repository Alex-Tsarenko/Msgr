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
        const searchQuery = ref('');
        const showNewChannel = ref(false);
        const newChannelName = ref('');

        // --- Auth ---
        async function onLogin(u) {
            user.value = u;
            await loadData();
            SSE.connect();
            SSE.on('new_message', handleNewMessage);
            SSE.on('message_edited', handleMessageEdited);
            SSE.on('messages_deleted', handleMessagesDeleted);
            SSE.on('user_updated', handleUserUpdated);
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

        // --- Sidebar items ---
        function chatName(chat) {
            if (!chat.participants || !user.value) return 'Чат';
            const other = chat.participants.find(p => p.id !== user.value.id);
            return other ? other.username : 'Чат';
        }

        const sidebarItems = computed(() => {
            const items = [];
            for (const chat of chats.value) {
                const other = chat.participants
                    ? chat.participants.find(p => p.id !== user.value.id)
                    : null;
                items.push({
                    id: 'chat-' + chat.id,
                    rawId: chat.id,
                    type: 'direct',
                    name: chatName(chat),
                    lastMessage: chat.lastMessage,
                    data: { ...chat, avatarUrl: other?.avatarUrl || null },
                });
            }
            for (const ch of channels.value) {
                if (ch.joined) {
                    items.push({
                        id: 'channel-' + ch.id,
                        rawId: ch.id,
                        type: 'channel',
                        name: ch.name,
                        lastMessage: null,
                        data: ch,
                    });
                }
            }
            return items;
        });

        const searchResults = computed(() => {
            const q = searchQuery.value.trim().toLowerCase();
            if (!q) return [];
            const results = [];
            // Match users (for new chats)
            for (const u of users.value) {
                if (u.id === user.value.id) continue;
                if (u.username.toLowerCase().includes(q)) {
                    results.push({ type: 'user', id: u.id, name: u.username });
                }
            }
            // Match channels not yet joined
            for (const ch of channels.value) {
                if (!ch.joined && ch.name.toLowerCase().includes(q)) {
                    results.push({ type: 'channel', id: ch.id, name: ch.name });
                }
            }
            return results;
        });

        // --- Selection ---
        function selectChat(chat) {
            activeChat.value = { ...chat, type: 'direct' };
            loadMessages();
            searchQuery.value = '';
            if (window.innerWidth < 768) sidebarOpen.value = false;
        }

        function selectChannel(ch) {
            activeChat.value = { ...ch, type: 'channel' };
            loadMessages();
            searchQuery.value = '';
            if (window.innerWidth < 768) sidebarOpen.value = false;
        }

        function selectItem(item) {
            if (item.type === 'direct') {
                selectChat(item.data);
            } else {
                selectChannel(item.data);
            }
        }

        async function selectSearchResult(result) {
            if (result.type === 'user') {
                try {
                    const chat = await Api.createChat(result.id);
                    await loadData();
                    activeChat.value = { ...chat, type: 'direct' };
                    loadMessages();
                } catch (e) {
                    console.error('Failed to create chat:', e);
                }
            } else if (result.type === 'channel') {
                try {
                    await Api.joinChannel(result.id);
                    await loadData();
                    const ch = channels.value.find(c => c.id === result.id);
                    if (ch) {
                        activeChat.value = { ...ch, type: 'channel' };
                        loadMessages();
                    }
                } catch (e) {
                    console.error('Failed to join channel:', e);
                }
            }
            searchQuery.value = '';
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
                if (activeChat.value.type === 'channel') {
                    await Api.leaveChannel(activeChat.value.id);
                } else {
                    await Api.deleteChat(activeChat.value.id);
                }
                activeChat.value = null;
                messages.value = [];
                sidebarOpen.value = true;
                await loadData();
            } catch (e) {
                console.error('Failed to delete/leave:', e);
            }
        }

        // --- Channel creation ---
        async function createChannel() {
            const name = newChannelName.value.trim();
            if (!name) return;
            try {
                const channel = await Api.createChannel(name);
                newChannelName.value = '';
                showNewChannel.value = false;
                await loadData();
                activeChat.value = { ...channel, type: 'channel', joined: true };
                loadMessages();
            } catch (e) {
                console.error('Failed to create channel:', e);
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

        // --- Edit message ---
        async function editMessage({ id, text }) {
            if (!activeChat.value) return;
            try {
                let updated;
                if (activeChat.value.type === 'channel') {
                    updated = await Api.editChannelMessage(activeChat.value.id, id, text);
                } else {
                    updated = await Api.editChatMessage(activeChat.value.id, id, text);
                }
                const idx = messages.value.findIndex(m => m.id === id);
                if (idx !== -1 && updated) {
                    messages.value[idx] = { ...messages.value[idx], ...updated };
                }
            } catch (e) {
                console.error('Failed to edit message:', e);
            }
        }

        // --- Delete messages ---
        async function deleteMessages(ids) {
            if (!activeChat.value || !ids.length) return;
            try {
                let result;
                if (activeChat.value.type === 'channel') {
                    result = await Api.deleteChannelMessages(activeChat.value.id, ids);
                } else {
                    result = await Api.deleteChatMessages(activeChat.value.id, ids);
                }
                const deleted = new Set(result && result.ids ? result.ids : ids);
                messages.value = messages.value.filter(m => !deleted.has(m.id));
            } catch (e) {
                console.error('Failed to delete messages:', e);
            }
        }

        // --- Forward ---
        async function forwardMessage({ fromId, fromType, targetId, targetType }) {
            try {
                let msg;
                if (targetType === 'channel') {
                    msg = await Api.forwardToChannel(targetId, fromId, fromType);
                } else {
                    msg = await Api.forwardToChat(targetId, fromId, fromType);
                }
                if (activeChat.value) {
                    const isSameTarget =
                        (targetType === 'channel' && activeChat.value.type === 'channel' && activeChat.value.id === targetId) ||
                        (targetType === 'direct' && activeChat.value.type === 'direct' && activeChat.value.id === targetId);
                    if (isSameTarget && msg) {
                        const exists = messages.value.some(m => m.id === msg.id);
                        if (!exists) messages.value.push(msg);
                    }
                }
            } catch (e) {
                console.error('Failed to forward message:', e);
            }
        }

        // --- SSE handlers ---
        function handleUserUpdated(updatedUser) {
            const idx = users.value.findIndex(u => u.id === updatedUser.id);
            if (idx !== -1) {
                users.value[idx] = { ...users.value[idx], ...updatedUser };
            }
            if (user.value && user.value.id === updatedUser.id) {
                user.value = { ...user.value, ...updatedUser };
            }
            chats.value.forEach( chat => 
            {
                if( chat.participants )
                {
                    const pIdx = chat.participants.findIndex( p => p.id === updatedUser.id );
                    if( pIdx !== -1 )
                    {
                        chat.participants[pIdx] = { ...chat.participants[pIdx], ...updatedUser };
                    }
                }
            } );
        }

        function handleNewMessage(msg) {
            if (activeChat.value) {
                const isSameChat =
                    (activeChat.value.type === 'direct' && msg.chatId === activeChat.value.id) ||
                    (activeChat.value.type === 'channel' && msg.channelId === activeChat.value.id);
                if (isSameChat) {
                    const exists = messages.value.some(m => m.id === msg.id);
                    if (!exists) messages.value.push(msg);
                }
            }
            if( msg.chatId )
            {
                const chat = chats.value.find( c => c.id === msg.chatId );
                if( chat )
                {
                    chat.lastMessage = msg;
                }
                else
                {
                    loadData();
                }
            }
        }

        function handleMessageEdited(msg) {
            if (!activeChat.value) return;
            const isSameChat =
                (activeChat.value.type === 'direct' && msg.chatId === activeChat.value.id) ||
                (activeChat.value.type === 'channel' && msg.channelId === activeChat.value.id);
            if (isSameChat) {
                const idx = messages.value.findIndex(m => m.id === msg.id);
                if (idx !== -1) {
                    messages.value[idx] = { ...messages.value[idx], ...msg };
                }
            }
        }

        function handleMessagesDeleted({ chatId, channelId, ids }) {
            if (!activeChat.value || !ids) return;
            const isSameChat =
                (activeChat.value.type === 'direct' && chatId === activeChat.value.id) ||
                (activeChat.value.type === 'channel' && channelId === activeChat.value.id);
            if (isSameChat) {
                const deleted = new Set(ids);
                messages.value = messages.value.filter(m => !deleted.has(m.id));
            }
        }

        // --- Avatars ---
        async function uploadUserAvatar(event) {
            const file = event.target.files[0];
            if (!file) return;
            try {
                const updated = await Api.uploadUserAvatar(file);
                user.value = updated;
                await loadData();
            } catch (e) {
                console.error('Failed to upload avatar:', e);
            }
            event.target.value = '';
        }

        async function uploadChannelAvatar(event) {
            const file = event.target.files[0];
            if (!file || !activeChat.value || activeChat.value.type !== 'channel') return;
            try {
                await Api.uploadChannelAvatar(activeChat.value.id, file);
                await loadData();
            } catch (e) {
                console.error('Failed to upload channel avatar:', e);
            }
            event.target.value = '';
        }

        // --- Helpers ---
        function formatTime(iso) {
            if (!iso) return '';
            const d = new Date(iso);
            const now = new Date();
            if (d.toDateString() === now.toDateString()) {
                return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
            }
            return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
        }

        function isActive(item) {
            if (!activeChat.value) return false;
            return activeChat.value.type === item.type && activeChat.value.id === item.rawId;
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
                    SSE.on('message_edited', handleMessageEdited);
                    SSE.on('messages_deleted', handleMessagesDeleted);
                    SSE.on('user_updated', handleUserUpdated);
                }
            } catch (_) {}
        });

        const sidebarWidth = ref(parseInt(localStorage.getItem('sidebarWidth')) || 300);

        function clampSidebar() {
            const maxW = Math.min(600, window.innerWidth - 80);
            sidebarWidth.value = Math.max(200, Math.min(maxW, sidebarWidth.value));
        }
        window.addEventListener('resize', clampSidebar);
        clampSidebar();

        function startResize(e) {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = sidebarWidth.value;
            function onMouseMove(ev) {
                const newWidth = startWidth + (ev.clientX - startX);
                const maxW = Math.min(600, window.innerWidth - 80);
                sidebarWidth.value = Math.max(200, Math.min(maxW, newWidth));
            }
            function onMouseUp() {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                localStorage.setItem('sidebarWidth', sidebarWidth.value);
            }
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        }

        return {
            user,
            users,
            messages,
            activeChat,
            loadingMessages,
            sidebarOpen,
            sidebarWidth,
            searchQuery,
            sidebarItems,
            searchResults,
            chats,
            channels,
            showNewChannel,
            newChannelName,
            onLogin,
            logout,
            createChannel,
            selectItem,
            selectSearchResult,
            goBack,
            sendMessage,
            forwardMessage,
            deleteMessages,
            editMessage,
            deleteActiveChat,
            uploadUserAvatar,
            uploadChannelAvatar,
            formatTime,
            isActive,
            startResize,
        };
    },
    template: `
        <login-form v-if="!user" @login="onLogin" />

        <div v-else class="app-layout">
            <aside class="sidebar" :class="{ open: sidebarOpen }" :style="{ width: sidebarWidth + 'px' }">
                <div class="sidebar-search">
                    <div style="display:flex;gap:8px">
                        <input
                            v-model="searchQuery"
                            type="text"
                            class="search-input"
                            placeholder="Поиск(1) пользователей и каналов..."
                        />
                        <button class="btn-icon" @click="showNewChannel = !showNewChannel" title="Создать канал">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                            </svg>
                        </button>
                    </div>
                    <div v-if="showNewChannel" class="new-chat-panel" style="margin-top:8px">
                        <input
                            v-model="newChannelName"
                            type="text"
                            class="input-channel-name"
                            placeholder="Название канала"
                            @keydown.enter="createChannel"
                        />
                        <button class="btn btn-small btn-primary" @click="createChannel" :disabled="!newChannelName.trim()">Создать</button>
                    </div>
                </div>

                <div v-if="searchQuery.trim()" class="sidebar-content">
                    <div v-if="searchResults.length === 0" class="sidebar-empty">Ничего не найдено</div>
                    <div
                        v-for="r in searchResults"
                        :key="r.type + '-' + r.id"
                        class="chat-item"
                        @click="selectSearchResult(r)"
                    >
                        <div class="chat-avatar" :class="{ 'channel-avatar': r.type === 'channel' }">
                            {{ r.type === 'channel' ? '#' : r.name.charAt(0).toUpperCase() }}
                        </div>
                        <div class="chat-item-body">
                            <div class="chat-item-top">
                                <span class="chat-item-name">{{ r.name }}</span>
                                <span class="chat-item-badge">{{ r.type === 'channel' ? 'канал' : 'пользователь' }}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-else class="sidebar-content">
                    <div v-if="sidebarItems.length === 0" class="sidebar-empty">Нет чатов</div>
                    <div
                        v-for="item in sidebarItems"
                        :key="item.id"
                        class="chat-item"
                        :class="{ active: isActive(item) }"
                        @click="selectItem(item)"
                    >
                        <div class="chat-avatar" :class="{ 'channel-avatar': item.type === 'channel' }">
                            <img v-if="item.data.avatarUrl" :src="item.data.avatarUrl" class="avatar-img" />
                            <span v-else>{{ item.type === 'channel' ? '#' : item.name.charAt(0).toUpperCase() }}</span>
                        </div>
                        <div class="chat-item-body">
                            <div class="chat-item-top">
                                <span class="chat-item-name">{{ item.name }}</span>
                                <span v-if="item.lastMessage" class="chat-item-time">{{ formatTime(item.lastMessage.createdAt) }}</span>
                            </div>
                            <p v-if="item.lastMessage" class="chat-item-last">{{ item.lastMessage.text }}</p>
                        </div>
                    </div>
                </div>

                <div class="sidebar-header">
                    <div class="sidebar-user">
                        <label class="sidebar-user-avatar avatar-upload" title="Изменить аватар">
                            <img v-if="user.avatarUrl" :src="user.avatarUrl" class="avatar-img" />
                            <span v-else>{{ user.username.charAt(0).toUpperCase() }}</span>
                            <input type="file" accept="image/*" hidden @change="uploadUserAvatar" />
                        </label>
                        <span class="sidebar-user-name">{{ user.username }}</span>
                    </div>
                    <button class="btn-icon btn-logout" @click="logout" title="Выйти">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                    </button>
                </div>
            </aside>

            <div class="resize-handle" @mousedown="startResize"></div>

            <main class="main-area">
                <chat-window
                    :chat="activeChat"
                    :messages="messages"
                    :current-user="user"
                    :users="users"
                    :chats="chats"
                    :channels="channels"
                    :loading-messages="loadingMessages"
                    @send="sendMessage"
                    @forward="forwardMessage"
                    @back="goBack"
                    @delete="deleteActiveChat"
                    @delete-messages="deleteMessages"
                    @edit-message="editMessage"
                    @upload-channel-avatar="uploadChannelAvatar"
                />
            </main>
        </div>
    `,
});

app.component('login-form', LoginForm);
app.component('chat-window', ChatWindow);
app.component('message-input', MessageInput);

app.mount('#app');
