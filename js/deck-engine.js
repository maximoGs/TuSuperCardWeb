/**
 * ============================================================================
 * TUSUPERCARD - MOTOR DE BARAJA 3D, PROTOCOLOS EN VIVO Y EXPORTACIÓN PNG
 * ============================================================================
 * Controla la baraja apilada en 3D, el abanico radial / carrusel móvil,
 * el giro físico de entrada, el modo Escaneo QR de Bolsillo (alto contraste),
 * la búsqueda transversal instantánea y la exportación de tarjetas PNG HD.
 */

class DeckEngine {
  constructor() {
    this.activeDeckType = "public"; // 'public' | 'personal'
    this.cards = [];
    this.currentDrawnCard = null;
    this.viewMode = "deck"; // 'deck' | 'spread' | 'grimorio'
    this.qrSpotlightOpen = false;

    this.deckContainer = document.getElementById("deck-stage");
    this.activeCardModal = document.getElementById("card-reveal-stage");
    this.grimorioContainer = document.getElementById("grimorio-grid");

    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchEndX = 0;

    this.compactQuery = window.matchMedia("(max-width: 640px)");
    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  }

  isCompactViewport() {
    return this.compactQuery.matches;
  }

  init(cards) {
    this.cards = cards;
    this.renderCurrentDeck();
    this.setupDeckInteractions();
  }

  setCards(cards) {
    this.cards = cards;
    this.renderCurrentDeck();
    if (this.viewMode === "grimorio") {
      this.renderGrimorio();
    }
  }

  getActiveCards() {
    return this.cards.filter((c) => c.deck === this.activeDeckType);
  }

  switchDeck(deckType) {
    if (this.activeDeckType === deckType) return;
    this.activeDeckType = deckType;

    if (window.smartCardAudio) {
      window.smartCardAudio.playShuffle();
    }

    document.querySelectorAll(".deck-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.deck === deckType);
    });

    document.body.dataset.activeDeck = deckType;

    // Resetear filtro de categoría al cambiar de sección si no existe en la nueva
    this.grimorioActiveCategory = "all";

