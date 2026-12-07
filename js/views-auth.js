/* Login and customer registration. */
(function () {
  const S = window.KXStore;
  const { esc, toast } = window.KX;
  const A = window.KXActions = window.KXActions || {};

  const DEMO = [
    { role: 'مدير المنصة', name: 'محمود عبد الرحمن', phone: '01000000001', pass: 'Admin@123', cls: 'avatar--admin' },
    { role: 'فني', name: 'أحمد سمير', phone: '01000000002', pass: 'Tech@123', cls: 'avatar--tech' },
    { role: 'فني', name: 'مصطفى كامل', phone: '01000000003', pass: 'Tech@123', cls: 'avatar--tech' },
    { role: 'عميل', name: 'سارة إبراهيم', phone: '01000000004', pass: 'Cust@123', cls: '' },
    { role: 'عميل', name: 'كريم فؤاد', phone: '01000000005', pass: 'Cust@123', cls: '' }
  ];

  const V = window.KXViews = window.KXViews || {};

  V.login = function () {
    return `<div class="auth-wrap">
      <div class="auth-brand">
        <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.5 6a4.5 4.5 0 0 0 5.6 5.6L11 20.7a2.8 2.8 0 0 1-4-4l9.1-9.1A4.5 4.5 0 0 0 14.5 6z"/></svg></span>
        <div><div class="auth-title">خدمتك</div><div class="auth-sub">صيانة منزلية موثوقة</div></div>
      </div>

      <div class="card"><div class="card-body">
        <h3 style="margin-bottom:4px">تسجيل الدخول</h3>
        <p class="muted" style="margin-bottom:16px">ادخل برقم الموبايل وكلمة المرور.</p>
        <form id="login-form" autocomplete="on">
          <div class="field">
            <label class="label" for="phone">رقم الموبايل</label>
            <input class="input" id="phone" name="phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username">
          </div>
          <div class="field">
            <label class="label" for="password">كلمة المرور</label>
            <input class="input" id="password" name="password" type="password" placeholder="••••••" autocomplete="current-password">
          </div>
          <p class="field-error" id="login-err" hidden></p>
          <button class="btn btn--primary btn--block" id="login-btn" type="submit">دخول</button>
        </form>
        <div class="divider">حساب جديد؟</div>
        <button class="btn btn--ghost btn--block" data-act="goRegister">إنشاء حساب عميل</button>
      </div></div>

      <div class="divider">حسابات التجربة</div>
      <div class="demo-list">
        ${DEMO.map(d => `<button class="demo-item" data-act="fillDemo" data-phone="${d.phone}" data-pass="${d.pass}">
          <span class="avatar ${d.cls}">${esc(d.name.charAt(0))}</span>
          <span style="flex:1"><b>${esc(d.name)}</b><br><small>${d.role} · ${d.phone}</small></span>
          <span class="muted small">دخول</span>
        </button>`).join('')}
      </div>
      <p class="hint" style="text-align:center;margin-top:14px">بيانات التجربة دي متسجلة في قاعدة البيانات، مش وهمية.</p>
    </div>`;
  };

  V.onLogin = function () {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('login-btn');
      const err = document.getElementById('login-err');
      err.hidden = true;
      btn.disabled = true; btn.textContent = 'بيدخل…';
      try {
        const user = await S.login(document.getElementById('phone').value.trim(), document.getElementById('password').value);
        toast('أهلًا ' + user.name);
        location.hash = user.role === 'admin' ? '#/admin' : user.role === 'technician' ? '#/tech' : '#/home';
      } catch (ex) {
        err.textContent = ex.message || 'مش قادر أدخل';
        err.hidden = false;
      } finally {
        btn.disabled = false; btn.textContent = 'دخول';
      }
    });
  };

  V.register = function () {
    return `<div class="auth-wrap">
      <div class="auth-brand">
        <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.5 6a4.5 4.5 0 0 0 5.6 5.6L11 20.7a2.8 2.8 0 0 1-4-4l9.1-9.1A4.5 4.5 0 0 0 14.5 6z"/></svg></span>
        <div><div class="auth-title">حساب جديد</div><div class="auth-sub">اطلب صيانة وتابعها من موبايلك</div></div>
      </div>
      <div class="card"><div class="card-body">
        <form id="reg-form">
          <div class="field"><label class="label" for="r-name">الاسم بالكامل</label>
            <input class="input" id="r-name" placeholder="مثال: منى حسن"></div>
          <div class="field"><label class="label" for="r-phone">رقم الموبايل</label>
            <input class="input" id="r-phone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field"><label class="label" for="r-pass">كلمة المرور</label>
            <input class="input" id="r-pass" type="password" placeholder="6 حروف على الأقل"></div>
          <div class="field"><label class="label" for="r-addr">العنوان (اختياري)</label>
            <input class="input" id="r-addr" placeholder="الشارع والمنطقة"></div>
          <p class="field-error" id="reg-err" hidden></p>
          <button class="btn btn--primary btn--block" id="reg-btn" type="submit">إنشاء الحساب</button>
        </form>
        <div class="divider">عندك حساب؟</div>
        <button class="btn btn--ghost btn--block" data-act="goLogin">تسجيل الدخول</button>
      </div></div>
    </div>`;
  };

  V.onRegister = function () {
    document.getElementById('reg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('reg-btn');
      const err = document.getElementById('reg-err');
      err.hidden = true; btn.disabled = true; btn.textContent = 'بنسجّل…';
      try {
        await S.register(
          document.getElementById('r-name').value.trim(),
          document.getElementById('r-phone').value.trim(),
          document.getElementById('r-pass').value,
          document.getElementById('r-addr').value.trim()
        );
        toast('تم إنشاء الحساب');
        location.hash = '#/home';
      } catch (ex) {
        err.textContent = ex.message; err.hidden = false;
        btn.disabled = false; btn.textContent = 'إنشاء الحساب';
      }
    });
  };

  A.goRegister = () => { location.hash = '#/register'; };
  A.goLogin = () => { location.hash = '#/login'; };
  A.fillDemo = async (d) => {
    document.getElementById('phone').value = d.phone;
    document.getElementById('password').value = d.pass;
    document.getElementById('login-form').dispatchEvent(new Event('submit', { cancelable: true }));
  };
})();
