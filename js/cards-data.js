/**
 * ============================================================================
 * TUSUPERCARD - DATOS, PROTOCOLOS INTELIGENTES Y CÓDEC DE ENLACES VIVOS
 * ============================================================================
 * Define la configuración predeterminada, el motor de protocolos inteligentes
 * (Web, WhatsApp, Wi-Fi, Alias/CBU, Correo, Teléfono, vCard .vcf) y el códec
 * sin servidor (#hub=...) para compartir colecciones personalizadas al instante.
 */

const DEFAULT_CONFIG = {
  ownerName: "Máximo",
  oracleTitle: "TuSuperCard",
  oracleSubtitle: "Smart Digital Business Cards & QR Hub",
  bio: "Tarjeta de presentación digital interactiva. Explorá proyectos, copiá accesos directos, descargá mi contacto (.vcf) o escaneá cualquier código QR al instante.",
  soundEnabled: true,
  theme: "professional-dark"
};

const DEFAULT_CARDS = [
  // ==========================================
  // PERFIL PÚBLICO & PROYECTOS
  // ==========================================
  {
    id: "pub-1",
    deck: "public",
    numeral: "01",
    archetype: "PORTFOLIO",
    title: "Sitio Web & Proyectos",
    destination: "Casos de estudio, arquitectura y desarrollos",
    url: "https://github.com/maximoGs",
    category: "Proyectos",
    accentColor: "#3b82f6",
    sigil: "code",
    glowType: "sapphire"
  },
  {
    id: "pub-2",
    deck: "public",
    numeral: "02",
    archetype: "REPOSITORIOS",
    title: "GitHub Oficial",
    destination: "Librerías, código abierto y contribuciones",
    url: "https://github.com/maximoGs",
    category: "Desarrollo",
    accentColor: "#06b6d4",
    sigil: "github",
    glowType: "emerald"
  },
  {
    id: "pub-3",
    deck: "public",
    numeral: "03",
    archetype: "NETWORKING",
    title: "LinkedIn Ejecutivo",
    destination: "Trayectoria laboral, experiencia y colaboraciones",
    url: "https://www.linkedin.com/",
    category: "Carrera",
    accentColor: "#0284c7",
    sigil: "linkedin",
    glowType: "sapphire"
  },
  {
    id: "pub-4",
    deck: "public",
    numeral: "04",
    archetype: "CV / RESUME",
    title: "Currículum Vitae",
    destination: "Dossier profesional y certificaciones técnicas",
    url: "https://drive.google.com/",
    category: "Trayectoria",
    accentColor: "#6366f1",
    sigil: "scroll",
    glowType: "amethyst"
  },
  {
    id: "pub-5",
    deck: "public",
    numeral: "05",
    archetype: "REUNIONES",
    title: "Calendly / Meet",
    destination: "Agendar videollamada o sesión técnica 1 a 1",
    url: "https://calendly.com/",
    category: "Agenda",
    accentColor: "#10b981",
    sigil: "hourglass",
    glowType: "emerald"
  },
  {
    id: "pub-6",
    deck: "public",
    numeral: "06",
    archetype: "COMUNIDAD",
    title: "X / Twitter Profesional",
    destination: "Novedades tecnológicas, hilos técnicos y artículos",
    url: "https://x.com/",
    category: "Social",
    accentColor: "#e2e8f0",
    sigil: "feather",
    glowType: "crystal"
  },

  // ==========================================
  // CONTACTO DIRECTO & CANALES INMEDIATOS
  // ==========================================
  {
    id: "priv-1",
    deck: "personal",
    numeral: "07",
    archetype: "CHAT DIRECTO",
    title: "WhatsApp Business",
    destination: "Canal directo y consultas de proyectos",
    url: "https://wa.me/5491100000000",
    category: "Contacto",
    accentColor: "#22c55e",
    sigil: "whatsapp",
    glowType: "emerald"
  },
  {
    id: "priv-2",
    deck: "personal",
    numeral: "08",
    archetype: "MENSAJERÍA",
    title: "Telegram Directo",
    destination: "Contacto rápido y coordinación de entregas",
    url: "https://t.me/usuario",
    category: "Contacto",
    accentColor: "#38bdf8",
    sigil: "telegram",
    glowType: "sapphire"
  },
  {
    id: "priv-3",
    deck: "personal",
    numeral: "09",
    archetype: "EMAIL",
    title: "Correo Corporativo",
    destination: "Propuestas formales, contratos y alianzas",
    url: "mailto:contacto@maximogs.com",
    category: "Contacto",
    accentColor: "#f59e0b",
    sigil: "mail",
    glowType: "gold"
  },
  {
    id: "priv-4",
    deck: "personal",
    numeral: "10",
    archetype: "ALIAS & PAGOS",
    title: "Transferencia / Alias",
    destination: "Mercado Pago, billeteras virtuales y bancos",
    url: "alias:el.mistico",
    category: "Finanzas",
    accentColor: "#ec4899",
    sigil: "chalice",
    glowType: "ruby"
  },
  {
    id: "priv-5",
    deck: "personal",
    numeral: "11",
    archetype: "CONECTIVIDAD",
    title: "Acceso Wi-Fi Oficina",
    destination: "Escaneá el QR o copiá la clave de red directa",
    url: "WIFI:S:Oficina_HighSpeed;T:WPA;P:PasswordSegura2026;;",
    category: "Red",
    accentColor: "#8b5cf6",
    sigil: "antenna",
    glowType: "amethyst"
  },
  {
    id: "priv-6",
    deck: "personal",
    numeral: "12",
    archetype: "PORTFOLIO VISUAL",
    title: "Instagram / Visual Lab",
    destination: "Diseño UI/UX, prototipos y capturas de trabajo",
    url: "https://www.instagram.com/",
    category: "Diseño",
    accentColor: "#f43f5e",
    sigil: "eye",
    glowType: "ruby"
  }
];

