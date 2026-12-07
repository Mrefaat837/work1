/* Router, shell, and the global action registry. */
(function () {
  const S = window.KXStore;
  const { esc, ICONS, toast } = window.KX;
  const app = document.getElementById('app');
  const A = window.KXActions = window.KXActions || {};

  const TITLES = {
    home: ['الرئيسية', 'نظرة سريعة على طلباتك'],
    new: ['طلب صيانة جديد', 'خطوة بخطوة، دقيقتين'],
    orders: ['طلباتي', 'كل طلباتك وحالة كل واحدة'],
    order: ['تفاصيل الطلب', ''],
    account: ['حسابي', ''],
    tech: ['طلباتي', 'الطلبات المسندة إليك'],
    schedule: ['جدولي', 'مواعيدك القادمة'],
    admin: ['لوحة الإدارة', 'حالة المنصة اليوم'],
    adminOrders: ['كل الطلبات', 'إسناد ومتابعة'],
    adminTechs: ['الفنيون', 'الحسابات والحمل'],
    adminServices: ['الخدمات والأسعار', 'أنواع الأجهزة ورسوم الكشف'],
    adminPayments: ['المدفوعات', 'كل عملية دفع وحالتها']
  };

  const NAV = {
    customer: [
      { id: 'home', label: 'الرئيسية', icon: 'home', href: '#/home' },
      { id: 'orders', label: 'طلباتي', icon: 'list', href: '#/orders' },
      { id: 'new', label: 'طلب جديد', icon: 'plus', href: '#/new' },
      { id: 'account', label: 'حسابي', icon: 'user', href: '#/account' }
    ],
    technician: [
      { id: 'tech', label: 'طلباتي', icon: 'wrench', href: '#/tech' },
      { id: 'schedule', label: 'جدولي', icon: 'calendar', href: '#/schedule' },
      { id: 'account', label: 'حسابي', icon: 'user', href: '#/account' }
    ],
    admin: [
      { id: 'admin', label: 'الرئيسية', icon: 'grid', href: '#/admin' },
      { id: 'adminOrders', label: 'الطلبات', icon: 'list', href: '#/admin/orders' },
      { id: 'adminTechs', label: 'الفنيون', icon: 'wrench', href: '#/admin/technicians' },
      { id: 'adminServices', label: 'الخدمات', icon: 'plus', href: '#/admin/services' },
      { id: 'adminPayments', label: 'المدفوعات', icon: 'money', href: '#/admin/payments' }
    ]
  };

  const state = { route: 'login', params: {}, data: null, busy: false };

  function parseHash() {
    const raw = (location.hash || '#/').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    return parts;
  }

  function routeFor(parts) {
    const role = S.role;
    const p0 = parts[0] || '';
    if (!S.isSignedIn()) return { name: p0 === 'register' ? 'register' : 'login', params: {} };
    if (!p0) return { name: role === 'admin' ? 'admin' : role === 'technician' ? 'tech' : 'home', params: {} };
    if (p0 === 'login' || p0 === 'register') return { name: role === 'admin' ? 'admin' : role === 'technician' ? 'tech' : 'home', params: {} };
    if (p0 === 'orders' && parts[1]) return { name: 'order', params: { id: parts[1] } };
    if (p0 === 'new') return { name: 'new', params: {} };
    if (p0 === 'orders') return { name: 'orders', params: {} };
    if (p0 === 'account') return { name: 'account', params: {} };
    if (p0 === 'tech') return { name: 'tech', params: {} };
    if (p0 === 'schedule') return { name: 'schedule', params: {} };
    if (p0 === 'admin') {
      const sub = parts[1];
      if (sub === 'orders') return { name: 'adminOrders', params: {} };
      if (sub === 'technicians') return { name: 'adminTechs', params: {} };
      if (sub === 'services') return { name: 'adminServices', params: {} };
      if (sub === 'payments') return { name: 'adminPayments', params: {} };
      return { name: 'admin', params: {} };
    }
    return { name: role === 'admin' ? 'admin' : role === 'technician' ? 'tech' : 'home', params: {} };
  }

  function header() {
    const u = S.user;
    if (!u) return '';
    const initial = (u.name || '?').trim().charAt(0);
    const avatarCls = u.role === 'admin' ? 'avatar--admin' : u.role === 'technician' ? 'avatar--tech' : '';
    const roleName = u.role === 'admin' ? 'مدير المنصة' : u.role === 'technician' ? 'فني' : 'عميل';
    return `<header class="app-header"><div class="inner">
      <a class="brand" href="#/">
        <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.5 6a4.5 4.5 0 0 0 5.6 5.6L11 20.7a2.8 2.8 0 0 1-4-4l9.1-9.1A4.5 4.5 0 0 0 14.5 6z"/></svg></span>
        <span><span class="brand-name">خدمتك</span><div class="brand-sub">صيانة منزلية موثوقة</div></span>
      </a>
      <span class="header-spacer"></span>
      <div class="header-user">
        <div class="role-chip"><b>${esc(u.name)}</b>${roleName}</div>
        <div class="avatar ${avatarCls}">${esc(initial)}</div>
      </div>
    </div></header>`;
  }

  function nav(activeId) {
    const items = NAV[S.role] || [];
    return `<nav class="nav">${items.map(i =>
      `<a class="nav-item ${i.id === activeId ? 'nav-item--active' : ''}" href="${i.href}">
         ${ICONS[i.icon] || ''}<span>${i.label}</span></a>`).join('')}</nav>`;
  }

  function loading() {
    return '<div class="container"><div class="empty">جارٍ التحميل…</div></div>';
  }

  async function render() {
    const parts = parseHash();
    const route = routeFor(parts);
    state.route = route.name;
    state.params = route.params;

    if (route.name === 'login' || route.name === 'register') {
      app.innerHTML = window.KXViews[route.name]();
      if (route.name === 'login') window.KXViews.onLogin();
      else window.KXViews.onRegister();
      return;
    }

    const navId = { order: S.role === 'admin' ? 'adminOrders' : S.role === 'technician' ? 'tech' : 'orders',
                    new: 'new' }[route.name] || route.name;
    app.innerHTML = header() + nav(navId) + '<main id="main">' + loading() + '</main>';

    try {
      const html = await window.KXViews[route.name](route.params);
      const main = document.getElementById('main');
      if (main) main.innerHTML = html;
      if (window.KXViews['on_' + route.name]) window.KXViews['on_' + route.name](route.params);
    } catch (e) {
      if (e.code === 'AUTH_REQUIRED' || e.code === 'SESSION_EXPIRED' || e.code === 'ACCOUNT_DISABLED') return;
      const main = document.getElementById('main');
      if (main) main.innerHTML = `<div class="container"><div class="card"><div class="card-body">
        <div class="empty">${ICONS.warn}<p>${esc(e.message || 'حصل خطأ غير متوقع')}</p>
        <button class="btn btn--ghost btn--sm" data-act="retry">حاول تاني</button></div></div></div></div>`;
    }
  }

  function refresh() { return render(); }

  A.retry = () => render();
  A.logout = async () => { await S.logout(); location.hash = '#/login'; render(); };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A[el.dataset.act];
    if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
    fn(el.dataset, el);
  });

  window.addEventListener('hashchange', render);
  window.addEventListener('kx:signed-out', (e) => {
    toast(e.detail || 'انتهت الجلسة، سجّل الدخول من جديد', 'err');
    location.hash = '#/login';
    render();
  });

  // Keep the other dashboards in view: re-render quietly when data changes.
  let lastStamp = null;
  setInterval(async () => {
    if (!S.isSignedIn() || document.hidden) return;
    if (['login','register','new'].includes(state.route)) return;
    try {
      const orders = await S.listOrders();
      const stamp = orders.map(o => o.id + o.status + o.updated_at).join('|');
      if (lastStamp && stamp !== lastStamp && ['home','orders','order','tech','schedule','admin','adminOrders','adminPayments'].includes(state.route)) {
        render();
      }
      lastStamp = stamp;
    } catch (e) { /* silent */ }
  }, 8000);

  (async function boot() {
    if (S.isSignedIn()) {
      try { await S.boot(); } catch (e) { /* keep cached session */ }
    }
    if (!location.hash) location.hash = '#/';
    render();
  })();

  window.KXApp = { render, refresh, state };
})();
