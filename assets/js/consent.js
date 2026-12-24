(() => {
  /* Configuración de analítica y consentimiento */
  const CONFIG = {
    // Reemplazar por el ID de medición de Google Analytics 4 (formato G-XXXXXXXXXX).
    measurementId: "G-HJMNEPT29Z",
    consentKey: "hdc_cookie_consent_v1",
    consentVersion: "1.0",
    consentDurationDays: 365,
    cookiesUrl: "/politica-de-cookies",
    privacyUrl: "/politica-de-privacidad",
  };

  const DAY_MS = 24 * 60 * 60 * 1000;
  const hasValidMeasurementId = () =>
    /^G-[A-Z0-9]{6,}$/.test(CONFIG.measurementId) && !/X{4,}/.test(CONFIG.measurementId);

  let memoryConsent = null;
  let bannerEl = null;
  let lastTrigger = null;
  let gaLoaded = false;
  let clicksBound = false;
  let sectionObserver = null;
  const observedSections = new Set();

  /* Persistencia del consentimiento */
  function readConsent() {
    try {
      const raw = window.localStorage.getItem(CONFIG.consentKey);
      if (!raw) return memoryConsent;
      const data = JSON.parse(raw);
      const valid =
        data &&
        data.version === CONFIG.consentVersion &&
        typeof data.analytics === "boolean" &&
        typeof data.expiresAt === "number" &&
        Date.now() <= data.expiresAt;
      if (!valid) {
        window.localStorage.removeItem(CONFIG.consentKey);
        return memoryConsent;
      }
      return data;
    } catch (error) {
      return memoryConsent;
    }
  }

  function writeConsent(analytics) {
    const now = new Date();
    const data = {
      version: CONFIG.consentVersion,
      analytics: Boolean(analytics),
      timestamp: now.toISOString(),
      expiresAt: now.getTime() + CONFIG.consentDurationDays * DAY_MS,
    };
    memoryConsent = data;
    try {
      window.localStorage.setItem(CONFIG.consentKey, JSON.stringify(data));
    } catch (error) {
      // Si el navegador bloquea localStorage, la decisión solo aplica a esta página.
    }
    return data;
  }

  /* Google Analytics 4 */
  function gaDisabledKey() {
    return "ga-disable-" + CONFIG.measurementId;
  }

  function deleteAnalyticsCookies() {
    const names = new Set(["_ga", "_gid", "_gat"]);
    document.cookie.split(";").forEach((entry) => {
      const name = entry.split("=")[0].trim();
      if (name === "_ga" || name === "_gid" || name === "_gat" || name.indexOf("_ga_") === 0) {
        names.add(name);
      }
    });

    const host = window.location.hostname;
    const domains = host ? ["", host, "." + host] : [""];
    names.forEach((name) => {
      domains.forEach((domain) => {
        const domainAttr = domain ? "; domain=" + domain : "";
        const secureAttr = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + domainAttr + secureAttr;
      });
    });
  }

  function getSectionId(element) {
    const section = element.closest("section[id], [data-analytics-section]");
    if (section) return section.id || section.getAttribute("data-analytics-section") || "general";
    if (element.closest("header")) return "header";
    if (element.closest("footer")) return "footer";
    return "general";
  }

  function bindClickTracking() {
    if (clicksBound) return;
    clicksBound = true;

    document.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest("a[href]");
        if (!link) return;

        const href = link.getAttribute("href") || "";
        const text = (link.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
        let eventName = "";

        if (href.indexOf("wa.me") !== -1 || href.indexOf("whatsapp.com") !== -1) {
          eventName = "whatsapp_click";
        } else if (href.indexOf("tel:") === 0) {
          eventName = "phone_click";
        } else if (href.indexOf("mailto:") === 0) {
          eventName = "email_click";
        } else if (/\.vcf(\?|$)/i.test(href)) {
          eventName = "contact_download";
        } else if (link.classList.contains("btn") || link.classList.contains("text-link")) {
          eventName = "cta_clicked";
        }

        if (!eventName || typeof window.gtag !== "function") return;

        window.gtag("event", eventName, {
          link_text: text,
          link_url: href,
          cta_section: getSectionId(link),
          page_location: window.location.href,
        });
      },
      true
    );
  }

  function startSectionTracking() {
    if (!("IntersectionObserver" in window) || sectionObserver) return;

    const sections = document.querySelectorAll("main section[id]");
    if (!sections.length) return;

    sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || observedSections.has(entry.target.id)) return;
          observedSections.add(entry.target.id);

          const titleEl = entry.target.querySelector("h1, h2, h3");
          const title = titleEl ? titleEl.textContent.replace(/\s+/g, " ").trim().slice(0, 120) : "";

          if (typeof window.gtag === "function") {
            window.gtag("event", "section_view", {
              section_id: entry.target.id,
              section_title: title,
              page_location: window.location.href,
            });
          }
        });
      },
      { threshold: 0.2 }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  function loadAnalytics() {
    if (!hasValidMeasurementId()) return;

    window[gaDisabledKey()] = false;

    if (gaLoaded) {
      if (typeof window.gtag === "function") {
        window.gtag("consent", "update", { analytics_storage: "granted" });
      }
      startSectionTracking();
      return;
    }

    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
    });
    window.gtag("config", CONFIG.measurementId, {
      anonymize_ip: true,
      send_page_view: true,
    });

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.measurementId);
    document.head.appendChild(script);

    bindClickTracking();
    startSectionTracking();
  }

  function disableAnalytics() {
    if (!gaLoaded) return;

    window[gaDisabledKey()] = true;
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
    if (sectionObserver) {
      sectionObserver.disconnect();
      sectionObserver = null;
    }
    observedSections.clear();
    deleteAnalyticsCookies();
  }

  function applyConsent(analytics) {
    if (analytics) loadAnalytics();
    else disableAnalytics();
  }

  /* Banner de cookies */
  function buildBanner() {
    const banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.id = "cookie-banner";
    banner.hidden = true;
    banner.tabIndex = -1;
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-labelledby", "cookie-banner-title");
    banner.setAttribute("aria-describedby", "cookie-banner-text");

    banner.innerHTML =
      '<div class="cookie-banner__inner">' +
        '<div class="cookie-banner__copy">' +
          '<p class="cookie-banner__title" id="cookie-banner-title">Cookies y analítica</p>' +
          '<p id="cookie-banner-text">Usamos almacenamiento técnico necesario para recordar tu decisión y, solo si lo aceptas, cookies de Google Analytics 4 para medir visitas, secciones vistas y clics en los canales de contacto. ' +
            '<a href="' + CONFIG.cookiesUrl + '">Política de cookies</a> · <a href="' + CONFIG.privacyUrl + '">Política de privacidad</a>' +
          '</p>' +
        '</div>' +
        '<div class="cookie-banner__actions">' +
          '<button type="button" class="cookie-btn cookie-btn--ghost" data-cookie-action="reject">Rechazar</button>' +
          '<button type="button" class="cookie-btn cookie-btn--ghost" data-cookie-action="configure" aria-expanded="false" aria-controls="cookie-config">Configurar</button>' +
          '<button type="button" class="cookie-btn cookie-btn--primary" data-cookie-action="accept">Aceptar analítica</button>' +
        '</div>' +
        '<div class="cookie-banner__config" id="cookie-config" hidden>' +
          '<label class="cookie-toggle">' +
            '<input type="checkbox" checked disabled>' +
            '<span><strong>Estrictamente necesarias.</strong> Siempre activas para recordar tu decisión y la seguridad del sitio.</span>' +
          '</label>' +
          '<label class="cookie-toggle">' +
            '<input type="checkbox" data-cookie-analytics>' +
            '<span><strong>Analítica (Google Analytics 4).</strong> Mide visitas, secciones vistas y clics en contacto. No está preseleccionada.</span>' +
          '</label>' +
          '<div class="cookie-banner__config-actions">' +
            '<button type="button" class="cookie-btn cookie-btn--primary" data-cookie-action="save">Guardar preferencias</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);

    banner.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("[data-cookie-action]");
      if (!button) return;

      const action = button.getAttribute("data-cookie-action");
      if (action === "configure") {
        const panel = banner.querySelector(".cookie-banner__config");
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        button.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) {
          const checkbox = banner.querySelector("[data-cookie-analytics]");
          if (checkbox) checkbox.focus();
        }
        return;
      }

      if (action === "accept") {
        saveAndClose(true);
      } else if (action === "reject") {
        saveAndClose(false);
      } else if (action === "save") {
        const checkbox = banner.querySelector("[data-cookie-analytics]");
        saveAndClose(Boolean(checkbox && checkbox.checked));
      }
    });

    return banner;
  }

  function syncBannerControls() {
    if (!bannerEl) return;
    const consent = readConsent();
    const checkbox = bannerEl.querySelector("[data-cookie-analytics]");
    if (checkbox) checkbox.checked = Boolean(consent && consent.analytics);
  }

  function openBanner(showConfig) {
    if (!bannerEl) bannerEl = buildBanner();
    syncBannerControls();

    const panel = bannerEl.querySelector(".cookie-banner__config");
    const configButton = bannerEl.querySelector('[data-cookie-action="configure"]');
    const shouldShowConfig = Boolean(showConfig);
    panel.hidden = !shouldShowConfig;
    if (configButton) configButton.setAttribute("aria-expanded", String(shouldShowConfig));

    if (bannerEl.hidden) {
      bannerEl.hidden = false;
      document.documentElement.classList.add("has-cookie-banner");
      window.requestAnimationFrame(() => {
        bannerEl.focus({ preventScroll: true });
      });
    }
  }

  function closeBanner() {
    if (!bannerEl || bannerEl.hidden) return;
    bannerEl.hidden = true;
    document.documentElement.classList.remove("has-cookie-banner");
    if (lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
  }

  function saveAndClose(analytics) {
    writeConsent(analytics);
    applyConsent(analytics);
    closeBanner();
  }

  function bindTriggers() {
    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest("[data-cookie-preferences]");
      if (!trigger) return;
      event.preventDefault();
      lastTrigger = trigger;
      openBanner(true);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !bannerEl || bannerEl.hidden) return;
      if (readConsent()) closeBanner();
    });
  }

  function init() {
    bindTriggers();
    const consent = readConsent();
    if (consent) {
      applyConsent(consent.analytics);
    } else {
      openBanner(false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
