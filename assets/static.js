/* ajurveeda.ee static build: what WordPress and Fluent Forms did on the server.
 * 1. Past retreat dates drop off ([data-end] rows, cards, Teema options), as ajv_today() did.
 * 2. The contact form: ?teema / ?kuupaev prefill, Fluent Forms-style validation, submit to the Worker,
 *    the confirmation message in place of the form. Config in window.AJV_FORM (written by build.py).
 */
(function () {
  'use strict';
  var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);

  // ---- 1. past dates
  var reselect = false;
  document.querySelectorAll('[data-end]').forEach(function (el) {
    if (el.getAttribute('data-end') >= today) return;
    if (el.classList.contains('ajv-date') && el.classList.contains('is-selected')) reselect = true;
    el.parentNode.removeChild(el);
  });
  if (reselect) {
    var first = document.querySelector('.ajv-date');
    if (first) first.click();
  }

  // ---- 2. form
  var cfg = window.AJV_FORM;
  if (!cfg) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var q = new URLSearchParams(location.search);
  var cookie = function (n) { var m = document.cookie.match('(?:^|; )' + n.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; };

  document.querySelectorAll('form.frm-fluent-form').forEach(function (form) {
    var sel = form.querySelector('select[name="teema"]');
    if (sel && q.get('teema')) {
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === q.get('teema')) { sel.selectedIndex = i; break; }
    }
    var kp = form.querySelector('input[name="kuupaev"]');
    if (kp && q.get('kuupaev')) kp.value = q.get('kuupaev');

    var clearErr = function (group) {
      group.classList.remove('ff-el-is-error');
      var e = group.querySelector('.error'); if (e) e.parentNode.removeChild(e);
    };
    var setErr = function (field, msg) {
      var group = field.closest('.ff-el-group');
      group.classList.add('ff-el-is-error');
      field.setAttribute('aria-invalid', 'true');
      var div = document.createElement('div');
      div.className = 'error text-danger'; div.textContent = msg;
      field.closest('.ff-el-input--content').appendChild(div);
    };
    form.addEventListener('input', function (e) {
      var g = e.target.closest('.ff-el-group'); if (g) { clearErr(g); e.target.setAttribute('aria-invalid', 'false'); }
    });

    var stack = document.createElement('div');
    stack.className = 'ff-errors-in-stack'; stack.setAttribute('role', 'alert'); stack.hidden = true;
    form.appendChild(stack);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.querySelectorAll('.ff-el-is-error').forEach(clearErr);
      stack.hidden = true;
      var firstBad = null;
      Object.keys(cfg.rules || {}).forEach(function (name) {
        var field = form.querySelector('[name="' + name + '"]'), r = cfg.rules[name];
        if (!field) return;
        var v = field.value.trim(), msg = '';
        if (r.required && r.required.value && !v) msg = r.required.message;
        else if (v && r.email && r.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = r.email.message;
        if (msg) { setErr(field, msg); firstBad = firstBad || field; }
      });
      if (firstBad) { firstBad.focus(); return; }

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; btn.setAttribute('aria-busy', 'true');
      var fd = new FormData(form);
      fd.append('lang', cfg.lang);
      fd.append('form_id', cfg.formId || '');
      fd.append('form_name', cfg.formName);
      fd.append('page_url', location.origin + location.pathname);
      var ga = cookie('_ga').match(/^GA1\.\d\.(\d+\.\d+)$/), gs = cookie('_ga_QE4QXS6DSP').match(/^GS\d\.\d\.(?:s)?(\d+)/);
      if (ga) fd.append('ga_cid', ga[1]);
      if (gs) fd.append('ga_sid', gs[1]);

      fetch(cfg.action, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.j.success) throw res.j;
          var ok = document.createElement('div');
          ok.className = 'ff-message-success'; ok.setAttribute('role', 'status'); ok.tabIndex = -1;
          ok.innerHTML = cfg.success.replace('{teema}', esc(fd.get('teema') || '')).replace('{email}', esc(fd.get('email') || ''));
          form.parentNode.insertBefore(ok, form);
          form.parentNode.removeChild(form);
          ok.focus();
        })
        .catch(function (err) {
          var errs = (err && err.errors) || {};
          Object.keys(errs).forEach(function (n) {
            var f = form.querySelector('[name="' + n + '"]');
            if (f && cfg.rules[n] && cfg.rules[n].required) setErr(f, cfg.rules[n].required.message);
          });
          stack.textContent = cfg.fail; stack.hidden = false;
          if (window.turnstile) try { window.turnstile.reset(); } catch (x) {}
          btn.disabled = false; btn.removeAttribute('aria-busy');
        });
    });
  });
})();
