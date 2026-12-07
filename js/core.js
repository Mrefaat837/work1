/* Shared helpers: formatting, labels, icons, small UI primitives. */
(function () {
  const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

  const STATUS = {
    new:               { label: 'طلب جديد',            tech: 'طلب جديد',            cls: 'new',      step: 0 },
    assigned:          { label: 'تم الإسناد لفني',      tech: 'تم الإسناد إليك',     cls: 'assigned', step: 1 },
    accepted:          { label: 'تم قبول الطلب',        tech: 'قبلت الطلب',          cls: 'accepted', step: 2 },
    on_the_way:        { label: 'الفني في الطريق',      tech: 'في الطريق',           cls: 'way',      step: 3 },
    in_progress:       { label: 'جاري الإصلاح',         tech: 'جاري الإصلاح',        cls: 'progress', step: 4 },
    awaiting_approval: { label: 'بانتظار موافقتك على التكلفة', tech: 'بانتظار موافقة العميل', cls: 'await', step: 5 },
    completed:         { label: 'تم الإصلاح وإغلاق الطلب', tech: 'تم الإصلاح',        cls: 'done',     step: 6 },
    canceled:          { label: 'ملغي',                 tech: 'ملغي',                cls: 'cancel',   step: -1 }
  };

  const STEPS = ['new','assigned','accepted','on_the_way','in_progress','awaiting_approval','completed'];

  const DEVICE_ICON = {
    washer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/><path d="M8 7h.01M11 7h.01"/></svg>',
    fridge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M5 10h14M9 6v2M9 13v3"/></svg>',
    ac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.5" y="5" width="19" height="8" rx="2.5"/><path d="M6 17c0 1.2 1 2 2 2M12 17v2.5M18 17c0 1.2-1 2-2 2M6 9h12"/></svg>',
    heater: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="3" width="14" height="18" rx="4"/><path d="M9 17c1.2-1.4 1.2-2.6 0-4M12 18c1.4-1.6 1.4-3 0-4.6M15 17c1.2-1.4 1.2-2.6 0-4"/></svg>'
  };

  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5v14M5 12h14"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.5 6a4.5 4.5 0 0 0 5.6 5.6L11 20.7a2.8 2.8 0 0 1-4-4l9.1-9.1A4.5 4.5 0 0 0 14.5 6z"/></svg>',
    money: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="6" width="19" height="12" rx="3"/><circle cx="12" cy="12" r="2.6"/><path d="M6 10v4M18 10v4"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 6l6 6-6 6"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h9"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4M12 17h.01"/></svg>'
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (n) => (Math.round(Number(n || 0) * 100) / 100).toLocaleString('en-US') + ' ج.م';
  const pad = (n) => String(n).padStart(2, '0');

  function parseDate(s) { return s ? new Date(s) : null; }

  function fmtDay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  function fmtDateTime(iso) {
    const d = parseDate(iso);
    if (!d) return '';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + fmtTime(pad(d.getHours()) + ':' + pad(d.getMinutes()));
  }

  function fmtTime(hm) {
    if (!hm) return '';
    const [h, m] = hm.split(':').map(Number);
    const suffix = h < 12 ? 'ص' : 'م';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  function relTime(iso) {
    const d = parseDate(iso); if (!d) return '';
    const mins = Math.round((Date.now() - d.getTime()) / 60000);
    if (mins < 1) return 'الآن';
    if (mins < 60) return 'من ' + mins + ' دقيقة';
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return 'من ' + hrs + ' ساعة';
    const days = Math.round(hrs / 24);
    if (days < 30) return 'من ' + days + ' يوم';
    return fmtDateTime(iso);
  }

  function statusMeta(status, role) {
    const s = STATUS[status] || { label: status, tech: status, cls: 'new', step: 0 };
    return { label: role === 'technician' ? s.tech : s.label, cls: s.cls, step: s.step };
  }

  const pill = (status, role) => {
    const m = statusMeta(status, role);
    return `<span class="pill pill--${m.cls}"><i></i>${esc(m.label)}</span>`;
  };

  function toast(message, kind) {
    const wrap = document.getElementById('toasts');
    if (!wrap) return;
    const t = document.createElement('div');
    t.className = 'toast' + (kind ? ' toast--' + kind : '');
    t.innerHTML = (kind === 'err' ? ICONS.warn : ICONS.check) + '<span>' + esc(message) + '</span>';
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, kind === 'err' ? 5200 : 3200);
  }

  function modal(html, opts) {
    const o = opts || {};
    closeModal();
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.id = 'modal-backdrop';
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(back);
    document.body.classList.add('modal-open');
    back.addEventListener('click', (e) => { if (e.target === back && !o.locked) closeModal(); });
    const closeBtn = back.querySelector('[data-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    return back;
  }

  function closeModal() {
    const b = document.getElementById('modal-backdrop');
    if (b) b.remove();
    document.body.classList.remove('modal-open');
  }

  function confirmDialog(title, text, confirmLabel, danger) {
    return new Promise((resolve) => {
      const back = modal(`
        <div class="modal-body">
          <h3 class="modal-title">${esc(title)}</h3>
          <p class="muted">${esc(text)}</p>
        </div>
        <div class="modal-foot">
          <button class="btn btn--ghost" data-close>إلغاء</button>
          <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" id="cf-ok">${esc(confirmLabel || 'تأكيد')}</button>
        </div>`);
      back.querySelector('#cf-ok').addEventListener('click', () => { closeModal(); resolve(true); });
      back.addEventListener('click', (e) => { if (e.target === back) resolve(false); });
      const cancel = back.querySelector('[data-close]');
      cancel.addEventListener('click', () => resolve(false));
    });
  }

  function promptReason(title, label, confirmLabel) {
    return new Promise((resolve) => {
      const back = modal(`
        <div class="modal-body">
          <h3 class="modal-title">${esc(title)}</h3>
          <label class="label" for="reason-input">${esc(label)}</label>
          <textarea class="textarea" id="reason-input" rows="3" maxlength="240" placeholder="اكتب التفاصيل"></textarea>
          <p class="field-error" id="reason-err" hidden>اكتب السبب الأول.</p>
        </div>
        <div class="modal-foot">
          <button class="btn btn--ghost" data-close>إلغاء</button>
          <button class="btn btn--primary" id="reason-ok">${esc(confirmLabel || 'تأكيد')}</button>
        </div>`);
      const input = back.querySelector('#reason-input');
      input.focus();
      back.querySelector('#reason-ok').addEventListener('click', () => {
        const v = input.value.trim();
        if (v.length < 3) { back.querySelector('#reason-err').hidden = false; return; }
        closeModal(); resolve(v);
      });
      back.querySelector('[data-close]').addEventListener('click', () => { closeModal(); resolve(null); });
    });
  }

  window.KX = { STATUS, STEPS, DEVICE_ICON, ICONS, esc, money, fmtDay, fmtTime, fmtDateTime, relTime,
                 statusMeta, pill, toast, modal, closeModal, confirmDialog, promptReason, pad, parseDate };
})();
