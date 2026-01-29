const WHATSAPP_NUMBER = "5492236693878";
const INVENTORY_URL = "inventory.json";

const productsGrid = document.getElementById("products-grid");
const productCardTemplate = document.getElementById("product-card-template");
const cartOverlay = document.getElementById("cart-overlay");
const openCartButton = document.getElementById("open-cart-button");
const closeCartButton = document.getElementById("close-cart-button");
const cartCountElement = document.getElementById("cart-count");
const cartItemsElement = document.getElementById("cart-items");
const cartEmptyText = document.getElementById("cart-empty-text");
const cartTotalElement = document.getElementById("cart-total");
const checkoutButton = document.getElementById("checkout-button");

/** @type {Array<{productId:string,name:string,price:number,size:number,quantity:number}>} */
let cart = [];
/** @type {Array<any>} */
let inventory = [];

async function loadInventory() {
  try {
    const res = await fetch(INVENTORY_URL);
    if (!res.ok) throw new Error("Error al cargar el inventario");
    const data = await res.json();
    inventory = data;
    renderProducts(data);
  } catch (err) {
    console.error(err);
    productsGrid.innerHTML =
      '<p style="color:#fca5a5;font-size:0.9rem;">No se pudo cargar el inventario. Revisá el archivo <code>inventory.json</code>.</p>';
  }
}

function formatPrice(value) {
  try {
    return value.toLocaleString("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0,
    });
  } catch {
    return `$${value}`;
  }
}

function renderProducts(products) {
  productsGrid.innerHTML = "";

  products.forEach((product) => {
    const clone = productCardTemplate.content.cloneNode(true);

    const img = clone.querySelector(".product-image");
    const nameEl = clone.querySelector(".product-name");
    const descEl = clone.querySelector(".product-description");
    const priceEl = clone.querySelector(".product-price");
    const sizeSelect = clone.querySelector(".product-size-select");
    const addToCartButton = clone.querySelector(".add-to-cart-button");

    img.src = product.image;
    img.alt = product.name;
    nameEl.textContent = product.name;
    descEl.textContent = product.description;
    priceEl.textContent = formatPrice(product.price);

    sizeSelect.innerHTML = '<option value="">Talle</option>';
    product.sizes.forEach((sizeObj) => {
      if (sizeObj.stock > 0) {
        const option = document.createElement("option");
        option.value = sizeObj.size;
        option.textContent = `AR ${sizeObj.size}`;
        sizeSelect.appendChild(option);
      }
    });

    addToCartButton.addEventListener("click", () => {
      const selectedSize = sizeSelect.value;
      if (!selectedSize) {
        alert("Elegí un talle antes de agregar al carrito.");
        sizeSelect.focus();
        return;
      }
      addItemToCart(product, Number(selectedSize));
    });

    productsGrid.appendChild(clone);
  });
}

function addItemToCart(product, size) {
  const existing = cart.find(
    (item) => item.productId === product.id && item.size === size
  );

  const availableStock = getAvailableStock(product.id, size);
  const currentQty = existing ? existing.quantity : 0;

  if (availableStock <= currentQty) {
    alert("No hay más stock disponible para ese talle.");
    return;
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      size,
      quantity: 1,
    });
  }

  updateCartUI();
}

function getAvailableStock(productId, size) {
  const product = inventory.find((p) => p.id === productId);
  if (!product) return 0;
  const sizeObj = product.sizes.find((s) => s.size === size);
  return sizeObj ? sizeObj.stock : 0;
}

function removeItemFromCart(index) {
  cart.splice(index, 1);
  updateCartUI();
}

