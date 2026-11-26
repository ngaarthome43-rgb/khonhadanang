(function () {
  const STORAGE_KEY_SAVED = "kho_nha_dn_saved_ids";
  const STORAGE_KEY_CUSTOM = "kho_nha_dn_custom_listings";

  const { areas, properties: defaultProperties, news } = window.KHO_NHA_DATA;

  const state = {
    area: "all",
    keyword: "",
    type: "all",
    price: "all",
    sort: "newest",
    onlySaved: false,
    newsCategory: "all",
    savedIds: loadJson(STORAGE_KEY_SAVED, []),
    properties: [...loadJson(STORAGE_KEY_CUSTOM, []), ...defaultProperties]
  };

  const els = {
    areasGrid: document.getElementById("areasGrid"),
    propertyGrid: document.getElementById("propertyGrid"),
    resultsMeta: document.getElementById("resultsMeta"),
    emptyState: document.getElementById("emptyState"),
    areaTabs: document.getElementById("areaTabs"),
    sortSelect: document.getElementById("sortSelect"),
    heroSearchForm: document.getElementById("heroSearchForm"),
    searchKeyword: document.getElementById("searchKeyword"),
    searchArea: document.getElementById("searchArea"),
    searchType: document.getElementById("searchType"),
    searchPrice: document.getElementById("searchPrice"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    newsGrid: document.getElementById("newsGrid"),
    newsFilters: document.getElementById("newsFilters"),
    statTotalListings: document.getElementById("statTotalListings"),
    savedCount: document.getElementById("savedCount"),
    openSavedBtn: document.getElementById("openSavedBtn"),
    openPostModalBtn: document.getElementById("openPostModalBtn"),
    detailModal: document.getElementById("detailModal"),
    modalBody: document.getElementById("modalBody"),
    postModal: document.getElementById("postModal"),
    postPropertyForm: document.getElementById("postPropertyForm"),
    contactForm: document.getElementById("contactForm"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileNav: document.getElementById("mobileNav"),
    toast: document.getElementById("toast")
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota issues
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3200);
  }

  function formatPrice(price) {
    return `${price.toLocaleString("vi-VN")} Tỷ`;
  }

  function buildArchitecturalSvg(property) {
    const label = property.type;
    let silhouette = "";

    if (label === "Biệt thự") {
      silhouette = `
        <path d="M55 135V82L120 48L185 82V135H55Z" fill="#102544" stroke="#D4AF37" stroke-width="2"/>
        <path d="M185 135V92L245 64L300 92V135H185Z" fill="#0B1A33" stroke="#E8C766" stroke-width="1.8"/>
        <rect x="82" y="96" width="28" height="39" fill="#06101E" stroke="#D4AF37" stroke-width="1.4"/>
        <rect x="128" y="88" width="32" height="24" fill="#183661" stroke="#F3DF9E" stroke-width="1.2"/>
        <rect x="210" y="98" width="60" height="22" fill="#183661" stroke="#D4AF37" stroke-width="1.2"/>
        <path d="M25 135H335" stroke="#D4AF37" stroke-width="2"/>
      `;
    } else if (label === "Đất nền") {
      silhouette = `
        <polygon points="60,132 135,72 295,72 245,132" fill="#102544" stroke="#E8C766" stroke-width="2"/>
        <line x1="115" y1="88" x2="275" y2="88" stroke="#D4AF37" stroke-width="1" stroke-dasharray="4 4"/>
        <line x1="90" y1="110" x2="260" y2="110" stroke="#D4AF37" stroke-width="1" stroke-dasharray="4 4"/>
        <circle cx="178" cy="100" r="14" fill="#081529" stroke="#F3DF9E" stroke-width="1.8"/>
        <path d="M178 92V108M170 100H186" stroke="#F3DF9E" stroke-width="1.6"/>
      `;
    } else if (label === "Mặt bằng & Khách sạn") {
      silhouette = `
        <rect x="85" y="34" width="110" height="104" fill="#102544" stroke="#E8C766" stroke-width="2"/>
        <rect x="195" y="58" width="80" height="80" fill="#0B1A33" stroke="#D4AF37" stroke-width="1.8"/>
        <g stroke="#F3DF9E" stroke-width="1.2" fill="#17345E">
          <rect x="102" y="48" width="22" height="16"/><rect x="132" y="48" width="22" height="16"/><rect x="162" y="48" width="20" height="16"/>
          <rect x="102" y="72" width="22" height="16"/><rect x="132" y="72" width="22" height="16"/><rect x="162" y="72" width="20" height="16"/>
          <rect x="102" y="96" width="22" height="16"/><rect x="132" y="96" width="22" height="16"/><rect x="162" y="96" width="20" height="16"/>
          <rect x="210" y="74" width="20" height="16"/><rect x="240" y="74" width="20" height="16"/>
          <rect x="210" y="98" width="20" height="16"/><rect x="240" y="98" width="20" height="16"/>
        </g>
        <path d="M40 138H320" stroke="#D4AF37" stroke-width="2"/>
      `;
    } else {
      silhouette = `
        <rect x="95" y="44" width="170" height="94" fill="#102544" stroke="#E8C766" stroke-width="2"/>
        <path d="M88 44H272" stroke="#F3DF9E" stroke-width="2.5"/>
        <rect x="115" y="60" width="52" height="26" fill="#17345E" stroke="#D4AF37" stroke-width="1.4"/>
        <rect x="192" y="60" width="52" height="26" fill="#17345E" stroke="#D4AF37" stroke-width="1.4"/>
        <rect x="115" y="98" width="42" height="40" fill="#06101E" stroke="#F3DF9E" stroke-width="1.6"/>
        <rect x="174" y="98" width="70" height="24" fill="#17345E" stroke="#D4AF37" stroke-width="1.4"/>
        <path d="M35 138H325" stroke="#D4AF37" stroke-width="2"/>
      `;
    }

    return `
      <svg viewBox="0 0 360 165" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-${property.id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#132B4F"/>
            <stop offset="100%" stop-color="#06101F"/>
          </linearGradient>
        </defs>
        <rect width="360" height="165" fill="url(#bg-${property.id})"/>
        <circle cx="305" cy="36" r="22" fill="rgba(212,175,55,0.12)" stroke="rgba(212,175,55,0.35)"/>
        ${silhouette}
      </svg>
    `;
  }

  function renderAreas() {
    els.areasGrid.innerHTML = areas
      .map((item) => {
        const count = state.properties.filter((p) => p.area === item.name).length;
        const selectedClass = state.area === item.name ? "is-selected" : "";
        return `
          <button type="button" class="area-card ${selectedClass}" data-select-area="${item.name}">
            <div class="area-card__top">
              <span class="area-card__name">${item.name}</span>
              <span class="area-card__badge">${count} sản phẩm</span>
            </div>
            <p class="area-card__meta">${item.tagline}</p>
            <span class="area-card__price">Mặt bằng giá: ${item.priceRange}</span>
          </button>
        `;
      })
      .join("");
  }

  function getFilteredProperties() {
    let list = state.properties.filter((item) => {
      if (state.onlySaved && !state.savedIds.includes(item.id)) return false;
      if (state.area !== "all" && item.area !== state.area) return false;
      if (state.type !== "all" && item.type !== state.type) return false;

      if (state.price !== "all") {
        if (state.price === "under5" && item.price >= 5) return false;
        if (state.price === "5to10" && (item.price < 5 || item.price > 10)) return false;
        if (state.price === "10to20" && (item.price < 10 || item.price > 20)) return false;
        if (state.price === "over20" && item.price <= 20) return false;
      }

      if (state.keyword.trim()) {
        const q = state.keyword.trim().toLowerCase();
        const haystack = `${item.id} ${item.title} ${item.area} ${item.address} ${item.type} ${item.desc}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (state.sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sort === "area-desc") {
      list.sort((a, b) => b.size - a.size);
    }

    return list;
  }

  function renderProperties() {
    const filtered = getFilteredProperties();
    els.statTotalListings.textContent = String(state.properties.length);
    els.savedCount.textContent = String(state.savedIds.length);

    const areaLabel = state.onlySaved
      ? "Danh sách bất động sản đã lưu"
      : state.area === "all"
      ? "Tất cả 8 khu vực Đà Nẵng"
      : `Khu vực ${state.area}`;

    els.resultsMeta.innerHTML = `
      <span>Đang hiển thị: <strong>${filtered.length}</strong> sản phẩm — ${areaLabel}</span>
      <span>${state.keyword ? `Từ khóa: "${escapeHtml(state.keyword)}"` : "Pháp lý minh bạch 100%"}</span>
    `;

    if (filtered.length === 0) {
      els.propertyGrid.innerHTML = "";
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.propertyGrid.innerHTML = filtered
      .map((p) => {
        const isSaved = state.savedIds.includes(p.id);
        return `
          <article class="property-card">
            <div class="property-card__visual">
              ${buildArchitecturalSvg(p)}
              <div class="property-card__badges">
                <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                  <span class="pill pill--gold">${escapeHtml(p.badge || p.type)}</span>
                  <span class="pill">${escapeHtml(p.type)}</span>
                </div>
                <button
                  type="button"
                  class="save-btn ${isSaved ? "is-saved" : ""}"
                  data-toggle-save="${p.id}"
                  aria-label="${isSaved ? "Bỏ lưu" : "Lưu tin"}"
                  title="${isSaved ? "Bỏ lưu" : "Lưu bất động sản"}"
                >★</button>
              </div>
            </div>
            <div class="property-card__body">
              <div class="property-card__area">${escapeHtml(p.area)} • Mã ${escapeHtml(p.id)}</div>
              <h3 class="property-card__title">${escapeHtml(p.title)}</h3>
              <p class="property-card__address">${escapeHtml(p.address)}</p>
              <div class="property-card__specs">
                <div class="spec-cell">
                  <span>Diện tích</span>
                  <strong>${p.size} m²</strong>
                </div>
                <div class="spec-cell">
                  <span>Hướng</span>
                  <strong>${escapeHtml(p.direction)}</strong>
                </div>
                <div class="spec-cell">
                  <span>Pháp lý</span>
                  <strong>${escapeHtml(p.legal)}</strong>
                </div>
              </div>
              <div class="property-card__footer">
                <span class="property-price">${formatPrice(p.price)}</span>
                <button type="button" class="btn btn--outline" data-view-property="${p.id}">Chi tiết</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderNews() {
    const filteredNews =
      state.newsCategory === "all"
        ? news
        : news.filter((n) => n.category === state.newsCategory);

    els.newsGrid.innerHTML = filteredNews
      .map((item) => {
        const featuredClass = item.featured && state.newsCategory === "all" ? "news-card--featured" : "";
        return `
          <article class="news-card ${featuredClass}">
            <div class="news-card__meta">
              <span>${escapeHtml(item.category)} • ${escapeHtml(item.area)}</span>
              <span>${escapeHtml(item.date)}</span>
            </div>
            <h3 class="news-card__title">${escapeHtml(item.title)}</h3>
            <p class="news-card__excerpt">${escapeHtml(item.excerpt)}</p>
            <div class="news-card__footer">
              <span style="font-size:0.78rem; opacity:0.75;">Kho Nhà Tổng Hợp Đà Nẵng</span>
              <button type="button" class="news-read-btn" data-read-news="${item.id}">Đọc chi tiết →</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function syncAreaControls(areaValue) {
    state.area = areaValue;
    state.onlySaved = false;
    els.searchArea.value = areaValue;

    els.areaTabs.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.area === areaValue;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll(".nav-area").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.area === areaValue);
    });

    renderAreas();
    renderProperties();
  }

  function openPropertyModal(id) {
    const p = state.properties.find((item) => item.id === id);
    if (!p) return;

    els.modalBody.innerHTML = `
      <p class="eyebrow">${escapeHtml(p.area)} • MÃ SẢN PHẨM ${escapeHtml(p.id)}</p>
      <h2 id="modalTitle" class="modal__title">${escapeHtml(p.title)}</h2>
      <p class="modal__subtitle">${escapeHtml(p.address)}</p>
      <div style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-gold); margin-bottom: 1rem;">
        ${buildArchitecturalSvg(p)}
      </div>
      <div class="modal-detail__specs">
        <div class="modal-detail__box"><span>Giá chào bán</span><strong>${formatPrice(p.price)}</strong></div>
        <div class="modal-detail__box"><span>Diện tích</span><strong>${p.size} m²</strong></div>
        <div class="modal-detail__box"><span>Hướng</span><strong>${escapeHtml(p.direction)}</strong></div>
        <div class="modal-detail__box"><span>Pháp lý</span><strong>${escapeHtml(p.legal)}</strong></div>
      </div>
      <p style="margin-bottom: 1.25rem; line-height: 1.7;">${escapeHtml(p.desc)}</p>
      <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
        <a href="tel:0905888668" class="btn btn--gold">Gọi tư vấn: 0905 888 668</a>
        <button type="button" class="btn btn--outline" data-book-viewing="${escapeHtml(p.id)}">Đặt lịch xem nhà thực tế</button>
      </div>
    `;
    els.detailModal.hidden = false;
  }

  function openNewsModal(id) {
    const item = news.find((n) => n.id === id);
    if (!item) return;

    els.modalBody.innerHTML = `
      <p class="eyebrow">${escapeHtml(item.category)} • ${escapeHtml(item.area)} • ${escapeHtml(item.date)}</p>
      <h2 id="modalTitle" class="modal__title">${escapeHtml(item.title)}</h2>
      <p class="modal__subtitle">${escapeHtml(item.excerpt)}</p>
      <div style="display:flex; flex-direction:column; gap:0.9rem; margin-top:1rem; line-height:1.75;">
        ${item.content.map((para) => `<p>${escapeHtml(para)}</p>`).join("")}
      </div>
    `;
    els.detailModal.hidden = false;
  }

  function closeModals() {
    els.detailModal.hidden = true;
    els.postModal.hidden = true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Event Listeners
  els.areaTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-area]");
    if (!btn) return;
    syncAreaControls(btn.dataset.area);
  });

  els.areasGrid.addEventListener("click", (e) => {
    const card = e.target.closest("[data-select-area]");
    if (!card) return;
    syncAreaControls(card.dataset.selectArea);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("click", (e) => {
    const navArea = e.target.closest(".nav-area");
    if (navArea) {
      syncAreaControls(navArea.dataset.area);
      els.mobileNav.hidden = true;
      els.mobileMenuBtn.setAttribute("aria-expanded", "false");
    }

    const saveBtn = e.target.closest("[data-toggle-save]");
    if (saveBtn) {
      const id = saveBtn.dataset.toggleSave;
      if (state.savedIds.includes(id)) {
        state.savedIds = state.savedIds.filter((item) => item !== id);
        showToast("Đã bỏ sản phẩm khỏi danh sách lưu.");
      } else {
        state.savedIds = [...state.savedIds, id];
        showToast("Đã lưu sản phẩm vào danh sách quan tâm.");
      }
      saveJson(STORAGE_KEY_SAVED, state.savedIds);
      renderProperties();
    }

    const viewBtn = e.target.closest("[data-view-property]");
    if (viewBtn) {
      openPropertyModal(viewBtn.dataset.viewProperty);
    }

    const newsBtn = e.target.closest("[data-read-news]");
    if (newsBtn) {
      openNewsModal(newsBtn.dataset.readNews);
    }

    const bookBtn = e.target.closest("[data-book-viewing]");
    if (bookBtn) {
      closeModals();
      document.getElementById("lien-he").scrollIntoView({ behavior: "smooth" });
      showToast(`Đã chọn lịch xem mã ${bookBtn.dataset.bookViewing}. Vui lòng điền SĐT bên dưới!`);
    }

    if (e.target.matches("[data-close-modal]")) {
      closeModals();
    }
  });

  els.heroSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.keyword = els.searchKeyword.value;
    state.type = els.searchType.value;
    state.price = els.searchPrice.value;
    syncAreaControls(els.searchArea.value);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
  });

  els.sortSelect.addEventListener("change", () => {
    state.sort = els.sortSelect.value;
    renderProperties();
  });

  function resetAllFilters() {
    state.keyword = "";
    state.type = "all";
    state.price = "all";
    state.sort = "newest";
    state.onlySaved = false;
    els.searchKeyword.value = "";
    els.searchType.value = "all";
    els.searchPrice.value = "all";
    els.sortSelect.value = "newest";
    syncAreaControls("all");
  }

  els.resetFiltersBtn.addEventListener("click", resetAllFilters);
  els.emptyResetBtn.addEventListener("click", resetAllFilters);

  els.openSavedBtn.addEventListener("click", () => {
    state.onlySaved = !state.onlySaved;
    renderProperties();
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
    showToast(
      state.onlySaved
        ? `Đang lọc ${state.savedIds.length} bất động sản đã lưu.`
        : "Đang hiển thị toàn bộ kho nhà."
    );
  });

  els.newsFilters.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-news-cat]");
    if (!btn) return;
    state.newsCategory = btn.dataset.newsCat;
    els.newsFilters.querySelectorAll(".chip-btn").forEach((chip) => {
      chip.classList.toggle("is-active", chip === btn);
    });
    renderNews();
  });

  els.openPostModalBtn.addEventListener("click", () => {
    els.postModal.hidden = false;
  });

  els.postPropertyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const areaName = document.getElementById("postArea").value;
    const newItem = {
      id: `KG-${String(Date.now()).slice(-3)}`,
      title: document.getElementById("postTitle").value.trim(),
      area: areaName,
      type: document.getElementById("postType").value,
      price: parseFloat(document.getElementById("postPrice").value),
      size: parseInt(document.getElementById("postSize").value, 10),
      direction: document.getElementById("postDirection").value.trim() || "Đông Nam",
      legal: "Sổ hồng chính chủ",
      address: `${document.getElementById("postAddress").value.trim()}, ${areaName}`,
      badge: "Mới ký gửi",
      desc:
        document.getElementById("postDesc").value.trim() ||
        "Sản phẩm chính chủ mới ký gửi tại Kho Nhà Tổng Hợp Đà Nẵng."
    };

    state.properties = [newItem, ...state.properties];
    const customOnly = loadJson(STORAGE_KEY_CUSTOM, []);
    saveJson(STORAGE_KEY_CUSTOM, [newItem, ...customOnly]);

    els.postPropertyForm.reset();
    closeModals();
    syncAreaControls(areaName);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
    showToast(`Đã đăng "${newItem.title}" vào kho ${areaName}!`);
  });

  els.contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contactName").value.trim();
    const area = document.getElementById("contactArea").value;
    els.contactForm.reset();
    showToast(`Cảm ơn ${name}! Chuyên viên khu vực ${area} sẽ liên hệ bạn sớm nhất.`);
  });

  els.mobileMenuBtn.addEventListener("click", () => {
    const isHidden = els.mobileNav.hidden;
    els.mobileNav.hidden = !isHidden;
    els.mobileMenuBtn.setAttribute("aria-expanded", String(isHidden));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModals();
  });

  // Initial render
  renderAreas();
  renderProperties();
  renderNews();
})();
