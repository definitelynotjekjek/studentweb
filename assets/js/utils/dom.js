export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class") node.className = v;
    else if (k === "dataset") {
      for (const [dk, dv] of Object.entries(v || {})) node.dataset[dk] = String(dv);
    } else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === false || v === null || v === undefined) {
      // skip
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const c of children) {
    if (c === null || c === undefined) continue;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

export function setHidden(node, hidden) {
  if (!node) return;
  node.hidden = Boolean(hidden);
}

export function setMessage(node, { text, tone } = {}) {
  if (!node) return;
  if (!text) {
    node.hidden = true;
    node.textContent = "";
    node.classList.remove("ok", "err");
    return;
  }
  node.hidden = false;
  node.textContent = text;
  node.classList.remove("ok", "err");
  if (tone === "ok") node.classList.add("ok");
  if (tone === "err") node.classList.add("err");
}

export function setFieldError(fieldEl, message) {
  if (!fieldEl) return;
  if (message) {
    fieldEl.setAttribute("aria-invalid", "true");
    fieldEl.title = message;
  } else {
    fieldEl.removeAttribute("aria-invalid");
    fieldEl.title = "";
  }
}

