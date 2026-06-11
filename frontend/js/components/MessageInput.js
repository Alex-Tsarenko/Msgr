const MessageInput = {
    template: `
        <form class="message-input" @submit.prevent="send">
            <div v-if="editing" class="message-input-edit-bar">
                <span class="message-input-edit-label">Редактирование</span>
                <button type="button" class="btn-icon" @click="cancelEdit" title="Отменить">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
            </div>
            <textarea
                ref="textarea"
                v-model="text"
                placeholder="Напишите сообщение..."
                rows="1"
                @keydown.enter.exact.prevent="send"
                @keydown.esc="cancelEdit"
                @input="autoResize"
                :disabled="sending"
            ></textarea>
            <button type="submit" class="btn-send" :disabled="!text.trim() || sending" title="Отправить">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
            </button>
        </form>
    `,
    props: ['editing'],
    emits: ['send', 'cancel-edit'],
    setup(props, { emit }) {
        const text = Vue.ref('');
        const sending = Vue.ref(false);
        const textarea = Vue.ref(null);

        Vue.watch(() => props.editing, (msg) => {
            if (msg) {
                text.value = msg.text;
                Vue.nextTick(() => {
                    autoResize();
                    if (textarea.value) textarea.value.focus();
                });
            } else {
                text.value = '';
                Vue.nextTick(() => autoResize());
            }
        });

        function cancelEdit() {
            if (props.editing) emit('cancel-edit');
        }

        function autoResize() {
            const el = textarea.value;
            if (!el) return;
            el.style.height = 'auto';
            el.style.height = Math.min(el.scrollHeight, 120) + 'px';
        }

        async function send() {
            const msg = text.value.trim();
            if (!msg) return;
            sending.value = true;
            try {
                emit('send', msg);
                text.value = '';
                Vue.nextTick(() => autoResize());
            } finally {
                sending.value = false;
            }
        }

        return { text, sending, textarea, autoResize, send, cancelEdit };
    },
};
