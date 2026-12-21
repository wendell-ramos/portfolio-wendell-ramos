(() => {
  const id = "G-QMBVHXP5PK";
  const key = "wr-analytics";
  const menu = document.querySelector(".start-menu-items");
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "privacy-settings";
  settings.textContent = "Privacidade";
  if (menu) {
    settings.prepend(document.querySelector(".settings-window .pixel-icon").cloneNode(true));
    menu.append(settings);
  } else {
    document.querySelector(".contact").append(settings);
  }

  const notice = document.createElement("dialog");
  notice.className = "privacy-notice";
  notice.setAttribute("aria-labelledby", "privacy-title");
  notice.innerHTML = `
    <strong id="privacy-title">Privacidade e cookies</strong>
    <p>O Google Analytics é opcional. Se você ativar, o Google usará cookies para medir visitas e cliques nos projetos e no WhatsApp. Você pode desativar aqui a qualquer momento.</p>
    <p class="privacy-status"></p>
    <div><button type="button" value="close">Fechar</button>
    <button type="button" value="toggle"></button></div>`;
  document.body.append(notice);
  let optedIn = false;
  settings.addEventListener("click", () => {
    if (menu) closeStartMenu();
    notice.showModal();
  });

  let loaded = false;
  let enabled = false;
  function gtag() { window.dataLayer.push(arguments); }

  function applyChoice(choice) {
    optedIn = choice === "yes";
    notice.querySelector(".privacy-status").textContent = optedIn ? "Medição ativada." : "Medição desativada.";
    notice.querySelector('[value="toggle"]').textContent = optedIn ? "Desativar" : "Ativar";
    enabled = optedIn && location.hostname === "wendellramos.com.br";
    window["ga-disable-" + id] = !enabled;
    if (!enabled) {
      if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
      if (choice === "no") {
        for (const name of ["_ga", "_ga_" + id.slice(2)]) {
          const expired = name + "=; Max-Age=0; Path=/; SameSite=Lax; Secure";
          document.cookie = expired;
          document.cookie = expired + "; Domain=wendellramos.com.br";
        }
      }
      return;
    }
    if (loaded) {
      gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    loaded = true;
    // A tag pode restaurar os parâmetros da URL mesmo com page_location explícito.
    if (location.search) history.replaceState(history.state, "", location.pathname + location.hash);
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    });
    gtag("js", new Date());
    gtag("config", id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: "wendellramos.com.br",
      page_location: document.querySelector('link[rel="canonical"]').href,
      page_referrer: document.referrer.split(/[?#]/)[0]
    });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(tag);
  }

  notice.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    notice.close();
    if (button.value === "close") return;
    const choice = optedIn ? "no" : "yes";
    try { localStorage.setItem(key, choice); } catch { /* Só nesta página. */ }
    applyChoice(choice);
  });
  function restoreChoice() {
    let choice = null;
    try { choice = localStorage.getItem(key); } catch { /* Armazenamento bloqueado. */ }
    applyChoice(choice);
  }
  restoreChoice();
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) restoreChoice();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) restoreChoice();
  });

  // Nunca envie a URL do WhatsApp ou o texto da mensagem como parâmetro.
  const projects = new Map([
    ["https://divinasalsa.com.br/", "divina_salsa"],
    ["https://edvaldofilms.com.br/", "edvaldo_films"],
    ["https://wendell-ramos.github.io/GeradorPortfolios/", "portfy"],
    ["https://fincontrol-2os.pages.dev/", "fincontrol"]
  ]);
  document.addEventListener("click", event => {
    if (!enabled) return;
    const link = event.target.closest("a[href]");
    if (!link) return;
    if (link.hostname === "wa.me") gtag("event", "whatsapp_click");
    if (projects.has(link.href)) {
      gtag("event", "select_content", { content_type: "project", item_id: projects.get(link.href) });
    }
  });
})();
