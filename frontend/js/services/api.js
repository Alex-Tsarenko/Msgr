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

    // --- Auth ---
    login(username, password) {
        return this.request('POST', '/api/auth/login', { username, password });
    },
    register(username, password) {
        return this.request('POST', '/api/auth/register', { username, password });
    },
    logout() {
        return this.request('POST', '/api/auth/logout');
    },
    me() {
        return this.request('GET', '/api/users/me');
    },

    // --- Users ---
    getUsers() {
        return this.request('GET', '/api/users');
    },

    // --- Chats ---
    getChats() {
        return this.request('GET', '/api/chats');
    },
    createChat(recipientId) {
        return this.request('POST', '/api/chats', { recipientId });
    },
    getChatMessages(chatId, limit = 50, offset = 0) {
        return this.request('GET', `/api/chats/${chatId}/messages?limit=${limit}&offset=${offset}`);
    },
    sendChatMessage(chatId, text) {
        return this.request('POST', `/api/chats/${chatId}/messages`, { text });
    },
    deleteChat(chatId) {
        return this.request('DELETE', `/api/chats/${chatId}`);
    },
    deleteChatMessages(chatId, ids) {
        return this.request('DELETE', `/api/chats/${chatId}/messages`, { ids });
    },
    editChatMessage(chatId, messageId, text) {
        return this.request('PATCH', `/api/chats/${chatId}/messages/${messageId}`, { text });
    },

    // --- Channels ---
    getChannels() {
        return this.request('GET', '/api/channels');
    },
    createChannel(name) {
        return this.request('POST', '/api/channels', { name });
    },
    joinChannel(channelId) {
        return this.request('POST', `/api/channels/${channelId}/join`);
    },
    leaveChannel(channelId) {
        return this.request('POST', `/api/channels/${channelId}/leave`);
    },
    getChannelMessages(channelId, limit = 50, offset = 0) {
        return this.request('GET', `/api/channels/${channelId}/messages?limit=${limit}&offset=${offset}`);
    },
    sendChannelMessage(channelId, text) {
        return this.request('POST', `/api/channels/${channelId}/messages`, { text });
    },
    deleteChannelMessages(channelId, ids) {
        return this.request('DELETE', `/api/channels/${channelId}/messages`, { ids });
    },
    editChannelMessage(channelId, messageId, text) {
        return this.request('PATCH', `/api/channels/${channelId}/messages/${messageId}`, { text });
    },

    // --- Avatars ---
    uploadUserAvatar(file) {
        const formData = new FormData();
        formData.append('file', file);
        return fetch('/api/users/me/avatar', {
            method: 'POST',
            credentials: 'include',
            body: formData,
        }).then(r => {
            if (!r.ok) throw new Error(r.statusText);
            return r.json();
        });
    },
    uploadChannelAvatar(channelId, file) {
        const formData = new FormData();
        formData.append('file', file);
        return fetch(`/api/channels/${channelId}/avatar`, {
            method: 'POST',
            credentials: 'include',
            body: formData,
        }).then(r => {
            if (!r.ok) throw new Error(r.statusText);
            return r.json();
        });
    },

    // --- Messages ---
    getMessage(id, type = 'chat') {
        return this.request('GET', `/api/messages/${id}?type=${type}`);
    },
    forwardToChat(chatId, fromId, fromType) {
        return this.request('POST', `/api/chats/${chatId}/messages/forward`, { fromId, fromType });
    },
    forwardToChannel(channelId, fromId, fromType) {
        return this.request('POST', `/api/channels/${channelId}/messages/forward`, { fromId, fromType });
    },
};
