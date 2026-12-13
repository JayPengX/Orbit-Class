// A mocked Orbit Pass session: the calls Orbit Class makes are what's under
// test, not the Worker. Each call is recorded in `calls`; a test changes what
// it needs with Object.assign(session, { … }).
export function passSession(calls = []) {
  return {
    pass: 'ABCDE23456',
    wallet: { settings: {} },
    active: true,
    handlers: {},
    payload: null,
    inbox: [],
    on(name, fn) {
      this.handlers[name] = fn;
      return this;
    },
    async start() {
      calls.push(['start']);
      return { payload: this.payload, inbox: this.inbox };
    },
    async read() {
      calls.push(['read']);
      return { payload: this.payload, inbox: this.inbox };
    },
    async write(body) {
      calls.push(['write', body]);
      if (body.payload) this.payload = body.payload;
      if (body.wallet?.settings) this.wallet = { ...this.wallet, settings: { ...this.wallet.settings, ...body.wallet.settings } };
      return {};
    },
    async merge(sources) {
      calls.push(['merge', sources]);
      return {};
    },
    async op(name, body) {
      calls.push(['op', name, body]);
      if (name === 'share-create') return { key: 'KEY23456', exp: Date.now() + 86_400_000 };
      if (name === 'share-redeem') return { link: 'LINK', payload: this.payload, own: false };
      if (name === 'follow') return { payload: this.payload };
      return {};
    },
    async dropInbox(id) {
      calls.push(['drop', id]);
      this.inbox = this.inbox.filter(item => item.id !== id);
    },
    async ensureToken() {
      return 'TOKEN';
    }
  };
}

// The kit's orbit.mjs, as much as the app asks of it, around that session:
//   vi.mock('#kit/orbit.mjs', () => orbitKit(session));
export const orbitKit = session => ({
  orbitSession: () => session,
  storedAccount: () => 'account',
  schedulePush() {},
  accountSheet() {},
  errorText: error => error.message,
  detectLang: () => 'zh',
  notify() {},
  tabBar: () => ({ select() {} }),
  topActions() {},
  onScreen() {},
  API: ''
});

// The fingerprint of a pass's copy an edit was made on (sync.js's), for seeding a waiting edit.
export const fingerprint = text => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${(h >>> 0).toString(36)}:${text.length}`;
};