/**
 * Motor de Protocolos Inteligentes: interpreta enlaces web, Wi-Fi QR,
 * alias bancarios/MP, WhatsApp, correo y teléfono para ofrecer acciones nativas.
 */
class SmartProtocolEngine {
  static parse(rawInput) {
    const raw = String(rawInput || "").trim();
    if (!raw) {
      return {
        type: "web",
        href: "#",
        copyValue: "",
        displayHeading: "DESTINO DEL ENLACE",
        displayGlyph: "🔗",
        displayValue: "Sin destino configurado",
        primaryMode: "copy",
        primaryIcon: "📋",
        primaryTitle: "Sin enlace",
        primarySub: "Edita esta tarjeta",
        qrPayload: ""
      };
    }

    // 1. Red Wi-Fi estándar (WIFI:S:SSID;T:WPA;P:PASS;;)
    if (/^WIFI:/i.test(raw)) {
      const ssidMatch = raw.match(/S:([^;]*)/i);
      const encMatch = raw.match(/T:([^;]*)/i);
      const passMatch = raw.match(/P:([^;]*)/i);
      const ssid = ssidMatch ? ssidMatch[1] : "Red Wi-Fi";
      const encryption = encMatch?.[1] ? encMatch[1].toUpperCase() : "WPA";
      const password = passMatch ? passMatch[1] : "";

      return {
        type: "wifi",
        ssid,
        encryption,
        password,
        copyValue: password || ssid,
        displayHeading: "RED WI-FI AUTOMÁTICA",
        displayGlyph: "📶",
        displayValue: `${ssid} · ${encryption === "NOPASS" ? "Abierta" : encryption}`,
        primaryMode: "copy-wifi",
        primaryIcon: "🔑",
        primaryTitle: password ? "Copiar Clave Wi-Fi" : "Copiar Nombre SSID",
        primarySub: password ? `Red: ${ssid}` : "Red sin contraseña",
        qrPayload: raw
      };
    }

    // 2. Alias / CBU / CVU de transferencia bancaria o billetera virtual
    const aliasMatch = raw.match(/^(alias|cbu|cvu):(.+)$/i);
    if (aliasMatch) {
      const label = aliasMatch[1].toUpperCase();
      const value = aliasMatch[2].trim();
      return {
        type: "alias",
        schemeLabel: label,
        value,
        copyValue: value,
        displayHeading: `${label} DE TRANSFERENCIA`,
        displayGlyph: "💳",
        displayValue: value,
        primaryMode: "copy-alias",
        primaryIcon: "📋",
        primaryTitle: `Copiar ${label}`,
        primarySub: "Billeteras y bancos",
        qrPayload: value
      };
    }

    // 3. Correo electrónico (mailto:)
    if (/^mailto:/i.test(raw)) {
      const cleanMail = raw.replace(/^mailto:/i, "").split("?")[0].trim();
      return {
        type: "mailto",
        href: raw,
        email: cleanMail,
        copyValue: cleanMail,
        displayHeading: "CORREO DIRECTO",
        displayGlyph: "✉️",
        displayValue: cleanMail,
        primaryMode: "link-self",
        primaryIcon: "✉️",
        primaryTitle: "Enviar Correo",
        primarySub: cleanMail,
        qrPayload: raw
      };
    }

    // 4. Llamada telefónica (tel:)
    if (/^tel:/i.test(raw)) {
      const cleanTel = raw.replace(/^tel:/i, "").trim();
      return {
        type: "tel",
        href: raw,
        phone: cleanTel,
        copyValue: cleanTel,
        displayHeading: "TELÉFONO DIRECTO",
        displayGlyph: "📞",
        displayValue: cleanTel,
        primaryMode: "link-self",
        primaryIcon: "📞",
        primaryTitle: "Llamar Ahora",
        primarySub: cleanTel,
        qrPayload: raw
      };
    }

    // 5. WhatsApp Directo (wa.me o api.whatsapp.com)
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(raw) || /^wa\.me\//i.test(raw)) {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const numMatch = normalized.match(/wa\.me\/([0-9+]+)/i);
      const phone = numMatch ? `+${numMatch[1].replace(/^\+/, "")}` : "Chat Directo";
      return {
        type: "whatsapp",
        href: normalized,
        phone,
        copyValue: normalized,
        displayHeading: "WHATSAPP DIRECTO",
        displayGlyph: "💬",
        displayValue: phone,
        primaryMode: "link-blank",
        primaryIcon: "↗",
        primaryTitle: "Abrir WhatsApp",
        primarySub: "Iniciar conversación",
        qrPayload: normalized
      };
    }

