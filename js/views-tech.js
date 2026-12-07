/* Technician: my orders and my schedule. */
(function () {
  const S = window.KXStore;
  const K = window.KX;
  const { esc, money, fmtDay, fmtTime, relTime, pill, ICONS, toast } = K;
  const A = window.KXActions = window.KXActions || {};
  const V = window.KXViews;

  function card(o, showActions) {
    return `<div class="order-card" style="cursor:default">
      <div class="order-top"><span class="order-code">${esc(o.code)}</span><span class="header-spacer"></span>${pill(o.status, 'technician')}</div>
      <a href="#/orders/${o.id}" style="text-decoration:none;color:inherit">
        <div class="order-title">${esc(o.device_name)}${o.fault ? ' · ' + esc(o.fault) : ''}</div>
        <div class="order-meta">
          <span>${ICONS.clock}${esc(fmtDay(o.slot.date))} · ${esc(fmtTime(o.slot.start))}</span>
          <span>${ICONS.pin}${esc(o.area || o.address)}</span>
          <span>${ICONS.user}${esc(o.customer ? o.customer.name : '')}</span>
        </div>
      </a>
      ${showActions && o.status === 'assigned' ? `<div class="btn-row" style="margin-top:12px">
        <button class="btn btn--primary btn--sm" data-act="techAccept" data-id="${o.id}">قبول</button>
        <button class="btn btn--danger btn--sm" data-act="techReject" data-id="${o.id}">رفض</button></div>` : ''}
      ${showActions && o.status === 'accepted' ? `<div class="btn-row" style="margin-top:12px">
        <button class="btn btn--primary btn--sm" data-act="techWay" data-id="${o.id}">أنا في الطريق</button>
        <a class="btn btn--ghost btn--sm" href="#/orders/${o.id}">التفاصيل</a></div>` : ''}
      ${showActions && o.status === 'on_the_way' ? `<div class="btn-row" style="margin-top:12px">
        <button class="btn btn--soft btn--sm" data-act="techArrived" data-id="${o.id}">وصلت</button>
        <button class="btn btn--primary btn--sm" data-act="techStart" data-id="${o.id}">بدء الإصلاح</button></div>` : ''}
    </div>`;
  }

  V.tech = async function () {
    const orders = await S.listOrders();
    const active = orders.filter(o => !['completed','canceled'].includes(o.status));
    const needAction = active.filter(o => ['assigned','accepted','on_the_way','in_progress','awaiting_approval'].includes(o.status));
    const done = orders.filter(o => o.status === 'completed');
    const today = new Date().toISOString().slice(0, 10);
    const todayOrders = active.filter(o => o.slot.date === today);
    const earned = orders.reduce((sum, o) => sum + Number(o.total_paid || 0), 0);

    return `<div class="container">
      <div class="page-head"><div><h1 class="page-title">أهلًا ${esc((S.user.name||'').split(' ')[0])}</h1>
        <p class="page-sub">${active.length} طلب شغال · ${todayOrders.length} النهاردة</p></div></div>

      <div class="stat-strip">
        <div class="kpi"><div class="kpi-label">طلبات شغالة</div><div class="kpi-value">${active.length}</div></div>
        <div class="kpi"><div class="kpi-label">مكتملة</div><div class="kpi-value">${done.length}</div></div>
        <div class="kpi"><div class="kpi-label">إجمالي التحصيل</div><div class="kpi-value" style="font-size:19px">${money(earned)}</div></div>
      </div>

      ${needAction.length ? `<div class="section-title">محتاج إجراء منك</div>${needAction.map(o => card(o, true)).join('')}`
        : `<div class="section-title">محتاج إجراء منك</div><div class="card"><div class="empty">${ICONS.check}<p>مفيش حاجة مستنية منك دلوقتي.</p></div></div>`}

      ${done.length ? `<div class="section-title">آخر الطلبات المكتملة</div>${done.slice(0, 3).map(o => card(o, false)).join('')}` : ''}
    </div>`;
  };

  V.schedule = async function () {
    const orders = await S.listOrders();
    const upcoming = orders.filter(o => !['completed','canceled'].includes(o.status))
      .sort((a, b) => (a.slot.date + a.slot.start).localeCompare(b.slot.date + b.slot.start));
    const groups = {};
    upcoming.forEach(o => { (groups[o.slot.date] = groups[o.slot.date] || []).push(o); });

    const days = Object.keys(groups).sort();
    return `<div class="container">
      <div class="page-head"><div><h1 class="page-title">جدولي</h1><p class="page-sub">${upcoming.length} موعد قادم</p></div></div>
      ${days.map(d => `
        <div class="section-title">${esc(fmtDay(d))}</div>
        ${groups[d].sort((a,b)=>a.slot.start.localeCompare(b.slot.start)).map(o => `
          <a class="order-card" href="#/orders/${o.id}">
            <div class="between"><b>${esc(fmtTime(o.slot.start))} – ${esc(fmtTime(o.slot.end))}</b>${pill(o.status, 'technician')}</div>
            <div class="order-title" style="margin-top:6px">${esc(o.device_name)} · ${esc(o.customer ? o.customer.name : '')}</div>
            <div class="order-meta"><span>${ICONS.pin}${esc(o.address)}</span><span class="order-code">${esc(o.code)}</span></div>
          </a>`).join('')}`).join('') || `<div class="card"><div class="empty">${ICONS.calendar}<p>مفيش مواعيد قادمة.</p></div></div>`}
    </div>`;
  };
})();
