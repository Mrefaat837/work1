/* The only door to the database: PostgREST RPC calls. No table reads. */
(function () {
  const cfg = window.KX_CONFIG;

  class ApiError extends Error {
    constructor(message, code, hint) {
      super(message);
      this.name = 'ApiError';
      this.code = code || hint || 'ERROR';
    }
  }

  async function rpc(fn, params) {
    const body = params || {};
    let res;
    try {
      res = await fetch(cfg.SUPABASE_URL + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: {
          'apikey': cfg.SUPABASE_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(body)
      });
    } catch (e) {
      throw new ApiError('مش قادر أوصل للسيرفر. اتأكد من الإنترنت وجرّب تاني.', 'NETWORK');
    }

    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }

    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.error)) || ('خطأ ' + res.status);
      const code = (data && (data.hint || data.code)) || ('HTTP_' + res.status);
      throw new ApiError(msg, code, data && data.hint);
    }
    return data;
  }

  window.KXApi = { rpc, ApiError };
})();
