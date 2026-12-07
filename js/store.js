/* Session + the client-side service layer. The UI never talks to the
   database directly: every call goes through here, and every rule that
   matters is enforced again inside the database functions. */
(function () {
  const TOKEN_KEY = 'kx_token';
  const USER_KEY = 'kx_user';
  const { rpc, ApiError } = window.KXApi;

  const state = {
    token: localStorage.getItem(TOKEN_KEY) || null,
    user: null
  };

  try { state.user = JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (e) { state.user = null; }

  function setSession(session) {
    state.token = session ? session.token : null;
    state.user = session ? session.user : null;
    if (session) {
      localStorage.setItem(TOKEN_KEY, session.token);
      localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }

  async function call(fn, params) {
    const body = Object.assign({}, params || {});
    if (state.token) body.p_token = state.token;
    try {
      return await rpc(fn, body);
    } catch (e) {
      if (e.code === 'AUTH_REQUIRED' || e.code === 'SESSION_EXPIRED') {
        setSession(null);
        window.dispatchEvent(new CustomEvent('kx:signed-out', { detail: e.message }));
      }
      throw e;
    }
  }

  const S = {
    state,
    get user() { return state.user; },
    get token() { return state.token; },
    get role() { return state.user ? state.user.role : null; },
    isSignedIn() { return !!(state.token && state.user); },

    async boot() {
      if (!state.token) return null;
      try {
        const res = await rpc('kx_me', { p_token: state.token });
        state.user = res.user;
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        return res.user;
      } catch (e) {
        if (e.code === 'AUTH_REQUIRED' || e.code === 'SESSION_EXPIRED' || e.code === 'ACCOUNT_DISABLED') {
          setSession(null);
          return null;
        }
        throw e;
      }
    },

    async login(phone, password) {
      const res = await rpc('kx_login', { p_phone: phone, p_password: password });
      setSession(res);
      return res.user;
    },

    async register(name, phone, password, address) {
      const res = await rpc('kx_register', { p_name: name, p_phone: phone, p_password: password, p_address: address || null });
      setSession(res);
      return res.user;
    },

    async logout() {
      try { if (state.token) await rpc('kx_logout', { p_token: state.token }); } catch (e) { /* token may already be dead */ }
      setSession(null);
    },

    /* catalog */
    serviceTypes() { return call('kx_service_types', {}); },
    saveServiceType(payload) { return call('kx_admin_save_service_type', payload); },

    /* orders */
    createOrder(payload) { return call('kx_create_order', payload); },
    listOrders(status) { return call('kx_list_orders', { p_status: status || null }); },
    getOrder(id) { return call('kx_get_order', { p_order_id: id }); },
    cancelOrder(id, reason) { return call('kx_cancel_order', { p_order_id: id, p_reason: reason }); },

    /* technician */
    accept(id) { return call('kx_tech_accept', { p_order_id: id }); },
    reject(id, reason) { return call('kx_tech_reject', { p_order_id: id, p_reason: reason }); },
    onTheWay(id) { return call('kx_tech_on_the_way', { p_order_id: id }); },
    arrived(id) { return call('kx_tech_arrived', { p_order_id: id }); },
    startRepair(id) { return call('kx_tech_start', { p_order_id: id }); },
    submitQuote(id, amount, notes) { return call('kx_tech_submit_quote', { p_order_id: id, p_amount: amount, p_notes: notes || null }); },
    complete(id, noCharge) { return call('kx_tech_complete', { p_order_id: id, p_no_charge: !!noCharge }); },

    /* customer */
    decideQuote(id, approve, reason) { return call('kx_customer_decide_quote', { p_order_id: id, p_approve: !!approve, p_reason: reason || null }); },
    pay(id, kind, card) { return call('kx_pay', { p_order_id: id, p_kind: kind, p_card_number: card }); },

    /* admin */
    assignOptions(id) { return call('kx_admin_assign_options', { p_order_id: id }); },
    assignOrder(id, techId) { return call('kx_admin_assign_order', { p_order_id: id, p_technician_id: techId }); },
    listUsers() { return call('kx_admin_list_users', {}); },
    createTechnician(payload) { return call('kx_admin_create_technician', payload); },
    setUserActive(id, active) { return call('kx_admin_set_user_active', { p_user_id: id, p_active: !!active }); },
    report() { return call('kx_admin_report', {}); }
  };

  window.KXStore = S;
  window.KXApiError = ApiError;
})();
