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

        this._source.addEventListener('message_edited', (e) => {
            this._emit('message_edited', JSON.parse(e.data));
        });

        this._source.addEventListener('messages_deleted', (e) => {
            this._emit('messages_deleted', JSON.parse(e.data));
        });

        this._source.addEventListener('user_updated', (e) => {
            this._emit('user_updated', JSON.parse(e.data));
        });

        this._source.addEventListener('user_online', (e) => {
            this._emit('user_online', JSON.parse(e.data));
        });

        this._source.addEventListener('user_offline', (e) => {
            this._emit('user_offline', JSON.parse(e.data));
        });

        this._source.onerror = () => {
            this._source.close();
            this._reconnectTimer = setTimeout(() => this.connect(), 3000);
        };
    },

    disconnect() {
        if (this._reconnectTimer) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
        }
        if (this._source) {
            this._source.close();
            this._source = null;
        }
    },

    on(event, handler) {
        if (!this._handlers[event]) this._handlers[event] = [];
        this._handlers[event].push(handler);
    },

    off(event, handler) {
        if (!this._handlers[event]) return;
        this._handlers[event] = this._handlers[event].filter(h => h !== handler);
    },

    _emit(event, data) {
        if (!this._handlers[event]) return;
        this._handlers[event].forEach(h => h(data));
    },
};
