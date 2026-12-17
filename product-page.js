const WHATSAPP_NUMBER = "201505808824";
let cart = JSON.parse(localStorage.getItem("tibatSiwaCart") || "[]");

const params = new URLSearchParams(window.location.search);
const productId = Number(params.get("id"));
const product = productsData.find(p => p.id === productId);
const container = document.getElementById("singleProductContainer");

if (!product) {
  container.innerHTML = `
    <div class="no-results-box">
      <i class="fa-solid fa-circle-exclamation"></i>
      <h3>المنتج غير موجود</h3>
      <p>ربما تم نقل المنتج أو الرابط غير صحيح.</p>
      <a href="index.html#menu" class="btn btn-gold">
        <i class="fa-solid fa-arrow-right"></i>
        <span>العودة لقائمة المنتجات</span>
      </a>
    </div>
  `;
} else {
  document.title = `${product.name} | طيبات سيوة`;
  const imgs = Array.isArray(product.images) && product.images.length ? product.images : [];
  let selectedOptionIdx = 0;

  container.innerHTML = `
    <div class="product-detail-layout">
      <!-- معرض الصور -->
      <div class="detail-gallery">
        <div class="main-detail-img">
          <img src="${imgs[0] || ""}" alt="${product.name}" id="mainDetailImage" />
        </div>
        ${imgs.length > 1 ? `
          <div class="detail-thumbs">
            ${imgs.map((src, idx) => `
              <img src="${src}" class="detail-thumb ${idx === 0 ? "active" : ""}" data-src="${src}" alt="صورة ${idx + 1}" />
            `).join("")}
          </div>
        ` : ""}
      </div>

      <!-- التفاصيل والطلب -->
      <div class="detail-info">
        <span class="badge-pill" style="background: rgba(13,59,62,0.1); color: var(--teal-dark); border-color: var(--teal-dark);">
          ${product.categoryLabel}
        </span>
        <h1>${product.name}</h1>
        <p class="detail-short-desc">${product.desc}</p>

        <div class="detail-price-box">
          <span class="detail-price" id="detailPrice">${product.options[0].price} ج.م</span>
        </div>

        <div class="detail-options-wrap">
          <label>اختر الوزن / العبوة:</label>
          <div class="weight-selector" id="detailWeightSelector">
            ${product.options.map((opt, idx) => `
              <button type="button" class="weight-btn ${idx === 0 ? "active" : ""}" data-idx="${idx}">
                ${opt.weight}
              </button>
            `).join("")}
          </div>
        </div>

        <div class="detail-actions">
          <button type="button" class="btn btn-gold" id="detailAddToCartBtn">
            <i class="fa-solid fa-cart-plus"></i>
            <span>أضف إلى السلة</span>
          </button>
          <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن: ${product.name}`)}" 
             target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp-checkout" style="width: auto;">
            <i class="fa-brands fa-whatsapp"></i>
            <span>اطلب مباشرة واتساب</span>
          </a>
        </div>

        <!-- التفاصيل الكاملة الإضافية -->
        <div class="detail-full-specs">
          <h3><i class="fa-solid fa-circle-info"></i> مواصفات وتفاصيل المنتج</h3>
          <div class="specs-content">
            ${product.fullDetails || `<p>${product.desc}</p>`}
          </div>
        </div>
      </div>
    </div>
  `;

  // تبديل الصور المصغرة
  document.querySelectorAll(".detail-thumb").forEach(thumb => {
    thumb.addEventListener("click", () => {
      document.querySelectorAll(".detail-thumb").forEach(t => t.classList.remove("active"));
      thumb.classList.add("active");
      document.getElementById("mainDetailImage").src = thumb.dataset.src;
    });
  });

  // تبديل الأوزان وتحديث السعر
  document.querySelectorAll("#detailWeightSelector .weight-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#detailWeightSelector .weight-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedOptionIdx = Number(btn.dataset.idx);
      document.getElementById("detailPrice").textContent = `${product.options[selectedOptionIdx].price} ج.م`;
    });
  });

  // إضافة للسلة
  document.getElementById("detailAddToCartBtn").addEventListener("click", () => {
    const opt = product.options[selectedOptionIdx];
    const key = `${product.id}-${opt.weight}`;
    const existing = cart.find(item => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        key,
        name: product.name,
        weight: opt.weight,
        price: opt.price,
        qty: 1
      });
    }
    saveAndRenderCart();
    showToast(`تمت إضافة "${product.name} (${opt.weight})" للسلة`);
  });
}

// --- دوال السلة المشتركة ---
function saveAndRenderCart() {
  localStorage.setItem("tibatSiwaCart", JSON.stringify(cart));
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  document.getElementById("cartCount").textContent = totalQty;

  const itemsContainer = document.getElementById("cartItemsContainer");
  const totalEl = document.getElementById("cartTotal");

  if (!cart.length) {
    itemsContainer.innerHTML = `<div class="empty-cart">السلة فارغة حالياً.. اختر منتجاتك من المنيو!</div>`;
    totalEl.textContent = "0 ج.م";
    return;
  }

  let total = 0;
  itemsContainer.innerHTML = cart.map((item, i) => {
    total += item.price * item.qty;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <span>${item.weight} × ${item.price} ج.م</span>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${i}, -1)">-</button>
          <strong>${item.qty}</strong>
          <button class="qty-btn" onclick="changeQty(${i}, 1)">+</button>
        </div>
      </div>
    `;
  }).join("");
  totalEl.textContent = `${total} ج.م`;
}

window.changeQty = function(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveAndRenderCart();
};

const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");

document.getElementById("openCartBtn").addEventListener("click", () => {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
});

const closeCart = () => {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
};

document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// إرسال الطلب عبر واتساب + إرسال إشعار للإيميل في الخلفية
document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) return showToast("يرجى إضافة منتجات إلى السلة أولاً!");
  const name = document.getElementById("customerName").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  const notes = document.getElementById("customerNotes").value.trim();
  if (!name || !address) return showToast("يرجى إدخال الاسم والعنوان لإتمام الطلب.");

  let total = 0;
  const plainLines = cart.map((item, i) => {
    const sub = item.price * item.qty;
    total += sub;
    return `${i + 1}. ${item.name} (${item.weight}) — الكمية: ${item.qty} = ${sub} ج.م`;
  }).join("\n");

  const lines = cart.map((item, i) => {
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
      "تفاصيل الطلب": plainLines,
      "الإجمالي": `${total} ج.م`
    })
  }).catch(() => {});

  const msg =
    `السلام عليكم، طلب جديد من موقع *طيبات سيوة* 🌿:\n\n` +
    `👤 *الاسم:* ${name}\n` +
    `📍 *العنوان:* ${address}\n` +
    (notes ? `📝 *ملاحظات:* ${notes}\n` : "") +
    `\n🛒 *تفاصيل الطلب:*\n${lines}\n\n` +
    `💰 *الإجمالي:* ${total} ج.م`;

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
});

// زر التواصل العائم (FAB)
const fabContainer = document.getElementById("fabContainer");
if (fabContainer) {
  document.getElementById("fabToggle").addEventListener("click", () => {
    fabContainer.classList.toggle("open");
  });
}

function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

saveAndRenderCart();