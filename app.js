var MESSENGER_PAGE = "AmouresGiftShop";
var INSTAGRAM_USERNAME = "amouresfleur.ph";

(function () {
  "use strict";

  const SIZE_ORDER = ["Mini", "Medium", "Semi-Large", "Large", "Extra Large"];
  const CATEGORIES = [
    { id: "regular", title: "Regular Bouquets", subtitle: "with plastic wrapper" },
    { id: "thumbelina", title: "Thumbelina Bouquets", subtitle: "with burlap wrapper" },
    { id: "basket", title: "Flower Baskets", subtitle: "" }
  ];

  const state = {
    data: null,
    category: "",
    size: "all",
    sort: "catalogue",
    prices: [],
    minIndex: 0,
    maxIndex: 0
  };

  const els = {
    chips: document.getElementById("size-chips"),
    grid: document.getElementById("grid"),
    count: document.getElementById("count"),
    clear: document.getElementById("clear"),
    sort: document.getElementById("sort"),
    min: document.getElementById("price-min"),
    max: document.getElementById("price-max"),
    minLabel: document.getElementById("price-min-label"),
    maxLabel: document.getElementById("price-max-label"),
    fill: document.getElementById("price-fill"),
    range: document.getElementById("price-range"),
    sheet: document.getElementById("sheet"),
    detail: document.getElementById("detail"),
    backdrop: document.getElementById("backdrop"),
    wrapper: document.getElementById("wrapper"),
    sizeLine: document.getElementById("size-line"),
    lede: document.getElementById("shop-lede"),
    categories: document.getElementById("categories"),
    catalogueView: document.getElementById("catalogue-view"),
    categoryBar: document.getElementById("category-bar"),
    filters: document.getElementById("filters"),
    back: document.getElementById("back-categories"),
    categoryHeading: document.getElementById("category-heading"),
    categorySub: document.getElementById("category-sub"),
    sizeGuide: document.getElementById("size-guide"),
    sizeGuideZoom: document.getElementById("size-guide-zoom"),
    sizeGuideStage: document.getElementById("size-guide-stage"),
    sizeGuideHint: document.getElementById("size-guide-hint"),
    cartToggle: document.getElementById("cart-toggle"),
    cartCount: document.getElementById("cart-count"),
    cart: document.getElementById("cart"),
    cartItems: document.getElementById("cart-items"),
    cartEmpty: document.getElementById("cart-empty"),
    cartSubtotal: document.getElementById("cart-subtotal"),
    cartCheckout: document.getElementById("cart-checkout"),
    checkout: document.getElementById("checkout"),
    orderForm: document.getElementById("order-form"),
    deliveryFields: document.getElementById("delivery-fields"),
    bouquetDesign: document.getElementById("bouquet-design"),
    orderWorth: document.getElementById("order-worth"),
    sendPanel: document.getElementById("send-panel"),
    orderPlain: document.getElementById("order-plain"),
    copyFallback: document.getElementById("copy-fallback"),
    fallbackText: document.getElementById("order-fallback-text"),
    sendActions: document.getElementById("send-actions"),
    toast: document.getElementById("toast")
  };

  const SIZE_GUIDE_ALT = "Bouquet Size Guide. Illustrated figures holding Mini (S), Medium (M), Large (L), and Extra Large (XL) bouquets.";

  let currentId = null;
  let lastFocus = null;
  let renderKey = "";

  function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(function (entry) {
      const key = entry[0];
      const value = entry[1];
      if (value == null) return;
      if (key === "class") node.className = value;
      else if (key === "onClick") node.addEventListener("click", value);
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) {
      node.append(child);
    });
    return node;
  }

  function formatPrice(amount) {
    const n = Math.round(Number(amount));
    const formatted = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "₱" + formatted;
  }

  function imageFor(product) {
    const file = String(product.image || "").split("/").pop();
    const base = file.replace(/\.[^.]+$/, "");
    if (!base) return "";
    return "images/products/" + base + ".jpg";
  }

  function sentence(text) {
    const value = String(text || "").trim();
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function formatNote(note) {
    if (!note) return "";
    const text = String(note).trim();
    const match = text.match(/^add\s+(\d+)\s+to\s+upgrade\s+to\s+(.+)$/i);
    if (!match) return text;
    return "Add " + formatPrice(Number(match[1])) + " to upgrade to " + match[2];
  }

  function sizeCode(size) {
    const sizes = (state.data.size_guide && state.data.size_guide.sizes) || [];
    const found = sizes.find(function (item) { return item.name === size; });
    return found && found.code ? found.code : "";
  }

  function sizeLabel(size) {
    const code = sizeCode(size);
    return code ? size + " · " + code : size;
  }

  // Thumbelina is the burlap wrap, Regular is a plastic/regular wrap, and baskets are arrangements in a basket.
  // When a name and its wrapper disagree, the wrapper decides the category.
  function shopCategory(product) {
    const text = [product.name, product.style, product.description].join(" ").toLowerCase();
    if (text.indexOf("basket") !== -1) return "basket";
    if (text.indexOf("burlap") !== -1) return "thumbelina";
    if (text.indexOf("plastic") !== -1 || text.indexOf("regular wrapper") !== -1) return "regular";
    if (text.indexOf("thumbelina") !== -1) return "thumbelina";
    return "regular";
  }

  function categoryMeta(id) {
    return CATEGORIES.find(function (item) { return item.id === id; }) || null;
  }

  function categoryFromLocation() {
    const id = new URLSearchParams(location.search).get("category");
    return categoryMeta(id) ? id : "";
  }

  function productsInCategory() {
    if (!state.data || !state.category) return [];
    return state.data.products.filter(function (product) {
      return shopCategory(product) === state.category &&
        typeof product.price_php === "number" &&
        Number.isFinite(product.price_php);
    });
  }

  function filtersActive() {
    const fullPrice = state.minIndex === 0 && state.maxIndex === state.prices.length - 1;
    return state.size !== "all" || !fullPrice;
  }

  function selectedMin() {
    return state.prices[state.minIndex];
  }

  function selectedMax() {
    return state.prices[state.maxIndex];
  }

  function visibleProducts() {
    const products = productsInCategory();
    const indexed = products.map(function (product, index) {
      return { product: product, index: index };
    }).filter(function (entry) {
      if (state.size !== "all" && entry.product.size !== state.size) return false;
      const price = entry.product.price_php;
      return price >= selectedMin() && price <= selectedMax();
    });

    if (state.sort === "asc") {
      indexed.sort(function (a, b) {
        return a.product.price_php - b.product.price_php || a.index - b.index;
      });
    } else if (state.sort === "desc") {
      indexed.sort(function (a, b) {
        return b.product.price_php - a.product.price_php || a.index - b.index;
      });
    }

    return indexed.map(function (entry) { return entry.product; });
  }

  function paintRange() {
    if (!state.prices.length || els.filters.hidden) return;
    const min = Number(els.min.value);
    const max = Number(els.max.value);
    const lo = Number(els.min.min);
    const hi = Number(els.min.max);
    const span = hi - lo || 1;
    const width = els.range.clientWidth || 1;
    const thumb = 28;
    const start = (thumb / 2) + ((min - lo) / span) * (width - thumb);
    const end = (thumb / 2) + ((max - lo) / span) * (width - thumb);
    els.fill.style.left = start + "px";
    els.fill.style.width = Math.max(end - start, 0) + "px";

    const minPrice = state.prices[min];
    const maxPrice = state.prices[max];
    els.minLabel.textContent = formatPrice(minPrice);
    els.maxLabel.textContent = formatPrice(maxPrice);
    els.min.setAttribute("aria-valuetext", formatPrice(minPrice));
    els.max.setAttribute("aria-valuetext", formatPrice(maxPrice));
    els.min.style.zIndex = (min - lo) / span > 0.92 ? "5" : "3";
    els.max.style.zIndex = "4";
  }

  function renderSizeLine() {
    const guide = state.data.size_guide;
    if (!guide) return;
    if (guide.tagline) els.lede.textContent = guide.tagline;
    const parts = (guide.sizes || []).map(function (size) {
      return size.code ? size.name + " (" + size.code + ")" : size.name;
    });
    const known = new Set((guide.sizes || []).map(function (size) { return size.name; }));
    const extra = [];
    state.data.products.forEach(function (product) {
      if (product.size && !known.has(product.size) && extra.indexOf(product.size) === -1) {
        extra.push(product.size);
      }
    });
    els.sizeLine.textContent = extra.length
      ? "Sizes: " + parts.join(", ") + ". Also listed: " + extra.join(", ") + "."
      : "Sizes: " + parts.join(", ") + ".";
  }

  function renderChips() {
    const sizes = [];
    productsInCategory().forEach(function (product) {
      if (product.size && sizes.indexOf(product.size) === -1) sizes.push(product.size);
    });
    sizes.sort(function (a, b) {
      const ai = SIZE_ORDER.indexOf(a);
      const bi = SIZE_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
    const options = ["all"].concat(sizes);
    els.chips.replaceChildren();
    options.forEach(function (size) {
      const pressed = state.size === size;
      const button = el("button", {
        type: "button",
        class: "chip",
        "aria-pressed": pressed ? "true" : "false",
        onClick: function () {
          state.size = size;
          render();
        }
      }, [size === "all" ? "All" : size]);
      els.chips.append(button);
    });
  }

  function renderCard(product, index) {
    const photo = el("img", {
      class: "card__photo",
      alt: "",
      width: "900",
      height: "1200",
      decoding: "async",
      loading: index < 4 ? "eager" : "lazy"
    });
    if (index === 0) photo.setAttribute("fetchpriority", "high");
    const src = imageFor(product);
    if (src) {
      photo.src = src;
      photo.addEventListener("error", function () {
        const fallback = el("span", { class: "card__fallback" }, ["Photo unavailable"]);
        photo.replaceWith(fallback);
      });
    }

    const frame = el("span", { class: "card__frame" }, [photo]);
    const body = el("span", { class: "card__body" }, [
      el("span", { class: "card__name" }, [product.name || "Bouquet"]),
      el("span", { class: "card__desc" }, [product.description || ""]),
      el("span", { class: "card__foot" }, [
        el("span", { class: "card__size" }, [sizeLabel(product.size || "")]),
        el("span", { class: "price" }, [formatPrice(product.price_php)])
      ])
    ]);
    const open = el("button", {
      type: "button",
      class: "card__open",
      onClick: function () { openProduct(product.id); }
    }, [frame, body]);

    const wrappers = wrapperChoices(product);
    let select = null;
    const buy = [];
    if (wrappers.length) {
      select = el("select", { "aria-label": "Wrapper color" });
      wrappers.forEach(function (color) {
        const option = el("option", { value: color.name }, [color.name]);
        if (color.preferred) option.selected = true;
        select.append(option);
      });
      const preferred = wrappers.filter(function (color) { return color.preferred; })[0];
      if (preferred) select.value = preferred.name;
      buy.push(el("label", { class: "card__wrap" }, [
        el("span", {}, ["Wrapper"]),
        select
      ]));
    }
    const add = el("button", {
      type: "button",
      class: "card__add",
      onClick: function (event) {
        event.stopPropagation();
        addToCart(product, select ? select.value : "");
        add.textContent = "Added to cart";
        window.setTimeout(function () {
          if (add.isConnected) add.textContent = "Add to cart";
        }, 1200);
      }
    }, ["Add to cart"]);
    buy.push(add);

    return el("article", {
      class: "card",
      "data-id": product.id
    }, [open, el("div", { class: "card__buy" }, buy)]);
  }

  function renderEmpty() {
    const mark = document.querySelector(".mark");
    const icon = mark ? mark.cloneNode(true) : el("span");
    const button = el("button", { type: "button", onClick: resetFilters }, ["Show all in this category"]);
    return el("div", { class: "empty" }, [
      icon,
      el("h2", { class: "empty__title" }, ["Nothing matches"]),
      el("p", {}, ["No fresh flowers in this size and price. Clear the filters to see everything in this category."]),
      button
    ]);
  }

  const BOUQUET_NOTE = "Please note: your bouquet may not look exactly like the sample photo, as it depends on the flowers available on hand. We'll send you a photo of your finished bouquet in the chat before delivery or pick-up.";

  function bouquetNote() {
    return el("aside", { class: "note-callout" }, [
      el("span", { class: "note-callout__icon", "aria-hidden": "true" }, ["✿"]),
      el("p", {}, [BOUQUET_NOTE])
    ]);
  }

  function renderCategories() {
    const fragment = document.createDocumentFragment();
    fragment.append(bouquetNote());
    fragment.append(el("button", {
      type: "button",
      class: "size-guide-open",
      onClick: function () { openSizeGuide(false); }
    }, ["Size Guide"]));
    CATEGORIES.forEach(function (cat) {
      const products = state.data.products.filter(function (product) {
        return shopCategory(product) === cat.id;
      });
      const frame = el("span", { class: "category-card__frame" });
      if (products.length) {
        const photo = el("img", {
          class: "category-card__photo",
          alt: "",
          src: imageFor(products[0]),
          width: "900",
          height: "675"
        });
        photo.addEventListener("error", function () { photo.remove(); });
        frame.append(photo);
      }
      const bodyChildren = [el("span", { class: "category-card__title" }, [cat.title])];
      if (cat.subtitle) {
        bodyChildren.push(el("span", { class: "category-card__subtitle" }, [cat.subtitle]));
      }
      if (!products.length) {
        bodyChildren.push(el("span", { class: "category-card__soon" }, ["Coming soon"]));
      }
      const body = el("span", { class: "category-card__body" }, bodyChildren);
      if (!products.length) {
        fragment.append(el("article", { class: "category-card category-card--soon" }, [frame, body]));
        return;
      }
      fragment.append(el("button", {
        type: "button",
        class: "category-card",
        "data-category": cat.id,
        onClick: function () { enterCategory(cat.id); }
      }, [frame, body]));
    });
    els.categories.replaceChildren(fragment);
  }

  function enterCategory(id) {
    state.category = id;
    state.size = "all";
    setupPrices(productsInCategory());
    renderKey = "";
    history.pushState({ category: id }, "", location.pathname + "?category=" + id);
    render();
    window.scrollTo(0, 0);
  }

  function showCategoryPicker() {
    if (currentId || els.sheet.open || els.sheet.classList.contains("is-fallback")) {
      currentId = null;
      hideSheet();
    }
    state.category = "";
    state.size = "all";
    renderKey = "";
    history.pushState({ category: null }, "", location.pathname);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    const picking = !state.category;
    els.categories.hidden = !picking;
    els.categoryBar.hidden = picking;
    els.filters.hidden = picking;
    els.catalogueView.hidden = picking;
    if (picking) {
      renderCategories();
      return;
    }

    const meta = categoryMeta(state.category);
    els.categoryHeading.textContent = meta ? meta.title : "";
    if (meta && meta.subtitle) {
      els.categorySub.hidden = false;
      els.categorySub.textContent = meta.subtitle;
    } else {
      els.categorySub.hidden = true;
      els.categorySub.textContent = "";
    }

    if (!productsInCategory().length) {
      els.filters.hidden = true;
      els.clear.hidden = true;
      els.count.textContent = "Coming soon";
      renderKey = state.category + "|soon";
      els.grid.replaceChildren(el("div", { class: "empty" }, [
        el("h2", { class: "empty__title" }, ["Coming soon"]),
        el("p", {}, ["Bouquets in this category are not listed yet."])
      ]));
      return;
    }

    const list = visibleProducts();
    const key = state.category + "|" + state.size + "|" + state.minIndex + "|" + state.maxIndex + "|" + state.sort + "|" +
      list.map(function (product) { return product.id; }).join(",");
    els.clear.hidden = !filtersActive();
    const total = productsInCategory().length;
    if (list.length === total && !filtersActive()) {
      els.count.textContent = total + " fresh flowers";
    } else if (list.length === 0) {
      els.count.textContent = "Showing 0 of " + total;
    } else {
      els.count.textContent = "Showing " + list.length + " of " + total;
    }
    renderWrapper();
    renderChips();
    paintRange();
    requestAnimationFrame(paintRange);

    if (key === renderKey && els.grid.childElementCount) return;
    renderKey = key;
    if (!list.length) {
      els.grid.replaceChildren(renderEmpty());
      return;
    }
    const fragment = document.createDocumentFragment();
    list.forEach(function (product, index) {
      fragment.append(renderCard(product, index));
    });
    els.grid.replaceChildren(fragment);
  }

  const REGULAR_WRAPPER_COLORS = [
    { id: "red", name: "Red" },
    { id: "black", name: "Black" },
    { id: "yellow", name: "Yellow" },
    { id: "purple", name: "Purple" }
  ];

  function renderWrapper() {
    const wrapper = state.data && state.data.wrapper_options;
    if (!wrapper || !state.category) return;

    const list = el("ul", { class: "swatches" });
    (wrapper.colors || []).forEach(function (color) {
      list.append(el("li", { class: "swatch", "data-order": String(color.order || "") }, [
        el("span", { class: "swatch__chip", "aria-hidden": "true" }),
        el("span", {}, [color.appearance || ""])
      ]));
    });
    if (state.category === "regular") {
      REGULAR_WRAPPER_COLORS.forEach(function (color) {
        list.append(el("li", { class: "swatch", "data-color": color.id }, [
          el("span", { class: "swatch__chip", "aria-hidden": "true" }),
          el("span", {}, [color.name])
        ]));
      });
    }

    els.wrapper.replaceChildren(
      el("h2", {}, [wrapper.title || "Pick your wrapper color"]),
      list
    );
    els.wrapper.hidden = false;
  }

  function wrapperChoices(product) {
    const group = shopCategory(product);
    if (group === "basket") return [];
    const colors = (state.data.wrapper_options && state.data.wrapper_options.colors) || [];
    const list = colors.map(function (color) {
      return { name: color.appearance || "", order: String(color.order || ""), color: "" };
    });
    if (group === "regular") {
      REGULAR_WRAPPER_COLORS.forEach(function (color) {
        list.push({ name: color.name, order: "", color: color.id });
      });
    }
    let preferred = 0;
    if (group === "thumbelina") {
      const kraft = list.findIndex(function (color) { return /kraft/i.test(color.name); });
      if (kraft !== -1) preferred = kraft;
    } else if (group === "regular") {
      const white = list.findIndex(function (color) { return /white/i.test(color.name); });
      if (white !== -1) preferred = white;
    }
    list.forEach(function (color, index) {
      color.preferred = index === preferred;
    });
    return list;
  }

  function renderDetail(product) {
    const guide = state.data.size_guide || { sizes: [], title: "Bouquet Size Guide", tagline: "" };
    const code = sizeCode(product.size);
    const media = el("div", { class: "detail__media" });
    const img = el("img", {
      class: "detail__photo",
      alt: (product.name || "Bouquet") + ". " + (product.description || ""),
      width: "900",
      height: "1200"
    });
    const src = imageFor(product);
    if (src) img.src = src;
    img.addEventListener("error", function () {
      img.replaceWith(el("div", { class: "card__fallback" }, ["Photo unavailable"]));
    });
    media.append(img);

    const body = el("div", { class: "detail__body" }, [
      el("p", { class: "detail__size" }, [sizeLabel(product.size || "")]),
      el("h2", { id: "detail-title", class: "detail__title" }, [product.name || "Bouquet"]),
      el("p", { class: "detail__desc" }, [product.description || ""]),
      el("p", { class: "detail__price" }, [formatPrice(product.price_php)])
    ]);
    if (product.style) body.append(el("p", { class: "detail__style" }, [sentence(product.style)]));

    const note = formatNote(product.notes);
    if (note) body.append(el("p", { class: "detail__note" }, [note]));

    const wrappers = wrapperChoices(product);
    if (wrappers.length) {
      const picks = el("div", { class: "swatches pick", role: "radiogroup", "aria-label": "Wrapper color" });
      wrappers.forEach(function (color) {
        const input = el("input", { type: "radio", name: "wrapper-color", value: color.name });
        if (color.preferred) input.checked = true;
        input.addEventListener("change", function () {
          picks.querySelectorAll(".swatch").forEach(function (node) {
            node.classList.toggle("is-selected", node.contains(input) && input.checked);
          });
        });
        const choice = el("label", {
          class: "swatch" + (color.preferred ? " is-selected" : ""),
          "data-order": color.order || null,
          "data-color": color.color || null
        }, [
          input,
          el("span", { class: "swatch__chip", "aria-hidden": "true" }),
          el("span", {}, [color.name])
        ]);
        picks.append(choice);
      });
      body.append(el("fieldset", { class: "detail__wrappers" }, [
        el("legend", {}, ["Wrapper color"]),
        picks
      ]));
    }
    body.append(bouquetNote());
    const addButton = el("button", {
      type: "button",
      class: "add-cart",
      onClick: function () {
        const selected = body.querySelector('input[name="wrapper-color"]:checked');
        addToCart(product, selected ? selected.value : "");
        addButton.textContent = "Added to cart";
        window.setTimeout(function () {
          if (addButton.isConnected) addButton.textContent = "Add to cart";
        }, 1200);
      }
    }, ["Add to cart"]);
    body.append(addButton);

    const guideEl = el("section", { class: "guide" });
    guideEl.append(el("h3", { class: "guide__title" }, [guide.title || "Bouquet Size Guide"]));
    if (product.size && !code) {
      guideEl.append(el("p", { class: "guide__extra" }, [
        "This bouquet is " + product.size + ". The size guide does not assign it a letter."
      ]));
    }
    guideEl.append(el("button", {
      type: "button",
      class: "guide__figure",
      "aria-label": "Zoom the bouquet size guide",
      onClick: function () { openSizeGuide(true); }
    }, [
      el("img", {
        src: "assets/size-guide.png",
        alt: SIZE_GUIDE_ALT,
        width: "1400",
        height: "1153"
      })
    ]));
    const list = el("ol", { class: "guide__list" });
    (guide.sizes || []).forEach(function (size) {
      const item = el("li", { class: "guide__item" }, [
        el("span", { class: "guide__code" }, [size.code || ""]),
        el("span", { class: "guide__name" }, [size.name || ""])
      ]);
      if (size.name === product.size) item.setAttribute("aria-current", "true");
      list.append(item);
    });
    guideEl.append(list);
    if (guide.tagline) guideEl.append(el("p", { class: "guide__tagline" }, [guide.tagline]));
    guideEl.append(el("p", { class: "guide__notes" }, [
      "No measurements (cm or inches) are printed for these sizes."
    ]));
    body.append(guideEl);

    const order = el("p", { class: "detail__order" });
    order.append("To order, message us on our Facebook Page or Instagram ");
    const instagram = document.querySelector("[data-instagram]");
    if (instagram) order.append(instagram.cloneNode(true));
    order.append(".");
    body.append(order);
    body.append(el("button", { type: "button", class: "text-button", onClick: requestClose }, ["Close"]));

    const detail = el("article", { class: "detail" }, [media, body]);
    els.detail.replaceChildren(detail);
  }

  function hashId() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!raw || !state.data) return "";
    const found = state.data.products.some(function (product) { return product.id === raw; });
    return found ? raw : "";
  }

  function openSheet() {
    document.body.classList.add("is-locked");
    if (typeof els.sheet.showModal === "function") {
      try {
        if (!els.sheet.open) els.sheet.showModal();
        els.backdrop.hidden = true;
        return;
      } catch (error) {
        /* Fall through to a plain overlay for older in-app browsers. */
      }
    }
    els.sheet.setAttribute("open", "");
    els.sheet.classList.add("is-fallback");
    els.backdrop.hidden = false;
  }

  function hideSheet() {
    if (els.sheet.open && typeof els.sheet.close === "function" && !els.sheet.classList.contains("is-fallback")) {
      els.sheet.close();
    }
    els.sheet.removeAttribute("open");
    els.sheet.classList.remove("is-fallback");
    els.backdrop.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function showProduct(id) {
    const product = state.data.products.find(function (item) { return item.id === id; });
    if (!product) return;
    if (currentId !== id) lastFocus = document.activeElement;
    currentId = id;
    renderDetail(product);
    if (!els.sheet.open && !els.sheet.classList.contains("is-fallback")) openSheet();
    const closeBtn = els.sheet.querySelector(".sheet__close");
    if (closeBtn) closeBtn.focus();
  }

  function hideProduct() {
    const id = currentId;
    currentId = null;
    hideSheet();
    if (!id) return;
    const card = els.grid.querySelector('[data-id="' + id + '"]');
    const opener = card && card.querySelector(".card__open");
    if (opener) opener.focus();
    else if (card) card.focus();
    else if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function openProduct(id) {
    showProduct(id);
    const next = location.pathname + location.search + "#" + id;
    if (location.pathname + location.search + location.hash !== next) {
      history.pushState({ productId: id, category: state.category || null }, "", next);
    }
  }

  function requestClose() {
    if (!location.hash) {
      hideProduct();
      return;
    }
    const hash = location.hash;
    history.back();
    window.setTimeout(function () {
      if (location.hash === hash) {
        history.replaceState(null, "", location.pathname + location.search);
        hideProduct();
      }
    }, 80);
  }

  function syncFromHash() {
    const id = hashId();
    if (id) {
      if (currentId === id && (els.sheet.open || els.sheet.classList.contains("is-fallback"))) return;
      showProduct(id);
      return;
    }
    if (currentId || els.sheet.open || els.sheet.classList.contains("is-fallback")) hideProduct();
  }

  function resetFilters() {
    state.size = "all";
    state.minIndex = 0;
    state.maxIndex = Math.max(state.prices.length - 1, 0);
    els.min.value = String(state.minIndex);
    els.max.value = String(state.maxIndex);
    renderKey = "";
    render();
  }

  function setupPrices(products) {
    const unique = [];
    products.forEach(function (product) {
      if (typeof product.price_php !== "number") return;
      if (unique.indexOf(product.price_php) === -1) unique.push(product.price_php);
    });
    unique.sort(function (a, b) { return a - b; });
    state.prices = unique;
    state.minIndex = 0;
    state.maxIndex = Math.max(unique.length - 1, 0);
    els.min.min = "0";
    els.max.min = "0";
    els.min.max = String(state.maxIndex);
    els.max.max = String(state.maxIndex);
    els.min.value = "0";
    els.max.value = String(state.maxIndex);
  }

  function onMinInput() {
    if (Number(els.min.value) > Number(els.max.value)) els.min.value = els.max.value;
    state.minIndex = Number(els.min.value);
    render();
  }

  function onMaxInput() {
    if (Number(els.max.value) < Number(els.min.value)) els.max.value = els.min.value;
    state.maxIndex = Number(els.max.value);
    render();
  }

  function init(data) {
    state.data = data;
    hydrateCartDescriptions();
    if (document.body.getAttribute("data-page") === "checkout") {
      renderCart();
      if (els.orderForm && els.sendPanel.hidden) renderOrderPreview();
      if (location.hash === "#order") document.getElementById("order").scrollIntoView();
      return;
    }
    if (data.shop) {
      if (data.shop.name) {
        document.getElementById("shop-name").textContent = data.shop.name;
        document.getElementById("footer-name").textContent = data.shop.name;
        document.title = data.shop.name + " · Flower Catalogue";
      }
      if (data.shop.location) {
        document.getElementById("shop-location").textContent = data.shop.location;
        document.getElementById("footer-location").textContent = data.shop.location;
      }
    }
    state.category = categoryFromLocation();
    if (!state.category) {
      const id = hashId();
      if (id) {
        const product = data.products.find(function (item) { return item.id === id; });
        if (product) state.category = shopCategory(product);
      }
    }
    if (state.category) {
      setupPrices(productsInCategory());
      if (!categoryFromLocation()) {
        history.replaceState(
          { category: state.category },
          "",
          location.pathname + "?category=" + state.category + location.hash
        );
      }
    }
    renderSizeLine();
    renderWrapper();
    render();
    requestAnimationFrame(paintRange);
    if (hashId()) syncFromHash();
  }

  function syncFromLocation() {
    let cat = categoryFromLocation();
    const id = hashId();
    if (!cat && id && state.data) {
      const product = state.data.products.find(function (item) { return item.id === id; });
      if (product) cat = shopCategory(product);
    }
    if (cat !== state.category) {
      state.category = cat;
      state.size = "all";
      if (cat) setupPrices(productsInCategory());
      renderKey = "";
    }
    render();
    syncFromHash();
  }

  function setSizeGuideZoom(zoomed) {
    els.sizeGuideZoom.setAttribute("aria-pressed", zoomed ? "true" : "false");
    els.sizeGuideHint.textContent = zoomed
      ? "Tap the picture to fit the screen."
      : "Tap the picture to zoom.";
    els.sizeGuideStage.scrollTop = 0;
    els.sizeGuideStage.scrollLeft = 0;
  }

  function openSizeGuide(zoomed) {
    setSizeGuideZoom(zoomed);
    if (typeof els.sizeGuide.showModal === "function") {
      try {
        if (!els.sizeGuide.open) els.sizeGuide.showModal();
        const close = els.sizeGuide.querySelector("[data-close-size-guide]");
        if (close) close.focus();
        return;
      } catch (error) {
        /* Older in-app browsers can reject showModal. */
      }
    }
    els.sizeGuide.setAttribute("open", "");
    els.sizeGuide.classList.add("is-fallback");
  }

  function closeSizeGuide() {
    if (els.sizeGuide.open && typeof els.sizeGuide.close === "function" && !els.sizeGuide.classList.contains("is-fallback")) {
      els.sizeGuide.close();
    }
    els.sizeGuide.removeAttribute("open");
    els.sizeGuide.classList.remove("is-fallback");
    setSizeGuideZoom(false);
  }

  const CART_KEY = "amoures-cart";
  const CARD_FEE = 20;
  let cart = [];
  let toastTimer = 0;
  let pendingChatUrl = "";

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      cart = Array.isArray(parsed) ? parsed.filter(function (item) {
        return item && item.id && item.qty > 0 && typeof item.price_php === "number";
      }) : [];
    } catch (error) {
      cart = [];
    }
    renderCartCount();
  }

  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    renderCartCount();
    if (els.cartItems) renderCart();
    if (els.orderForm && els.sendPanel && els.sendPanel.hidden) renderOrderPreview();
  }

  function catalogueProduct(id) {
    if (!state.data || !state.data.products) return null;
    return state.data.products.find(function (entry) { return entry.id === id; }) || null;
  }

  function unitPrice(item) {
    const product = catalogueProduct(item.id);
    if (product && typeof product.price_php === "number") return product.price_php;
    return item.price_php;
  }

  function cartCount() {
    return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function cartSubtotal() {
    return cart.reduce(function (sum, item) { return sum + unitPrice(item) * item.qty; }, 0);
  }

  function cardFee() {
    const message = els.orderForm.elements.card.value.trim();
    return message ? CARD_FEE : 0;
  }

  function orderTotal() {
    return cartSubtotal() + cardFee();
  }

  function renderCartCount() {
    if (!els.cartCount || !els.cartToggle) return;
    const count = cartCount();
    els.cartCount.textContent = String(count);
    const label = count ? "View cart, " + count + (count === 1 ? " item" : " items") : "View cart";
    els.cartToggle.setAttribute("aria-label", label);
  }

  function itemDescription(item) {
    const stored = item && typeof item.description === "string" ? oneLine(item.description) : "";
    if (stored) return stored;
    const product = catalogueProduct(item && item.id);
    return product ? oneLine(product.description) : "";
  }

  function hydrateCartDescriptions() {
    if (!state.data || !state.data.products) return;
    let changed = false;
    cart.forEach(function (item) {
      if (item && typeof item.description === "string" && oneLine(item.description)) return;
      const product = catalogueProduct(item && item.id);
      const description = product ? oneLine(product.description) : "";
      if (!description) return;
      item.description = description;
      changed = true;
    });
    if (changed) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function itemLine(item) {
    const name = item.qty + "x " + (item.name || "Bouquet");
    const description = itemDescription(item);
    const titled = description ? name + " " + description : name;
    if (item.wrapper) return titled + " (Wrapper: " + item.wrapper + ")";
    return titled;
  }

  function designLines() {
    return cart.map(itemLine);
  }

  function oneLine(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function formatPickup(dateValue, timeValue) {
    const dateParts = String(dateValue || "").split("-");
    const timeParts = String(timeValue || "").split(":");
    if (dateParts.length < 3 || timeParts.length < 2) return oneLine(dateValue + " " + timeValue);
    const date = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2]), Number(timeParts[0]), Number(timeParts[1]));
    if (Number.isNaN(date.getTime())) return oneLine(dateValue + " " + timeValue);
    return date.toLocaleString("en-PH", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function orderChannel() {
    const ua = navigator.userAgent || "";
    if (ua.indexOf("Instagram") !== -1) return "instagram";
    if (ua.indexOf("FBAN") !== -1 || ua.indexOf("FBAV") !== -1 || ua.indexOf("FB_IAB") !== -1 || ua.indexOf("Messenger") !== -1) {
      return "messenger";
    }
    return "";
  }

  function messengerLink(text) {
    return "https://m.me/" + encodeURIComponent(MESSENGER_PAGE) + "?text=" + encodeURIComponent(text);
  }

  function instagramLink() {
    return "https://ig.me/m/" + encodeURIComponent(INSTAGRAM_USERNAME);
  }

  function buildOrderText() {
    const fields = els.orderForm.elements;
    const total = orderTotal();
    const meetup = fields.meetup.value === "rider"
      ? "Third-party rider delivery: " + oneLine(fields.address.value)
      : "Meet up at Cakeboom";
    const items = designLines();
    const bouquet = ["Bouquet design: " + (items[0] || "")];
    if (items.length > 1) bouquet.push(items.slice(1).join("\n"));
    return [
      "Name: " + oneLine(fields.customer.value),
      "Contact Number: " + oneLine(fields.contact.value),
      "Date and time of pick-up: " + formatPickup(fields.date.value, fields.time.value),
      "Meet up at Cakeboom or Third-party rider delivery?: " + meetup,
      "Mode of payment: " + oneLine(fields.payment.value),
      "",
      bouquet.join("\n"),
      "Total: " + formatPrice(total),
      "Card message (add ₱20): " + oneLine(fields.card.value),
      "Notes/Specifications: " + oneLine(fields.notes.value)
    ].join("\n");
  }

  function renderCart() {
    els.cartEmpty.hidden = cart.length > 0;
    els.cartCheckout.disabled = cart.length === 0;
    els.cartSubtotal.textContent = formatPrice(cartSubtotal());
    els.cartItems.replaceChildren.apply(els.cartItems, cart.map(function (item) {
      const price = unitPrice(item) * item.qty;
      const meta = [sizeLabel(item.size || "")];
      if (item.wrapper) meta.push(item.wrapper);
      const description = itemDescription(item);
      const main = [el("h3", {}, [item.name || "Bouquet"])];
      if (description) main.push(el("p", { class: "cart-item__desc" }, [description]));
      main.push(el("p", {}, [meta.join(" · ")]));
      main.push(el("p", { class: "price" }, [formatPrice(price)]));
      return el("article", { class: "cart-item" }, [
        el("div", { class: "cart-item__main" }, main),
        el("div", { class: "qty" }, [
          el("button", { type: "button", "aria-label": "Decrease quantity", onClick: function () { changeQty(item, -1); } }, ["−"]),
          el("span", {}, [String(item.qty)]),
          el("button", { type: "button", "aria-label": "Increase quantity", onClick: function () { changeQty(item, 1); } }, ["+"]),
          el("button", { type: "button", class: "qty__remove", onClick: function () { removeItem(item); } }, ["Remove"])
        ])
      ]);
    }));
  }

  function renderOrderPreview() {
    const total = orderTotal();
    const lines = designLines();
    els.bouquetDesign.textContent = lines.join("\n");
    els.orderWorth.textContent = formatPrice(total);
  }

  function addToCart(product, wrapper) {
    const key = product.id + "\n" + (wrapper || "");
    const found = cart.find(function (item) { return item.key === key; });
    const description = oneLine(product.description);
    if (found) {
      found.qty += 1;
      if (!(typeof found.description === "string" && oneLine(found.description)) && description) {
        found.description = description;
      }
    } else {
      cart.push({
        key: key,
        id: product.id,
        name: product.name || "Bouquet",
        description: description,
        size: product.size || "",
        wrapper: wrapper || "",
        price_php: product.price_php,
        qty: 1
      });
    }
    saveCart();
  }

  function changeQty(item, delta) {
    item.qty += delta;
    if (item.qty < 1) {
      cart = cart.filter(function (entry) { return entry !== item; });
    }
    saveCart();
  }

  function removeItem(item) {
    cart = cart.filter(function (entry) { return entry !== item; });
    saveCart();
  }

  function showDialog(dialog) {
    if (typeof dialog.showModal === "function") {
      try {
        if (!dialog.open) dialog.showModal();
        return;
      } catch (error) {
        /* Older in-app browsers can reject showModal. */
      }
    }
    dialog.setAttribute("open", "");
    dialog.classList.add("is-fallback");
  }

  function hideDialog(dialog) {
    if (dialog.open && typeof dialog.close === "function" && !dialog.classList.contains("is-fallback")) {
      dialog.close();
    }
    dialog.removeAttribute("open");
    dialog.classList.remove("is-fallback");
  }

  function openCart() {
    renderCart();
    showDialog(els.cart);
  }

  function syncDeliveryFields() {
    const rider = els.orderForm.elements.meetup.value === "rider";
    els.deliveryFields.hidden = !rider;
    els.orderForm.elements.address.required = rider;
  }

  function showOrderForm() {
    els.orderForm.hidden = false;
    els.sendPanel.hidden = true;
    els.copyFallback.hidden = true;
    renderOrderPreview();
    syncDeliveryFields();
  }

  function openCheckout() {
    if (!cart.length) return;
    hideDialog(els.cart);
    showOrderForm();
    showDialog(els.checkout);
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { els.toast.hidden = true; }, 4200);
  }

  function legacyCopy(text) {
    els.fallbackText.value = text;
    els.fallbackText.focus();
    els.fallbackText.select();
    try {
      return document.execCommand("copy");
    } catch (error) {
      return false;
    }
  }

  function openChat(url) {
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = url;
  }

  function copyNow(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "0";
    area.style.top = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    return ok;
  }

  function finishSend(url) {
    showToast("Order copied! Don't forget to PASTE imong order sa chat box 😊");
    openChat(url);
  }

  function renderSendActions() {
    const channel = orderChannel();
    const actions = [];
    if (channel !== "messenger") actions.push({ kind: "instagram", label: "Send to Instagram" });
    if (channel !== "instagram") actions.push({ kind: "messenger", label: "Send to Messenger" });
    els.sendActions.replaceChildren.apply(els.sendActions, actions.map(function (action) {
      return el("button", {
        type: "button",
        class: "add-cart",
        onClick: function () { beginSend(action.kind); }
      }, [action.label]);
    }));
  }

  function beginSend(kind) {
    const text = els.orderPlain.textContent;
    if (kind === "messenger") {
      window.open("https://m.me/" + MESSENGER_PAGE + "?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
      pendingChatUrl = "";
      const copied = copyNow(text) || legacyCopy(text);
      if (copied) {
        els.copyFallback.hidden = true;
        showToast("Order copied! Don't forget to PASTE imong order sa chat box 😊");
      } else {
        els.copyFallback.hidden = false;
        els.fallbackText.value = text;
        showToast("Paste this in Messenger if it doesn't appear.");
      }
      return;
    }
    pendingChatUrl = instagramLink();
    const copied = copyNow(text) || legacyCopy(text);
    if (!copied) {
      els.copyFallback.hidden = false;
      els.fallbackText.value = text;
      return;
    }
    els.copyFallback.hidden = true;
    finishSend(pendingChatUrl);
  }

  function fail() {
    if (!els.categories) return;
    els.categories.hidden = false;
    els.catalogueView.hidden = true;
    els.filters.hidden = true;
    els.categories.replaceChildren(el("p", {}, ["The catalogue could not be loaded. Please refresh the page."]));
  }

  if (els.min) {
  els.min.addEventListener("input", onMinInput);
  els.max.addEventListener("input", onMaxInput);
  els.sort.addEventListener("change", function () {
    state.sort = els.sort.value;
    renderKey = "";
    render();
  });
  els.clear.addEventListener("click", resetFilters);
  els.back.addEventListener("click", showCategoryPicker);
  window.addEventListener("resize", paintRange);
  window.addEventListener("popstate", syncFromLocation);
  window.addEventListener("hashchange", syncFromLocation);

  els.sheet.querySelector(".sheet__close").addEventListener("click", requestClose);
  els.sheet.addEventListener("click", function (event) {
    if (event.target === els.sheet) requestClose();
  });
  els.backdrop.addEventListener("click", requestClose);
  els.sheet.addEventListener("cancel", function (event) {
    event.preventDefault();
    requestClose();
  });

  els.sizeGuide.querySelector("[data-close-size-guide]").addEventListener("click", closeSizeGuide);
  els.sizeGuide.addEventListener("click", function (event) {
    if (event.target === els.sizeGuide) closeSizeGuide();
  });
  els.sizeGuide.addEventListener("cancel", function (event) {
    event.preventDefault();
    closeSizeGuide();
  });
  els.sizeGuideZoom.addEventListener("click", function () {
    setSizeGuideZoom(els.sizeGuideZoom.getAttribute("aria-pressed") !== "true");
  });
  }

  loadCart();
  if (els.orderForm) {
    function showCheckoutStep() {
      if (location.hash === "#send" && els.orderPlain.textContent) {
        els.orderForm.hidden = true;
        els.sendPanel.hidden = false;
        return;
      }
      showOrderForm();
    }
    els.cartCheckout.addEventListener("click", function () {
      if (!cart.length) return;
      if (location.hash !== "#order") history.pushState({ step: "order" }, "", "#order");
      document.getElementById("order").scrollIntoView({ block: "start" });
    });
    document.getElementById("send-back").addEventListener("click", function () {
      if (location.hash === "#send") history.back();
      else showOrderForm();
    });
    els.orderForm.addEventListener("change", function () {
      syncDeliveryFields();
      renderOrderPreview();
    });
    els.orderForm.addEventListener("input", renderOrderPreview);
    els.orderForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!cart.length) return;
      if (els.orderForm.elements.meetup.value === "rider" && !oneLine(els.orderForm.elements.address.value)) {
        els.deliveryFields.hidden = false;
        els.orderForm.elements.address.required = true;
        els.orderForm.elements.address.focus();
        return;
      }
      els.orderPlain.textContent = buildOrderText();
      els.orderForm.hidden = true;
      els.sendPanel.hidden = false;
      els.copyFallback.hidden = true;
      renderSendActions();
      if (location.hash !== "#send") history.pushState({ step: "send" }, "", "#send");
      els.sendPanel.scrollIntoView({ block: "start" });
    });
    document.getElementById("copy-order").addEventListener("click", function () {
      const text = els.fallbackText.value;
      if (!copyNow(text) && !legacyCopy(text)) return;
      els.copyFallback.hidden = true;
      if (pendingChatUrl) finishSend(pendingChatUrl);
      else showToast("Order copied! Don't forget to PASTE imong order sa chat box 😊");
    });
    window.addEventListener("hashchange", showCheckoutStep);
  }

  fetch("catalogue.json")
    .then(function (response) {
      if (!response.ok) throw new Error("Catalogue request failed");
      return response.json();
    })
    .then(init)
    .catch(fail);
})();
