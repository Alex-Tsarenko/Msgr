const MessageInput = {
    template: `
        <form class="message-input" @submit.prevent="send">
            <textarea
                ref="textarea"
                v-model="text"
                placeholder="Напишите сообщение..."
                rows="1"
                @keydown.enter.exact.prevent="send"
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
    emits: ['send'],
    setup(props, { emit }) {
        const text = Vue.ref('');
        const sending = Vue.ref(false);
        const textarea = Vue.ref(null);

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

        return { text, sending, textarea, autoResize, send };
    },
};
