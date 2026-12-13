/* Tooltips propios (en lugar del "title" del navegador): cualquier elemento con data-tip.
   Lo usan la biblioteca y las escalas; la página de canción tiene el suyo en player.js. */
const tip = document.createElement("div");
tip.className = "tip"; tip.setAttribute("role", "tooltip");
document.body.append(tip);
let timer = 0;
export const hideTip = () => { clearTimeout(timer); tip.classList.remove("show"); };
document.addEventListener("pointerover", e => {
  const n = e.target.closest("[data-tip]");
  if (!n || e.pointerType === "touch" || (e.relatedTarget && n.contains(e.relatedTarget))) return;
  hideTip();
  timer = setTimeout(() => {
    if (n.closest(".dd") && n.getAttribute("aria-expanded") === "true") return;
    tip.textContent = n.dataset.tip; tip.classList.add("show");
    const r = n.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
    tip.style.top = (r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8) + "px";
  }, 380);
});
document.addEventListener("pointerout", e => { const n = e.target.closest("[data-tip]"); if (n && !(e.relatedTarget && n.contains(e.relatedTarget))) hideTip(); });
document.addEventListener("pointerdown", hideTip);
addEventListener("scroll", hideTip, true);