    // 6. Enlace Web Estándar (auto-normaliza dominios sin esquema)
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw);
    const href = hasScheme ? raw : `https://${raw}`;
    const cleanDisplay = href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

    return {
      type: "web",
      href,
      copyValue: href,
      displayHeading: "DESTINO DEL ENLACE",
      displayGlyph: "🔗",
      displayValue: cleanDisplay,
      primaryMode: "link-blank",
      primaryIcon: "↗",
      primaryTitle: "Abrir Enlace",
      primarySub: "Visitar en pestaña nueva",
      qrPayload: href
    };
  }

  static buildWifiURI({ ssid, password = "", encryption = "WPA" }) {
    const cleanSsid = String(ssid || "").replace(/[;\\:",]/g, "").trim();
    const cleanPass = String(password || "").replace(/[;\\]/g, "").trim();
    const enc = cleanPass ? encryption : "nopass";
    return `WIFI:S:${cleanSsid};T:${enc};P:${cleanPass};;`;
  }

  static buildWhatsAppURI({ phone, message = "" }) {
    const digits = String(phone || "").replace(/[^0-9]/g, "");
    const base = `https://wa.me/${digits}`;
    const cleanMsg = String(message || "").trim();
    return cleanMsg ? `${base}?text=${encodeURIComponent(cleanMsg)}` : base;
  }

  static buildAliasURI(aliasValue, type = "alias") {
    const scheme = ["alias", "cbu", "cvu"].includes(String(type).toLowerCase())
      ? String(type).toLowerCase()
      : "alias";
    return `${scheme}:${String(aliasValue || "").trim()}`;
  }

  /**
   * Sintetiza una tarjeta de contacto estándar vCard 3.0 (.vcf) a partir
   * del perfil activo y los canales de contacto disponibles en las tarjetas.
   */
  static generateVCard(config, cards, hubUrl = "") {
    const fullName = String(config?.ownerName || "Contacto").trim();
    const orgName = String(config?.oracleTitle || "TuSuperCard").trim();
    const roleTitle = String(config?.oracleSubtitle || "").trim();
    const bioNote = String(config?.bio || "").replace(/\r?\n/g, " ").trim();

    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN;CHARSET=UTF-8:${fullName}`,
      `N;CHARSET=UTF-8:${fullName};;;;`,
      `ORG;CHARSET=UTF-8:${orgName}`
    ];

    if (roleTitle) {
      lines.push(`TITLE;CHARSET=UTF-8:${roleTitle}`);
    }

    let addedEmail = false;
    let addedPhone = false;
    const webUrls = [];

    for (const card of cards || []) {
      const parsed = SmartProtocolEngine.parse(card.url);
      if (parsed.type === "mailto" && !addedEmail && parsed.email) {
        lines.push(`EMAIL;TYPE=INTERNET,PREF:${parsed.email}`);
        addedEmail = true;
      } else if ((parsed.type === "tel" || parsed.type === "whatsapp") && !addedPhone && parsed.phone && /\d{6,}/.test(parsed.phone)) {
        lines.push(`TEL;TYPE=CELL,VOICE:${parsed.phone}`);
        addedPhone = true;
      } else if (parsed.type === "web" && parsed.href && webUrls.length < 5 && !webUrls.includes(parsed.href)) {
        webUrls.push(parsed.href);
      }
    }

    if (hubUrl && /^https?:\/\//i.test(hubUrl)) {
      lines.push(`URL;TYPE=PREF:${hubUrl}`);
    }

    for (const u of webUrls) {
      lines.push(`URL:${u}`);
    }

    if (bioNote) {
      lines.push(`NOTE;CHARSET=UTF-8:${bioNote}`);
    }

    lines.push("END:VCARD");
    return lines.join("\r\n");
  }
}

/**
 * Códec sin servidor (#hub=...) para empaquetar y compartir cualquier Hub
 * personalizado mediante compresión nativa Deflate + Base64URL segura.
 */
class HubShareCodec {
  static toBase64Url(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  static fromBase64Url(str) {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  static packPayload(config, cards) {
    return JSON.stringify({
      v: 3,
      c: [
        config?.ownerName || "Máximo",
        config?.oracleTitle || "TuSuperCard",
        config?.oracleSubtitle || "Smart Digital Business Cards",
        config?.bio || ""
      ],
      d: (cards || []).map((card) => [
        card.deck === "personal" ? 1 : 0,
        card.numeral || "01",
        card.archetype || "ENLACE",
        card.title || "Tarjeta",
        card.destination || "",
        card.url || "",
        card.category || "General",
        card.accentColor || "#3b82f6",
        card.sigil || "compass",
        card.glowType || "sapphire"
      ])
    });
  }

  static unpackPayload(jsonStr) {
    const data = JSON.parse(jsonStr);
    if (!data || !Array.isArray(data.c) || !Array.isArray(data.d) || data.d.length === 0) {
      return null;
    }

    const config = {
      ...DEFAULT_CONFIG,
      ownerName: String(data.c[0] || DEFAULT_CONFIG.ownerName).slice(0, 80),
      oracleTitle: String(data.c[1] || DEFAULT_CONFIG.oracleTitle).slice(0, 60),
      oracleSubtitle: String(data.c[2] || DEFAULT_CONFIG.oracleSubtitle).slice(0, 100),
      bio: String(data.c[3] || "").slice(0, 320)
    };

    const cards = data.d.slice(0, 40).map((row, idx) => ({
      id: `shared-${idx + 1}`,
      deck: row[0] === 1 ? "personal" : "public",
      numeral: String(row[1] || String(idx + 1).padStart(2, "0")).slice(0, 8),
      archetype: String(row[2] || "ENLACE").slice(0, 32),
      title: String(row[3] || "Tarjeta").slice(0, 80),
      destination: String(row[4] || "").slice(0, 140),
      url: String(row[5] || "").slice(0, 500),
      category: String(row[6] || "General").slice(0, 32),
      accentColor: /^#[0-9a-fA-F]{6}$/.test(String(row[7] || "")) ? row[7] : "#3b82f6",
      sigil: String(row[8] || "compass").slice(0, 24),
      glowType: String(row[9] || "sapphire").slice(0, 20)
    }));

    return { config, cards };
  }

  static async encodeToken(config, cards) {
    const jsonStr = HubShareCodec.packPayload(config, cards);
    const rawBytes = new TextEncoder().encode(jsonStr);

    if (typeof CompressionStream !== "undefined" && typeof Blob !== "undefined") {
      try {
        const stream = new Blob([rawBytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
        const compressedBuf = await new Response(stream).arrayBuffer();
        return `z.${HubShareCodec.toBase64Url(new Uint8Array(compressedBuf))}`;
      } catch (_e) {
        // Fallback sin compresión si el entorno lo restringe
      }
    }

    return `u.${HubShareCodec.toBase64Url(rawBytes)}`;
  }

  static async decodeToken(token) {
    if (!token || typeof token !== "string") return null;

    if (token.startsWith("z.") && typeof DecompressionStream !== "undefined" && typeof Blob !== "undefined") {
      const compressed = HubShareCodec.fromBase64Url(token.slice(2));
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      const decompressedBuf = await new Response(stream).arrayBuffer();
      const jsonStr = new TextDecoder().decode(decompressedBuf);
      return HubShareCodec.unpackPayload(jsonStr);
    }

    if (token.startsWith("u.")) {
      const rawBytes = HubShareCodec.fromBase64Url(token.slice(2));
      const jsonStr = new TextDecoder().decode(rawBytes);
      return HubShareCodec.unpackPayload(jsonStr);
    }

    return null;
  }

  static async buildShareableHubURL(config, cards) {
    const base = `${window.location.origin}${window.location.pathname}`;
    const token = await HubShareCodec.encodeToken(config, cards);
    return `${base}#hub=${token}`;
  }

  static async readFromCurrentHash() {
    const hash = window.location.hash || "";
    const match = hash.match(/(?:^#|&)hub=([a-zA-Z0-9._-]+)/);
    if (!match) return null;
    try {
      return await HubShareCodec.decodeToken(match[1]);
    } catch (e) {
      console.warn("No se pudo decodificar el enlace compartido #hub:", e);
      return null;
    }
  }
}

// Gestor de persistencia en localStorage
class CardStorageManager {
  static STORAGE_KEY = "tu_super_card_data_v2";
  static CONFIG_KEY = "tu_super_card_config_v2";
  static LEGACY_STORAGE_KEY = "tu_super_card_data_v1";
  static LEGACY_CONFIG_KEY = "tu_super_card_config_v1";

  static hasCustomData() {
    return Boolean(
      localStorage.getItem(CardStorageManager.STORAGE_KEY) ||
      localStorage.getItem(CardStorageManager.CONFIG_KEY) ||
      localStorage.getItem(CardStorageManager.LEGACY_STORAGE_KEY) ||
      localStorage.getItem(CardStorageManager.LEGACY_CONFIG_KEY)
    );
  }

  static getCards() {
    try {
      const saved =
        localStorage.getItem(CardStorageManager.STORAGE_KEY) ||
        localStorage.getItem(CardStorageManager.LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn("No se pudo leer localStorage, usando tarjetas por defecto.", e);
    }
    return [...DEFAULT_CARDS];
  }

  static saveCards(cards) {
    try {
      localStorage.setItem(CardStorageManager.STORAGE_KEY, JSON.stringify(cards));
      return true;
    } catch (e) {
      console.error("Error al guardar tarjetas en localStorage", e);
      return false;
    }
  }

  static getConfig() {
    try {
      const saved =
        localStorage.getItem(CardStorageManager.CONFIG_KEY) ||
        localStorage.getItem(CardStorageManager.LEGACY_CONFIG_KEY);
      if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    } catch (e) {
      console.warn("No se pudo leer configuración local.", e);
    }
    return { ...DEFAULT_CONFIG };
  }

  static saveConfig(cfg) {
    try {
      localStorage.setItem(CardStorageManager.CONFIG_KEY, JSON.stringify(cfg));
      return true;
    } catch (e) {
      console.error("Error al guardar configuración", e);
      return false;
    }
  }

  static resetToDefaults() {
    localStorage.removeItem(CardStorageManager.STORAGE_KEY);
    localStorage.removeItem(CardStorageManager.CONFIG_KEY);
    localStorage.removeItem(CardStorageManager.LEGACY_STORAGE_KEY);
    localStorage.removeItem(CardStorageManager.LEGACY_CONFIG_KEY);
    return { cards: [...DEFAULT_CARDS], config: { ...DEFAULT_CONFIG } };
  }
}

window.DEFAULT_CONFIG = DEFAULT_CONFIG;
window.DEFAULT_CARDS = DEFAULT_CARDS;
window.SmartProtocolEngine = SmartProtocolEngine;
window.HubShareCodec = HubShareCodec;
window.CardStorageManager = CardStorageManager;