    this.renderCurrentDeck();
    if (this.viewMode === "grimorio") {
      this.renderGrimorio();
    }
  }

  renderCurrentDeck() {
    const activeCards = this.getActiveCards();
    if (!this.deckContainer) return;

    this.deckContainer.innerHTML = "";

    if (activeCards.length === 0) {
      this.deckContainer.innerHTML = `
        <div class="empty-deck-notice">
          <div class="empty-sigil">🎴</div>
          <p class="empty-title">No hay tarjetas en esta sección</p>
          <p class="empty-desc">Esta colección está vacía. Abrí el Panel de Control para agregar tus primeros enlaces o accesos.</p>
          <button type="button" id="empty-open-panel-btn" class="mystic-btn primary-gold">
            <span class="btn-sigil">⚙</span> Agregar Nuevas Tarjetas
          </button>
        </div>
      `;
      document.getElementById("empty-open-panel-btn")?.addEventListener("click", () => {
        window.smartCardApp?.openAltarModal();
      });
      return;
    }

    if (this.viewMode === "deck") {
      this.renderStackedDeck(activeCards);
    } else if (this.viewMode === "spread") {
      this.renderFannedSpread(activeCards);
    }
  }

  // Renderiza la baraja física apilada en 3D con vista previa de la tarjeta insignia
  renderStackedDeck(activeCards) {
    const leadCard = activeCards[0];
    const stackWrap = document.createElement("div");
    stackWrap.className = `card-stack-wrap deck-${this.activeDeckType}`;
    stackWrap.id = "card-stack-interactive";
    stackWrap.setAttribute("role", "button");
    stackWrap.setAttribute("tabindex", "0");
    stackWrap.setAttribute(
      "aria-label",
      `Abrir baraja ${this.activeDeckType === "public" ? "Perfil Público" : "Contacto Directo"} (${activeCards.length} tarjetas)`
    );

    const visibleLayers = Math.min(activeCards.length, 6);

    for (let i = 0; i < visibleLayers; i++) {
      const layer = document.createElement("div");
      layer.className = `deck-layer layer-${i}`;

      const offsetX = i * 2.5;
      const offsetY = -(i * 3);
      const rotate = ((i % 2 === 0 ? 1 : -1) * (i * 0.8)).toFixed(1);

      layer.style.transform = `translate3d(${offsetX}px, ${offsetY}px, ${-i * 8}px) rotateZ(${rotate}deg)`;
      layer.style.zIndex = String(visibleLayers - i);

      if (i === 0) {
        layer.innerHTML = this.getCardBackHTML(this.activeDeckType, activeCards.length, null, leadCard);
        layer.setAttribute("title", `Clic para abrir ${leadCard.numeral} · ${leadCard.title}`);
      }

      stackWrap.appendChild(layer);
    }

    const controls = document.createElement("div");
    controls.className = "deck-stack-controls";
    controls.innerHTML = `
      <button type="button" id="open-first-card-btn" class="mystic-btn primary-gold" title="Abrir tarjeta principal (${this.escapeHTML(leadCard.title)})">
        <span class="btn-sigil">◈</span> Explorar Baraja
      </button>
      <button type="button" id="fan-deck-btn" class="mystic-btn secondary-ethereal" title="Desplegar todas las tarjetas de la sección">
        <span class="btn-sigil">🎴</span> Extender (${activeCards.length})
      </button>
      <button type="button" id="draw-card-btn" class="mystic-btn tertiary-ghost" title="Descubrir una tarjeta aleatoria sin repetir">
        <span class="btn-sigil">🎲</span> Al Azar
      </button>
    `;

    this.deckContainer.appendChild(stackWrap);
    this.deckContainer.appendChild(controls);

    const openPrimary = () => this.openLeadCard();
    stackWrap.addEventListener("click", openPrimary);
    stackWrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPrimary();
      }
    });
    document.getElementById("open-first-card-btn")?.addEventListener("click", openPrimary);
    document.getElementById("fan-deck-btn")?.addEventListener("click", () => this.toggleSpreadView());
    document.getElementById("draw-card-btn")?.addEventListener("click", () => this.drawRandomCard());
  }

  // Renderiza las tarjetas en un abanico dinámico (o carrusel en móviles)
  renderFannedSpread(activeCards) {
    if (this.isCompactViewport()) {
      this.renderSpreadCarousel(activeCards);
      return;
    }

    const spreadWrap = document.createElement("div");
    spreadWrap.className = "fanned-spread-wrap";

    const total = activeCards.length;
    const arcDegrees = Math.min(76, total * 9);
    const step = total > 1 ? arcDegrees / (total - 1) : 0;
    const startAngle = -arcDegrees / 2;

    activeCards.forEach((card, idx) => {
      const cardEl = document.createElement("div");
      cardEl.className = "spread-card";
      const angle = startAngle + step * idx;
      const transY = Math.abs(angle) * 1.5;

      cardEl.style.transform = `rotate(${angle}deg) translateY(${transY}px)`;
      cardEl.style.zIndex = String(idx + 1);

      cardEl.innerHTML = `
        <div class="spread-card-inner">
          ${this.getCardBackHTML(this.activeDeckType, null, card.numeral, card)}
          <div class="spread-card-label">${this.escapeHTML(card.numeral)} · ${this.escapeHTML(card.archetype)}</div>
        </div>
      `;

      cardEl.addEventListener("click", () => {
        this.revealCard(card);
      });

      spreadWrap.appendChild(cardEl);
    });

    this.deckContainer.appendChild(spreadWrap);
    this.appendSpreadControls();
  }

  // Carrusel horizontal con scroll-snap para dispositivos táctiles
  renderSpreadCarousel(activeCards) {
    const carousel = document.createElement("div");
    carousel.className = "spread-carousel";
    carousel.setAttribute("aria-label", "Tarjetas de la sección, deslizá para explorar");

    activeCards.forEach((card) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "spread-carousel-card";
      item.setAttribute("aria-label", `Abrir tarjeta ${card.numeral} · ${card.title}`);
      item.innerHTML = `
        <div class="spread-card-inner">
          ${this.getCardBackHTML(this.activeDeckType, null, card.numeral, card)}
          <div class="spread-card-label">${this.escapeHTML(card.numeral)} · ${this.escapeHTML(card.archetype)}</div>
        </div>
      `;
      item.addEventListener("click", () => this.revealCard(card));
      carousel.appendChild(item);
    });

    const hint = document.createElement("p");
    hint.className = "spread-carousel-hint";
    hint.textContent = "← Deslizá para explorar · Tocá una tarjeta para abrirla →";

    this.deckContainer.appendChild(carousel);
    this.deckContainer.appendChild(hint);
    this.appendSpreadControls();
  }

  appendSpreadControls() {
    const controls = document.createElement("div");
    controls.className = "deck-stack-controls";
    controls.innerHTML = `
      <button type="button" id="collapse-deck-btn" class="mystic-btn secondary-ethereal">
        <span class="btn-sigil">↩</span> Apilar Baraja
      </button>
      <button type="button" id="draw-spread-btn" class="mystic-btn primary-gold">
        <span class="btn-sigil">🎲</span> Tarjeta al Azar
      </button>
    `;

    this.deckContainer.appendChild(controls);

    document.getElementById("collapse-deck-btn")?.addEventListener("click", () => {
      this.viewMode = "deck";
      this.renderCurrentDeck();
    });
    document.getElementById("draw-spread-btn")?.addEventListener("click", () => {
      this.drawRandomCard();
    });
  }

  toggleSpreadView() {
    this.viewMode = this.viewMode === "spread" ? "deck" : "spread";
    if (window.smartCardAudio) {
      window.smartCardAudio.playShuffle();
    }
    this.renderCurrentDeck();
  }

  // Reverso ejecutivo con ícono personalizado o insignia de sección
  getCardBackHTML(deckType, cardCount = null, numeral = null, cardHint = null) {
    const isPublic = deckType === "public";
    const iconName = cardHint?.sigil || (isPublic ? "compass" : "wave");
    const sigilSVG = getSigilSVG(iconName);
    const deckName = cardHint && numeral ? cardHint.title : (isPublic ? "PERFIL PÚBLICO" : "CONTACTO DIRECTO");
    const subTitle = cardHint && !numeral
      ? `Inicia en ${cardHint.numeral} · ${cardHint.title}`
      : (isPublic ? "Proyectos & Portfolio" : "Canales Inmediatos");

    return `
      <div class="card-back-design ${isPublic ? "back-solar" : "back-lunar"}">
        <div class="tarot-border-outer">
          <div class="tarot-corner c-tl">◈</div>
          <div class="tarot-corner c-tr">◈</div>
          <div class="tarot-corner c-bl">◈</div>
          <div class="tarot-corner c-br">◈</div>
          <div class="tarot-border-inner">
            <div class="back-top-numeral">${this.escapeHTML(numeral ? numeral : (cardCount ? `${cardCount} TARJETAS` : "TUSUPERCARD"))}</div>
            <div class="back-sigil-center">
              ${sigilSVG}
            </div>
            <div class="back-bottom-titles">
              <span class="back-deck-name">${this.escapeHTML(deckName)}</span>
              <span class="back-deck-sub">${this.escapeHTML(subTitle)}</span>
            </div>
          </div>
        </div>
        <div class="holographic-foil"></div>
      </div>
    `;
  }

  // Abre la primera tarjeta de la sección activa de forma determinista
  openLeadCard() {
    const activeCards = this.getActiveCards();
    if (activeCards.length === 0) return;

    if (window.smartCardAudio) {
      window.smartCardAudio.playCardDraw();
    }

    this.revealCard(activeCards[0]);
  }

  // Selección aleatoria inteligente sin repetición consecutiva
  drawRandomCard() {
    const activeCards = this.getActiveCards();
    if (activeCards.length === 0) return;

    if (window.smartCardAudio) {
      window.smartCardAudio.playCardDraw();
    }

    let pool = activeCards;
    if (activeCards.length > 1 && this.currentDrawnCard) {
      pool = activeCards.filter((c) => c.id !== this.currentDrawnCard.id);
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    this.revealCard(pool[randomIndex]);
  }

  // Revela una tarjeta con física 3D, barra de progreso, acciones inteligentes y zoom QR
  revealCard(card, options = {}) {
    if (!card) return;
    const modal = this.activeCardModal;
    if (!modal) return;

    const wasAlreadyOpen = modal.classList.contains("active");
    const skipEntranceFlip = Boolean(options.instantFlip || wasAlreadyOpen || this.reducedMotionQuery.matches);

    this.currentDrawnCard = card;
    this.qrSpotlightOpen = false;

    if (window.smartCardAudio) {
      if (wasAlreadyOpen) {
        window.smartCardAudio.playShuffle();
      } else {
        setTimeout(() => window.smartCardAudio.playCardFlip(), 140);
      }
    }

    // Determinar lista contextual de navegación (sección de la tarjeta)
    const sectionCards = this.cards.filter((c) => c.deck === card.deck);
    const navCards = sectionCards.length > 0 ? sectionCards : this.cards;
    const currentIndex = Math.max(0, navCards.findIndex((c) => c.id === card.id));
    const hasMultiple = navCards.length > 1;
    const protocol = SmartProtocolEngine.parse(card.url);

    const primaryActionHTML = protocol.primaryMode === "link-blank"
      ? `
        <a href="${this.escapeHTML(protocol.href)}" target="_blank" rel="noopener noreferrer" class="mystic-action-btn primary" id="open-portal-btn">
          <span class="action-icon">${protocol.primaryIcon}</span>
          <div class="action-text">
            <span class="action-title">${this.escapeHTML(protocol.primaryTitle)}</span>
            <span class="action-sub">${this.escapeHTML(protocol.primarySub)}</span>
          </div>
        </a>
      `
      : protocol.primaryMode === "link-self"
        ? `
          <a href="${this.escapeHTML(protocol.href)}" class="mystic-action-btn primary" id="open-portal-btn">
            <span class="action-icon">${protocol.primaryIcon}</span>
            <div class="action-text">
              <span class="action-title">${this.escapeHTML(protocol.primaryTitle)}</span>
              <span class="action-sub">${this.escapeHTML(protocol.primarySub)}</span>
            </div>
          </a>
        `
        : `
          <button type="button" class="mystic-action-btn primary" id="open-portal-btn">
            <span class="action-icon">${protocol.primaryIcon}</span>
            <div class="action-text">
              <span class="action-title">${this.escapeHTML(protocol.primaryTitle)}</span>
              <span class="action-sub">${this.escapeHTML(protocol.primarySub)}</span>
            </div>
          </button>
        `;

    const stepperDotsHTML = hasMultiple
      ? navCards
          .map(
            (c, idx) => `
            <button
              type="button"
              class="reveal-step-dot ${idx === currentIndex ? "active" : ""}"
              data-jump-id="${this.escapeHTML(c.id)}"
              title="${this.escapeHTML(`${c.numeral} · ${c.title}`)}"
              aria-label="Ir a tarjeta ${idx + 1}: ${this.escapeHTML(c.title)}"
            ></button>
          `
          )
          .join("")
      : "";

    modal.classList.add("active");
    window.syncBodyLock?.();

    modal.innerHTML = `
      <div class="card-reveal-backdrop" id="close-card-backdrop"></div>

      ${hasMultiple ? `
        <button type="button" class="modal-nav-btn prev-card-btn" id="modal-prev-btn" title="Tarjeta anterior (←)" aria-label="Tarjeta anterior">‹</button>
        <button type="button" class="modal-nav-btn next-card-btn" id="modal-next-btn" title="Tarjeta siguiente (→)" aria-label="Tarjeta siguiente">›</button>
      ` : ""}

      <div class="card-reveal-container">
        <!-- Barra superior de progreso e índice -->
        <div class="reveal-stepper-bar">
          <span class="reveal-counter-badge">
            ${String(currentIndex + 1).padStart(2, "0")} / ${String(navCards.length).padStart(2, "0")} · ${card.deck === "personal" ? "Contacto Directo" : "Perfil Público"}
          </span>
          ${hasMultiple ? `<div class="reveal-dots-track">${stepperDotsHTML}</div>` : ""}
          <button type="button" class="reveal-zoom-pill" id="toggle-qr-spotlight-btn" title="Modo Escaneo de Alto Contraste (Tecla Z)">
            <span>🔆</span> Ampliar QR
          </button>
        </div>

        <div class="card-3d-wrapper ${wasAlreadyOpen ? "quick-switch" : ""}" id="revealed-card-3d" title="Tocá para girar · Tocá el QR para ampliar">
          <div class="card-flip-inner ${skipEntranceFlip ? "flipped" : ""}" id="revealed-flip-inner">
            <div class="card-face card-face-back">
              ${this.getCardBackHTML(card.deck, null, card.numeral, card)}
            </div>
            <div class="card-face card-face-front" style="--card-accent: ${this.escapeHTML(card.accentColor || "#3b82f6")};">
              ${this.getCardFrontHTML(card, protocol)}
            </div>
          </div>
        </div>

        <!-- Overlay de Escaneo QR de Bolsillo (Alto Contraste) -->
        <div class="qr-spotlight-panel hidden" id="qr-spotlight-panel" role="region" aria-label="Código QR ampliado para escaneo rápido">
          <div class="qr-spotlight-card">
            <div class="qr-spotlight-header">
              <span class="qr-spotlight-tag">${this.escapeHTML(card.numeral)} · ${this.escapeHTML(card.archetype)}</span>
              <button type="button" class="qr-spotlight-close" id="close-qr-spotlight-btn" aria-label="Cerrar vista ampliada">✕ Reducir</button>
            </div>
            <h3 class="qr-spotlight-title">${this.escapeHTML(card.title)}</h3>
            <div class="qr-spotlight-plate" id="spotlight-qr-container"></div>
            <p class="qr-spotlight-url">${this.escapeHTML(protocol.displayValue)}</p>
            <p class="qr-spotlight-hint">Modo alto contraste optimizado para cámaras a distancia o baja luz</p>
          </div>
        </div>

        <!-- Barra de acciones directas -->
        <div class="card-reveal-actions">
          ${primaryActionHTML}

          <button type="button" class="mystic-action-btn" id="copy-link-btn" title="Copiar dato o URL al portapapeles">
            <span class="action-icon">📋</span>
            <div class="action-text">
              <span class="action-title">${protocol.type === "wifi" ? "Copiar Clave" : (protocol.type === "alias" ? "Copiar Alias" : "Copiar Enlace")}</span>
              <span class="action-sub">Portapapeles</span>
            </div>
          </button>

          <button type="button" class="mystic-action-btn" id="share-card-btn" title="Compartir tarjeta">
            <span class="action-icon">📤</span>
            <div class="action-text">
              <span class="action-title">Compartir</span>
              <span class="action-sub">Enviar acceso</span>
            </div>
          </button>

          <button type="button" class="mystic-action-btn" id="download-qr-btn" title="Descargar tarjeta PNG de alta resolución">
            <span class="action-icon">📥</span>
            <div class="action-text">
              <span class="action-title">Descargar PNG</span>
              <span class="action-sub">Tarjeta 640×940</span>
            </div>
          </button>

          <button type="button" class="mystic-action-btn" id="flip-card-btn" title="Girar tarjeta en 3D (Espacio)">
            <span class="action-icon">🔄</span>
            <div class="action-text">
              <span class="action-title">Girar 3D</span>
              <span class="action-sub">Ver reverso</span>
            </div>
          </button>

          <button type="button" class="mystic-action-btn return" id="return-deck-btn" title="Cerrar vista (Escape)">
            <span class="action-icon">✕</span>
            <div class="action-text">
              <span class="action-title">Cerrar</span>
              <span class="action-sub">Volver</span>
            </div>
          </button>
        </div>
      </div>
    `;

    // Animar giro físico 3D de entrada cuando se abre desde la baraja/catálogo
    const flipInner = document.getElementById("revealed-flip-inner");
    if (!skipEntranceFlip && flipInner) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          flipInner.classList.add("flipped");
        });
      });
    }

    // Renderizar QR en la tarjeta y preparar QR de alto contraste
    this.renderCardQR(card, "revealed-qr-container", protocol.qrPayload);
    this.renderCardQR(card, "spotlight-qr-container", protocol.qrPayload, 8);

    this.attach3DTiltEffect(document.getElementById("revealed-card-3d"));

    // Eventos de salto directo en los puntos de progreso
    modal.querySelectorAll(".reveal-step-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = navCards.find((c) => c.id === dot.dataset.jumpId);
        if (target && target.id !== card.id) {
          this.revealCard(target, { instantFlip: true });
        }
      });
    });

    // Zoom QR al tocar el marco del QR o el botón "Ampliar QR"
    document.getElementById("toggle-qr-spotlight-btn")?.addEventListener("click", () => {
      this.toggleQRSpotlight();
    });
    document.getElementById("close-qr-spotlight-btn")?.addEventListener("click", () => {
      this.toggleQRSpotlight(false);
    });
    document.getElementById("card-qr-tap-zone")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleQRSpotlight(true);
    });

    // Giro 3D al hacer clic en la tarjeta (fuera del QR)
    const toggleFlip = (e) => {
      if (e?.target.closest("a, button, #card-qr-tap-zone")) return;
      if (flipInner) {
        flipInner.classList.toggle("is-back-shown");
        if (window.smartCardAudio) window.smartCardAudio.playCardFlip();
      }
    };

    document.getElementById("revealed-card-3d")?.addEventListener("click", toggleFlip);
    document.getElementById("flip-card-btn")?.addEventListener("click", () => {
      if (this.qrSpotlightOpen) this.toggleQRSpotlight(false);
      if (flipInner) {
        flipInner.classList.toggle("is-back-shown");
        if (window.smartCardAudio) window.smartCardAudio.playCardFlip();
      }
    });

    // Navegación anterior / siguiente
    document.getElementById("modal-prev-btn")?.addEventListener("click", () => this.navigateCard(-1));
    document.getElementById("modal-next-btn")?.addEventListener("click", () => this.navigateCard(1));

    // Cerrar modal
    document.getElementById("close-card-backdrop")?.addEventListener("click", () => this.closeRevealModal());
    document.getElementById("return-deck-btn")?.addEventListener("click", () => this.closeRevealModal());

    // Acción primaria inteligente según protocolo
    document.getElementById("open-portal-btn")?.addEventListener("click", () => {
      if (protocol.primaryMode === "copy-wifi") {
        this.copyCardValue(
          protocol.copyValue,
          protocol.password
            ? `✓ Clave de red "${protocol.ssid}" copiada al portapapeles`
            : `✓ Nombre de red "${protocol.ssid}" copiado`
        );
      } else if (protocol.primaryMode === "copy-alias") {
        this.copyCardValue(
          protocol.copyValue,
          `✓ ${protocol.schemeLabel} "${protocol.value}" copiado al portapapeles`
        );
      } else if (protocol.primaryMode === "copy") {
        this.copyCardValue(card.title, "✓ Título copiado");
      } else if (window.smartCardAudio) {
        window.smartCardAudio.playPortalChime();
      }
    });

    document.getElementById("copy-link-btn")?.addEventListener("click", () => {
      const msg = protocol.type === "wifi"
        ? `✓ Clave Wi-Fi de "${protocol.ssid}" copiada`
        : protocol.type === "alias"
          ? `✓ ${protocol.schemeLabel} "${protocol.value}" copiado`
          : "✓ ¡Enlace copiado al portapapeles!";
      this.copyCardValue(protocol.copyValue || card.url, msg);
    });

    document.getElementById("share-card-btn")?.addEventListener("click", () => {
      this.shareCard(card, protocol);
    });

    document.getElementById("download-qr-btn")?.addEventListener("click", () => {
      this.downloadCardQR(card);
    });

    // Gestos táctiles horizontales (Swipe)
    const cardWrapper = document.getElementById("revealed-card-3d");
    if (cardWrapper) {
      cardWrapper.addEventListener("touchstart", (e) => {
        this.touchStartX = e.changedTouches[0].screenX;
        this.touchStartY = e.changedTouches[0].screenY;
      }, { passive: true });

      cardWrapper.addEventListener("touchend", (e) => {
        this.touchEndX = e.changedTouches[0].screenX;
        const touchEndY = e.changedTouches[0].screenY;
        const diffX = this.touchEndX - this.touchStartX;
        const diffY = touchEndY - this.touchStartY;
        if (Math.abs(diffX) > 60 && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
          this.navigateCard(diffX > 0 ? -1 : 1);
        }
      }, { passive: true });
    }
  }

  toggleQRSpotlight(forceState) {
    this.qrSpotlightOpen = typeof forceState === "boolean" ? forceState : !this.qrSpotlightOpen;
    const panel = document.getElementById("qr-spotlight-panel");
    const card3d = document.getElementById("revealed-card-3d");
    const zoomBtn = document.getElementById("toggle-qr-spotlight-btn");

    if (panel) panel.classList.toggle("hidden", !this.qrSpotlightOpen);
    if (card3d) card3d.classList.toggle("hidden", this.qrSpotlightOpen);
    if (zoomBtn) {
      zoomBtn.classList.toggle("active", this.qrSpotlightOpen);
      zoomBtn.innerHTML = this.qrSpotlightOpen ? `<span>🎴</span> Ver Tarjeta 3D` : `<span>🔆</span> Ampliar QR`;
    }

    if (window.smartCardAudio) window.smartCardAudio.playShuffle();
  }

  navigateCard(direction) {
    const currentDeck = this.currentDrawnCard?.deck || this.activeDeckType;
    const sectionCards = this.cards.filter((c) => c.deck === currentDeck);
    const navCards = sectionCards.length > 0 ? sectionCards : this.cards;
    if (navCards.length === 0) return;

    let index = navCards.findIndex((c) => c.id === this.currentDrawnCard?.id);
    if (index === -1) index = 0;

    const nextIndex = (index + direction + navCards.length) % navCards.length;
    this.revealCard(navCards[nextIndex], { instantFlip: true });
  }

  shareCard(card, parsedProtocol = null) {
    const protocol = parsedProtocol || SmartProtocolEngine.parse(card.url);
    const isShareableUrl = /^https?:\/\//i.test(protocol.href || "");

    const shareData = isShareableUrl
      ? {
          title: `${card.title} · ${card.archetype}`,
          text: `${card.destination || card.title} — TuSuperCard`,
          url: protocol.href
        }
      : {
          title: `${card.title} · ${card.archetype}`,
          text: `${card.title} (${protocol.displayHeading}): ${protocol.displayValue}`
        };

    if (navigator.share) {
      navigator
        .share(shareData)
        .then(() => {
          if (window.smartCardAudio) window.smartCardAudio.playPortalChime();
          window.supportWidget?.nudge();
        })
        .catch((err) => {
          if (err.name !== "AbortError") {
            this.copyCardValue(protocol.copyValue || card.url, "✓ ¡Copiado al portapapeles!");
          }
        });
    } else {
      this.copyCardValue(protocol.copyValue || card.url, "✓ ¡Copiado al portapapeles!");
    }
  }

  getCardFrontHTML(card, parsedProtocol = null) {
    const protocol = parsedProtocol || SmartProtocolEngine.parse(card.url);
    const sigilSVG = getSigilSVG(card.sigil || "compass");

    return `
      <div class="tarot-card-front glow-${this.escapeHTML(card.glowType || "sapphire")}">
        <div class="tarot-border-outer">
          <div class="tarot-corner c-tl">◈</div>
          <div class="tarot-corner c-tr">◈</div>
          <div class="tarot-corner c-bl">◈</div>
          <div class="tarot-corner c-br">◈</div>
          <div class="tarot-border-inner">

            <div class="front-card-header">
              <span class="card-numeral">${this.escapeHTML(card.numeral || "01")}</span>
              <span class="card-archetype">${this.escapeHTML(card.archetype || "ENLACE")}</span>
              <span class="card-category-badge">${this.escapeHTML(card.category || "General")}</span>
            </div>

            <div class="front-card-meta">
              <h2 class="front-card-title">${this.escapeHTML(card.title)}</h2>
              <p class="front-card-dest">${this.escapeHTML(card.destination || "Acceso directo")}</p>
            </div>

            <div class="front-qr-portal-wrap">
              <div class="qr-celestial-ring"></div>
              <button type="button" class="qr-altar-frame" id="card-qr-tap-zone" title="Tocá para ampliar el código QR en alto contraste" aria-label="Ampliar código QR">
                <div id="revealed-qr-container" class="qr-svg-holder"></div>
                <div class="qr-center-sigil">${sigilSVG}</div>
              </button>
            </div>

            <div class="front-destination-portal">
              <div class="portal-heading">
                <span class="portal-glyph">${protocol.displayGlyph}</span> ${this.escapeHTML(protocol.displayHeading)}
              </div>
              <div class="portal-url-display" title="${this.escapeHTML(protocol.displayValue)}">
                ${this.escapeHTML(protocol.displayValue)}
              </div>
            </div>

          </div>
        </div>
        <div class="holographic-foil"></div>
      </div>
    `;
  }

  renderCardQR(card, containerId, explicitPayload = null, cellSize = 6) {
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      const protocol = explicitPayload !== null ? { qrPayload: explicitPayload } : SmartProtocolEngine.parse(card?.url);
      let safeData = protocol.qrPayload || card?.url || "";
      try {
        safeData = unescape(encodeURIComponent(safeData));
      } catch (_e) {
        safeData = protocol.qrPayload || card?.url || "";
      }

      const ecLevel = safeData.length > 320 ? "L" : "M";
      const qr = qrcode(0, ecLevel);
      qr.addData(safeData);
      qr.make();

      const svgString = qr.createSvgTag(cellSize, 2);
      container.innerHTML = svgString;

      const svgEl = container.querySelector("svg");
      if (svgEl) {
        svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
        svgEl.classList.add("crisp-qr-svg");
      }
    } catch (e) {
      console.error("Error generando código QR:", e);
      container.innerHTML = `<div class="qr-error">Código QR no disponible</div>`;
    }
  }

  attach3DTiltEffect(cardElement) {
    if (!cardElement || window.matchMedia("(pointer: coarse)").matches || this.reducedMotionQuery.matches) return;

    const handleMove = (e) => {
      const rect = cardElement.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -10;
      const rotateY = ((x - centerX) / centerX) * 10;

      cardElement.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;

      const foil = cardElement.querySelector(".holographic-foil");
      if (foil) {
        const percentX = (x / rect.width) * 100;
        const percentY = (y / rect.height) * 100;
        foil.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(255,255,255,0.35) 0%, rgba(59,130,246,0.18) 35%, transparent 70%)`;
      }
    };

    const handleLeave = () => {
      cardElement.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      const foil = cardElement.querySelector(".holographic-foil");
      if (foil) {
        foil.style.background = "none";
      }
    };

    cardElement.addEventListener("mousemove", handleMove);
    cardElement.addEventListener("mouseleave", handleLeave);
  }

  closeRevealModal() {
    this.qrSpotlightOpen = false;
    if (this.activeCardModal) {
      this.activeCardModal.classList.remove("active");
      this.activeCardModal.innerHTML = "";
    }
    window.syncBodyLock?.();
  }

  copyCardLink(url) {
    this.copyCardValue(url, "✓ ¡Enlace copiado al portapapeles!");
  }

  copyCardValue(value, toastMessage = "✓ ¡Copiado al portapapeles!") {
    const str = String(value || "");
    if (navigator.clipboard) {
      navigator.clipboard.writeText(str);
    } else {
      const input = document.createElement("input");
      input.value = str;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }

    if (window.smartCardAudio) window.smartCardAudio.playPortalChime();
    window.showToast(toastMessage);
  }

  // Exporta una tarjeta individual (o Master Pass) como imagen PNG ejecutiva 640x940
  downloadCardQR(card) {
    try {
      const protocol = SmartProtocolEngine.parse(card.url);
      const ownerName = window.smartCardApp?.config?.ownerName || "TuSuperCard";
      const hubTitle = window.smartCardApp?.config?.oracleTitle || "TuSuperCard";

      const qr = qrcode(0, "H");
      let safePayload = protocol.qrPayload || card.url || "";
      try {
        safePayload = unescape(encodeURIComponent(safePayload));
      } catch (_e) {
        safePayload = card.url || "";
      }
      qr.addData(safePayload);
      qr.make();

      const canvas = document.createElement("canvas");
      const width = 640;
      const height = 940;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      // 1. Fondo degradado ejecutivo
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#080c16");
      bgGrad.addColorStop(0.5, "#0e172a");
      bgGrad.addColorStop(1, "#030712");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const accent = /^#[0-9a-fA-F]{6}$/.test(card.accentColor || "") ? card.accentColor : "#38bdf8";

      // Marco exterior e interior
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, width - 40, height - 40);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(28, 28, width - 56, height - 56);

      ctx.fillStyle = accent;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◈", 38, 44);
      ctx.fillText("◈", width - 38, 44);
      ctx.fillText("◈", 38, height - 34);
      ctx.fillText("◈", width - 38, height - 34);

      // 2. Encabezado: Código, Tipo y Titular
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 15px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${card.numeral || "01"} · ${(card.archetype || "ENLACE").toUpperCase()}`, width / 2, 74);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${ownerName.toUpperCase()} · ${(card.category || "PROFESIONAL").toUpperCase()}`, width / 2, 98);

      // 3. Título Principal y Subtítulo con truncamiento limpio
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px 'Plus Jakarta Sans', sans-serif";
      const cleanTitle = String(card.title || "TuSuperCard").slice(0, 34);
      ctx.fillText(cleanTitle, width / 2, 144);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "15px sans-serif";
      const cleanDest = String(card.destination || "Acceso directo").slice(0, 52);
      ctx.fillText(cleanDest, width / 2, 174);

      // 4. Placa blanca de alto contraste para el código QR
      const qrBoxSize = 348;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = 212;

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 22);
      ctx.fill();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();

      const moduleCount = qr.getModuleCount();
      const qrMargin = 24;
      const qrInnerSize = qrBoxSize - qrMargin * 2;
      const cellSize = qrInnerSize / moduleCount;

      ctx.fillStyle = "#090d16";
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          if (qr.isDark(row, col)) {
            ctx.fillRect(
              qrBoxX + qrMargin + col * cellSize,
              qrBoxY + qrMargin + row * cellSize,
              cellSize + 0.32,
              cellSize + 0.32
            );
          }
        }
      }

      // 5. Bloque de Destino Inteligente
      const urlBoxY = 602;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.roundRect(48, urlBoxY, width - 96, 82, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 13px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(protocol.displayHeading, width / 2, urlBoxY + 29);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "14px monospace";
      const displayVal = String(protocol.displayValue || "").slice(0, 48);
      ctx.fillText(displayVal, width / 2, urlBoxY + 57);

      // 6. Pie Ejecutivo
      ctx.fillStyle = "#60a5fa";
      ctx.font = "bold 13px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(`${hubTitle.toUpperCase()} · SMART DIGITAL CARD`, width / 2, 742);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px sans-serif";
      ctx.fillText("Escaneá el código QR con la cámara de tu teléfono para conectar al instante.", width / 2, 768);

      const link = document.createElement("a");
      const safeTitle = (card.title || "tarjeta")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      link.download = `TuSuperCard_${safeTitle || "card"}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (window.smartCardAudio) window.smartCardAudio.playPortalChime();
      window.showToast("✓ ¡Tarjeta digital PNG descargada!");
      window.supportWidget?.nudge();
    } catch (e) {
      console.error("Error al exportar tarjeta QR:", e);
      window.showToast("Error al exportar la tarjeta.");
    }
  }

  // Vista Catálogo Rápido con buscador transversal y filtros
  renderGrimorio() {
    if (!this.grimorioContainer) return;

    if (this.grimorioSearchQuery === undefined) this.grimorioSearchQuery = "";
    if (this.grimorioActiveCategory === undefined) this.grimorioActiveCategory = "all";
    if (this.grimorioGlobalScope === undefined) this.grimorioGlobalScope = false;

    this.renderGrimorioFilterPills();
    this.renderGrimorioCards();
    this.setupGrimorioSearchEvents();
  }

  getCatalogPool() {
    // Si hay búsqueda activa o el usuario activó "Todo el Hub", busca en ambas secciones
    if (this.grimorioGlobalScope || (this.grimorioSearchQuery && this.grimorioSearchQuery.length > 0)) {
      return this.cards;
    }
    return this.getActiveCards();
  }

  renderGrimorioFilterPills() {
    const pillsContainer = document.getElementById("grimorio-category-pills");
    if (!pillsContainer) return;

    const sectionCards = this.getActiveCards();
    const pool = this.grimorioGlobalScope ? this.cards : sectionCards;
    const categories = Array.from(new Set(pool.map((c) => c.category || "General").filter(Boolean)));

    pillsContainer.innerHTML = `
      <button type="button" class="filter-pill scope-pill ${this.grimorioGlobalScope ? "active" : ""}" data-scope="toggle-global" title="Alternar entre la sección actual y todas las tarjetas del Hub">
        🌐 Todo el Hub (${this.cards.length})
      </button>
      <button type="button" class="filter-pill ${!this.grimorioGlobalScope && this.grimorioActiveCategory === "all" ? "active" : ""}" data-cat="all">
        Sección Actual (${sectionCards.length})
      </button>
      ${categories
        .map((cat) => {
          const count = pool.filter((c) => (c.category || "General") === cat).length;
          const isActive = this.grimorioActiveCategory === cat;
          return `
            <button type="button" class="filter-pill ${isActive ? "active" : ""}" data-cat="${this.escapeHTML(cat)}">
              ${this.escapeHTML(cat)} (${count})
            </button>
          `;
        })
        .join("")}
    `;

    pillsContainer.querySelector('[data-scope="toggle-global"]')?.addEventListener("click", () => {
      this.grimorioGlobalScope = !this.grimorioGlobalScope;
      this.grimorioActiveCategory = "all";
      this.renderGrimorioFilterPills();
      this.renderGrimorioCards();
      if (window.smartCardAudio) window.smartCardAudio.playShuffle();
    });

    pillsContainer.querySelectorAll(".filter-pill[data-cat]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const selectedCat = e.currentTarget.dataset.cat;
        if (selectedCat === "all") {
          this.grimorioGlobalScope = false;
        }
        this.grimorioActiveCategory = selectedCat;
        this.renderGrimorioFilterPills();
        this.renderGrimorioCards();
        if (window.smartCardAudio) window.smartCardAudio.playShuffle();
      });
    });
  }

  setupGrimorioSearchEvents() {
    const searchInput = document.getElementById("grimorio-search-input");
    const clearBtn = document.getElementById("grimorio-clear-btn");

    if (searchInput && !searchInput.dataset.initialized) {
      searchInput.dataset.initialized = "true";
      searchInput.addEventListener("input", (e) => {
        this.grimorioSearchQuery = e.target.value.trim().toLowerCase();
        if (clearBtn) clearBtn.style.display = this.grimorioSearchQuery ? "block" : "none";
        this.renderGrimorioCards();
      });
    }

    if (clearBtn && !clearBtn.dataset.initialized) {
      clearBtn.dataset.initialized = "true";
      clearBtn.addEventListener("click", () => {
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        this.grimorioSearchQuery = "";
        clearBtn.style.display = "none";
        this.renderGrimorioCards();
      });
    }
  }

  renderGrimorioCards() {
    if (!this.grimorioContainer) return;
    this.grimorioContainer.innerHTML = "";

    const pool = this.getCatalogPool();
    const query = this.grimorioSearchQuery || "";
    const category = this.grimorioActiveCategory || "all";
    const showSectionBadge = this.grimorioGlobalScope || Boolean(query);

    const filtered = pool.filter((card) => {
      const matchCat = category === "all" || (card.category || "General") === category;
      if (!matchCat) return false;

      if (!query) return true;
      const protocol = SmartProtocolEngine.parse(card.url);
      const searchBlob = `${card.title || ""} ${card.archetype || ""} ${card.numeral || ""} ${card.destination || ""} ${card.category || ""} ${card.url || ""} ${protocol.displayValue || ""}`.toLowerCase();
      return searchBlob.includes(query);
    });

    if (filtered.length === 0) {
      this.grimorioContainer.innerHTML = `
        <div class="empty-deck-notice" style="grid-column: 1 / -1;">
          <div class="empty-sigil">🔍</div>
          <p class="empty-title">No se encontraron tarjetas</p>
          <p class="empty-desc">No hay coincidencias para "${this.escapeHTML(query)}". Probá con otro término o restablecé los filtros.</p>
        </div>
      `;
      return;
    }

    filtered.forEach((card) => {
      const protocol = SmartProtocolEngine.parse(card.url);
      const cardItem = document.createElement("div");
      cardItem.className = `grimorio-card-item glow-${this.escapeHTML(card.glowType || "sapphire")}`;
      cardItem.setAttribute("role", "button");
      cardItem.setAttribute("tabindex", "0");
      cardItem.innerHTML = `
        <div class="grimorio-card-inner">
          <div class="grimorio-header">
            <span class="grimorio-num">${this.escapeHTML(card.numeral)}</span>
            <span class="grimorio-archetype">${this.escapeHTML(card.archetype)}</span>
            ${showSectionBadge ? `<span class="grimorio-deck-tag ${card.deck === "personal" ? "lunar" : "solar"}">${card.deck === "personal" ? "DIRECTO" : "PÚBLICO"}</span>` : ""}
          </div>
          <div class="grimorio-qr-box" id="grimorio-qr-${this.escapeHTML(card.id)}"></div>
          <h3 class="grimorio-title">${this.escapeHTML(card.title)}</h3>
          <p class="grimorio-dest">${this.escapeHTML(card.destination || "")}</p>
          <div class="grimorio-footer">
            <span class="grimorio-url">${protocol.displayGlyph} ${this.escapeHTML(protocol.displayValue)}</span>
          </div>
        </div>
      `;

      cardItem.addEventListener("click", () => this.revealCard(card));
      cardItem.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.revealCard(card);
        }
      });

      this.grimorioContainer.appendChild(cardItem);
      this.renderCardQR(card, `grimorio-qr-${card.id}`, protocol.qrPayload);
    });
  }

  setupDeckInteractions() {
    const onCompactChange = () => {
      if (this.viewMode === "spread") this.renderCurrentDeck();
    };
    if (this.compactQuery.addEventListener) {
      this.compactQuery.addEventListener("change", onCompactChange);
    } else if (this.compactQuery.addListener) {
      this.compactQuery.addListener(onCompactChange);
    }

    // Atajos de teclado globales y de navegación rápida
    window.addEventListener("keydown", (e) => {
      // Ctrl+K o Cmd+K abre búsqueda rápida desde cualquier lugar
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.closeRevealModal();
        window.smartCardApp?.closeAltarModal();
        window.smartCardApp?.closeHubQRModal?.();
        window.smartCardApp?.openQuickSearch();
        return;
      }

      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        if (e.key === "Escape") {
          document.activeElement.blur();
        }
        return;
      }

      const isCardModalOpen = this.activeCardModal?.classList.contains("active");
      const isAltarOpen = document.getElementById("altar-modal")?.classList.contains("open");
      const isHubQROpen = document.getElementById("hub-qr-modal")?.classList.contains("open");
      const isSupportOpen = document.getElementById("support-modal")?.classList.contains("open");

      if (e.key === "Escape") {
        if (this.qrSpotlightOpen) {
          this.toggleQRSpotlight(false);
        } else if (isCardModalOpen) {
          this.closeRevealModal();
        } else if (isHubQROpen) {
          window.smartCardApp?.closeHubQRModal();
        } else if (isAltarOpen) {
          window.smartCardApp?.closeAltarModal();
        }
        return;
      }

      if (isCardModalOpen) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.navigateCard(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.navigateCard(1);
        } else if (e.key === " " || e.code === "Space") {
          e.preventDefault();
          if (this.qrSpotlightOpen) this.toggleQRSpotlight(false);
          const flipInner = document.getElementById("revealed-flip-inner");
          if (flipInner) {
            flipInner.classList.toggle("is-back-shown");
            if (window.smartCardAudio) window.smartCardAudio.playCardFlip();
          }
        } else if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          this.toggleQRSpotlight();
        } else if (e.key === "Enter") {
          e.preventDefault();
          document.getElementById("open-portal-btn")?.click();
        }
        return;
      }

      // Atajos en la pantalla principal (sin modales abiertos)
      if (!isAltarOpen && !isHubQROpen && !isSupportOpen) {
        if (e.key === "/") {
          e.preventDefault();
          window.smartCardApp?.openQuickSearch();
        } else if (/^[1-9]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          const activeCards = this.getActiveCards();
          if (activeCards[idx]) {
            e.preventDefault();
            this.revealCard(activeCards[idx]);
          }
        }
      }
    });
  }

  formatDisplayURL(url) {
    return SmartProtocolEngine.parse(url).displayValue;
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

window.deckEngine = new DeckEngine();
