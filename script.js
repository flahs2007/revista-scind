/* Versión de la página: es el "?v=" de script.js en index.html. Se añade a imágenes y PDF
   para que el navegador no mezcle archivos guardados de una versión anterior */
const SITE_VERSION = document.currentScript ? new URL(document.currentScript.src).search : "";

/* Publicaciones que antes se leían en el visor y ahora tienen su propia página: los enlaces ya compartidos llevan a ella */
const MOVED_TO_ARTICLE = {
  "#leer-arcu-sur": "articulos/arcu-sur.html",
  "#leer-aslein-bolivia-2026": "articulos/aslein-bolivia-2026.html"
};
function openMovedArticle() {
  const article = MOVED_TO_ARTICLE[location.hash.toLowerCase()];
  if (article && document.getElementById("comicViewer")) location.replace(article);
}
openMovedArticle();
window.addEventListener("hashchange", openMovedArticle);

document.addEventListener("DOMContentLoaded", function () {

  const navbar = document.getElementById("navbar");
  const hamburger = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobileMenu");

  /* ---- Modo claro / oscuro ---- */
  const themeToggle = document.getElementById("themeToggle");
  function updateThemeButton() {
    const label = document.documentElement.dataset.theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
  }
  if (themeToggle) {
    updateThemeButton();
    themeToggle.addEventListener("click", () => {
      const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem("tema", theme); } catch { /* sin almacenamiento: dura hasta cerrar la página */ }
      updateThemeButton();
    });
  }

  /* ---- Navbar scroll ---- */
  let pendingNavUpdate = false;
  function updateNavbarScrolled() {
    pendingNavUpdate = false;
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", () => {
    if (pendingNavUpdate) return;
    pendingNavUpdate = true;
    requestAnimationFrame(updateNavbarScrolled);
  }, { passive: true });
  updateNavbarScrolled();

  /* ---- Smooth scroll ---- */
  let activeScrollAnimation = null;

  function getAnchorTarget(hash) {
    if (!hash || hash === "#") return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return document.getElementById(hash.slice(1)); }
  }

  function scrollToSection(target) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headerOffset = navbar ? navbar.offsetHeight + 10 : 0;
    const startY = window.scrollY;
    const targetY = Math.max(0, target.getBoundingClientRect().top + startY - headerOffset);
    const distance = targetY - startY;
    if (activeScrollAnimation) cancelAnimationFrame(activeScrollAnimation);
    if (reduceMotion || Math.abs(distance) < 12) {
      window.scrollTo(0, targetY);
      updateNavbarScrolled();
      return;
    }
    const duration = Math.min(340, Math.max(180, Math.abs(distance) * 0.18));
    const startedAt = performance.now();
    function step(now) {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      window.scrollTo(0, startY + distance * eased);
      if (elapsed < 1) {
        activeScrollAnimation = requestAnimationFrame(step);
      } else {
        activeScrollAnimation = null;
        updateNavbarScrolled();
      }
    }
    activeScrollAnimation = requestAnimationFrame(step);
  }

  function cancelProgrammaticScroll() {
    if (!activeScrollAnimation) return;
    cancelAnimationFrame(activeScrollAnimation);
    activeScrollAnimation = null;
  }
  window.addEventListener("wheel", cancelProgrammaticScroll, { passive: true });
  window.addEventListener("touchstart", cancelProgrammaticScroll, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = getAnchorTarget(link.hash);
      if (!target) return;
      event.preventDefault();
      mobileMenu?.classList.remove("open");
      hamburger?.setAttribute("aria-expanded", "false");
      history.pushState(null, "", link.hash);
      scrollToSection(target);
    });
  });

  /* ---- Hamburger menu ---- */
  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", String(isOpen));
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---- Article filters ---- */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const articleCards = document.querySelectorAll(".article-card");
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      const filter = button.dataset.filter;
      articleCards.forEach((card) => {
        const shouldShow = filter === "all" || card.dataset.cat === filter;
        card.style.display = shouldShow ? "" : "none";
      });
    });
  });

  /* ---- Reveal on scroll ---- */
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
  );

  function observeNewReveals() {
    document.querySelectorAll(".reveal").forEach((item) => {
      if (item.dataset.observed === "1") return;
      item.dataset.observed = "1";
      observer.observe(item);
    });
  }
  observeNewReveals();

  /* ---- Compartir: en el celular abre el menú; en la computadora copia el enlace ---- */
  let shareTimer = 0;
  async function sharePage(hash, name, label) {
    const url = location.origin + location.pathname + hash;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: `${name} | Revista Industrial UCB`, url }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      label.textContent = "¡Enlace copiado!";
      window.clearTimeout(shareTimer);
      shareTimer = window.setTimeout(() => { label.textContent = "Compartir"; }, 2500);
    } catch {
      window.prompt("Copia este enlace:", url);
    }
  }
  const articleShare = document.getElementById("articleShare");
  articleShare?.addEventListener("click", () => sharePage("", articleShare.dataset.title, document.getElementById("articleShareText")));

  /* ---- Pestañas de los artículos ---- */
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    function selectTab(selected) {
      tabs.forEach((tab) => {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
      });
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = tabs[(index + step + tabs.length) % tabs.length];
        selectTab(next);
        next.focus();
      });
    });
    selectTab(tabs[0]);
  });

  /* ---- Visor de entrevistas y publicaciones ---- */
  function initComicReader() {
    const $ = (id) => document.getElementById(id);
    const viewer = $("comicViewer");
    const stage = $("comicPdfStage");
    const mat = $("comicPageMat");
    const image = $("comicPdfImage");
    const loading = $("comicLoading");
    const status = $("comicReaderStatus");
    const title = $("comic-reader-title");
    const thumbs = $("comicThumbs");
    const switcher = $("comicSwitcher");
    const zoomLabel = $("comicZoomLabel");
    const nextInterview = $("comicNextInterview");
    const prevButtons = [$("comicPrevPage"), $("comicSidePrev")];
    const nextButtons = [$("comicNextPage"), $("comicSideNext")];
    const comicButtons = [...document.querySelectorAll(".comic-select-btn")];
    if (!viewer || !stage || !image || !comicButtons.length) return;

    const MAX_ZOOM = 4;
    const CLICK_ZOOM = 2.4;
    const DOCUMENT_WIDTH = 900;
    let comicIndex = 0;
    let page = 1;
    let pageCount = 0;
    let pagesPrefix = "";
    let zoom = 1;
    let requestId = 0;

    const pagePath = (number) => `${pagesPrefix}-${number}.jpg${SITE_VERSION}`;
    const isFullscreen = () => viewer.classList.contains("is-fullscreen");

    /* Tamaño con zoom 1: los cómics entran completos; los documentos verticales
       ocupan el ancho para que el texto se lea y se recorren hacia abajo */
    function layout() {
      if (!image.naturalWidth) return;
      const style = getComputedStyle(stage);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const heightLimit = parseFloat(style.maxHeight); // en pantallas medianas y pequeñas el lector se adapta a la página
      const maxWidth = stage.offsetWidth - padX - 2;
      const maxHeight = heightLimit ? heightLimit - padY : stage.offsetHeight - padY - 2;
      const limit = isFullscreen() ? 2 : 1;
      const isDocument = image.naturalHeight > image.naturalWidth;
      const secondLimit = isDocument ? DOCUMENT_WIDTH / image.naturalWidth : maxHeight / image.naturalHeight;
      const fit = Math.min(limit, maxWidth / image.naturalWidth, secondLimit);
      mat.style.width = `${Math.round(image.naturalWidth * fit * zoom)}px`;
      mat.style.height = `${Math.round(image.naturalHeight * fit * zoom)}px`;
      stage.classList.toggle("is-zoomed", zoom > 1);
      zoomLabel.textContent = zoom === 1 ? "Ajustar" : `${Math.round(zoom * 100)}%`;
      $("comicZoomOut").disabled = zoom <= 1;
      $("comicZoomIn").disabled = zoom >= MAX_ZOOM;
    }

    /* Cambia el zoom sin mover el punto que se está mirando */
    function zoomTo(value, clientX, clientY) {
      const stageBox = stage.getBoundingClientRect();
      const x = clientX ?? stageBox.left + stageBox.width / 2;
      const y = clientY ?? stageBox.top + stageBox.height / 2;
      const before = mat.getBoundingClientRect();
      const ratioX = Math.min(1, Math.max(0, (x - before.left) / before.width));
      const ratioY = Math.min(1, Math.max(0, (y - before.top) / before.height));
      zoom = Math.min(MAX_ZOOM, Math.max(1, value));
      if (zoom < 1.05) zoom = 1;
      layout();
      const after = mat.getBoundingClientRect();
      stage.scrollLeft += after.left + after.width * ratioX - x;
      stage.scrollTop += after.top + after.height * ratioY - y;
    }

    function updateControls() {
      $("comicCurrentPage").textContent = String(page);
      $("comicTotalPages").textContent = String(pageCount);
      $("comicProgress").style.width = `${(page / pageCount) * 100}%`;
      prevButtons.forEach((button) => { button.disabled = page <= 1; });
      nextButtons.forEach((button) => { button.disabled = page >= pageCount; });
      nextInterview.classList.toggle("is-highlighted", page === pageCount);
      [...thumbs.children].forEach((thumb, index) => {
        if (index + 1 !== page) { thumb.removeAttribute("aria-current"); return; }
        thumb.setAttribute("aria-current", "page");
        thumbs.scrollTo({ left: thumb.offsetLeft - thumbs.offsetLeft - (thumbs.clientWidth - thumb.offsetWidth) / 2, behavior: "smooth" });
      });
    }

    function setLoading(message, isError) {
      loading.hidden = !message;
      loading.classList.toggle("is-error", Boolean(isError));
      if (message) loading.lastElementChild.textContent = message;
    }

    /* La página actual sigue visible hasta que la nueva está lista */
    function showPage(number) {
      if (number < 1 || number > pageCount) return;
      page = number;
      updateControls();
      const id = ++requestId;
      const path = pagePath(page);
      const loader = new Image();
      const spinner = window.setTimeout(() => setLoading("Cargando página…"), 200);
      loader.onload = () => {
        window.clearTimeout(spinner);
        if (id !== requestId) return;
        image.onload = () => {
          if (id !== requestId) return;
          image.hidden = false;
          setLoading("");
          layout();
          stage.scrollTo(0, 0);
        };
        image.src = path;
        image.alt = `Página ${page} de ${pageCount}: ${title.textContent}`;
        image.classList.remove("page-enter");
        void image.offsetWidth;
        image.classList.add("page-enter");
        status.textContent = `Página ${page} de ${pageCount}`;
        if (page < pageCount) new Image().src = pagePath(page + 1);
      };
      loader.onerror = () => {
        window.clearTimeout(spinner);
        if (id !== requestId) return;
        image.hidden = true;
        setLoading("No se pudo cargar esta página.", true);
        status.textContent = "Error al cargar";
      };
      loader.src = path;
    }

    function renderThumbs() {
      thumbs.replaceChildren(...Array.from({ length: pageCount }, (_, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "comic-thumb";
        button.setAttribute("aria-label", `Ir a la página ${index + 1}`);
        const picture = document.createElement("img");
        picture.loading = "lazy";
        picture.alt = "";
        picture.src = pagePath(index + 1);
        const number = document.createElement("span");
        number.textContent = String(index + 1);
        button.append(picture, number);
        button.addEventListener("click", () => showPage(index + 1));
        return button;
      }));
    }

    /* Portadas pequeñas para cambiar de publicación; salen de las tarjetas de la biblioteca */
    function renderSwitcher() {
      switcher.replaceChildren(...comicButtons.map((source, index) => {
        const card = source.closest(".comic-library-card");
        const cover = card.querySelector("img, .comic-placeholder-cover").cloneNode(true);
        if (cover.tagName === "IMG") cover.alt = "";
        const name = document.createElement("span");
        name.className = "comic-switch-name";
        name.textContent = card.querySelector("h3").textContent;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "comic-switch";
        button.append(cover, name);
        button.addEventListener("click", () => chooseComic(index, false));
        return button;
      }));
    }

    function openComic(index, shouldScroll) {
      const { comicPdf, comicTitle, comicPages, pageCount: count } = comicButtons[index].dataset;
      comicIndex = index;
      pagesPrefix = comicPages;
      pageCount = Number(count);
      zoom = 1;
      title.textContent = comicTitle;
      $("comicPdfOpen").href = comicPdf + SITE_VERSION;
      $("comicPdfDownload").href = comicPdf + SITE_VERSION;
      comicButtons.forEach((button, position) => {
        button.setAttribute("aria-pressed", String(position === index));
        button.closest(".comic-library-card")?.classList.toggle("is-selected", position === index);
      });
      [...switcher.children].forEach((item, position) => {
        if (position !== index) { item.removeAttribute("aria-current"); return; }
        item.setAttribute("aria-current", "true");
        switcher.scrollTo({ left: item.offsetLeft - (switcher.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
      });
      const following = comicButtons[(index + 1) % comicButtons.length].dataset.comicTitle;
      nextInterview.textContent = `Siguiente: ${following.replace(/^Entrevista a /, "")} →`;
      renderThumbs();
      showPage(1);
      if (shouldScroll && !isFullscreen()) scrollToSection(viewer);
    }

    /* Enlace propio de cada publicación: termina en "#leer-" y su data-comic-link */
    const readerHash = (index) => {
      const { comicLink, comicPages } = comicButtons[index].dataset;
      return `#leer-${comicLink || comicPages.split("/").pop()}`;
    };
    const comicFromAddress = () => comicButtons.findIndex((button, index) => readerHash(index) === location.hash.toLowerCase());

    /* Al elegir una publicación, la dirección del navegador también apunta a ella */
    function chooseComic(index, shouldScroll) {
      openComic(index, shouldScroll);
      try { history.replaceState(null, "", readerHash(index)); } catch { /* el visor funciona igual sin cambiar la dirección */ }
    }

    $("comicShare").addEventListener("click", () => sharePage(readerHash(comicIndex), title.textContent, $("comicShareText")));

    /* Pantalla completa, con alternativa para navegadores que no la permiten (iPhone) */
    function setFullscreen(active) {
      viewer.classList.toggle("is-fullscreen", active);
      document.documentElement.classList.toggle("reader-open", active);
      const button = $("comicFullscreen");
      button.textContent = active ? "✕" : "⛶";
      button.setAttribute("aria-label", active ? "Salir de pantalla completa" : "Ver a pantalla completa");
      zoom = 1;
      layout();
    }
    function toggleFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (isFullscreen()) setFullscreen(false);
      else if (viewer.requestFullscreen) viewer.requestFullscreen().catch(() => setFullscreen(true));
      else setFullscreen(true);
    }
    document.addEventListener("fullscreenchange", () => setFullscreen(document.fullscreenElement === viewer));

    /* Botones */
    comicButtons.forEach((button, index) => button.addEventListener("click", () => chooseComic(index, true)));
    /* Enlaces de otras secciones que abren una publicación en el visor */
    document.addEventListener("click", (event) => {
      const link = event.target.closest("[data-reader]");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const index = comicButtons.findIndex((button) => button.dataset.comicPdf === link.dataset.reader);
      if (index < 0) return;
      event.preventDefault();
      chooseComic(index, true);
    });
    prevButtons.forEach((button) => button.addEventListener("click", () => showPage(page - 1)));
    nextButtons.forEach((button) => button.addEventListener("click", () => showPage(page + 1)));
    $("comicZoomIn").addEventListener("click", () => zoomTo(zoom * 1.35));
    $("comicZoomOut").addEventListener("click", () => zoomTo(zoom / 1.35));
    zoomLabel.addEventListener("click", () => zoomTo(1));
    $("comicFullscreen").addEventListener("click", toggleFullscreen);
    nextInterview.addEventListener("click", () => chooseComic((comicIndex + 1) % comicButtons.length, true));

    /* Ratón: clic para ampliar, arrastrar para moverse, Ctrl + rueda para zoom */
    let drag = null;
    let suppressClick = false;
    stage.addEventListener("pointerdown", (event) => {
      suppressClick = false;
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      if (stage.scrollHeight <= stage.clientHeight && stage.scrollWidth <= stage.clientWidth) return;
      drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
    });
    window.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!suppressClick && Math.hypot(dx, dy) < 5) return;
      suppressClick = true;
      stage.classList.add("is-dragging");
      stage.scrollLeft = drag.left - dx;
      stage.scrollTop = drag.top - dy;
    });
    ["pointerup", "pointercancel"].forEach((type) => window.addEventListener(type, () => {
      drag = null;
      stage.classList.remove("is-dragging");
    }));
    image.addEventListener("click", (event) => {
      if (suppressClick) return;
      const wideEnough = mat.offsetWidth >= 800 && image.naturalHeight > image.naturalWidth;
      zoomTo(zoom > 1 ? 1 : wideEnough ? 1.5 : CLICK_ZOOM, event.clientX, event.clientY);
    });
    stage.addEventListener("wheel", (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomTo(zoom * Math.exp(-event.deltaY * 0.004), event.clientX, event.clientY);
    }, { passive: false });

    /* Táctil: deslizar para cambiar de página y pellizcar para ampliar */
    let swipe = null;
    let pinch = null;
    const distance = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    stage.addEventListener("touchstart", (event) => {
      if (event.touches.length === 2) {
        pinch = { distance: distance(event.touches), zoom };
        swipe = null;
      } else if (event.touches.length === 1 && zoom === 1) {
        swipe = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }
    }, { passive: true });
    stage.addEventListener("touchmove", (event) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const [a, b] = event.touches;
      zoomTo(pinch.zoom * distance(event.touches) / pinch.distance, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    }, { passive: false });
    stage.addEventListener("touchend", (event) => {
      if (event.touches.length < 2) pinch = null;
      if (!swipe) return;
      const dx = event.changedTouches[0].clientX - swipe.x;
      const dy = event.changedTouches[0].clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) showPage(page + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("touchcancel", () => { swipe = null; pinch = null; });

    /* Teclado: activo si el lector está en uso o a la vista */
    function readerHasKeyboard() {
      if (isFullscreen() || viewer.contains(document.activeElement)) return true;
      if (document.activeElement !== document.body) return false;
      const box = stage.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      return box.top < middle && box.bottom > middle;
    }
    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !readerHasKeyboard()) return;
      const actions = {
        ArrowRight: () => showPage(page + 1),
        ArrowLeft: () => showPage(page - 1),
        "+": () => zoomTo(zoom * 1.35),
        "-": () => zoomTo(zoom / 1.35),
        0: () => zoomTo(1),
        f: toggleFullscreen
      };
      if (event.key === "Escape" && isFullscreen() && !document.fullscreenElement) setFullscreen(false);
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!action) return;
      event.preventDefault();
      action();
    });

    renderSwitcher();
    new ResizeObserver(layout).observe(viewer);
    window.addEventListener("resize", layout);
    const linkedComic = comicFromAddress();
    openComic(linkedComic >= 0 ? linkedComic : Math.max(0, comicButtons.findIndex((button) => button.getAttribute("aria-pressed") === "true")), false);
    if (linkedComic >= 0) {
      /* Espera a que la página termine de cargar para bajar al lugar correcto, salvo que la persona ya se haya movido */
      let moved = false;
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach((type) => window.addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
      const goToReader = () => { if (!moved) scrollToSection(viewer); };
      if (document.readyState === "complete") goToReader();
      else window.addEventListener("load", () => window.setTimeout(goToReader, 60), { once: true });
    }
    window.addEventListener("hashchange", () => {
      const index = comicFromAddress();
      if (index < 0) return;
      if (index === comicIndex) scrollToSection(viewer);
      else openComic(index, true);
    });
  }
  initComicReader();

  /* ---- Editions renderer ---- */
  function esc(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function getBaseContent() {
    if (window.REVISTA_CONTENIDO && typeof window.REVISTA_CONTENIDO === "object") {
      return window.REVISTA_CONTENIDO;
    }
    return {
      editions: [
        {
          current: true,
          title: "Vol. 6 - 2026",
          description: "Vida estudiantil, proyectos y Sociedad Científica de Ingeniería Industrial.",
          pdf: "vol6-2026.pdf"
        }
      ]
    };
  }

  function renderEditions(content) {
    const container = document.getElementById("editionsContainer");
    if (!container) return;
    const editions = Array.isArray(content.editions) ? content.editions : [];
    if (!editions.length) {
      container.innerHTML = `
        <article class="edition-card reveal">
          <p class="edition-pill">Sin datos</p>
          <h3>No hay ediciones cargadas</h3>
          <p>Agrega items en revistas/contenido.js.</p>
        </article>`;
      observeNewReveals();
      return;
    }
    const readable = [...document.querySelectorAll(".comic-select-btn")].map((button) => button.dataset.comicPdf);
    container.innerHTML = editions
      .map((edition, index) => {
        const delayClass = index % 3 === 1 ? " reveal-delay" : index % 3 === 2 ? " reveal-delay-2" : "";
        const pill = edition.current ? "Edición actual" : "Archivo";
        const file = `revistas/${edition.pdf || "#"}`;
        const readHere = edition.article
          ? `<a href="${esc(edition.article)}">Leer artículo</a>`
          : readable.includes(file)
            ? `<a href="${esc(file + SITE_VERSION)}" data-reader="${esc(file)}">Leer aquí</a>`
            : "";
        return `
          <article class="edition-card reveal${delayClass}">
            <p class="edition-pill">${esc(pill)}</p>
            <h3>${esc(edition.title || "Sin titulo")}</h3>
            <p>${esc(edition.description || "Sin descripcion")}</p>
            <div class="edition-actions">${readHere}<a href="${esc(file + SITE_VERSION)}" target="_blank" rel="noopener" class="${readHere ? "edition-secondary" : ""}">Abrir PDF</a></div>
          </article>`;
      })
      .join("");
    observeNewReveals();
  }

  renderEditions(getBaseContent());

}); // fin DOMContentLoaded
