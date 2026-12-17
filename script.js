// استرجاع السلة المحفوظة من المتصفح
let cart = JSON.parse(localStorage.getItem("tibatSiwaCart") || "[]");
let currentFilter = "all";
let currentSearchQuery = "";
const WHATSAPP_NUMBER = "201505808824";

// عناصر DOM
const productsGrid = document.getElementById("productsGrid");
const filterTabs = document.getElementById("filterTabs");
const searchInput = document.getElementById("productSearchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const searchResultsMeta = document.getElementById("searchResultsMeta");
const cartCount = document.getElementById("cartCount");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartTotal = document.getElementById("cartTotal");
const toast = document.getElementById("toast");

// توحيد الحروف العربية لتسهيل البحث (تجاهل الهمزات والتاء المربوطة)
function normalizeArabic(text) {
  return (text || "")
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "");
}

function getProductImages(product) {
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images;
  }
  return product.image ? [product.image] : [];
}

// عرض المنتجات في الشبكة مع تمرير أفقي للصور + بحث فوري + رابط صفحة المنتج
function renderProducts(filter = currentFilter, query = currentSearchQuery) {
  productsGrid.innerHTML = "";
  const normalizedQuery = normalizeArabic(query);

  const filtered = productsData.filter(p => {
    const matchesCategory = filter === "all" || p.category === filter;
    if (!matchesCategory) return false;

    if (!normalizedQuery) return true;

    const searchableText = normalizeArabic(
      `${p.name} ${p.desc} ${p.categoryLabel}`
    );
    return searchableText.includes(normalizedQuery);
  });

  // تحديث عدّاد نتائج البحث
  if (searchResultsMeta) {
    if (normalizedQuery) {
      searchResultsMeta.textContent =
        filtered.length > 0
          ? `تم العثور على ${filtered.length} منتج مطابق لبحثك`
          : "";
    } else {
      searchResultsMeta.textContent = "";
    }
  }

  // عرض رسالة في حال عدم وجود نتائج
  if (filtered.length === 0) {
    productsGrid.innerHTML = `
      <div class="no-results-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <h3>عذراً، لم نجد منتجات مطابقة لـ "${query}"</h3>
        <p>جرب البحث بكلمة أخرى أو تصفح جميع أقسام منتجات واحة سيوة.</p>
        <button type="button" class="btn btn-gold" id="resetFiltersBtn">
          <i class="fa-solid fa-rotate-right"></i>
          <span>عرض جميع المنتجات</span>
        </button>
      </div>
    `;
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      currentSearchQuery = "";
      if (clearSearchBtn) clearSearchBtn.classList.remove("visible");
      currentFilter = "all";
      document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === "all");
      });
      renderProducts("all", "");
    });
    return;
  }

  filtered.forEach(product => {
    const imgs = getProductImages(product);
    const hasMultiple = imgs.length > 1;
    const productUrl = `product.html?id=${product.id}`;

    const card = document.createElement("article");
    card.className = "product-card reveal visible";
    card.dataset.selectedIndex = 0;

    const optionsHtml = product.options.map((opt, idx) => `
      <button type="button" class="weight-btn ${idx === 0 ? "active" : ""}" data-idx="${idx}">
        ${opt.weight}
      </button>
    `).join("");

    const slidesHtml = imgs.map((src, i) => `
      <img src="${src}" alt="${product.name} - صورة ${i + 1}" loading="lazy" />
    `).join("");

    const dotsHtml = hasMultiple
      ? `<div class="slider-dots" aria-hidden="true">
          ${imgs.map((_, i) => `<span class="slider-dot ${i === 0 ? "active" : ""}" data-slide="${i}"></span>`).join("")}
        </div>`
      : "";

    const navBtnsHtml = hasMultiple
      ? `
        <button type="button" class="slider-btn prev" aria-label="الصورة السابقة">
          <i class="fa-solid fa-chevron-right"></i>
        </button>
        <button type="button" class="slider-btn next" aria-label="الصورة التالية">
          <i class="fa-solid fa-chevron-left"></i>
        </button>
      `
      : "";

    card.innerHTML = `
      <div class="card-img-wrap">
        <span class="category-pill">${product.categoryLabel}</span>
        <div class="product-images-track" tabindex="0" aria-label="صور ${product.name}">
          ${slidesHtml}
        </div>
        ${navBtnsHtml}
        ${dotsHtml}
        <button type="button" class="zoom-hint" aria-label="تكبير الصورة">
          <i class="fa-solid fa-magnifying-glass-plus"></i>
        </button>
      </div>
      <div class="card-body">
        <h3>
          <a href="${productUrl}" class="product-title-link">${product.name}</a>
        </h3>
        <p class="card-desc">${product.desc}</p>
        <div class="weight-selector">${optionsHtml}</div>
        <div class="card-footer">
          <span class="price-tag">${product.options[0].price} ج.م</span>
          <div class="card-actions-group">
            <a href="${productUrl}" class="details-link-btn" title="عرض التفاصيل الكاملة">
              <span>التفاصيل</span>
              <i class="fa-solid fa-arrow-left"></i>
            </a>
            <button type="button" class="add-btn">
              <i class="fa-solid fa-cart-plus"></i>
              <span>أضف للسلة</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // التحكم في السلايدر الأفقي والنقاط والأزرار
    const track = card.querySelector(".product-images-track");
    const dots = card.querySelectorAll(".slider-dot");
    let activeSlideIndex = 0;

    // الضغط على الصورة ينقلك لصفحة تفاصيل المنتج
    track.style.cursor = "pointer";
    track.addEventListener("click", () => {
      window.location.href = productUrl;
    });

    function goToSlide(index) {
      if (!imgs.length) return;
      activeSlideIndex = (index + imgs.length) % imgs.length;
      track.scrollTo({
        left: -activeSlideIndex * track.clientWidth,
        behavior: "smooth"
      });
      dots.forEach((d, idx) => d.classList.toggle("active", idx === activeSlideIndex));
    }

    if (hasMultiple) {
      card.querySelector(".slider-btn.prev").addEventListener("click", e => {
        e.stopPropagation();
        goToSlide(activeSlideIndex - 1);
      });

      card.querySelector(".slider-btn.next").addEventListener("click", e => {
        e.stopPropagation();
        goToSlide(activeSlideIndex + 1);
      });

      dots.forEach(dot => {
        dot.addEventListener("click", e => {
          e.stopPropagation();
          goToSlide(Number(dot.dataset.slide));
        });
      });

      let scrollTimer;
      track.addEventListener("scroll", () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const width = track.clientWidth || 1;
          const idx = Math.round(Math.abs(track.scrollLeft) / width);
          activeSlideIndex = Math.min(Math.max(idx, 0), imgs.length - 1);
          dots.forEach((d, i) => d.classList.toggle("active", i === activeSlideIndex));
        }, 60);
      }, { passive: true });
    }

    // تكبير الصورة الحالية (Lightbox)
    card.querySelector(".zoom-hint").addEventListener("click", e => {
      e.stopPropagation();
      const currentSrc = imgs[activeSlideIndex] || imgs[0];
      openLightbox(currentSrc, product.name);
    });

    // تبديل الوزن وتحديث السعر
    const weightBtns = card.querySelectorAll(".weight-btn");
    const priceTag = card.querySelector(".price-tag");
    weightBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        weightBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const idx = Number(btn.dataset.idx);
        card.dataset.selectedIndex = idx;
        priceTag.textContent = `${product.options[idx].price} ج.م`;
      });
    });

    // إضافة للسلة
    card.querySelector(".add-btn").addEventListener("click", () => {
      const idx = Number(card.dataset.selectedIndex);
      const selectedOption = product.options[idx];
      addToCart(product, selectedOption);
    });

    // تأثير 3D Tilt عند حركة الماوس
    card.addEventListener("mousemove", e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "perspective(900px) rotateY(0) rotateX(0) translateY(0)";
    });

    productsGrid.appendChild(card);
  });
}

// أحداث البحث الفوري وزر المسح
if (searchInput) {
  searchInput.addEventListener("input", e => {
    currentSearchQuery = e.target.value;
    if (clearSearchBtn) {
      clearSearchBtn.classList.toggle("visible", currentSearchQuery.trim().length > 0);
    }
    renderProducts(currentFilter, currentSearchQuery);
  });
}

if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    currentSearchQuery = "";
    clearSearchBtn.classList.remove("visible");
    searchInput.focus();
    renderProducts(currentFilter, "");
  });
}

// فلترة الأقسام
filterTabs.addEventListener("click", e => {
  if (!e.target.classList.contains("tab-btn")) return;
  document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));
  e.target.classList.add("active");
  currentFilter = e.target.dataset.filter;
  renderProducts(currentFilter, currentSearchQuery);
});

// إدارة السلة
function addToCart(product, option) {
  const key = `${product.id}-${option.weight}`;
  const existing = cart.find(item => item.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key,
      name: product.name,
      weight: option.weight,
      price: option.price,
      qty: 1
    });
  }
  updateCartUI();
  showToast(`تمت إضافة "${product.name} (${option.weight})" للسلة`);
}

function updateCartUI() {
  localStorage.setItem("tibatSiwaCart", JSON.stringify(cart));

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  cartCount.textContent = totalQty;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<div class="empty-cart">السلة فارغة حالياً.. اختر منتجاتك من المنيو!</div>`;
    cartTotal.textContent = "0 ج.م";
    return;
  }

  let totalAmount = 0;
  cartItemsContainer.innerHTML = cart.map((item, index) => {
    totalAmount += item.price * item.qty;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <span>${item.weight} × ${item.price} ج.م</span>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${index}, -1)">-</button>
          <strong>${item.qty}</strong>
          <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
        </div>
      </div>
    `;
  }).join("");

  cartTotal.textContent = `${totalAmount} ج.م`;
}

window.changeQty = function(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  updateCartUI();
};

// فتح وإغلاق السلة
document.getElementById("openCartBtn").addEventListener("click", () => {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
});

function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
}

document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// إرسال الطلب عبر واتساب + إرسال إشعار للإيميل في الخلفية
document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("يرجى إضافة منتجات إلى السلة أولاً!");
    return;
  }

  const name = document.getElementById("customerName").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  const notes = document.getElementById("customerNotes").value.trim();

  if (!name || !address) {
    showToast("يرجى إدخال الاسم والعنوان لإتمام الطلب.");
    return;
  }

  let total = 0;
  const plainItemsLines = cart.map((item, i) => {
    const sub = item.price * item.qty;
    total += sub;
    return `${i + 1}. ${item.name} (${item.weight}) — الكمية: ${item.qty} = ${sub} ج.م`;
  }).join("\n");

  const whatsappItemsLines = cart.map((item, i) => {
    const sub = item.price * item.qty;
    return `${i + 1}. *${item.name}* (${item.weight}) — الكمية: ${item.qty} = ${sub} ج.م`;
  }).join("\n");

  // إرسال إشعار فوري للإيميل في الخلفية دون إزعاج العميل
  fetch("https://formsubmit.co/ajax/tibatsiwa@gmail.com", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify({
      _subject: `🛒 طلب جديد (واتساب) من: ${name}`,
      _template: "table",
      _captcha: "false",
      "الاسم": name,
      "العنوان": address,
      "ملاحظات": notes || "لا يوجد",
      "تفاصيل الطلب": plainItemsLines,
      "الإجمالي": `${total} ج.م`
    })
  }).catch(() => {});

  // فتح واتساب للعميل كالمعتاد
  const message =
    `السلام عليكم، طلب جديد من موقع *طيبات سيوة* 🌿:\n\n` +
    `👤 *الاسم:* ${name}\n` +
    `📍 *العنوان:* ${address}\n` +
    (notes ? `📝 *ملاحظات:* ${notes}\n` : "") +
    `\n🛒 *تفاصيل الطلب:*\n${whatsappItemsLines}\n\n` +
    `💰 *الإجمالي:* ${total} ج.م`;

  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
});

// Lightbox
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");

function openLightbox(src, title) {
  lightboxImg.src = src;
  lightboxCaption.textContent = title;
  lightbox.classList.add("open");
}

document.getElementById("lightboxClose").addEventListener("click", () => lightbox.classList.remove("open"));
lightbox.addEventListener("click", e => {
  if (e.target === lightbox) lightbox.classList.remove("open");
});

// زر التواصل العائم (FAB)
const fabContainer = document.getElementById("fabContainer");
document.getElementById("fabToggle").addEventListener("click", () => {
  fabContainer.classList.toggle("open");
});

// إشعار Toast
function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// أنيميشن الظهور عند التمرير (IntersectionObserver)
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// تغيير شكل الهيدر عند التمرير
window.addEventListener("scroll", () => {
  document.getElementById("navbar").classList.toggle("scrolled", window.scrollY > 40);
});

// تشغيل العرض المبدئي وتحديث السلة المحفوظة
renderProducts();
updateCartUI();