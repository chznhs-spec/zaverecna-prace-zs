(function () {
  // Musí se zachytit hned při spuštění skriptu, později je currentScript null.
  // Základ webu = složka, ve které leží layout.js (funguje v jakékoli hloubce).
  const BASE = new URL(".", document.currentScript.src).href;

  function ensureContainer(id, position) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      if (position === "top") {
        document.body.prepend(el);
      } else {
        document.body.append(el);
      }
    }
    return el;
  }

  function normalizePath(path) {
    return path
      .replace(/index\.html$/, "")
      .replace(/\.html$/, "")
      .replace(/\/$/, "");
  }

  function highlightActiveNav(container) {
    const here = normalizePath(window.location.pathname);
    container.querySelectorAll(".menu-text .menu-item").forEach((link) => {
      if (normalizePath(link.pathname) === here) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  function fillYear(container) {
    container.querySelectorAll("[data-current-year]").forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  // Tlačítko je vidět vždy; okno se souhlasem otevře, jen když je Google CMP načtený.
  function initCookieButton(container) {
    const btn = container.querySelector("#vlcr-cookie-settings-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const fc = window.googlefc;
      if (fc && typeof fc.showRevocationMessage === "function") {
        fc.showRevocationMessage();
      }
    });
  }

  async function fetchPartial(name) {
    const response = await fetch(`${BASE}partials/${name}.html`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} při načítání ${name}.html`);
    }
    return (await response.text()).replaceAll("{{BASE}}", BASE);
  }

  async function loadPartial(name, container, afterInsert) {
    try {
      container.innerHTML = await fetchPartial(name);
      if (afterInsert) afterInsert(container);
    } catch (err) {
      console.error("Chyba při načítání šablony:", err);
      if (window.location.protocol === "file:") {
        container.innerHTML =
          '<p style="padding:12px;font-family:sans-serif;color:#b91c1c;background:#fef2f2;">' +
          "Pro načítání záhlaví a zápatí přes fetch() spusť web přes HTTP server (ne přímo jako file://).</p>";
      }
      // Jinak necháme na místě případný obsah z <noscript>/původní HTML.
    }
  }

  function init() {
    const headerTarget = ensureContainer("site-header", "top");
    const footerTarget = ensureContainer("site-footer", "bottom");

    // Oba požadavky běží paralelně.
    loadPartial("header", headerTarget, highlightActiveNav);
    loadPartial("footer", footerTarget, function (c) {
      fillYear(c);
      initCookieButton(c);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
function bindConsentButton() {
  var btn = document.getElementById('vlcr-cookie-settings-btn');
  if (!btn || btn.dataset.vlcrBound === 'true') return;
  btn.dataset.vlcrBound = 'true';

  function openConsentDialog() {
    if (window.googlefc && typeof window.googlefc.showRevocationMessage === 'function') {
      window.googlefc.showRevocationMessage();
    }
  }

  btn.addEventListener('click', openConsentDialog);

  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({
    CONSENT_API_READY: function () {
      btn.dataset.cmpReady = 'true';
    }
  });
}

function hideIprHost(host) {
  if (!host || !host.shadowRoot) return false;
  var ipr = host.shadowRoot.querySelector('.ipr-container');
  if (!ipr) return false;

  if (!host.shadowRoot.getElementById('vlcr-hide-ipr-style')) {
    var style = document.createElement('style');
    style.id = 'vlcr-hide-ipr-style';
    style.textContent = '.ipr-container{display:none!important;}';
    host.shadowRoot.appendChild(style);
  }

  ipr.style.setProperty('display', 'none', 'important');
  host.style.setProperty('display', 'none', 'important');
  return true;
}

function sweep() {
  bindConsentButton();

  var found = false;
  var hosts = document.querySelectorAll('footer.vlcr-footer > div, body > div');
  for (var i = 0; i < hosts.length; i++) {
    if (hideIprHost(hosts[i])) found = true;
  }
  return found;
}

function startWatcher() {
  sweep();

  var observer = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      if (m.type === 'attributes' && m.target && m.target.shadowRoot) {
        hideIprHost(m.target);
      } else if (m.addedNodes && m.addedNodes.length) {
        sweep();
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style']
  });

  var ticks = 0;
  var timer = setInterval(function () {
    sweep();
    ticks++;
    if (ticks >= 30) clearInterval(timer);
  }, 500);

  setTimeout(function () {
    sweep();
    observer.disconnect();
    clearInterval(timer);
  }, 20000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startWatcher);
} else {
  startWatcher();
}

window.addEventListener('load', sweep);
})();