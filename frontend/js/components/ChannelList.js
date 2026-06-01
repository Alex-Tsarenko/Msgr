const ChannelList = {
    template: `
        <div class="channel-list">
            <div class="sidebar-section-header">
                <span>Каналы</span>
                <button class="btn-icon" @click="showNewChannel = !showNewChannel" title="Новый канал">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                </button>
            </div>

            <div v-if="showNewChannel" class="new-chat-panel">
                <input
                    v-model="channelName"
                    type="text"
                    placeholder="Название канала"
                    class="input-channel-name"
                    @keydown.enter="createChannel"
                />
                <button class="btn btn-small btn-primary" @click="createChannel" :disabled="!channelName.trim()">Создать</button>
            </div>

            <div v-if="channels.length === 0" class="sidebar-empty">Нет каналов</div>

            <div
                v-for="ch in channels"
                :key="ch.id"
                class="chat-item"
                :class="{ active: activeChat && activeChat.id === ch.id && activeChat.type === 'channel' }"
                @click="ch.joined ? $emit('select', ch) : null"
            >
                <div class="chat-avatar channel-avatar">#</div>
                <div class="chat-item-body">
                    <div class="chat-item-top">
                        <span class="chat-item-name">{{ ch.name }}</span>
                        <button
                            v-if="!ch.joined"
                            class="btn btn-small btn-primary"
                            @click.stop="joinChannel(ch)"
                        >Подписаться</button>
                        <button
                            v-else
                            class="btn btn-small btn-secondary"
                            @click.stop="leaveChannel(ch)"
                        >Отписаться</button>
                    </div>
                </div>
            </div>
        </div>
    `,
    props: ['channels', 'activeChat'],
    emits: ['select', 'created', 'updated'],
    setup(props, { emit }) {
        const showNewChannel = Vue.ref(false);
        const channelName = Vue.ref('');

        async function createChannel() {
            const name = channelName.value.trim();
            if (!name) return;
            try {
                await Api.createChannel(name);
                channelName.value = '';
                showNewChannel.value = false;
                emit('created');
            } catch (e) {
                console.error('Failed to create channel:', e);
            }
        }

        async function joinChannel(ch) {
            try {
                await Api.joinChannel(ch.id);
                emit('updated');
            } catch (e) {
                console.error('Failed to join channel:', e);
            }
        }

        async function leaveChannel(ch) {
            try {
                await Api.leaveChannel(ch.id);
                emit('updated');
            } catch (e) {
                console.error('Failed to leave channel:', e);
            }
        }

        return { showNewChannel, channelName, createChannel, joinChannel, leaveChannel };
    },
};
