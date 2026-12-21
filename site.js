"use strict";
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const menu = $(".menu");
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "关闭导航" : "展开导航");
  }
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("click", event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });

  const slider = $("#reveal");
  function split() {
    const at = slider.valueAsNumber;
    $(".comparison").style.setProperty("--split", at + "%");
    $(".original-label").style.opacity = at < 25 ? "0" : "1";
    $(".color-label").style.opacity = at > 75 ? "0" : "1";
    slider.setAttribute("aria-valuetext", "原片占 " + at + "%，修复版占 " + (100-at) + "%");
  }
  slider.addEventListener("input", split);
  split();

  const video = $("video");
  all("[data-watch]").forEach(link => link.addEventListener("click", event => {
    if (!$("#video").showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    $("#video").showModal();
    if (video.ended) video.currentTime = 0;
    video.play().catch(() => { /* Keep native controls and direct download available. */ });
  }));
  $("#video").addEventListener("close", () => video.pause());
  all("[data-about]").forEach(button => button.addEventListener("click", () => {
    if (menu.getAttribute("aria-expanded") === "true") menu.focus();
    $("#about").showModal();
  }));
  all("dialog").forEach(modal => {
    modal.querySelector("[data-close]").addEventListener("click", () => modal.close());
    modal.addEventListener("click", event => {
      if (event.target !== modal) return;
      const box = modal.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) modal.close();
    });
  });

  const count = $("#count");
  const money = cents => "¥" + (cents / 100).toFixed(2);
  let qty = 3;
  function update(value) {
    qty = Math.min(99, Math.max(1, Math.floor(value || 1)));
    count.value = String(qty);
    $("#minus").disabled = qty === 1;
    $("#plus").disabled = qty === 99;
    $("#subtotal").textContent = "¥1.20 × " + qty + " = " + money(120 * qty);
    $("#total").textContent = money(120 * qty + 600);
  }
  count.addEventListener("input", () => {
    if (count.value !== "") update(count.valueAsNumber);
  });
  count.addEventListener("blur", () => update(count.valueAsNumber || qty));
  count.addEventListener("keydown", e => { if (e.key === "Enter") count.blur(); });
  $("#minus").addEventListener("click", () => update(qty - 1));
  $("#plus").addEventListener("click", () => update(qty + 1));
  update(count.valueAsNumber);

  const paper = $("#paper");
  const photo = $("#print-photo");
  const pick = $("#pick");
  const reset = $("#reset");
  const status = $("#file-message");
  const sample = photo.getAttribute("src");
  let currentURL = "", revision = 0, ratio = 1.5;
  function layout() {
    const framed = $('input[name="fit"]:checked').value === "contain";
    const portrait = ratio < 1;
    paper.classList.toggle("portrait", portrait);
    paper.classList.toggle("framed", framed);
    $("#dimensions").textContent = portrait ? "10.16 × 15.24 厘米" : "15.24 × 10.16 厘米";
    const crop = ratio / (portrait ? 2 / 3 : 1.5);
    let tip = "画面铺满相纸，成品边缘可能有轻微裁切。";
    if (Math.abs(crop - 1) > 0.01)
      tip = "满版会裁去照片" + (crop > 1 ? "左右" : "上下") + "的一部分，留白可以保留完整画面。";
    $("#fit-tip").textContent = framed ? "保留整张照片，在画面四周留出白边。" : tip;
  }
  all('[name="fit"]').forEach(option => option.addEventListener("change", layout));
  layout();
  function showPhoto(url, width, height) {
    const previous = currentURL;
    currentURL = url;
    photo.src = url || sample;
    photo.alt = url ? "本机所选照片的冲印预览" : "西湖合影冲印预览";
    ratio = width / height;
    reset.hidden = !url;
    status.hidden = true;
    if (previous) URL.revokeObjectURL(previous);
    layout();
  }
  function report(text) {
    status.hidden = false;
    status.textContent = text;
  }
  reset.addEventListener("click", () => {
    revision++;
    showPhoto("", 1080, 720);
    pick.focus();
  });
  // No form, network request or storage. Decode the selected file only in this tab.
  pick.addEventListener("change", () => {
    const file = pick.files[0];
    pick.value = "";
    if (!file) return;
    const id = ++revision;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      report("请选择 JPG、PNG 或 WebP 图片。");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      report("请选择不超过 25 MB 的照片。");
      return;
    }
    const url = URL.createObjectURL(file);
    const candidate = new Image();
    candidate.onload = () => {
      if (id !== revision) { URL.revokeObjectURL(url); return; }
      showPhoto(url, candidate.naturalWidth, candidate.naturalHeight);
    };
    candidate.onerror = () => {
      URL.revokeObjectURL(url);
      if (id === revision) report("图片无法读取，请尝试其他 JPG、PNG 或 WebP 文件。");
    };
    candidate.src = url;
  });
})();
