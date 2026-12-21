/*
 * رفتار سایت: برای تغییر نوشته‌ها، content.js را ویرایش کنید.
 * این فایل وابستگی خارجی ندارد و با بازکردن index.html هم اجرا می‌شود.
 */
(() => {
  "use strict";

  function start() {
    const content = window.PORTFOLIO;
    if (!content) return;
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const value = (path, fallback = "") => path.split(".").reduce((o, key) => o?.[key], content) ?? fallback;
    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smallScreen = window.matchMedia("(max-width: 700px)");
    const make = (tag, className = "", text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };
    const icon = (name, className = "icon") => {
      const image = make("img", className);
      image.src = `assets/icons/${name}.svg`;
      image.alt = "";
      image.width = 20;
      image.height = 20;
      image.setAttribute("aria-hidden", "true");
      return image;
    };

    // همهٔ متن‌های ثابت و ویژگی‌های قابل‌ویرایش از فایل محتوا خوانده می‌شوند.
    $$('[data-copy]').forEach(element => {
      const copy = value(element.dataset.copy);
      if (typeof copy === "string" || typeof copy === "number") element.textContent = copy;
    });
    $$('[data-placeholder]').forEach(element => element.placeholder = value(element.dataset.placeholder));
    $$('[data-src]').forEach(element => element.src = value(element.dataset.src));
    document.title = value("site.title", document.title);
    const metaDescription = $('meta[name="description"]');
    if (metaDescription) metaDescription.content = value("site.description");
    const hero = $("#hero-image");
    if (hero) {
      hero.src = value("hero.image", hero.getAttribute("src"));
      hero.alt = value("hero.alt");
    }

    // منوی موبایل، جابه‌جایی بین بخش‌ها و مشخص‌کردن بخش جاری.
    const header = $("#site-header");
    const navigation = $("#main-nav");
    const menuButton = $(".nav-toggle");
    function setMenu(open, restoreFocus = false) {
      if (!navigation || !menuButton) return;
      navigation.classList.toggle("is-open", open);
      navigation.inert = smallScreen.matches && !open;
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", value(open ? "nav.closeMenu" : "nav.openMenu"));
      const menuIcon = $("img", menuButton);
      if (menuIcon) menuIcon.src = `assets/icons/${open ? "x" : "list"}.svg`;
      if (restoreFocus) menuButton.focus();
    }
    menuButton?.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
    const navLinks = navigation ? $$('a[href^="#"]', navigation) : [];
    navLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("pointerdown", event => {
      if (header && !header.contains(event.target)) setMenu(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") setMenu(false, true);
    });
    const sections = navLinks.map(link => ({ link, section: document.getElementById(link.hash.slice(1)) })).filter(item => item.section);
    let ticking = false;
    function updateNavigation() {
      let active = sections[0];
      const boundary = (header?.getBoundingClientRect().height || 80) + window.innerHeight * 0.22;
      sections.forEach(item => { if (item.section.getBoundingClientRect().top <= boundary) active = item; });
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) active = sections.at(-1);
      sections.forEach(item => {
        if (item === active) item.link.setAttribute("aria-current", "location");
        else item.link.removeAttribute("aria-current");
      });
      ticking = false;
    }
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateNavigation); }
    }, { passive: true });
    setMenu(false);
    updateNavigation();

    // باز و بسته‌کردن ادامهٔ معرفی بدون رفتن به صفحهٔ دیگر.
    const moreButton = $("#about-toggle");
    const moreText = $("#about-more");
    moreButton?.addEventListener("click", () => {
      if (!moreText) return;
      const open = moreText.hidden;
      moreText.hidden = !open;
      moreButton.setAttribute("aria-expanded", String(open));
      const label = $("[data-copy]", moreButton) || $(".button-label", moreButton) || moreButton;
      label.textContent = value(open ? "about.closeLabel" : "about.openLabel");
      const arrow = $("img", moreButton);
      if (arrow) arrow.src = `assets/icons/${open ? "caret-up" : "arrow-left"}.svg`;
    });

    // بزرگ‌نمایی تصویرسازی: بستن با Escape و برگشت فوکوس به تصویر انتخاب‌شده.
    const dialog = $("#image-dialog");
    const largeImage = $("#lightbox-image");
    const imageScroller = $("#image-scroller");
    let zoom = 1;
    let imageTrigger = null;
    function setZoom(next) {
      zoom = Math.min(3, Math.max(1, next));
      if (largeImage) largeImage.style.width = `${zoom * 100}%`;
      const reset = $("#zoom-reset");
      if (reset) {
        reset.textContent = new Intl.NumberFormat("fa-IR").format(zoom * 100) + "٪";
        reset.setAttribute("aria-label", value("ui.zoomReset"));
      }
      if ($("#zoom-in")) $("#zoom-in").disabled = zoom === 3;
      if ($("#zoom-out")) $("#zoom-out").disabled = zoom === 1;
      if (zoom === 1 && imageScroller) { imageScroller.scrollLeft = 0; imageScroller.scrollTop = 0; }
    }
    function showImage(project, trigger) {
      if (!dialog || !largeImage) return;
      imageTrigger = trigger;
      largeImage.src = project.image;
      largeImage.alt = project.alt || project.title;
      if ($("#lightbox-title")) $("#lightbox-title").textContent = project.title;
      setZoom(1);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      document.documentElement.classList.add("modal-open");
      $("#close-image")?.focus();
    }
    function closeImage() {
      if (!dialog) return;
      if (typeof dialog.close === "function") dialog.close();
      else { dialog.removeAttribute("open"); restoreImageFocus(); }
    }
    function restoreImageFocus() {
      document.documentElement.classList.remove("modal-open");
      if (imageTrigger?.isConnected) imageTrigger.focus({ preventScroll: true });
    }
    dialog?.addEventListener("close", restoreImageFocus);
    dialog?.addEventListener("click", event => { if (event.target === dialog) closeImage(); });
    $("#close-image")?.addEventListener("click", closeImage);
    $("#zoom-in")?.addEventListener("click", () => setZoom(zoom + 0.5));
    $("#zoom-out")?.addEventListener("click", () => setZoom(zoom - 0.5));
    $("#zoom-reset")?.addEventListener("click", () => setZoom(1));
    [["#zoom-in", "ui.zoom"], ["#zoom-out", "ui.zoomOut"], ["#close-image", "ui.closeImage"]].forEach(([selector, key]) => $(selector)?.setAttribute("aria-label", value(key)));

    // گالری: یک پنل مشترک، همیشه درست زیر ردیف انتخاب‌شده.
    const gallery = $("#work-groups");
    const records = [];
    const projects = new Map();
    let selectedId = null;
    let detail = null;
    function closeProject(restoreFocus = false) {
      const previous = selectedId;
      if (detail) {
        $$('video', detail).forEach(video => video.pause());
        detail.remove();
      }
      detail = null;
      selectedId = null;
      projects.forEach(item => {
        item.button.setAttribute("aria-expanded", "false");
        item.button.removeAttribute("aria-controls");
        $(".project-chevron", item.button).src = "assets/icons/caret-down.svg";
      });
      if (restoreFocus && previous) projects.get(previous)?.button.focus({ preventScroll: true });
    }
    function makeDetail(project) {
      const panel = make("div", "project-detail");
      panel.id = `details-${project.id}`;
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-labelledby", `detail-heading-${project.id}`);
      const info = make("div", "project-info");
      const heading = make("div", "detail-heading");
      const title = make("h4", "", project.title);
      title.id = `detail-heading-${project.id}`;
      const close = make("button", "detail-close icon-button");
      close.type = "button";
      close.setAttribute("aria-label", `${value("ui.close")} ${project.title}`);
      close.append(icon("caret-up"));
      close.addEventListener("click", () => closeProject(true));
      heading.append(title, close);
      const metadata = make("dl", "project-meta");
      [["ui.projectYear", project.year], ["ui.projectTools", project.tools]].forEach(([key, text]) => {
        const pair = make("div");
        const label = make("dt", "", value(key));
        const data = make("dd");
        const isolated = make("bdi", "", text || "—");
        if (key === "ui.projectTools") isolated.dir = "ltr";
        data.append(isolated);
        pair.append(label, data);
        metadata.append(pair);
      });
      const description = make("p", "project-description", project.description);
      const role = make("p", "project-role", `${value("ui.projectRole")}: ${project.role}`);
      info.append(heading, metadata, description, role);
      const media = make("div", "project-media");
      if (project.video) {
        panel.classList.add("has-video");
        const video = make("video");
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.muted = true;
        video.poster = project.image;
        video.src = project.video;
        video.setAttribute("aria-label", project.title);
        const fallback = make("a", "media-fallback", value("ui.videoFallback", "دانلود پیش‌نمایش ویدیو"));
        fallback.href = project.video;
        fallback.download = "";
        fallback.hidden = true;
        video.addEventListener("error", () => { fallback.hidden = false; });
        media.append(video, fallback);
      } else {
        const open = make("button", "zoom-open");
        open.type = "button";
        open.setAttribute("aria-label", `${value("ui.zoom")} ${project.title}`);
        const image = make("img", "project-preview");
        image.src = project.image;
        image.alt = project.alt || project.title;
        const badge = make("span", "zoom-badge");
        badge.append(icon("magnifying-glass-plus"));
        open.append(image, badge);
        open.addEventListener("click", () => showImage(project, open));
        media.append(open);
      }
      panel.append(info, media);
      return panel;
    }
    function openProject(id) {
      if (id === selectedId) { closeProject(true); return; }
      closeProject();
      const item = projects.get(id);
      if (!item) return;
      selectedId = id;
      item.button.setAttribute("aria-expanded", "true");
      item.button.setAttribute("aria-controls", `details-${id}`);
      $(".project-chevron", item.button).src = "assets/icons/caret-up.svg";
      detail = makeDetail(item.project);
      item.button.closest(".project-row").append(detail);
      requestAnimationFrame(() => {
        if (selectedId !== id) return;
        const top = item.button.getBoundingClientRect().top;
        const bottom = item.button.getBoundingClientRect().bottom;
        const headerHeight = header?.getBoundingClientRect().height || 80;
        if (top < headerHeight + 10 || bottom > window.innerHeight - 80) {
          item.button.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
        }
      });
    }
    if (gallery) {
      (content.groups || []).forEach(group => {
        const section = make("section", "work-group");
        section.dataset.group = group.id;
        section.setAttribute("aria-labelledby", `group-${group.id}`);
        const introduction = make("div", "group-intro");
        const title = make("h3", "", group.title);
        title.id = `group-${group.id}`;
        const eyebrow = make("span", "group-eyebrow", group.eyebrow);
        eyebrow.dir = "ltr";
        introduction.append(title, make("p", "", group.intro), eyebrow);
        const grid = make("div", "project-grid");
        const cards = (group.projects || []).map(project => {
          const button = make("button", "project-card");
          button.id = `project-${project.id}`;
          button.type = "button";
          button.setAttribute("aria-expanded", "false");
          const artwork = make("span", "project-art");
          const image = make("img");
          image.src = project.image;
          image.alt = project.alt || project.title;
          image.loading = "lazy";
          image.decoding = "async";
          artwork.append(image);
          if (project.video) {
            const badge = make("span", "play-badge");
            badge.setAttribute("aria-hidden", "true");
            badge.append(icon("play"));
            artwork.append(badge);
          }
          const caption = make("span", "project-caption");
          caption.append(make("span", "project-name", project.title), icon("caret-down", "icon project-chevron"));
          button.append(artwork, caption);
          button.addEventListener("click", () => openProject(project.id));
          projects.set(project.id, { project, button });
          return button;
        });
        section.append(introduction, grid);
        gallery.append(section);
        records.push({ grid, cards });
      });
    }
    function layoutGallery() {
      const focused = document.activeElement;
      const video = detail?.querySelector("video");
      const currentTime = video?.currentTime || 0;
      const playing = video && !video.paused;
      const size = smallScreen.matches ? 2 : 4;
      records.forEach(record => {
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < record.cards.length; i += size) {
          const row = make("div", "project-row");
          const thumbnails = make("div", "thumbnails");
          const cards = record.cards.slice(i, i + size);
          thumbnails.append(...cards);
          row.append(thumbnails);
          if (detail && cards.some(card => card.id === `project-${selectedId}`)) row.append(detail);
          fragment.append(row);
        }
        record.grid.replaceChildren(fragment);
      });
      if (focused && focused !== document.body && focused.isConnected) focused.focus({ preventScroll: true });
      if (video) {
        try { video.currentTime = currentTime; } catch (_) { /* رسانه هنوز بارگیری نشده است. */ }
        if (playing) video.play().catch(() => {});
      }
    }
    layoutGallery();
    smallScreen.addEventListener("change", () => { setMenu(false); layoutGallery(); });

    // فرم تنها پیش‌نویس می‌سازد؛ هیچ پیامی پنهانی به سرور ارسال نمی‌شود.
    const form = $("#contact-form");
    const preview = $("#form-preview");
    const previewText = $("#preview-text");
    const status = $("#copy-status");
    let draft = "";
    const email = String(value("site.email")).trim();
    const realEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/@(?:example\.(?:com|org|net)|test\.com)$/i.test(email);
    const contactNote = $('[data-copy="contact.note"]');
    if (contactNote) contactNote.textContent = value(realEmail ? "contact.note" : "contact.sampleNote", value("contact.note"));
    const emailLink = $("#contact-email");
    if (emailLink) {
      const label = $("[data-copy]", emailLink);
      if (label) label.textContent = email;
      else emailLink.textContent = email;
      if (realEmail) emailLink.href = `mailto:${email}`;
      else { emailLink.removeAttribute("href"); emailLink.setAttribute("aria-disabled", "true"); }
    }
    const emailButton = $("#open-email");
    if (emailButton) emailButton.hidden = !realEmail;
    const fields = form ? {
      fullname: form.elements.namedItem("fullname"),
      email: form.elements.namedItem("email"),
      message: form.elements.namedItem("message")
    } : {};
    const errorFor = name => $(`[data-error="${name}"]`);
    function setError(name, message) {
      const input = fields[name];
      if (!input) return;
      input.setAttribute("aria-invalid", String(Boolean(message)));
      const error = errorFor(name);
      if (error) {
        error.textContent = message;
        error.hidden = !message;
        if (!error.id) error.id = `${name}-error`;
        if (message) input.setAttribute("aria-describedby", error.id);
        else input.removeAttribute("aria-describedby");
      }
    }
    if (form) {
      form.noValidate = true;
      [["fullname", "contact.namePlaceholder"], ["email", "contact.emailPlaceholder"], ["message", "contact.messagePlaceholder"]].forEach(([name, path]) => {
        if (!fields[name]) return;
        fields[name].placeholder = value(path);
        fields[name].addEventListener("input", () => setError(name, ""));
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!fields.fullname || !fields.email || !fields.message || !preview || !previewText) return;
        const name = fields.fullname.value.trim();
        const reply = fields.email.value.trim();
        const message = fields.message.value.trim();
        const errors = {
          fullname: name ? "" : value("ui.invalidName"),
          email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply) && fields.email.validity.valid ? "" : value("ui.invalidEmail"),
          message: message ? "" : value("ui.invalidMessage")
        };
        Object.entries(errors).forEach(([key, error]) => setError(key, error));
        const firstError = Object.keys(errors).find(key => errors[key]);
        if (firstError) { fields[firstError].focus(); return; }
        draft = `${name}\n${reply}\n\n${message}`;
        previewText.textContent = draft;
        if (status) status.textContent = "";
        form.hidden = true;
        preview.hidden = false;
        preview.tabIndex = -1;
        preview.focus();
      });
    }
    $("#edit-message")?.addEventListener("click", () => {
      if (!form || !preview) return;
      preview.hidden = true;
      form.hidden = false;
      fields.fullname?.focus();
    });
    async function copyDraft() {
      try {
        if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(draft); return true; }
      } catch (_) { /* در فایل محلی، روش جایگزین را امتحان می‌کنیم. */ }
      const active = document.activeElement;
      const temporary = make("textarea");
      temporary.value = draft;
      temporary.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none;";
      document.body.append(temporary);
      temporary.select();
      let copied = false;
      try { copied = Boolean(document.execCommand?.("copy")); } catch (_) { /* امکان کپی دستی باقی می‌ماند. */ }
      temporary.remove();
      active?.focus({ preventScroll: true });
      return copied;
    }
    $("#copy-message")?.addEventListener("click", async () => {
      if (!draft) return;
      const copied = await copyDraft();
      if (status) status.textContent = value(copied ? "ui.copied" : "ui.copyFailed");
    });
    emailButton?.addEventListener("click", event => {
      event.preventDefault();
      if (!realEmail || !draft) return;
      const subject = value("contact.emailSubject", "درخواست همکاری");
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
