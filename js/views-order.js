/* One order, seen by whoever is allowed to see it. */
(function () {
  const S = window.KXStore;
  const K = window.KX;
  const { esc, money, fmtDay, fmtTime, fmtDateTime, relTime, pill, ICONS, toast, modal, closeModal, confirmDialog, promptReason, statusMeta } = K;
  const A = window.KXActions = window.KXActions || {};
  const V = window.KXViews;

  const EV = {
    created: 'تم إنشاء الطلب', assigned: 'إسناد لفني', reassigned: 'إعادة إسناد',
    accepted: 'قبول الطلب', rejected: 'رفض الطلب', on_the_way: 'الفني في الطريق',
    arrived: 'وصول الفني', started: 'بدء الإصلاح', quote: 'عرض تكلفة',
    approved: 'موافقة على التكلفة', declined: 'رفض التكلفة', payment: 'دفعة',
    completed: 'إغلاق الطلب', canceled: 'إلغاء الطلب'
  };

  function stepper(o) {
    if (o.status === 'canceled') {
      return `<div class="stepper"><div class="step step--cancel"><span class="step-dot">${ICONS.warn}</span>
        <div><div class="step-label">تم إلغاء الطلب</div><div class="muted small">${esc(o.cancel_reason || '')}</div></div></div></div>`;
    }
    const current = statusMeta(o.status, S.role).step;
    return `<div class="stepper">${K.STEPS.map((s, i) => {
      const m = statusMeta(s, S.role);
      const cls = i < current ? 'step--done' : i === current ? 'step--current' : '';
      return `<div class="step ${cls}"><span class="step-dot">${i < current ? ICONS.check : ''}</span>
        <span class="step-line"></span><div class="step-label">${esc(m.label)}</div></div>`;
    }).join('')}</div>`;
  }

  function paymentRows(o) {
    const rows = [];
    const insp = o.payments.filter(p => p.kind === 'inspection');
    const rep = o.payments.filter(p => p.kind === 'repair');
    const refund = o.payments.filter(p => p.kind === 'refund');
    const last = (arr) => arr.length ? arr[arr.length - 1] : null;

    const line = (label, amount, p) => {
      const status = !p ? '<span class="chip">لم تُدفع</span>'
        : p.status === 'paid' ? '<span class="chip chip--ok">مدفوعة</span>'
        : p.status === 'refunded' ? '<span class="chip chip--warn">مستردة</span>'
        : '<span class="chip chip--bad">مرفوضة</span>';
      return `<div class="kv"><span>${label}</span><b>${money(amount)} ${status}</b></div>`;
    };

    rows.push(line('رسوم الكشف', o.inspection_fee, last(insp)));
    if (o.repair_cost != null) rows.push(line('تكلفة الإصلاح', o.repair_cost, last(rep)));
    if (refund.length) rows.push(`<div class="kv"><span>مسترد</span><b>${money(Math.abs(Number(refund[0].amount)))} <span class="chip chip--warn">تم الاسترداد</span></b></div>`);
    return rows.join('');
  }

  V.order = async function (params) {
    const o = await S.getOrder(params.id);
    const role = S.role;
    const isCustomer = role === 'customer';
    const isTech = role === 'technician';
    const isAdmin = role === 'admin';
    const closed = ['completed','canceled'].includes(o.status);

    /* ---- actions ---- */
    let actions = '';
    if (isCustomer) {
      if (o.status === 'awaiting_approval' && o.quote_status === 'pending') {
        actions += `<div class="note-box note-box--warn" style="margin-bottom:12px">الفني قدّر تكلفة الإصلاح بـ <b>${money(o.repair_cost)}</b>. راجعها قبل ما يبدأ.</div>
          <div class="btn-row"><button class="btn btn--primary" data-act="custApprove" data-id="${o.id}">موافق على التكلفة</button>
          <button class="btn btn--danger" data-act="custReject" data-id="${o.id}">رفض التكلفة</button></div>`;
      }
      if (!o.paid_inspection && !closed) {
        actions += `<button class="btn btn--primary btn--block" data-act="payInspection" data-id="${o.id}" data-amount="${o.inspection_fee}" style="margin-top:10px">ادفع رسوم الكشف ${money(o.inspection_fee)}</button>`;
      }
      if (o.quote_status === 'approved' && !o.paid_repair && !closed && Number(o.repair_cost) > 0) {
        actions += `<button class="btn btn--primary btn--block" data-act="payRepair" data-id="${o.id}" data-amount="${o.repair_cost}" style="margin-top:10px">ادفع تكلفة الإصلاح ${money(o.repair_cost)}</button>`;
      }
      if (['new','assigned','accepted'].includes(o.status)) {
        actions += `<button class="btn btn--ghost btn--block" data-act="custCancel" data-id="${o.id}" style="margin-top:10px">إلغاء الطلب</button>`;
      }
    }
    if (isTech) {
      if (o.status === 'assigned') {
        actions += `<div class="btn-row"><button class="btn btn--primary" data-act="techAccept" data-id="${o.id}">قبول الطلب</button>
          <button class="btn btn--danger" data-act="techReject" data-id="${o.id}">رفض الطلب</button></div>`;
      }
      if (o.status === 'accepted') actions += `<button class="btn btn--primary btn--block" data-act="techWay" data-id="${o.id}">أنا في الطريق</button>`;
      if (o.status === 'on_the_way') {
        actions += `${o.arrival_at ? `<div class="note-box" style="margin-bottom:10px">وصلت للعميل ${esc(fmtDateTime(o.arrival_at))}</div>` : `<button class="btn btn--soft btn--block" data-act="techArrived" data-id="${o.id}" style="margin-bottom:10px">وصلت للعميل</button>`}
          <button class="btn btn--primary btn--block" data-act="techStart" data-id="${o.id}">بدء الإصلاح</button>`;
      }
      if (o.status === 'in_progress') {
        actions += `<button class="btn btn--primary btn--block" data-act="techQuote" data-id="${o.id}">إرسال تكلفة الإصلاح للعميل</button>
          <button class="btn btn--ghost btn--block" data-act="techCompleteFree" data-id="${o.id}" style="margin-top:8px">إنهاء بدون تكلفة إصلاح</button>`;
      }
      if (o.status === 'awaiting_approval' || (o.status === 'in_progress' && o.repair_cost != null)) {
        actions += `<button class="btn btn--primary btn--block" data-act="techComplete" data-id="${o.id}" style="margin-top:8px">إنهاء وإغلاق الطلب</button>`;
      }
    }
    if (isAdmin && !closed) {
      actions += `<button class="btn btn--primary btn--block" data-act="openAssign" data-id="${o.id}">${o.technician ? 'إعادة إسناد لفني آخر' : 'إسناد لفني'}</button>`;
      actions += `<button class="btn btn--ghost btn--block" data-act="adminCancel" data-id="${o.id}" style="margin-top:8px">إلغاء الطلب</button>`;
    }

    const photo = o.photo ? `<div class="photo-preview" style="margin-top:12px"><img src="${o.photo}" alt="صورة العطل"></div>` : '';

    return `<div class="container">
      <div class="page-head">
        <button class="btn btn--ghost btn--sm" data-act="back">${ICONS.back}</button>
        <div><h1 class="page-title">${esc(o.device_name)}</h1><p class="page-sub">${esc(o.code)} · ${esc(relTime(o.created_at))}</p></div>
        <span class="spacer"></span>${pill(o.status, role)}
      </div>

      <div class="grid-2">
        <div>
          <div class="card"><div class="card-head"><h3>حالة الطلب</h3></div><div class="card-body">${stepper(o)}</div></div>

          <div class="card"><div class="card-head"><h3>تفاصيل الطلب</h3></div><div class="card-body">
            <div class="kv"><span>الجهاز</span><b>${esc(o.device_name)}${o.fault ? ' — ' + esc(o.fault) : ''}</b></div>
            <div class="kv"><span>الوصف</span><b style="max-width:62%">${esc(o.description)}</b></div>
            <div class="kv"><span>الموعد</span><b>${esc(fmtDay(o.slot.date))} · ${esc(fmtTime(o.slot.start))} – ${esc(fmtTime(o.slot.end))}</b></div>
            <div class="kv"><span>العنوان</span><b style="max-width:62%">${esc(o.address)}${o.area ? ' — ' + esc(o.area) : ''}${o.address_notes ? '<br><small class="muted">' + esc(o.address_notes) + '</small>' : ''}</b></div>
            ${!isCustomer && o.customer ? `<div class="kv"><span>العميل</span><b>${esc(o.customer.name)}<br><small class="muted" dir="ltr">${esc(o.customer.phone)}</small></b></div>` : ''}
            ${o.technician ? `<div class="kv"><span>الفني</span><b>${esc(o.technician.name)}<br><small class="muted" dir="ltr">${esc(o.technician.phone)}</small></b></div>`
              : `<div class="kv"><span>الفني</span><b class="muted">لم يُسند بعد</b></div>`}
            ${o.is_late ? `<div class="note-box note-box--bad" style="margin-top:12px">الموعد فات والطلب لسه مفتوح.</div>` : ''}
            ${photo}
          </div></div>

          <div class="card"><div class="card-head"><h3>المدفوعات</h3><span class="spacer"></span><span class="muted small">الإجمالي ${money(o.total_paid)}</span></div>
            <div class="card-body">${paymentRows(o)}</div></div>
        </div>

        <div>
          ${actions ? `<div class="card"><div class="card-head"><h3>${isTech ? 'الخطوة التالية' : 'إجراءات'}</h3></div><div class="card-body">${actions}</div></div>` : ''}

          ${o.repair_cost != null ? `<div class="card"><div class="card-head"><h3>تكلفة الإصلاح</h3><span class="spacer"></span>
            <span class="chip ${o.quote_status === 'approved' ? 'chip--ok' : o.quote_status === 'rejected' ? 'chip--bad' : 'chip--warn'}">${
              o.quote_status === 'approved' ? 'تمت الموافقة' : o.quote_status === 'rejected' ? 'مرفوضة' : 'بانتظار الموافقة'}</span></div>
            <div class="card-body">
              <div class="price" style="font-size:22px;margin-bottom:6px">${money(o.repair_cost)}</div>
              ${o.repair_notes ? `<p class="muted">${esc(o.repair_notes)}</p>` : ''}
              ${o.quote_rejection_reason ? `<div class="note-box note-box--bad" style="margin-top:10px">سبب الرفض: ${esc(o.quote_rejection_reason)}</div>` : ''}
            </div></div>` : ''}

          <div class="card"><div class="card-head"><h3>سجل الطلب</h3></div><div class="card-body">
            <div class="timeline">${o.events.slice().reverse().map(e => `
              <div class="tl-item ${['payment','completed','approved','canceled','quote'].includes(e.type) ? 'tl-item--hot' : ''}">
                <span class="tl-dot"></span><span class="tl-line"></span>
                <div class="tl-body">
                  <div class="tl-title">${esc(EV[e.type] || e.type)}</div>
                  <div class="tl-meta">${esc(e.actor_name || 'النظام')} · ${esc(fmtDateTime(e.at))}</div>
                  ${e.note ? `<div class="tl-note">${esc(e.note)}</div>` : ''}
                </div></div>`).join('')}</div>
          </div></div>
        </div>
      </div>
    </div>`;
  };

  /* ------------------------------------------------------------- actions -- */
  async function run(promise, okMsg) {
    try {
      await promise;
      if (okMsg) toast(okMsg);
      window.KXApp.render();
    } catch (e) { toast(e.message, 'err'); }
  }

  A.back = () => history.back();

  A.payInspection = (d) => window.KXPay(d.id, 'inspection', Number(d.amount));
  A.payRepair = (d) => window.KXPay(d.id, 'repair', Number(d.amount));

  A.custApprove = async (d) => {
    const yes = await confirmDialog('الموافقة على التكلفة', 'هل توافق على تكلفة الإصلاح؟ بعد الموافقة الفني بيكمل الشغل.', 'موافق');
    if (!yes) return;
    run(S.decideQuote(d.id, true), 'تمت الموافقة على التكلفة');
  };

  A.custReject = async (d) => {
    const reason = await promptReason('رفض التكلفة', 'اكتب سبب الرفض للفني', 'إرسال الرفض');
    if (!reason) return;
    run(S.decideQuote(d.id, false, reason), 'تم إرسال الرفض');
  };

  A.custCancel = async (d) => {
    const reason = await promptReason('إلغاء الطلب', 'اكتب سبب الإلغاء', 'إلغاء الطلب');
    if (!reason) return;
    run(S.cancelOrder(d.id, reason), 'تم إلغاء الطلب');
  };

  A.adminCancel = A.custCancel;

  A.techAccept = (d) => run(S.accept(d.id), 'تم قبول الطلب');
  A.techWay = (d) => run(S.onTheWay(d.id), 'تم تحديث الحالة: في الطريق');
  A.techArrived = (d) => run(S.arrived(d.id), 'تم تسجيل وصولك');
  A.techStart = (d) => run(S.startRepair(d.id), 'بدأ الإصلاح');
  A.techComplete = (d) => run(S.complete(d.id, false), 'تم إغلاق الطلب');
  A.techCompleteFree = async (d) => {
    const yes = await confirmDialog('إنهاء بدون تكلفة', 'هيتقفل الطلب من غير أي مبلغ إصلاح. متأكد؟', 'إنهاء الطلب');
    if (yes) run(S.complete(d.id, true), 'تم إغلاق الطلب');
  };
  A.techReject = async (d) => {
    const reason = await promptReason('رفض الطلب', 'اكتب سبب الرفض — الإدارة هتشوفه وتعيد الإسناد', 'رفض الطلب');
    if (reason) run(S.reject(d.id, reason), 'تم رفض الطلب وإرجاعه للإدارة');
  };

  A.techQuote = (d) => {
    const back = modal(`
      <div class="modal-head"><h3 class="modal-title">تكلفة الإصلاح</h3></div>
      <div class="modal-body">
        <div class="field"><label class="label" for="q-amount">المبلغ (ج.م)</label>
          <input class="input" id="q-amount" inputmode="decimal" placeholder="مثال: 450"></div>
        <div class="field"><label class="label" for="q-notes">تفاصيل الشغل</label>
          <textarea class="textarea" id="q-notes" rows="3" placeholder="مثال: تغيير كابستور وشحن فريون"></textarea></div>
        <p class="field-error" id="q-err" hidden></p>
        <div class="note-box small">الطلب هيروح للعميل للموافقة، ومش هتقدر تقفله قبل ما يوافق ويدفع.</div>
      </div>
      <div class="modal-foot"><button class="btn btn--ghost" data-close>إلغاء</button>
        <button class="btn btn--primary" id="q-go">إرسال للعميل</button></div>`);
    back.querySelector('#q-go').addEventListener('click', async () => {
      const amount = Number(back.querySelector('#q-amount').value);
      const err = back.querySelector('#q-err');
      if (!amount || amount <= 0) { err.textContent = 'اكتب مبلغ صحيح.'; err.hidden = false; return; }
      try {
        await S.submitQuote(d.id, amount, back.querySelector('#q-notes').value.trim());
        closeModal(); toast('تم إرسال التكلفة للعميل'); window.KXApp.render();
      } catch (e) { err.textContent = e.message; err.hidden = false; }
    });
  };

  A.openAssign = async (d) => {
    let options;
    try { options = await S.assignOptions(d.id); } catch (e) { return toast(e.message, 'err'); }
    const back = modal(`
      <div class="modal-head"><h3 class="modal-title">إسناد الطلب لفني</h3></div>
      <div class="modal-body">
        <p class="muted" style="margin-bottom:12px">الفني المشغول في نفس الموعد بيظهر مقفول — دي قاعدة منع التعارض.</p>
        <div class="stack">${options.map(t => `
          <button class="demo-item" ${(!t.active || t.busy) ? 'disabled style="opacity:.55;cursor:not-allowed"' : ''} data-tech="${t.id}">
            <span class="avatar avatar--tech">${esc(t.name.charAt(0))}</span>
            <span style="flex:1;text-align:right"><b>${esc(t.name)}</b><br>
              <small>${esc(t.specialty || 'فني')} · ${t.open_orders} طلب شغال</small></span>
            <span>${!t.active ? '<span class="chip chip--bad">معطّل</span>' : t.busy ? '<span class="chip chip--warn">مشغول</span>' : t.is_current ? '<span class="chip">الحالي</span>' : '<span class="chip chip--ok">متاح</span>'}</span>
          </button>`).join('')}</div>
        <p class="field-error" id="as-err" hidden style="margin-top:10px"></p>
      </div>
      <div class="modal-foot"><button class="btn btn--ghost" data-close>إغلاق</button></div>`);
    back.querySelectorAll('[data-tech]').forEach(btn => btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      try {
        await S.assignOrder(d.id, btn.dataset.tech);
        closeModal(); toast('تم إسناد الطلب'); window.KXApp.render();
      } catch (e) {
        const err = back.querySelector('#as-err');
        err.textContent = e.message; err.hidden = false;
      }
    }));
  };
})();
