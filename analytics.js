// Google Analytics 4, loaded only after the visitor says yes (UK PECR / ICO guidance).
// Set the Measurement ID in index.html: <meta name="ga-id" content="G-XXXXXXXXXX">.
// With no ID there is no banner and nothing loads.
(() => {
  const id = (document.querySelector('meta[name="ga-id"]') || {}).content || '';
  if (!/^G-[A-Z0-9]+$/.test(id)) return;

  const KEY = 'sf-consent';   // remembers the visitor's choice: 'yes' or 'no'
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = v => { try { localStorage.setItem(KEY, v); } catch {} };

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  // Nothing for ads, ever. Analytics stays off until the visitor agrees.
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });

  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
  };

  // Changing your mind: switch off and remove Google's cookies.
  const forget = () => {
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n)).forEach(n => {
      [host, '.' + host, location.hostname].forEach(d => { document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`; });
      document.cookie = `${n}=; Max-Age=0; path=/`;
    });
  };

  // ---- The banner ----
  let banner = null;
  const close = () => { if (banner) { banner.remove(); banner = null; } };
  const choose = yes => {
    const was = read();
    save(yes ? 'yes' : 'no');
    close();
    if (yes) load();
    else if (was === 'yes') { forget(); location.reload(); }   // gtag can't be unloaded, so start clean
  };
  const show = () => {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cookie';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = `
      <p>Mind if we use Google Analytics cookies to see how people find us? Nothing for ads, and it's fine to say no. <a href="/privacy.html#cookies">Details</a></p>
      <div class="ck-btns">
        <button type="button" class="ck-btn" data-ck="no">No thanks</button>
        <button type="button" class="ck-btn ck-yes" data-ck="yes">That's fine</button>
      </div>`;
    banner.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]');
      if (b) choose(b.dataset.ck === 'yes');
    });
    document.body.appendChild(banner);
  };

  // "Cookie settings" link in the footer reopens the banner.
  document.querySelectorAll('[data-cookie-settings]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', show);
  });

  const choice = read();
  if (choice === 'yes') load();
  else if (choice !== 'no') show();

  // ---- What we measure (only sent once analytics is on) ----
  document.addEventListener('sf:lead', e => { if (loaded) gtag('event', 'generate_lead', { package: e.detail && e.detail.package }); });
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-package]');
    if (p && loaded) gtag('event', 'choose_package', { package: p.dataset.package });
  });
})();
