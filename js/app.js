/**
 * ============================================================================
 * TUSUPERCARD - CONTROLADOR PRINCIPAL, PASE QR MAESTRO, VCARD Y EDITOR
 * ============================================================================
 * Coordina la interfaz, el modo visitante sin servidor (#hub=...), la síntesis
 * de contacto vCard (.vcf), el Pase QR Maestro, el asistente de protocolos
 * inteligentes y el reordenamiento en vivo de tarjetas.
 */

class SmartCardApp {
  constructor() {
    this.config = null;
    this.cards = [];
    this.activeView = "deck"; // 'deck' | 'grimorio'
    this.editingCardId = null;
    this.isGuestHub = false;
    this.activeProtoHelper = "web";
    this.currentMasterUrl = "";
  }

  async init() {
    const sharedPayload = await HubShareCodec.readFromCurrentHash();
    if (sharedPayload) {
      this.isGuestHub = true;
      this.config = sharedPayload.config;
      this.cards = sharedPayload.cards;
    } else {
      this.isGuestHub = false;
      this.config = CardStorageManager.getConfig();
      this.cards = CardStorageManager.getCards();
    }

    this.applyConfig();
    this.updateGuestBannerUI();
    this.setupEventListeners();
    this.updateCardCounts();

    window.deckEngine.init(this.cards);

    // Soporte de deep-link directo a una tarjeta (?card=pub-1)
    const params = new URLSearchParams(window.location.search);
    const targetCardId = params.get("card");
    if (targetCardId) {
      const found = this.cards.find((c) => c.id === targetCardId || c.numeral === targetCardId);
      if (found) {
        if (found.deck !== window.deckEngine.activeDeckType) {
          window.deckEngine.switchDeck(found.deck);
        }
        window.deckEngine.revealCard(found);
      }
    }
  }

  applyConfig() {
    const ownerEl = document.getElementById("owner-name-display");
    const titleEl = document.getElementById("oracle-title-display");
    const subEl = document.getElementById("oracle-sub-display");
    const bioEl = document.getElementById("oracle-bio-display");

    const owner = this.config.ownerName || "Máximo";
    const title = this.config.oracleTitle || "TuSuperCard";
    const sub = this.config.oracleSubtitle || "Smart Digital Business Cards";

    if (ownerEl) ownerEl.textContent = owner;
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = sub;
    if (bioEl) {
      bioEl.textContent =
        this.config.bio ||
        "Tarjeta de presentación digital interactiva. Explorá proyectos, copiá accesos directos o escaneá cualquier código QR al instante.";
    }

    document.title = `${owner} · ${title} (${sub})`;
    this.updateAudioButtonUI();
  }

  updateGuestBannerUI() {
    const banner = document.getElementById("guest-hub-banner");
    const ownerLabel = document.getElementById("guest-owner-label");
    if (!banner) return;

    if (this.isGuestHub) {
      if (ownerLabel) ownerLabel.textContent = this.config.ownerName || "Contacto";
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  updateCardCounts() {
    const pubCount = this.cards.filter((c) => c.deck === "public").length;
    const privCount = this.cards.filter((c) => c.deck === "personal").length;

    const pubBadge = document.getElementById("count-public-deck");
    const privBadge = document.getElementById("count-personal-deck");

    if (pubBadge) pubBadge.textContent = `${pubCount} ${pubCount === 1 ? "tarjeta" : "tarjetas"}`;
    if (privBadge) privBadge.textContent = `${privCount} ${privCount === 1 ? "tarjeta" : "tarjetas"}`;
  }

  setupEventListeners() {
    // Selector de Secciones (Perfil Público vs Contacto Directo)
    document.querySelectorAll(".deck-tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const deckType = e.currentTarget.dataset.deck;
        window.deckEngine.switchDeck(deckType);
      });
    });

    // Selector de Modo de Vista (Baraja 3D vs Catálogo Rápido)
    document.getElementById("view-deck-btn")?.addEventListener("click", () => {
      this.switchViewMode("deck");
    });
    document.getElementById("view-grimorio-btn")?.addEventListener("click", () => {
      this.switchViewMode("grimorio");
    });

    // Búsqueda rápida desde la barra superior
    document.getElementById("quick-search-btn")?.addEventListener("click", () => {
      this.openQuickSearch();
    });

    // Botón de Sonido
    document.getElementById("toggle-audio-btn")?.addEventListener("click", () => {
      const isMuted = window.smartCardAudio.toggleMute();
      this.updateAudioButtonUI();
      window.showToast(isMuted ? "Sonido silenciado" : "Efectos de sonido activados");
    });