function changeQuantity(index, delta) {
  const item = cart[index];
  if (!item) return;

  if (delta < 0 && item.quantity === 1) {
    removeItemFromCart(index);
    return;
  }

  const availableStock = getAvailableStock(item.productId, item.size);
  if (delta > 0 && item.quantity >= availableStock) {
    alert("Alcanzaste el stock máximo para ese talle.");
    return;
  }

  item.quantity += delta;
  updateCartUI();
}

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCountElement.textContent = String(totalItems);

  cartItemsElement.innerHTML = "";

  if (cart.length === 0) {
    cartEmptyText.style.display = "block";
  } else {
    cartEmptyText.style.display = "none";
  }

  let total = 0;

  cart.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "cart-item";

    const main = document.createElement("div");
    main.className = "cart-item-main";
    const title = document.createElement("div");
    title.className = "cart-item-title";
    title.textContent = item.name;

    const meta = document.createElement("div");
    meta.className = "cart-item-meta";
    meta.textContent = `Talle AR ${item.size}`;

    const qty = document.createElement("div");
    qty.className = "cart-item-qty";
    const stock = getAvailableStock(item.productId, item.size);
    qty.textContent = `Cant: ${item.quantity} / Stock: ${stock}`;

    main.appendChild(title);
    main.appendChild(meta);
    main.appendChild(qty);

    const actions = document.createElement("div");
    actions.className = "cart-item-actions";

    const price = document.createElement("div");
    price.className = "cart-item-price";
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    price.textContent = formatPrice(itemTotal);

    const buttonsRow = document.createElement("div");
    buttonsRow.style.display = "flex";
    buttonsRow.style.gap = "0.25rem";

    const minusBtn = document.createElement("button");
    minusBtn.className = "icon-button";
    minusBtn.textContent = "−";
    minusBtn.addEventListener("click", () => changeQuantity(index, -1));

    const plusBtn = document.createElement("button");
    plusBtn.className = "icon-button";
    plusBtn.textContent = "+";
    plusBtn.addEventListener("click", () => changeQuantity(index, 1));

    const removeBtn = document.createElement("button");
    removeBtn.className = "icon-button";
    removeBtn.textContent = "Quitar";
    removeBtn.style.fontSize = "0.75rem";
    removeBtn.addEventListener("click", () => removeItemFromCart(index));

    buttonsRow.appendChild(minusBtn);
    buttonsRow.appendChild(plusBtn);
    buttonsRow.appendChild(removeBtn);

    actions.appendChild(price);
    actions.appendChild(buttonsRow);

    li.appendChild(main);
    li.appendChild(actions);
    cartItemsElement.appendChild(li);
  });

  cartTotalElement.textContent = formatPrice(total);
}

function openCart() {
  cartOverlay.classList.add("open");
  cartOverlay.setAttribute("aria-hidden", "false");
}

function closeCart() {
  cartOverlay.classList.remove("open");
  cartOverlay.setAttribute("aria-hidden", "true");
}

function buildWhatsAppMessage() {
  if (cart.length === 0) return "";

  let text = "Hola, quiero hacer un pedido de zapatillas:%0A%0A";

  cart.forEach((item, index) => {
    const line = `${index + 1}. ${item.name} - Talle AR ${item.size} x ${
      item.quantity
    } = ${formatPrice(item.price * item.quantity)}`;
    text += encodeURIComponent(line) + "%0A";
  });

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  text += "%0A";
  text += encodeURIComponent(`Total: ${formatPrice(total)}`);
  text += "%0A%0A";
  text += encodeURIComponent("¿Me podés confirmar stock y coordinar el envío?");

  return text;
}

function checkout() {
  if (cart.length === 0) {
    alert("Tu carrito está vacío.");
    return;
  }

  const message = buildWhatsAppMessage();
  if (!message) return;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
  window.open(url, "_blank");
}

function setupEventListeners() {
  openCartButton.addEventListener("click", openCart);
  closeCartButton.addEventListener("click", closeCart);

  cartOverlay.addEventListener("click", (event) => {
    if (event.target === cartOverlay) {
      closeCart();
    }
  });

  checkoutButton.addEventListener("click", checkout);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeCart();
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  loadInventory();
});

