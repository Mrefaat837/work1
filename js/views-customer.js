/* Customer: home, orders list, new-order wizard, account. */
(function () {
  const S = window.KXStore;
  const K = window.KX;
  const { esc, money, fmtDay, fmtTime, fmtDateTime, relTime, pill, ICONS, DEVICE_ICON, toast, modal, closeModal } = K;
  const A = window.KXActions = window.KXActions || {};
  const V = window.KXViews;

  let catalog = null;
  const draft = { step: 1, serviceTypeId: null, fault: '', description: '', photo: null,
                 address: '', area: '', notes: '', date: null, start: null, end: null, error: '' };

  const SLOTS = [['09:00','11:00'],['11:00','13:00'],['13:00','15:00'],['15:00','17:00'],['17:00','19:00']];

  function nextDays(n) {
    const out = [];
    const d = new Date();
    for (let i = 0; i < n; i++) {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      const iso = x.getFullYear() + '-' + String(x.getMonth()+1).padStart(2,'0') + '-' + String(x.getDate()).padStart(2,'0');
      out.push({ iso, label: i === 0 ? 'النهاردة' : i === 1 ? 'بكرة' : K.fmtDay(iso).split(' ')[0], num: x.getDate() });
    }
    return out;
  }

  function orderCard(o) {
    return `<a class="order-card" href="#/orders/${o.id}">
      <div class="order-top">
        <span class="order-code">${esc(o.code)}</span>
        <span class="header-spacer"></span>
        ${pill(o.status, S.role)}
      </div>
      <div class="order-title">${esc(o.device_name)}${o.fault ? ' · ' + esc(o.fault) : ''}</div>
      <div class="order-meta">
        <span>${ICONS.calendar}${esc(fmtDay(o.slot.date))} · ${esc(fmtTime(o.slot.start))}</span>
        ${o.technician ? `<span>${ICONS.wrench}${esc(o.technician.name)}</span>` : ''}
        <span>${ICONS.pin}${esc(o.area || o.address)}</span>
      </div>
      <div class="order-foot">
        <span class="price">${money(o.repair_cost != null ? Number(o.inspection_fee) + Number(o.repair_cost) : o.inspection_fee)}
          <small>${o.repair_cost != null ? 'كشف + إصلاح' : 'رسوم الكشف'}</small></span>
        <span class="muted small">${esc(relTime(o.created_at))}</span>
      </div>
    </a>`;
  }

  /* ---------------------------------------------------------------- home -- */
  V.home = async function () {
    const orders = await S.listOrders();
    const active = orders.filter(o => !['completed','canceled'].includes(o.status));
    const done = orders.filter(o => o.status === 'completed');
    const current = active[0];
    const first = (S.user.name || '').split(' ')[0];

    return `<div class="container">
      <div class="hero">
        <h2>أهلًا ${esc(first)}</h2>
        <p>${current ? 'عندك طلب شغال دلوقتي — تقدر تتابع كل خطوة.' : 'محتاج صيانة؟ اطلب فني في دقيقتين.'}</p>
        <div class="hero-row">
          <a class="btn" href="#/new">${ICONS.plus} اطلب صيانة</a>
          ${current ? `<a class="btn" href="#/orders/${current.id}" style="background:rgba(255,255,255,.16);color:#fff">متابعة ${esc(current.code)}</a>` : ''}
        </div>
      </div>

      <div class="stat-strip" style="margin-top:14px">
        <div class="kpi"><div class="kpi-label">طلبات شغالة</div><div class="kpi-value">${active.length}</div></div>
        <div class="kpi"><div class="kpi-label">مكتملة</div><div class="kpi-value">${done.length}</div></div>
        <div class="kpi"><div class="kpi-label">إجمالي الطلبات</div><div class="kpi-value">${orders.length}</div></div>
      </div>

      ${current ? `<div class="section-title">الطلب الجاري</div>${orderCard(current)}` : ''}

      <div class="section-title">آخر الطلبات</div>
      ${orders.filter(o => !current || o.id !== current.id).slice(0, 4).map(orderCard).join('') || `<div class="card"><div class="empty">${ICONS.list}<p>${current ? 'مفيش طلبات تانية بعد.' : 'لسه مفيش طلبات. ابدأ بطلب صيانة جديد.'}</p></div></div>`}
    </div>`;
  };

  /* -------------------------------------------------------------- orders -- */
  let listFilter = 'all';

  V.orders = async function () {
    const orders = await S.listOrders();
    const filtered = orders.filter(o => {
      if (listFilter === 'active') return !['completed','canceled'].includes(o.status);
      if (listFilter === 'done') return o.status === 'completed';
      if (listFilter === 'canceled') return o.status === 'canceled';
      return true;
    });
    const tab = (id, label) => `<button class="tab ${listFilter === id ? 'tab--active' : ''}" data-act="listFilter" data-filter="${id}">${label}</button>`;

    return `<div class="container">
      <div class="page-head">
        <div><h1 class="page-title">طلباتي</h1><p class="page-sub">${orders.length} طلب في حسابك</p></div>
        <span class="spacer"></span>
        <a class="btn btn--primary btn--sm" href="#/new">${ICONS.plus} طلب جديد</a>
      </div>
      <div class="tabs" style="margin-bottom:14px">
        ${tab('all','الكل')}${tab('active','جارية')}${tab('done','مكتملة')}${tab('canceled','ملغاة')}
      </div>
      ${filtered.map(orderCard).join('') || `<div class="card"><div class="empty">${ICONS.list}<p>مفيش طلبات في القسم ده.</p></div></div>`}
    </div>`;
  };

  A.listFilter = (d) => { listFilter = d.filter; window.KXApp.render(); };

  /* ---------------------------------------------------------------- new --- */
  V.new = async function () {
    if (!catalog) catalog = await S.serviceTypes();
    const step = draft.step;
    const bar = `<div class="wizard-bar">${[1,2,3,4,5].map(i => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>`;
    let body = '';

    if (step === 1) {
      const selected = catalog.find(s => s.id === draft.serviceTypeId);
      body = `
        <div class="field"><span class="label">نوع الجهاز</span>
          <div class="device-grid">
            ${catalog.map(s => `<button class="device-card ${draft.serviceTypeId === s.id ? 'device-card--active' : ''}" data-act="wizDevice" data-id="${s.id}">
              ${DEVICE_ICON[s.device_key] || ICONS.wrench}<b>${esc(s.name)}</b><small>كشف ${money(s.inspection_fee)}</small></button>`).join('')}
          </div>
        </div>
        ${selected ? `<div class="field"><span class="label">العطل</span>
          <div class="row wrap" style="gap:7px">
            ${(selected.faults || []).map(f => `<button class="tab ${draft.fault === f ? 'tab--active' : ''}" data-act="wizFault" data-value="${esc(f)}">${esc(f)}</button>`).join('')}
          </div></div>` : ''}
        ${draft.error ? `<p class="field-error">${esc(draft.error)}</p>` : ''}
        <button class="btn btn--primary btn--block" data-act="wizNext">التالي</button>`;
    }

    if (step === 2) {
      body = `
        <div class="field"><label class="label" for="w-desc">وصف المشكلة</label>
          <textarea class="textarea" id="w-desc" placeholder="اكتب اللي بيحصل بالتفصيل: إمتى بدأ، وبتسمع أو بتشوف إيه؟">${esc(draft.description)}</textarea>
          <span class="hint">10 حروف على الأقل — كل ما توضح أكتر، الفني ييجي مستعد.</span></div>
        <div class="field"><span class="label">صورة للجهاز أو العطل (اختياري)</span>
          ${draft.photo ? `<div class="photo-preview"><img src="${draft.photo}" alt="صورة العطل">
              <button class="photo-remove" data-act="wizRemovePhoto">إزالة</button></div>`
            : `<label class="photo-drop" for="w-photo">${ICONS.plus}<div>اضغط لاختيار صورة</div><small class="hint">JPG أو PNG</small></label>
               <input type="file" id="w-photo" accept="image/*" hidden>`}
        </div>
        ${draft.error ? `<p class="field-error">${esc(draft.error)}</p>` : ''}
        <div class="btn-row"><button class="btn btn--ghost" data-act="wizPrev">رجوع</button>
          <button class="btn btn--primary" data-act="wizNext">التالي</button></div>`;
    }

    if (step === 3) {
      body = `
        <div class="field"><label class="label" for="w-addr">العنوان</label>
          <input class="input" id="w-addr" placeholder="الشارع، رقم العمارة، الدور" value="${esc(draft.address)}"></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="w-area">المنطقة</label>
            <input class="input" id="w-area" placeholder="مثال: المنصورة" value="${esc(draft.area)}"></div>
          <div class="field"><label class="label" for="w-notes">ملاحظات للفني (اختياري)</label>
            <input class="input" id="w-notes" placeholder="مثال: الجرس مش شغال" value="${esc(draft.notes)}"></div>
        </div>
        ${draft.error ? `<p class="field-error">${esc(draft.error)}</p>` : ''}
        <div class="btn-row"><button class="btn btn--ghost" data-act="wizPrev">رجوع</button>
          <button class="btn btn--primary" data-act="wizNext">التالي</button></div>`;
    }

    if (step === 4) {
      const days = nextDays(7);
      if (!draft.date) draft.date = days[1].iso;
      const now = new Date();
      const nowHM = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
      const isToday = draft.date === days[0].iso;
      body = `
        <div class="field"><span class="label">اليوم</span>
          <div class="tabs">${days.map(d => `<button class="tab ${draft.date === d.iso ? 'tab--active' : ''}" data-act="wizDay" data-date="${d.iso}">${d.label} ${d.num}</button>`).join('')}</div>
        </div>
        <div class="field"><span class="label">الموعد</span>
          <div class="slot-grid">
            ${SLOTS.map(([a,b]) => `<button class="slot ${draft.start === a ? 'slot--active' : ''}" ${isToday && a <= nowHM ? 'disabled' : ''} data-act="wizSlot" data-start="${a}" data-end="${b}">${fmtTime(a)}<small>لحد ${fmtTime(b)}</small></button>`).join('')}
          </div>
        </div>
        ${draft.error ? `<p class="field-error">${esc(draft.error)}</p>` : ''}
        <div class="btn-row"><button class="btn btn--ghost" data-act="wizPrev">رجوع</button>
          <button class="btn btn--primary" data-act="wizNext">مراجعة الطلب</button></div>`;
    }

    if (step === 5) {
      const svc = catalog.find(s => s.id === draft.serviceTypeId) || {};
      body = `
        <div class="kv"><span>الجهاز</span><b>${esc(svc.name || '')}</b></div>
        <div class="kv"><span>العطل</span><b>${esc(draft.fault || '—')}</b></div>
        <div class="kv"><span>الوصف</span><b style="max-width:60%">${esc(draft.description)}</b></div>
        <div class="kv"><span>العنوان</span><b style="max-width:60%">${esc(draft.address)}${draft.area ? ' — ' + esc(draft.area) : ''}</b></div>
        <div class="kv"><span>الموعد</span><b>${esc(fmtDay(draft.date))} · ${esc(fmtTime(draft.start))} – ${esc(fmtTime(draft.end))}</b></div>
        <div class="kv"><span>رسوم الكشف</span><b>${money(svc.inspection_fee)}</b></div>
        <div class="note-box" style="margin-top:14px">رسوم الكشف بتتدفع دلوقتي عند تأكيد الطلب. تكلفة الإصلاح بتظهر بعد المعاينة، وبتوافق عليها قبل أي شغل.</div>
        ${draft.error ? `<p class="field-error" style="margin-top:10px">${esc(draft.error)}</p>` : ''}
        <div class="btn-row" style="margin-top:16px">
          <button class="btn btn--ghost" data-act="wizPrev">رجوع</button>
          <button class="btn btn--primary" id="wiz-submit" data-act="wizSubmit">تأكيد ودفع ${money(svc.inspection_fee)}</button>
        </div>`;
    }

    return `<div class="container">
      <div class="page-head"><a class="btn btn--ghost btn--sm" href="#/home">${ICONS.back}</a>
        <div><h1 class="page-title">طلب صيانة جديد</h1><p class="page-sub">خطوة ${step} من 5</p></div></div>
      ${bar}
      <div class="card"><div class="card-body">${body}</div></div>
    </div>`;
  };

  V.on_new = function () {
    const photoInput = document.getElementById('w-photo');
    if (!photoInput) return;
    photoInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 6 * 1024 * 1024) { toast('الصورة كبيرة، اختار صورة أصغر', 'err'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 900;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          draft.photo = canvas.toDataURL('image/jpeg', 0.72);
          window.KXApp.render();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  function captureStepFields() {
    const get = id => { const el = document.getElementById(id); return el ? el.value : null; };
    if (draft.step === 2 && document.getElementById('w-desc')) draft.description = get('w-desc').trim();
    if (draft.step === 3) {
      if (document.getElementById('w-addr')) draft.address = get('w-addr').trim();
      if (document.getElementById('w-area')) draft.area = get('w-area').trim();
      if (document.getElementById('w-notes')) draft.notes = get('w-notes').trim();
    }
  }

  A.wizDevice = (d) => { draft.serviceTypeId = d.id; draft.fault = ''; draft.error = ''; window.KXApp.render(); };
  A.wizFault = (d) => { draft.fault = d.value; draft.error = ''; window.KXApp.render(); };
  A.wizDay = (d) => { draft.date = d.date; draft.error = ''; window.KXApp.render(); };
  A.wizSlot = (d) => { draft.start = d.start; draft.end = d.end; draft.error = ''; window.KXApp.render(); };
  A.wizRemovePhoto = () => { draft.photo = null; window.KXApp.render(); };
  A.wizPrev = () => { captureStepFields(); draft.step = Math.max(1, draft.step - 1); draft.error = ''; window.KXApp.render(); };

  A.wizNext = () => {
    captureStepFields();
    draft.error = '';
    if (draft.step === 1 && !draft.serviceTypeId) { draft.error = 'اختار نوع الجهاز الأول.'; return window.KXApp.render(); }
    if (draft.step === 2 && draft.description.length < 10) { draft.error = 'اكتب وصف للمشكلة 10 حروف على الأقل.'; return window.KXApp.render(); }
    if (draft.step === 3 && draft.address.length < 5) { draft.error = 'اكتب العنوان بالتفصيل.'; return window.KXApp.render(); }
    if (draft.step === 4 && !draft.start) { draft.error = 'اختار الموعد.'; return window.KXApp.render(); }
    draft.step = Math.min(5, draft.step + 1);
    window.KXApp.render();
  };

  A.wizSubmit = async () => {
    const btn = document.getElementById('wiz-submit');
    if (btn) { btn.disabled = true; btn.textContent = 'بنرسل الطلب…'; }
    try {
      const order = await S.createOrder({
        p_service_type_id: draft.serviceTypeId,
        p_fault: draft.fault || null,
        p_description: draft.description,
        p_photo: draft.photo,
        p_address: draft.address,
        p_area: draft.area || null,
        p_address_notes: draft.notes || null,
        p_slot_date: draft.date,
        p_slot_start: draft.start,
        p_slot_end: draft.end
      });
      toast('تم إنشاء الطلب ' + order.code);
      Object.assign(draft, { step: 1, serviceTypeId: null, fault: '', description: '', photo: null,
                             address: '', area: '', notes: '', date: null, start: null, end: null, error: '' });
      location.hash = '#/orders/' + order.id;
      setTimeout(() => openPayment(order.id, 'inspection', order.inspection_fee), 400);
    } catch (e) {
      draft.error = e.message;
      window.KXApp.render();
    }
  };

  /* ------------------------------------------------------------- account -- */
  V.account = async function () {
    const u = S.user;
    const orders = S.role === 'customer' ? await S.listOrders() : [];
    return `<div class="container">
      <div class="page-head"><div><h1 class="page-title">حسابي</h1><p class="page-sub">بياناتك على المنصة</p></div></div>
      <div class="card"><div class="card-body">
        <div class="row" style="gap:12px;margin-bottom:14px">
          <div class="avatar ${u.role === 'technician' ? 'avatar--tech' : u.role === 'admin' ? 'avatar--admin' : ''}" style="width:52px;height:52px;border-radius:16px;font-size:20px">${esc((u.name||'?').charAt(0))}</div>
          <div><h3>${esc(u.name)}</h3><div class="muted">${u.role === 'admin' ? 'مدير المنصة' : u.role === 'technician' ? 'فني' : 'عميل'}</div></div>
        </div>
        <div class="kv"><span>رقم الموبايل</span><b dir="ltr">${esc(u.phone)}</b></div>
        ${u.specialty ? `<div class="kv"><span>التخصص</span><b>${esc(u.specialty)}</b></div>` : ''}
        ${u.address ? `<div class="kv"><span>العنوان</span><b>${esc(u.address)}</b></div>` : ''}
        ${S.role === 'customer' ? `<div class="kv"><span>عدد الطلبات</span><b>${orders.length}</b></div>` : ''}
        <div class="kv"><span>حالة الحساب</span><b>${u.active ? 'نشط' : 'معطّل'}</b></div>
        <button class="btn btn--danger btn--block" data-act="logout" style="margin-top:16px">${ICONS.out} تسجيل الخروج</button>
      </div></div>
      <p class="hint" style="text-align:center;margin-top:14px">البيانات محفوظة على السيرفر — تقفل الموقع وتفتحه تاني وهتلاقي كل حاجة زي ما هي.</p>
    </div>`;
  };

  /* --------------------------------------------------------- payment ui --- */
  function openPayment(orderId, kind, amount) {
    const back = modal(`
      <div class="modal-head"><h3 class="modal-title">${kind === 'inspection' ? 'دفع رسوم الكشف' : 'دفع تكلفة الإصلاح'}</h3></div>
      <div class="modal-body">
        <div class="between" style="margin-bottom:14px">
          <span class="muted">المطلوب دفعه</span>
          <span class="price" id="pay-amount">${amount != null ? money(amount) : '—'}</span>
        </div>
        <div class="field"><label class="label" for="card-num">رقم البطاقة</label>
          <input class="input" id="card-num" inputmode="numeric" dir="ltr" value="4242 4242 4242 4242" maxlength="19"></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="card-exp">تاريخ الانتهاء</label>
            <input class="input" id="card-exp" dir="ltr" value="12/29" maxlength="5"></div>
          <div class="field"><label class="label" for="card-cvv">CVV</label>
            <input class="input" id="card-cvv" dir="ltr" value="123" maxlength="4"></div>
        </div>
        <div class="note-box small">بوابة دفع تجريبية: 4242… تنجح، 4000… تترفض. كل محاولة بتتسجل بحالتها على الطلب.</div>
        <p class="field-error" id="pay-err" hidden style="margin-top:10px"></p>
      </div>
      <div class="modal-foot">
        <button class="btn btn--ghost" data-close>إلغاء</button>
        <button class="btn btn--primary" id="pay-go">ادفع</button>
      </div>`);

    back.querySelector('#pay-go').addEventListener('click', async () => {
      const btn = back.querySelector('#pay-go');
      const err = back.querySelector('#pay-err');
      err.hidden = true; btn.disabled = true; btn.textContent = 'بننفذ الدفع…';
      try {
        const res = await S.pay(orderId, kind, back.querySelector('#card-num').value);
        if (res.payment.status === 'paid') {
          closeModal();
          toast('تم الدفع — ' + money(res.payment.amount));
          window.KXApp.render();
        } else {
          err.textContent = res.payment.failure_reason || 'الدفع لم يكتمل.';
          err.hidden = false;
          btn.disabled = false; btn.textContent = 'حاول تاني';
          window.KXApp.render();
        }
      } catch (e) {
        err.textContent = e.message; err.hidden = false;
        btn.disabled = false; btn.textContent = 'ادفع';
      }
    });
  }

  window.KXPay = openPayment;
  window.KXOrderCard = orderCard;
})();