    // Acciones Ejecutivas Hero: Pase QR Maestro & vCard (.vcf)
    document.getElementById("open-hub-qr-btn")?.addEventListener("click", () => {
      this.openHubQRModal();
    });
    document.getElementById("download-vcard-btn")?.addEventListener("click", () => {
      this.downloadActiveVCard();
    });

    // Eventos del Modal Pase QR Maestro
    document.getElementById("close-hub-qr-btn")?.addEventListener("click", () => this.closeHubQRModal());
    document.getElementById("hub-qr-backdrop")?.addEventListener("click", () => this.closeHubQRModal());
    document.getElementById("hub-include-custom-state")?.addEventListener("change", () => {
      this.refreshMasterHubQR();
    });
    document.getElementById("copy-live-hub-btn")?.addEventListener("click", () => {
      this.copyLiveHubURL();
    });
    document.getElementById("share-live-hub-btn")?.addEventListener("click", () => {
      this.shareLiveHubURL();
    });
    document.getElementById("download-master-png-btn")?.addEventListener("click", () => {
      this.downloadMasterHubPNG();
    });
    document.getElementById("modal-vcard-btn")?.addEventListener("click", () => {
      this.downloadActiveVCard();
    });

    // Banner de Modo Visitante (#hub=...)
    document.getElementById("guest-clone-btn")?.addEventListener("click", () => {
      this.cloneGuestHubToLocal();
    });
    document.getElementById("guest-exit-btn")?.addEventListener("click", () => {
      this.exitGuestHubMode();
    });

    // Escuchar cambios en el hash URL
    window.addEventListener("hashchange", async () => {
      const shared = await HubShareCodec.readFromCurrentHash();
      if (shared) {
        this.isGuestHub = true;
        this.config = shared.config;
        this.cards = shared.cards;
        this.applyConfig();
        this.updateGuestBannerUI();
        this.updateCardCounts();
        window.deckEngine.setCards(this.cards);
      }
    });

    // Abrir / Cerrar Panel de Control
    document.getElementById("open-altar-btn")?.addEventListener("click", () => {
      this.openAltarModal();
    });
    document.getElementById("close-altar-btn")?.addEventListener("click", () => {
      this.closeAltarModal();
    });
    document.getElementById("altar-backdrop")?.addEventListener("click", () => {
      this.closeAltarModal();
    });

