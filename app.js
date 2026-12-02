(function () {
  const STORAGE_KEY_SAVED = "kho_nha_dn_saved_ids";
  const STORAGE_KEY_CUSTOM = "kho_nha_dn_custom_listings";
  const DB_NAME = "kho_nha_dn_db";
  const DB_STORE = "custom_listings";
  const MAX_IMAGES_PER_LISTING = 10;

  const { areas, properties: defaultProperties, news } = window.KHO_NHA_DATA;

  const state = {
    area: "all",
    keyword: "",
    type: "all",
    price: "all",
    sort: "newest",
    onlySaved: false,
    onlyCustom: false,
    newsCategory: "all",
    savedIds: loadJson(STORAGE_KEY_SAVED, []),
    customProperties: [],
    properties: [...defaultProperties],
    pendingImages: []
  };

  const els = {
    pageLoader: document.getElementById("pageLoader"),
    loaderBar: document.getElementById("loaderBar"),
    loaderPercent: document.getElementById("loaderPercent"),
    siteHeader: document.getElementById("siteHeader"),
    heroUploadTrigger: document.getElementById("heroUploadTrigger"),
    heroAboutCard: document.getElementById("heroAboutCard"),
    closeHeroAboutBtn: document.getElementById("closeHeroAboutBtn"),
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
    customCount: document.getElementById("customCount"),
    openSavedBtn: document.getElementById("openSavedBtn"),
    openCustomBtn: document.getElementById("openCustomBtn"),
    openPostModalBtn: document.getElementById("openPostModalBtn"),
    areaUploadBtn: document.getElementById("areaUploadBtn"),
    uploadBarTitle: document.getElementById("uploadBarTitle"),
    exportHtmlBtn: document.getElementById("exportHtmlBtn"),
    exportCustomBtn: document.getElementById("exportCustomBtn"),
    importCustomInput: document.getElementById("importCustomInput"),
    detailModal: document.getElementById("detailModal"),
    modalBody: document.getElementById("modalBody"),
    postModal: document.getElementById("postModal"),
    postPropertyForm: document.getElementById("postPropertyForm"),
    postArea: document.getElementById("postArea"),
    uploadDropzone: document.getElementById("uploadDropzone"),
    postImagesInput: document.getElementById("postImagesInput"),
    uploadPreviewGrid: document.getElementById("uploadPreviewGrid"),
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
      return true;
    } catch {
      return false;
    }
  }

  /* IndexedDB persistence for large multi-photo listings */
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbLoadCustom() {
    const legacy = loadJson(STORAGE_KEY_CUSTOM, []);
    try {
      const db = await openDb();
      const items = await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });

      if (legacy.length > 0) {
        for (const item of legacy) {
          item.isCustom = true;
          await dbPutCustom(item);
        }
        try {
          localStorage.removeItem(STORAGE_KEY_CUSTOM);
        } catch {}
        return await dbLoadCustom();
      }

      db.close();
      return items
        .map((item) => ({ ...item, isCustom: true }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch {
      return legacy.map((item) => ({ ...item, isCustom: true }));
    }
  }

  async function dbPutCustom(item) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return true;
    } catch {
      const current = loadJson(STORAGE_KEY_CUSTOM, []);
      const filtered = current.filter((x) => x.id !== item.id);
      return saveJson(STORAGE_KEY_CUSTOM, [item, ...filtered]);
    }
  }

  async function dbDeleteCustom(id) {
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      const current = loadJson(STORAGE_KEY_CUSTOM, []);
      saveJson(
        STORAGE_KEY_CUSTOM,
        current.filter((x) => x.id !== id)
      );
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3400);
  }

  function formatPrice(propertyOrPrice) {
    if (typeof propertyOrPrice === "object" && propertyOrPrice !== null) {
      if (propertyOrPrice.priceLabel) return propertyOrPrice.priceLabel;
      return `${propertyOrPrice.price.toLocaleString("vi-VN")} Tỷ`;
    }
    return `${propertyOrPrice.toLocaleString("vi-VN")} Tỷ`;
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 900;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.74));
        };
        img.onerror = () => reject(new Error("Invalid image"));
        img.src = reader.result;
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) {
      showToast("Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).");
      return;
    }

    const slotsLeft = MAX_IMAGES_PER_LISTING - state.pendingImages.length;
    if (slotsLeft <= 0) {
      showToast(`Tối đa ${MAX_IMAGES_PER_LISTING} ảnh cho mỗi tin đăng.`);
      return;
    }

    const batch = files.slice(0, slotsLeft);
    for (const file of batch) {
      try {
        const dataUri = await compressImageFile(file);
        state.pendingImages.push(dataUri);
      } catch {
        showToast(`Không đọc được ảnh "${file.name}".`);
      }
    }
    renderUploadPreviews();
  }

  function renderUploadPreviews() {
    if (state.pendingImages.length === 0) {
      els.uploadPreviewGrid.hidden = true;
      els.uploadPreviewGrid.innerHTML = "";
      return;
    }
    els.uploadPreviewGrid.hidden = false;
    els.uploadPreviewGrid.innerHTML = state.pendingImages
      .map(
        (src, idx) => `
        <div class="upload-preview-item">
          <img src="${src}" alt="Ảnh xem trước ${idx + 1}" />
          ${idx === 0 ? '<span class="upload-preview-badge">Ảnh bìa</span>' : ""}
          <button type="button" class="upload-preview-remove" data-remove-upload="${idx}" aria-label="Xóa ảnh ${idx + 1}">&times;</button>
        </div>
      `
      )
      .join("");
  }

  function buildArchitecturalSvg(property) {
    const label = property.type;
    let silhouette = "";

    if (label === "Biệt thự") {
      silhouette = `
        <path d="M55 135V82L120 48L185 82V135H55Z" fill="#FFFFFF" stroke="#8EBBE3" stroke-width="2"/>
        <path d="M185 135V92L245 64L300 92V135H185Z" fill="#F1F7FD" stroke="#7BAEDB" stroke-width="1.8"/>
        <rect x="82" y="96" width="28" height="39" fill="#11293E" stroke="#8EBBE3" stroke-width="1.4"/>
        <rect x="128" y="88" width="32" height="24" fill="#CBE2F7" stroke="#FFFFFF" stroke-width="1.4"/>
        <rect x="210" y="98" width="60" height="22" fill="#CBE2F7" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M25 135H335" stroke="#7BAEDB" stroke-width="2"/>
      `;
    } else if (label === "Đất nền") {
      silhouette = `
        <polygon points="60,132 135,72 295,72 245,132" fill="#FFFFFF" stroke="#4C86BA" stroke-width="2"/>
        <line x1="115" y1="88" x2="275" y2="88" stroke="#8EBBE3" stroke-width="1" stroke-dasharray="4 4"/>
        <line x1="90" y1="110" x2="260" y2="110" stroke="#8EBBE3" stroke-width="1" stroke-dasharray="4 4"/>
        <circle cx="178" cy="100" r="14" fill="#11293E" stroke="#FFFFFF" stroke-width="2"/>
        <path d="M178 92V108M170 100H186" stroke="#FFFFFF" stroke-width="1.8"/>
      `;
    } else if (label === "Mặt bằng & Khách sạn") {
      silhouette = `
        <rect x="85" y="34" width="110" height="104" fill="#FFFFFF" stroke="#8EBBE3" stroke-width="2"/>
        <rect x="195" y="58" width="80" height="80" fill="#EEF6FE" stroke="#7BAEDB" stroke-width="1.8"/>
        <g stroke="#FFFFFF" stroke-width="1.2" fill="#9BC1E4">
          <rect x="102" y="48" width="22" height="16"/><rect x="132" y="48" width="22" height="16"/><rect x="162" y="48" width="20" height="16"/>
          <rect x="102" y="72" width="22" height="16"/><rect x="132" y="72" width="22" height="16"/><rect x="162" y="72" width="20" height="16"/>
          <rect x="102" y="96" width="22" height="16"/><rect x="132" y="96" width="22" height="16"/><rect x="162" y="96" width="20" height="16"/>
          <rect x="210" y="74" width="20" height="16"/><rect x="240" y="74" width="20" height="16"/>
          <rect x="210" y="98" width="20" height="16"/><rect x="240" y="98" width="20" height="16"/>
        </g>
        <path d="M40 138H320" stroke="#7BAEDB" stroke-width="2"/>
      `;
    } else {
      silhouette = `
        <rect x="95" y="44" width="170" height="94" fill="#FFFFFF" stroke="#8EBBE3" stroke-width="2"/>
        <path d="M88 44H272" stroke="#11293E" stroke-width="2.5"/>
        <rect x="115" y="60" width="52" height="26" fill="#CBE2F7" stroke="#FFFFFF" stroke-width="1.4"/>
        <rect x="192" y="60" width="52" height="26" fill="#CBE2F7" stroke="#FFFFFF" stroke-width="1.4"/>
        <rect x="115" y="98" width="42" height="40" fill="#11293E" stroke="#8EBBE3" stroke-width="1.4"/>
        <rect x="174" y="98" width="70" height="24" fill="#CBE2F7" stroke="#FFFFFF" stroke-width="1.4"/>
        <path d="M35 138H325" stroke="#7BAEDB" stroke-width="2"/>
      `;
    }

    return `
      <svg viewBox="0 0 360 165" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-${property.id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#A8CBE9"/>
            <stop offset="100%" stop-color="#EBF4FD"/>
          </linearGradient>
        </defs>
        <rect width="360" height="165" fill="url(#bg-${property.id})"/>
        <circle cx="305" cy="36" r="22" fill="rgba(255,255,255,0.65)" stroke="rgba(255,255,255,0.9)"/>
        ${silhouette}
      </svg>
    `;
  }

  let revealObserver = null;
  function observeRevealItems(container) {
    const items = Array.from(container.children);
    items.forEach((el, idx) => {
      el.classList.add("reveal-item");
      el.style.transitionDelay = `${Math.min(idx * 45, 270)}ms`;
    });

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
      );
    }

    items.forEach((el) => revealObserver.observe(el));
  }

  function renderAreas() {
    els.areasGrid.innerHTML = areas
      .map((item) => {
        const count = state.properties.filter((p) => p.area === item.name).length;
        const selectedClass = state.area === item.name ? "is-selected" : "";
        return `
          <div class="area-card ${selectedClass}" data-select-area="${item.name}" role="button" tabindex="0">
            <div class="area-card__top">
              <span class="area-card__name">${item.name}</span>
              <span class="area-card__badge">${count} sản phẩm</span>
            </div>
            <p class="area-card__meta">${item.tagline}</p>
            <span class="area-card__price">Mặt bằng giá: ${item.priceRange}</span>
            <div class="area-card__actions">
              <span class="area-card__view">Xem giỏ hàng →</span>
              <button type="button" class="area-card__upload-btn" data-upload-area="${item.name}">+ Đăng nhà</button>
            </div>
          </div>
        `;
      })
      .join("");
    observeRevealItems(els.areasGrid);
  }

  function renderUploadBar() {
    const areaText = state.area === "all" ? "Tất cả 8 khu vực" : `Khu vực ${state.area}`;
    els.uploadBarTitle.textContent = `Đăng bán & Tải ảnh nhà đất — ${areaText}`;
    els.areaUploadBtn.textContent =
      state.area === "all"
        ? "+ Tải ảnh & Đăng nhà đất"
        : `+ Tải ảnh & Đăng tại ${state.area}`;
    els.exportCustomBtn.hidden = state.customProperties.length === 0;
    els.exportHtmlBtn.hidden = state.customProperties.length === 0;
  }

  function getFilteredProperties() {
    let list = state.properties.filter((item) => {
      if (state.onlySaved && !state.savedIds.includes(item.id)) return false;
      if (state.onlyCustom && !item.isCustom) return false;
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
    els.customCount.textContent = String(state.customProperties.length);
    renderUploadBar();

    const areaLabel = state.onlySaved
      ? "Danh sách bất động sản đã lưu"
      : state.onlyCustom
      ? "Tin bạn đã đăng & lưu trên trình duyệt"
      : state.area === "all"
      ? "Tất cả 8 khu vực Đà Nẵng"
      : `Khu vực ${state.area}`;

    els.resultsMeta.innerHTML = `
      <span>Đang hiển thị: <strong>${filtered.length}</strong> sản phẩm — ${areaLabel}</span>
      <span>${state.keyword ? `Từ khóa: "${escapeHtml(state.keyword)}"` : "Lưu trữ tự động trên trình duyệt"}</span>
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
        const hasImages = Array.isArray(p.images) && p.images.length > 0;
        const visualMarkup = hasImages
          ? `<img class="property-card__img" src="${escapeHtml(p.images[0])}" alt="${escapeHtml(p.title)}" loading="lazy" />
             <span class="photo-count-pill">${p.images.length} ảnh thực tế</span>`
          : buildArchitecturalSvg(p);
        const spec2Label = p.spec2Label || "Hướng";
        const spec3Label = p.spec3Label || "Pháp lý";

        return `
          <article class="property-card">
            <div class="property-card__visual ${hasImages ? "property-card__visual--photo" : ""}">
              ${visualMarkup}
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
              <div class="property-card__area">${escapeHtml(p.area)} • Mã ${escapeHtml(p.id)}${p.isCustom ? " • Đã lưu trên web" : ""}</div>
              <h3 class="property-card__title">${escapeHtml(p.title)}</h3>
              <p class="property-card__address">${escapeHtml(p.address)}</p>
              <div class="property-card__specs">
                <div class="spec-cell">
                  <span>Diện tích</span>
                  <strong>${p.size} m²</strong>
                </div>
                <div class="spec-cell">
                  <span>${escapeHtml(spec2Label)}</span>
                  <strong>${escapeHtml(p.direction)}</strong>
                </div>
                <div class="spec-cell">
                  <span>${escapeHtml(spec3Label)}</span>
                  <strong>${escapeHtml(p.legal)}</strong>
                </div>
              </div>
              <div class="property-card__footer">
                <span class="property-price">${escapeHtml(formatPrice(p))}</span>
                <div style="display:flex; gap:0.45rem; align-items:center;">
                  ${p.isCustom ? `<button type="button" class="card-delete-btn" data-delete-custom="${escapeHtml(p.id)}">Xóa</button>` : ""}
                  <button type="button" class="btn btn--outline" data-view-property="${p.id}">Chi tiết</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
    observeRevealItems(els.propertyGrid);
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
    observeRevealItems(els.newsGrid);
  }

  function syncAreaControls(areaValue) {
    state.area = areaValue;
    state.onlySaved = false;
    state.onlyCustom = false;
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

  function openPostModal(defaultArea) {
    state.pendingImages = [];
    renderUploadPreviews();
    const targetArea = defaultArea && defaultArea !== "all" ? defaultArea : "Hải Châu";
    els.postArea.value = targetArea;
    const contactNameInput = document.getElementById("postContactName");
    const contactPhoneInput = document.getElementById("postContactPhone");
    if (!contactNameInput.value.trim()) contactNameInput.value = "Nga Nhà Đẹp";
    if (!contactPhoneInput.value.trim()) contactPhoneInput.value = "0901 128 843";
    els.postModal.hidden = false;
  }

  function openPropertyModal(id) {
    const p = state.properties.find((item) => item.id === id);
    if (!p) return;

    const hasImages = Array.isArray(p.images) && p.images.length > 0;
    const spec2Label = p.spec2Label || "Hướng";
    const spec3Label = p.spec3Label || "Pháp lý";
    const contactPhone = p.contactPhone || "0901 128 843";
    const contactName = p.contactName ? `${p.contactName} — ` : "Nga Nhà Đẹp — ";
    const telHref = `tel:${contactPhone.replace(/\s+/g, "")}`;

    const mediaMarkup = hasImages
      ? `
        <div class="gallery-stage" data-gallery-count="${p.images.length}">
          <img class="gallery-stage__img" id="galleryMainImg" src="${escapeHtml(p.images[0])}" alt="${escapeHtml(p.title)}" />
          ${p.images.length > 1 ? '<button type="button" class="gallery-nav gallery-nav--prev" data-gallery-step="-1" aria-label="Ảnh trước">‹</button><button type="button" class="gallery-nav gallery-nav--next" data-gallery-step="1" aria-label="Ảnh tiếp theo">›</button>' : ""}
          <span class="gallery-counter" id="galleryCounter">1 / ${p.images.length}</span>
        </div>
        ${
          p.images.length > 1
            ? `<div class="gallery-thumbs" id="galleryThumbs">
                ${p.images
                  .map(
                    (src, idx) => `
                    <button type="button" class="gallery-thumb ${idx === 0 ? "is-active" : ""}" data-gallery-idx="${idx}" aria-label="Xem ảnh ${idx + 1}">
                      <img src="${escapeHtml(src)}" alt="Ảnh ${idx + 1}" />
                    </button>
                  `
                  )
                  .join("")}
              </div>`
            : ""
        }
      `
      : `
        <div style="border-radius: 12px; overflow: hidden; border: 1px solid var(--border-gold); margin-bottom: 1rem;">
          ${buildArchitecturalSvg(p)}
        </div>
      `;

    const highlightsMarkup =
      Array.isArray(p.highlights) && p.highlights.length > 0
        ? `<ul class="modal-highlights">${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
        : "";

    els.modalBody.innerHTML = `
      <p class="eyebrow">${escapeHtml(p.area)} • MÃ SẢN PHẨM ${escapeHtml(p.id)}</p>
      <h2 id="modalTitle" class="modal__title">${escapeHtml(p.title)}</h2>
      <p class="modal__subtitle">${escapeHtml(p.address)}</p>
      ${mediaMarkup}
      <div class="modal-detail__specs">
        <div class="modal-detail__box"><span>Giá chào bán</span><strong>${escapeHtml(formatPrice(p))}</strong></div>
        <div class="modal-detail__box"><span>Diện tích</span><strong>${p.size} m²</strong></div>
        <div class="modal-detail__box"><span>${escapeHtml(spec2Label)}</span><strong>${escapeHtml(p.direction)}</strong></div>
        <div class="modal-detail__box"><span>${escapeHtml(spec3Label)}</span><strong>${escapeHtml(p.legal)}</strong></div>
      </div>
      ${highlightsMarkup}
      <p class="modal-desc">${escapeHtml(p.desc)}</p>
      <div style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:center;">
        <a href="${escapeHtml(telHref)}" class="btn btn--gold">Gọi ${escapeHtml(contactName)}${escapeHtml(contactPhone)}</a>
        <button type="button" class="btn btn--outline" data-book-viewing="${escapeHtml(p.id)}">Đặt lịch xem nhà thực tế</button>
        ${p.isCustom ? `<button type="button" class="card-delete-btn" data-delete-custom="${escapeHtml(p.id)}">Xóa tin này</button>` : ""}
      </div>
    `;

    if (hasImages && p.images.length > 1) {
      let currentIdx = 0;
      const mainImg = document.getElementById("galleryMainImg");
      const counter = document.getElementById("galleryCounter");
      const thumbs = Array.from(document.querySelectorAll("#galleryThumbs .gallery-thumb"));

      const setSlide = (idx) => {
        currentIdx = (idx + p.images.length) % p.images.length;
        mainImg.src = p.images[currentIdx];
        counter.textContent = `${currentIdx + 1} / ${p.images.length}`;
        thumbs.forEach((btn, i) => btn.classList.toggle("is-active", i === currentIdx));
      };

      els.modalBody.querySelectorAll("[data-gallery-step]").forEach((btn) => {
        btn.addEventListener("click", () => setSlide(currentIdx + Number(btn.dataset.galleryStep)));
      });
      thumbs.forEach((btn) => {
        btn.addEventListener("click", () => setSlide(Number(btn.dataset.galleryIdx)));
      });
    }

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

  /* Event Listeners */
  els.areaTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-area]");
    if (!btn) return;
    syncAreaControls(btn.dataset.area);
  });

  els.areasGrid.addEventListener("click", (e) => {
    const uploadBtn = e.target.closest("[data-upload-area]");
    if (uploadBtn) {
      e.stopPropagation();
      openPostModal(uploadBtn.dataset.uploadArea);
      return;
    }
    const card = e.target.closest("[data-select-area]");
    if (!card) return;
    syncAreaControls(card.dataset.selectArea);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
  });

  els.areasGrid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("button")) return;
    const card = e.target.closest("[data-select-area]");
    if (!card) return;
    e.preventDefault();
    syncAreaControls(card.dataset.selectArea);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("click", async (e) => {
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

    const delBtn = e.target.closest("[data-delete-custom]");
    if (delBtn) {
      const id = delBtn.dataset.deleteCustom;
      if (!confirm("Bạn có chắc muốn xóa tin đã đăng này khỏi trình duyệt?")) return;
      await dbDeleteCustom(id);
      state.customProperties = state.customProperties.filter((x) => x.id !== id);
      state.properties = [...state.customProperties, ...defaultProperties];
      closeModals();
      renderAreas();
      renderProperties();
      showToast("Đã xóa tin khỏi kho lưu trữ.");
    }

    const removeUploadBtn = e.target.closest("[data-remove-upload]");
    if (removeUploadBtn) {
      const idx = Number(removeUploadBtn.dataset.removeUpload);
      state.pendingImages.splice(idx, 1);
      renderUploadPreviews();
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
    state.onlyCustom = false;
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
    state.onlyCustom = false;
    renderProperties();
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
    showToast(
      state.onlySaved
        ? `Đang lọc ${state.savedIds.length} bất động sản đã lưu.`
        : "Đang hiển thị toàn bộ kho nhà."
    );
  });

  els.openCustomBtn.addEventListener("click", () => {
    state.onlyCustom = !state.onlyCustom;
    state.onlySaved = false;
    renderProperties();
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
    showToast(
      state.onlyCustom
        ? `Đang hiển thị ${state.customProperties.length} tin bạn đã đăng & lưu.`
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

  els.openPostModalBtn.addEventListener("click", () => openPostModal(state.area));
  els.areaUploadBtn.addEventListener("click", () => openPostModal(state.area));

  /* Photo input & drag-and-drop */
  els.postImagesInput.addEventListener("change", async () => {
    await handleImageFiles(els.postImagesInput.files);
    els.postImagesInput.value = "";
  });

  els.uploadDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    els.uploadDropzone.classList.add("is-dragover");
  });

  els.uploadDropzone.addEventListener("dragleave", () => {
    els.uploadDropzone.classList.remove("is-dragover");
  });

  els.uploadDropzone.addEventListener("drop", async (e) => {
    e.preventDefault();
    els.uploadDropzone.classList.remove("is-dragover");
    await handleImageFiles(e.dataTransfer.files);
  });

  els.postPropertyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const areaName = els.postArea.value;
    const rawDesc = document.getElementById("postDesc").value.replace(/\r\n/g, "\n").trim();
    const priceLabelInput = document.getElementById("postPriceLabel").value.trim();
    const badgeInput = document.getElementById("postBadge").value.trim();
    const contactName = document.getElementById("postContactName").value.trim() || "Nga Nhà Đẹp";
    const contactPhone = document.getElementById("postContactPhone").value.trim() || "0901 128 843";
    const legalInput = document.getElementById("postLegal").value.trim();

    const newItem = {
      id: `WEB-${String(Date.now()).slice(-4)}`,
      title: document.getElementById("postTitle").value.trim(),
      area: areaName,
      type: document.getElementById("postType").value,
      price: parseFloat(document.getElementById("postPrice").value),
      priceLabel: priceLabelInput || undefined,
      size: parseInt(document.getElementById("postSize").value, 10),
      direction: document.getElementById("postDirection").value.trim() || "Đông Nam",
      legal: legalInput || "Sổ hồng chính chủ",
      address: `${document.getElementById("postAddress").value.trim()}, ${areaName}`,
      badge: badgeInput || "Mới đăng",
      contactName,
      contactPhone,
      images: [...state.pendingImages],
      desc:
        rawDesc ||
        "Sản phẩm chính chủ mới tải lên và lưu trực tiếp tại Kho Nhà Tổng Hợp Đà Nẵng.",
      isCustom: true,
      createdAt: Date.now()
    };

    const ok = await dbPutCustom(newItem);
    state.customProperties = [newItem, ...state.customProperties];
    state.properties = [...state.customProperties, ...defaultProperties];
    state.pendingImages = [];
    renderUploadPreviews();

    els.postPropertyForm.reset();
    document.getElementById("postContactName").value = "Nga Nhà Đẹp";
    document.getElementById("postContactPhone").value = "0901 128 843";
    closeModals();
    syncAreaControls(areaName);
    document.getElementById("kho-nha").scrollIntoView({ behavior: "smooth" });
    showToast(
      ok
        ? `Đã lưu "${newItem.title}" (${newItem.images.length} ảnh) vào khu vực ${areaName}!`
        : `Đã hiển thị "${newItem.title}" (bộ nhớ trình duyệt đầy, hãy xuất .json để sao lưu).`
    );
  });

  /* Export standalone index.html with all current listings embedded for GitHub Pages */
  els.exportHtmlBtn.addEventListener("click", () => {
    const dataScript = document.getElementById("khoNhaDataScript");
    if (!dataScript) {
      showToast("Tính năng xuất HTML dùng cho bản tệp đơn trên GitHub Pages.");
      return;
    }

    const clone = document.documentElement.cloneNode(true);
    const cloneBody = clone.querySelector("body");
    if (cloneBody) cloneBody.classList.remove("is-loaded");

    const cloneLoader = clone.querySelector("#pageLoader");
    const cloneLoaderBar = clone.querySelector("#loaderBar");
    const cloneLoaderPct = clone.querySelector("#loaderPercent");
    if (cloneLoader) cloneLoader.classList.remove("is-done");
    if (cloneLoaderBar) cloneLoaderBar.style.width = "1%";
    if (cloneLoaderPct) cloneLoaderPct.textContent = "1%";

    const cloneAbout = clone.querySelector("#heroAboutCard");
    if (cloneAbout) cloneAbout.removeAttribute("hidden");

    const clearIds = [
      "areasGrid",
      "propertyGrid",
      "resultsMeta",
      "newsGrid",
      "modalBody",
      "uploadPreviewGrid",
      "toast"
    ];
    clearIds.forEach((id) => {
      const node = clone.querySelector(`#${id}`);
      if (node) node.innerHTML = "";
    });

    ["detailModal", "postModal", "mobileNav", "emptyState", "toast", "exportCustomBtn", "exportHtmlBtn", "uploadPreviewGrid"].forEach((id) => {
      const node = clone.querySelector(`#${id}`);
      if (node) node.setAttribute("hidden", "");
    });

    const savedSpan = clone.querySelector("#savedCount");
    const customSpan = clone.querySelector("#customCount");
    if (savedSpan) savedSpan.textContent = "0";
    if (customSpan) customSpan.textContent = "0";

    clone.querySelectorAll("#areaTabs .tab-btn").forEach((btn) => {
      const isAll = btn.dataset.area === "all";
      btn.classList.toggle("is-active", isAll);
      btn.setAttribute("aria-selected", isAll ? "true" : "false");
    });
    clone.querySelectorAll(".nav-area").forEach((link) => link.classList.remove("is-active"));

    const mergedProperties = state.properties.map((item) => {
      const copy = { ...item };
      delete copy.isCustom;
      return copy;
    });

    const exportPayload = {
      areas,
      properties: mergedProperties,
      news
    };

    const cloneDataScript = clone.querySelector("#khoNhaDataScript");
    cloneDataScript.textContent = `\nwindow.KHO_NHA_DATA = ${JSON.stringify(exportPayload).replace(/<\/script/gi, "<\\/script")};\n`;

    const htmlOut = `<!DOCTYPE html>\n${clone.outerHTML}`;
    const blob = new Blob([htmlOut], { type: "text/html; charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã xuất tệp index.html mới! Hãy tải tệp này lên GitHub để mọi máy đều xem được.");
  });

  /* Export & Import JSON backup */
  els.exportCustomBtn.addEventListener("click", () => {
    if (state.customProperties.length === 0) {
      showToast("Chưa có tin tự đăng nào để xuất.");
      return;
    }
    const blob = new Blob([JSON.stringify(state.customProperties, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kho-nha-da-nang-da-luu.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${state.customProperties.length} tin ra tệp sao lưu.`);
  });

  els.importCustomInput.addEventListener("change", async () => {
    const file = els.importCustomInput.files && els.importCustomInput.files[0];
    els.importCustomInput.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Invalid format");
      let count = 0;
      for (const item of parsed) {
        if (!item || !item.title || !item.area) continue;
        const normalized = {
          ...item,
          id: item.id || `IMP-${String(Date.now()).slice(-4)}-${count}`,
          isCustom: true,
          createdAt: item.createdAt || Date.now()
        };
        await dbPutCustom(normalized);
        count++;
      }
      state.customProperties = await dbLoadCustom();
      state.properties = [...state.customProperties, ...defaultProperties];
      renderAreas();
      renderProperties();
      showToast(`Đã nhập và lưu ${count} tin vào trình duyệt.`);
    } catch {
      showToast("Tệp JSON không hợp lệ.");
    }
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

  if (els.heroUploadTrigger) {
    els.heroUploadTrigger.addEventListener("click", () => openPostModal(state.area));
  }

  if (els.closeHeroAboutBtn && els.heroAboutCard) {
    els.closeHeroAboutBtn.addEventListener("click", () => {
      els.heroAboutCard.hidden = true;
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (els.siteHeader) {
        els.siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
      }
    },
    { passive: true }
  );

  function runPageLoader() {
    if (!els.pageLoader || !els.loaderBar || !els.loaderPercent) {
      document.body.classList.add("is-loaded");
      return;
    }

    const duration = 1250;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - raw, 2.2);
      const pct = Math.max(1, Math.min(100, Math.round(1 + eased * 99)));

      els.loaderBar.style.width = `${pct}%`;
      els.loaderPercent.textContent = `${pct}%`;

      if (raw < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          els.pageLoader.classList.add("is-done");
          document.body.classList.add("is-loaded");
        }, 180);
      }
    }

    requestAnimationFrame(step);
  }

  /* Initial render + hydrate IndexedDB listings + run 1-100% loader */
  runPageLoader();
  renderAreas();
  renderProperties();
  renderNews();

  dbLoadCustom().then((loaded) => {
    if (loaded.length > 0) {
      state.customProperties = loaded;
      state.properties = [...state.customProperties, ...defaultProperties];
      renderAreas();
      renderProperties();
    }
  });
})();