    // Pestañas del Panel de Control
    document.querySelectorAll(".altar-tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const tab = e.currentTarget.dataset.tab;
        this.switchAltarTab(tab);
      });
    });

    // Asistente de Protocolos Inteligentes en el Editor
    document.querySelectorAll(".protocol-chip").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        this.selectProtocolHelper(e.currentTarget.dataset.proto);
      });
    });

    // Formulario de Identidad / Perfil
    document.getElementById("altar-identity-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveIdentityFromForm();
    });

    // Formulario de Tarjetas (Añadir / Editar)
    document.getElementById("altar-card-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveCardFromForm();
    });

    document.getElementById("new-card-btn")?.addEventListener("click", () => {
      this.resetCardForm();
    });

    // Compartir / Exportar / Importar / Reiniciar desde Pestaña 3
    document.getElementById("panel-copy-live-url-btn")?.addEventListener("click", async () => {
      const url = await HubShareCodec.buildShareableHubURL(this.config, this.cards);
      window.deckEngine.copyCardValue(url, "✓ ¡Enlace vivo (#hub) copiado listo para compartir!");
      window.supportWidget?.nudge();
    });
    document.getElementById("panel-open-master-qr-btn")?.addEventListener("click", () => {
      this.closeAltarModal();
      this.openHubQRModal();
    });
    document.getElementById("export-config-btn")?.addEventListener("click", () => {
      this.exportConfigJS();
    });
    document.getElementById("copy-json-btn")?.addEventListener("click", () => {
      this.copyConfigJSON();
    });
    document.getElementById("import-json-btn")?.addEventListener("click", () => {
      this.importConfigJSON();
    });
    document.getElementById("reset-defaults-btn")?.addEventListener("click", () => {
      this.resetToDefaults();
    });

    // Filtro de sección en la lista del Panel
    document.getElementById("altar-deck-filter")?.addEventListener("change", (e) => {
      this.renderAltarCardList(e.target.value);
    });
  }

  openQuickSearch() {
    if (this.activeView !== "grimorio") {
      this.switchViewMode("grimorio");
    }
    const searchInput = document.getElementById("grimorio-search-input");
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
  }

  // ==========================================
  // MODO VISITANTE (#HUB=...) Y PASE MAESTRO
  // ==========================================

  cloneGuestHubToLocal() {
    this.isGuestHub = false;
    CardStorageManager.saveConfig(this.config);
    CardStorageManager.saveCards(this.cards);
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    this.updateGuestBannerUI();
    window.showToast("✓ Colección guardada en tu navegador para editarla");
  }

  exitGuestHubMode() {
    this.isGuestHub = false;
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    this.config = CardStorageManager.getConfig();
    this.cards = CardStorageManager.getCards();
    this.applyConfig();
    this.updateGuestBannerUI();
    this.updateCardCounts();
    window.deckEngine.setCards(this.cards);
    window.showToast("✓ Volviste a tu SuperCard local");
  }

  async resolveMasterHubURL(includeCustomState = true) {
    if (this.isGuestHub) {
      return window.location.href;
    }
    const baseClean = `${window.location.origin}${window.location.pathname}`;
    if (includeCustomState) {
      return await HubShareCodec.buildShareableHubURL(this.config, this.cards);
    }
    return baseClean;
  }

  async openHubQRModal() {
    const modal = document.getElementById("hub-qr-modal");
    if (!modal) return;

    const checkbox = document.getElementById("hub-include-custom-state");
    if (checkbox && !this.isGuestHub) {
      checkbox.checked = CardStorageManager.hasCustomData();
    }

    modal.classList.add("open");
    window.syncBodyLock?.();
    if (window.smartCardAudio) window.smartCardAudio.playCardDraw();

    await this.refreshMasterHubQR();
  }

  async refreshMasterHubQR() {
    const checkbox = document.getElementById("hub-include-custom-state");
    const includeCustom = checkbox ? checkbox.checked : true;
    this.currentMasterUrl = await this.resolveMasterHubURL(includeCustom);

    // Si la URL con #hub es muy extensa para un QR compacto, usar URL limpia en el QR visual
    // manteniendo el enlace completo #hub en el botón "Copiar Enlace Vivo".
    const qrTargetUrl = this.currentMasterUrl.length > 2200
      ? `${window.location.origin}${window.location.pathname}`
      : this.currentMasterUrl;

    window.deckEngine.renderCardQR({ url: qrTargetUrl }, "hub-master-qr-box", qrTargetUrl, 6);
  }

  closeHubQRModal() {
    const modal = document.getElementById("hub-qr-modal");
    if (modal) modal.classList.remove("open");
    window.syncBodyLock?.();
  }

  async copyLiveHubURL() {
    const checkbox = document.getElementById("hub-include-custom-state");
    const url = await this.resolveMasterHubURL(checkbox ? checkbox.checked : true);
    window.deckEngine.copyCardValue(url, "✓ ¡Enlace del Hub copiado al portapapeles!");
    window.supportWidget?.nudge();
  }

  async shareLiveHubURL() {
    const checkbox = document.getElementById("hub-include-custom-state");
    const url = await this.resolveMasterHubURL(checkbox ? checkbox.checked : true);
    const owner = this.config.ownerName || "Máximo";

    if (navigator.share && /^https?:\/\//i.test(url)) {
      try {
        await navigator.share({
          title: `${owner} · ${this.config.oracleTitle || "TuSuperCard"}`,
          text: this.config.oracleSubtitle || "Tarjeta digital interactiva y accesos QR",
          url
        });
        window.supportWidget?.nudge();
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    window.deckEngine.copyCardValue(url, "✓ ¡Enlace del Hub copiado al portapapeles!");
  }

  async downloadMasterHubPNG() {
    const baseClean = `${window.location.origin}${window.location.pathname}`;
    const qrUrl = this.currentMasterUrl && this.currentMasterUrl.length <= 2200 ? this.currentMasterUrl : baseClean;
    window.deckEngine.downloadCardQR({
      numeral: "HUB",
      archetype: "PASE MAESTRO",
      category: this.config.oracleSubtitle || "TARJETA DIGITAL",
      title: this.config.ownerName || "TuSuperCard",
      destination: this.config.oracleTitle || "Hub de Conexiones & Portfolio",
      url: /^https?:\/\//i.test(qrUrl) ? qrUrl : "https://github.com/maximoGs/TuSuperCardWeb",
      accentColor: "#38bdf8"
    });
  }

  async downloadActiveVCard() {
    try {
      const baseUrl = /^https?:\/\//i.test(window.location.origin)
        ? `${window.location.origin}${window.location.pathname}`
        : "";
      const vcfContent = SmartProtocolEngine.generateVCard(this.config, this.cards, baseUrl);
      const blob = new Blob([vcfContent], { type: "text/vcard;charset=utf-8" });
      const link = document.createElement("a");
      const safeName = (this.config.ownerName || "contacto")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      link.href = URL.createObjectURL(blob);
      link.download = `${safeName || "contacto"}_TuSuperCard.vcf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1500);

      if (window.smartCardAudio) window.smartCardAudio.playPortalChime();
      window.showToast(`✓ Contacto de ${this.config.ownerName || "perfil"} (.vcf) descargado`);
      window.supportWidget?.nudge();
    } catch (e) {
      console.error("Error generando vCard:", e);
      window.showToast("No se pudo generar el archivo de contacto.");
    }
  }

  // ==========================================
  // VISTAS Y AUDIO
  // ==========================================

  switchAltarTab(tabName) {
    document.querySelectorAll(".altar-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    document.querySelectorAll(".altar-tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-panel-${tabName}`);
    });

    if (window.smartCardAudio) window.smartCardAudio.playShuffle();
  }

  updateAudioButtonUI() {
    const btn = document.getElementById("toggle-audio-btn");
    if (!btn) return;
    const muted = window.smartCardAudio.isMuted();
    btn.innerHTML = muted
      ? `<span class="icon">🔇</span> <span class="label">Silenciado</span>`
      : `<span class="icon">🔔</span> <span class="label">Sonido</span>`;
    btn.classList.toggle("muted", muted);
  }

  switchViewMode(mode) {
    this.activeView = mode;
    window.deckEngine.viewMode = mode;

    document.getElementById("view-deck-btn")?.classList.toggle("active", mode === "deck");
    document.getElementById("view-grimorio-btn")?.classList.toggle("active", mode === "grimorio");

    document.getElementById("deck-stage")?.classList.toggle("hidden", mode !== "deck");
    document.getElementById("grimorio-stage")?.classList.toggle("hidden", mode !== "grimorio");

    if (mode === "grimorio") {
      window.deckEngine.renderGrimorio();
    } else {
      window.deckEngine.renderCurrentDeck();
    }

    if (window.smartCardAudio) window.smartCardAudio.playShuffle();
  }

  // ==========================================
  // PANEL DE GESTIÓN Y ASISTENTE DE PROTOCOLOS
  // ==========================================

  selectProtocolHelper(protoType) {
    this.activeProtoHelper = protoType;
    document.querySelectorAll(".protocol-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.proto === protoType);
    });

    const box = document.getElementById("protocol-helper-box");
    const urlInput = document.getElementById("form-card-url");
    const sigilSelect = document.getElementById("form-card-sigil");
    const archInput = document.getElementById("form-card-archetype");
    if (!box || !urlInput) return;

    if (protoType === "web") {
      box.classList.add("hidden");
      box.innerHTML = "";
      urlInput.placeholder = "https://tu-sitio.com o github.com/usuario";
      return;
    }

    box.classList.remove("hidden");

    if (protoType === "whatsapp") {
      if (sigilSelect && !this.editingCardId) sigilSelect.value = "whatsapp";
      if (archInput && !archInput.value) archInput.value = "CHAT DIRECTO";
      box.innerHTML = `
        <div class="helper-grid">
          <input type="text" id="proto-wa-phone" class="form-input" placeholder="Teléfono con país (ej: 5492615000000)">
          <input type="text" id="proto-wa-msg" class="form-input" placeholder="Mensaje inicial opcional (ej: Hola, vi tu SuperCard)">
        </div>
      `;
      const syncWa = () => {
        const phone = document.getElementById("proto-wa-phone")?.value || "";
        const message = document.getElementById("proto-wa-msg")?.value || "";
        if (phone.trim()) {
          urlInput.value = SmartProtocolEngine.buildWhatsAppURI({ phone, message });
        }
      };
      document.getElementById("proto-wa-phone")?.addEventListener("input", syncWa);
      document.getElementById("proto-wa-msg")?.addEventListener("input", syncWa);
    } else if (protoType === "alias") {
      if (sigilSelect && !this.editingCardId) sigilSelect.value = "chalice";
      if (archInput && !archInput.value) archInput.value = "ALIAS & PAGOS";
      box.innerHTML = `
        <div class="helper-grid">
          <select id="proto-alias-kind" class="form-select">
            <option value="alias">Alias Bancario / MP</option>
            <option value="cbu">CBU (22 dígitos)</option>
            <option value="cvu">CVU (22 dígitos)</option>
          </select>
          <input type="text" id="proto-alias-val" class="form-input" placeholder="ej: mi.alias.mp">
        </div>
      `;
      const syncAlias = () => {
        const kind = document.getElementById("proto-alias-kind")?.value || "alias";
        const val = document.getElementById("proto-alias-val")?.value || "";
        if (val.trim()) {
          urlInput.value = SmartProtocolEngine.buildAliasURI(val, kind);
        }
      };
      document.getElementById("proto-alias-kind")?.addEventListener("change", syncAlias);
      document.getElementById("proto-alias-val")?.addEventListener("input", syncAlias);
    } else if (protoType === "wifi") {
      if (sigilSelect && !this.editingCardId) sigilSelect.value = "antenna";
      if (archInput && !archInput.value) archInput.value = "WI-FI DIRECTO";
      box.innerHTML = `
        <div class="helper-grid">
          <input type="text" id="proto-wifi-ssid" class="form-input" placeholder="Nombre de Red Wi-Fi (SSID)">
          <input type="text" id="proto-wifi-pass" class="form-input" placeholder="Contraseña Wi-Fi (vacío si es abierta)">
        </div>
      `;
      const syncWifi = () => {
        const ssid = document.getElementById("proto-wifi-ssid")?.value || "";
        const password = document.getElementById("proto-wifi-pass")?.value || "";
        if (ssid.trim()) {
          urlInput.value = SmartProtocolEngine.buildWifiURI({ ssid, password, encryption: "WPA" });
        }
      };
      document.getElementById("proto-wifi-ssid")?.addEventListener("input", syncWifi);
      document.getElementById("proto-wifi-pass")?.addEventListener("input", syncWifi);
    } else if (protoType === "mailto") {
      if (sigilSelect && !this.editingCardId) sigilSelect.value = "mail";
      if (archInput && !archInput.value) archInput.value = "EMAIL";
      box.innerHTML = `
        <div class="helper-grid">
          <input type="email" id="proto-mail-addr" class="form-input" placeholder="correo@tudominio.com">
          <input type="text" id="proto-mail-subj" class="form-input" placeholder="Asunto opcional">
        </div>
      `;
      const syncMail = () => {
        const addr = (document.getElementById("proto-mail-addr")?.value || "").trim();
        const subj = (document.getElementById("proto-mail-subj")?.value || "").trim();
        if (addr) {
          urlInput.value = subj ? `mailto:${addr}?subject=${encodeURIComponent(subj)}` : `mailto:${addr}`;
        }
      };
      document.getElementById("proto-mail-addr")?.addEventListener("input", syncMail);
      document.getElementById("proto-mail-subj")?.addEventListener("input", syncMail);
    }
  }

  openAltarModal() {
    const modal = document.getElementById("altar-modal");
    if (!modal) return;
    modal.classList.add("open");
    window.syncBodyLock?.();

    const ownerInput = document.getElementById("identity-owner-name");
    const titleInput = document.getElementById("identity-oracle-title");
    const subInput = document.getElementById("identity-oracle-sub");
    const bioInput = document.getElementById("identity-bio");

    if (ownerInput) ownerInput.value = this.config.ownerName || "";
    if (titleInput) titleInput.value = this.config.oracleTitle || "";
    if (subInput) subInput.value = this.config.oracleSubtitle || "";
    if (bioInput) bioInput.value = this.config.bio || "";

    const currentFilter = document.getElementById("altar-deck-filter")?.value || "all";
    this.renderAltarCardList(currentFilter);
    this.resetCardForm();
  }

  ensureLocalOwnership() {
    if (this.isGuestHub) {
      this.isGuestHub = false;
      history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      this.updateGuestBannerUI();
    }
  }

  saveIdentityFromForm() {
    this.ensureLocalOwnership();

    const ownerName = document.getElementById("identity-owner-name")?.value.trim() || "Máximo";
    const oracleTitle = document.getElementById("identity-oracle-title")?.value.trim() || "TuSuperCard";
    const oracleSubtitle = document.getElementById("identity-oracle-sub")?.value.trim() || "Smart Digital Business Cards";
    const bio = document.getElementById("identity-bio")?.value.trim() || "";

    this.config = {
      ...this.config,
      ownerName,
      oracleTitle,
      oracleSubtitle,
      bio
    };

    CardStorageManager.saveConfig(this.config);
    this.applyConfig();

    if (window.smartCardAudio) window.smartCardAudio.playPortalChime();
    window.showToast("✓ Información de perfil guardada con éxito");
  }

  closeAltarModal() {
    const modal = document.getElementById("altar-modal");
    if (modal) modal.classList.remove("open");
    window.syncBodyLock?.();
  }

  moveCardOrder(cardId, delta) {
    this.ensureLocalOwnership();
    const filterDeck = document.getElementById("altar-deck-filter")?.value || "all";
    const subset = filterDeck === "all" ? this.cards : this.cards.filter((c) => c.deck === filterDeck);
    const subIdx = subset.findIndex((c) => c.id === cardId);
    const targetSubIdx = subIdx + delta;
    if (subIdx === -1 || targetSubIdx < 0 || targetSubIdx >= subset.length) return;

    const idxA = this.cards.findIndex((c) => c.id === subset[subIdx].id);
    const idxB = this.cards.findIndex((c) => c.id === subset[targetSubIdx].id);
    if (idxA === -1 || idxB === -1) return;

    const copy = [...this.cards];
    const temp = copy[idxA];
    copy[idxA] = copy[idxB];
    copy[idxB] = temp;

    this.cards = copy;
    CardStorageManager.saveCards(this.cards);
    window.deckEngine.setCards(this.cards);
    this.renderAltarCardList(filterDeck);
    if (window.smartCardAudio) window.smartCardAudio.playShuffle();
  }

  renderAltarCardList(filterDeck = "all") {
    const listContainer = document.getElementById("altar-cards-list");
    if (!listContainer) return;
    listContainer.innerHTML = "";

    const filtered = filterDeck === "all" ? this.cards : this.cards.filter((c) => c.deck === filterDeck);

    if (filtered.length === 0) {
      listContainer.innerHTML = `<p class="altar-empty">No hay tarjetas en esta categoría.</p>`;
      return;
    }

    filtered.forEach((card, idx) => {
      const protocol = SmartProtocolEngine.parse(card.url);
      const item = document.createElement("div");
      item.className = `altar-card-row deck-${card.deck}`;
      item.innerHTML = `
        <div class="row-info">
          <span class="row-deck-badge ${card.deck === "public" ? "solar" : "lunar"}">
            ${card.deck === "public" ? "PÚBLICO" : "DIRECTO"}
          </span>
          <span class="row-num">${this.escapeHTML(card.numeral || "01")}</span>
          <div class="row-titles">
            <strong>${this.escapeHTML(card.title)}</strong>
            <small>${protocol.displayGlyph} ${this.escapeHTML(protocol.displayValue)}</small>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="row-btn move-up-btn" title="Subir posición" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="row-btn move-down-btn" title="Bajar posición" ${idx === filtered.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="row-btn edit-btn" title="Editar tarjeta">✎</button>
          <button type="button" class="row-btn delete-btn" title="Eliminar tarjeta">✕</button>
        </div>
      `;

      item.querySelector(".move-up-btn")?.addEventListener("click", () => this.moveCardOrder(card.id, -1));
      item.querySelector(".move-down-btn")?.addEventListener("click", () => this.moveCardOrder(card.id, 1));
      item.querySelector(".edit-btn")?.addEventListener("click", () => this.loadCardIntoForm(card));
      item.querySelector(".delete-btn")?.addEventListener("click", () => this.deleteCard(card.id));

      listContainer.appendChild(item);
    });
  }

  loadCardIntoForm(card) {
    this.editingCardId = card.id;
    this.selectProtocolHelper("web");

    document.getElementById("form-card-deck").value = card.deck || "public";
    document.getElementById("form-card-numeral").value = card.numeral || "01";
    document.getElementById("form-card-archetype").value = card.archetype || "PORTFOLIO";
    document.getElementById("form-card-title").value = card.title || "";
    document.getElementById("form-card-dest").value = card.destination || "";
    document.getElementById("form-card-url").value = card.url || "";
    document.getElementById("form-card-category").value = card.category || "General";
    document.getElementById("form-card-sigil").value = card.sigil || "code";
    document.getElementById("form-card-color").value = card.accentColor || "#3b82f6";

    const modeTitle = document.getElementById("altar-form-mode-title");
    if (modeTitle) modeTitle.textContent = `Editando: ${card.title}`;

    const submitBtn = document.getElementById("form-submit-btn");
    if (submitBtn) {
      submitBtn.innerHTML = `<span class="btn-sigil">✓</span> Actualizar Tarjeta`;
    }

    document.getElementById("altar-form-section")?.scrollIntoView({ behavior: "smooth" });
  }

  resetCardForm() {
    this.editingCardId = null;
    document.getElementById("altar-card-form")?.reset();
    document.getElementById("form-card-deck").value = window.deckEngine.activeDeckType || "public";
    document.getElementById("form-card-color").value = "#3b82f6";
    document.getElementById("form-card-numeral").value = String(this.cards.length + 1).padStart(2, "0");
    this.selectProtocolHelper("web");

    const modeTitle = document.getElementById("altar-form-mode-title");
    if (modeTitle) modeTitle.textContent = "Agregar Nueva Tarjeta";

    const submitBtn = document.getElementById("form-submit-btn");
    if (submitBtn) {
      submitBtn.innerHTML = `<span class="btn-sigil">✓</span> Guardar Tarjeta`;
    }
  }

  saveCardFromForm() {
    this.ensureLocalOwnership();

    const deck = document.getElementById("form-card-deck").value;
    const numeral = document.getElementById("form-card-numeral").value.trim() || "01";
    const archetype = document.getElementById("form-card-archetype").value.trim().toUpperCase() || "ENLACE";
    const title = document.getElementById("form-card-title").value.trim();
    const destination = document.getElementById("form-card-dest").value.trim() || "Acceso directo";
    const rawUrl = document.getElementById("form-card-url").value.trim();
    const category = document.getElementById("form-card-category").value.trim() || "General";
    const sigil = document.getElementById("form-card-sigil").value;
    const accentColor = document.getElementById("form-card-color").value;

    if (!title || !rawUrl) {
      window.showToast("Debés ingresar un título y un destino válido.");
      return;
    }

    // Normalizar URLs web sin esquema respetando protocolos especiales (WIFI:, alias:, mailto:, tel:)
    const parsed = SmartProtocolEngine.parse(rawUrl);
    const finalUrl = parsed.type === "web" || parsed.type === "whatsapp" ? parsed.href : rawUrl;
    const glowType = deck === "public" ? "sapphire" : "emerald";

    if (this.editingCardId) {
      const index = this.cards.findIndex((c) => c.id === this.editingCardId);
      if (index !== -1) {
        this.cards[index] = {
          ...this.cards[index],
          deck,
          numeral,
          archetype,
          title,
          destination,
          url: finalUrl,
          category,
          sigil,
          accentColor,
          glowType
        };
        window.showToast("✓ Tarjeta actualizada con éxito");
      }
    } else {
      const newCard = {
        id: `card-${Date.now()}`,
        deck,
        numeral,
        archetype,
        title,
        destination,
        url: finalUrl,
        category,
        sigil,
        accentColor,
        glowType
      };
      this.cards.push(newCard);
      window.showToast("✓ Tarjeta creada con éxito");
    }

    CardStorageManager.saveCards(this.cards);
    this.updateCardCounts();
    window.deckEngine.setCards(this.cards);
    this.renderAltarCardList(document.getElementById("altar-deck-filter")?.value || "all");
    this.resetCardForm();
  }

  deleteCard(cardId) {
    if (!confirm("¿Deseás eliminar esta tarjeta?")) return;
    this.ensureLocalOwnership();

    this.cards = this.cards.filter((c) => c.id !== cardId);
    CardStorageManager.saveCards(this.cards);
    this.updateCardCounts();
    window.deckEngine.setCards(this.cards);
    this.renderAltarCardList(document.getElementById("altar-deck-filter")?.value || "all");

    if (this.editingCardId === cardId) {
      this.resetCardForm();
    }

    window.showToast("Tarjeta eliminada.");
  }

  resetToDefaults() {
    if (!confirm("¿Restaurar las tarjetas predeterminadas? Se perderán las modificaciones locales no respaldadas.")) return;
    this.ensureLocalOwnership();

    const res = CardStorageManager.resetToDefaults();
    this.cards = res.cards;
    this.config = res.config;
    this.applyConfig();
    this.updateCardCounts();
    window.deckEngine.setCards(this.cards);
    this.renderAltarCardList("all");
    this.resetCardForm();

    window.showToast("✓ Valores originales restablecidos");
  }

  // Exporta js/cards-data.js completo y autoportante (incluye motores y clases auxiliares)
  exportConfigJS() {
    const fileContent = `/**
 * ============================================================================
 * TUSUPERCARD - DATOS, PROTOCOLOS INTELIGENTES Y CÓDEC DE ENLACES VIVOS
 * ============================================================================
 * Archivo autoportante generado desde el Panel de Control de TuSuperCard.
 */

const DEFAULT_CONFIG = ${JSON.stringify(this.config, null, 2)};

const DEFAULT_CARDS = ${JSON.stringify(this.cards, null, 2)};

${SmartProtocolEngine.toString()}

${HubShareCodec.toString()}

${CardStorageManager.toString()}

window.DEFAULT_CONFIG = DEFAULT_CONFIG;
window.DEFAULT_CARDS = DEFAULT_CARDS;
window.SmartProtocolEngine = SmartProtocolEngine;
window.HubShareCodec = HubShareCodec;
window.CardStorageManager = CardStorageManager;
`;

    const blob = new Blob([fileContent], { type: "application/javascript;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "cards-data.js";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);

    window.showToast("✓ Archivo cards-data.js descargado listo para desplegar");
    window.supportWidget?.nudge();
  }

  copyConfigJSON() {
    const jsonStr = JSON.stringify({ config: this.config, cards: this.cards }, null, 2);
    window.deckEngine.copyCardValue(jsonStr, "✓ Configuración JSON copiada al portapapeles");
  }

  importConfigJSON() {
    const input = prompt("Pegá aquí tu configuración JSON de tarjetas:");
    if (!input) return;

    try {
      const parsed = JSON.parse(input);
      if (parsed.cards && Array.isArray(parsed.cards)) {
        this.ensureLocalOwnership();
        this.cards = parsed.cards;
        if (parsed.config) this.config = { ...this.config, ...parsed.config };

        CardStorageManager.saveCards(this.cards);
        CardStorageManager.saveConfig(this.config);

        this.applyConfig();
        this.updateCardCounts();
        window.deckEngine.setCards(this.cards);
        this.renderAltarCardList("all");

        window.showToast("✓ Tarjetas y configuración importadas con éxito");
      } else {
        alert("El formato JSON no contiene una lista de 'cards' válida.");
      }
    } catch (e) {
      alert(`Error al procesar el JSON: ${e.message}`);
    }
  }

  escapeHTML(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
}

// Sincronizador de bloqueo de scroll del fondo cuando hay modales abiertos
window.syncBodyLock = () => {
  const cardModalActive = document.getElementById("card-reveal-stage")?.classList.contains("active");
  const altarModalOpen = document.getElementById("altar-modal")?.classList.contains("open");
  const supportModalOpen = document.getElementById("support-modal")?.classList.contains("open");
  const hubQrModalOpen = document.getElementById("hub-qr-modal")?.classList.contains("open");

  if (cardModalActive || altarModalOpen || supportModalOpen || hubQrModalOpen) {
    document.body.classList.add("modal-open");
  } else {
    document.body.classList.remove("modal-open");
  }
};

// ==========================================
// WIDGET DE VALORACIÓN & APOYO (ALIAS: EL.MISTICO)
// ==========================================
class SupportWidget {
  constructor() {
    this.modal = document.getElementById("support-modal");
    this.openBtn = document.getElementById("open-support-btn");
    this.closeBtn = document.getElementById("close-support-btn");
    this.backdrop = document.getElementById("support-backdrop");
    this.copyBtn = document.getElementById("support-copy-alias-btn");
    this.confirmBtn = document.getElementById("support-confirm-copy");
    this.alias = "el.mistico";

    this.init();
  }

  init() {
    if (!this.modal) return;

    this.openBtn?.addEventListener("click", () => this.open());
    this.closeBtn?.addEventListener("click", () => this.close());
    this.backdrop?.addEventListener("click", () => this.close());

    this.copyBtn?.addEventListener("click", () => this.copyAlias());
    this.confirmBtn?.addEventListener("click", () => this.copyAlias());

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.modal.classList.contains("open")) {
        this.close();
      }
    });
  }

  open() {
    this.modal?.classList.add("open");
    window.syncBodyLock?.();
    if (window.smartCardAudio) window.smartCardAudio.playShuffle();
  }

  close() {
    this.modal?.classList.remove("open");
    window.syncBodyLock?.();
  }

  copyAlias() {
    window.deckEngine.copyCardValue(this.alias, `✓ Alias "${this.alias}" copiado al portapapeles`);

    const labelSpan = this.copyBtn?.querySelector(".copy-label");
    if (labelSpan) {
      const oldText = labelSpan.textContent;
      labelSpan.textContent = "¡Copiado! ✓";
      this.copyBtn.style.background = "linear-gradient(135deg, #10b981 0%, #059669 100%)";
      setTimeout(() => {
        labelSpan.textContent = oldText;
        this.copyBtn.style.background = "";
      }, 2200);
    }

    if (this.confirmBtn) {
      const oldConfirm = this.confirmBtn.innerHTML;
      this.confirmBtn.innerHTML = `<span class="btn-sigil">✓</span> ¡Alias "${this.alias}" Copiado!`;
      setTimeout(() => {
        this.confirmBtn.innerHTML = oldConfirm;
      }, 2200);
    }
  }

  nudge() {
    if (!this.openBtn) return;
    this.openBtn.classList.remove("nudge-pulse");
    void this.openBtn.offsetWidth;
    this.openBtn.classList.add("nudge-pulse");
  }
}

// Toast de notificación
window.showToast = (message) => {
  let toast = document.getElementById("mystic-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "mystic-toast";
    toast.className = "mystic-toast";
    document.body.appendChild(toast);
  }

  toast.innerHTML = `<span class="toast-sigil">✦</span> ${message}`;
  toast.classList.add("visible");

  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2800);
};

// Iniciar aplicación al cargar el DOM con alias de retrocompatibilidad
window.addEventListener("DOMContentLoaded", () => {
  window.smartCardApp = new SmartCardApp();
  window.oracleApp = window.smartCardApp;
  window.smartCardApp.init();

  window.supportWidget = new SupportWidget();
});
