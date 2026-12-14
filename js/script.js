/* =========================
   CAMBIO DE SECCIONES
========================= */
function showContent(sectionId) {
  const target = document.getElementById(sectionId);
  if (!target || target.classList.contains("active")) return;

  document.querySelectorAll(".content-section.active").forEach((section) => {
    section.classList.remove("active");
  });
  target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =========================
   INIT
========================= */
document.addEventListener("DOMContentLoaded", () => {
  initMenus();
  initCarruseles();
  initNoticias();
  initPublicaciones();
  initVideosDestacados();
  initRutas();
});

/* =========================
   VIDEO DEL DESTACADO (YouTube)
   Se muestra la miniatura; el reproductor (pesado) se carga solo al presionarla.
========================= */
function initVideosDestacados() {
  // Abriendo index.html directo desde la computadora (file://) YouTube no deja
  // incrustar el video: en ese caso el enlace abre YouTube en otra pestaña.
  if (location.protocol === "file:") return;

  document.querySelectorAll("a[data-youtube]").forEach((enlace) => {
    enlace.addEventListener("click", (e) => {
      e.preventDefault();
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${enlace.dataset.youtube}?autoplay=1&rel=0`;
      iframe.title = enlace.querySelector("img")?.alt.replace(/^Ver video:\s*/, "") || "Video de YouTube";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      enlace.replaceWith(iframe);
      iframe.focus();
    });
  });
}

/* =========================
   DIRECCIONES (#seccion)
   Cada sección y cada noticia tiene su propia dirección:
     index.html#convihda      → sección ConVIHda
     index.html#convihda-1    → abre esa noticia
   Así funcionan el botón "atrás", recargar la página y compartir enlaces.
========================= */
function initRutas() {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // Enlaces internos (menú): se navega sin recargar ni saltar en la página
  document.querySelectorAll('a[href^="#"]:not([href="#"])').forEach((enlace) => {
    if (enlace.closest(".noticia, .publicacion")) return; // las tarjetas tienen su propio manejo
    enlace.addEventListener("click", (e) => {
      e.preventDefault();
      if (enlace.hash !== location.hash) history.pushState(null, "", enlace.hash);
      mostrarRuta();
      window.scrollTo({ top: 0, behavior: "smooth" }); // también si ya estaba en esa sección
    });
  });

  window.addEventListener("popstate", mostrarRuta);
  mostrarRuta();

  // Con un enlace directo a una sección (index.html#convihda) el navegador
  // salta hasta ella; se empieza arriba, igual que al usar el menú.
  // (Con enlaces a una noticia sí se deja la tarjeta a la vista.)
  const inicial = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (inicial?.matches(".content-section")) {
    window.scrollTo(0, 0);
    window.addEventListener("load", () => window.scrollTo(0, 0), { once: true });
  }
}

function mostrarRuta() {
  const id = decodeURIComponent(location.hash.slice(1));
  const destino = id ? document.getElementById(id) : null;
  const esNoticia = destino?.matches(".noticias-grid .noticia");

  // Al navegar (por ejemplo con "atrás") se cierran las ventanas abiertas
  document.querySelectorAll("dialog[open]").forEach((ventana) => {
    if (!(esNoticia && ventana === modalNoticia)) ventana.close();
  });

  if (esNoticia) {
    showContent(destino.closest(".content-section").id);
    destino.classList.remove("noticia-oculta");
    abrirNoticia(destino, { desdeRuta: true });
  } else if (destino?.matches(".content-section")) {
    showContent(destino.id);
  } else {
    showContent("inicio");
  }
}

/* =========================
   MENÚS (DESKTOP / MOBILE)
========================= */
let menuInicializado = false;

function initMenus() {
  if (menuInicializado) return;
  menuInicializado = true;

  const esMobile = () => window.innerWidth <= 1024;

  const mostrarSubmenu = (item, visible) => {
    item.querySelector(":scope > .submenu, :scope > .dropdown-menu")?.classList.toggle("show", visible);
    item.querySelector(":scope > a")?.setAttribute("aria-expanded", visible);
  };

  // Los títulos con submenú (ASÍ PALPITAMOS, PROYECTOS…) no llevan a ninguna
  // sección: en celular abren/cierran su submenú al tocarlos.
  document.querySelectorAll(".has-submenu > a").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (!esMobile()) return;
      const item = link.parentElement;
      mostrarSubmenu(item, link.getAttribute("aria-expanded") !== "true");
    });
  });

  document.querySelectorAll(".has-submenu").forEach((item) => {
    item.addEventListener("mouseenter", () => {
      if (!esMobile()) mostrarSubmenu(item, true);
    });
    item.addEventListener("mouseleave", () => {
      if (!esMobile()) mostrarSubmenu(item, false);
    });
  });

  // Al elegir una sección se cierran los submenús
  document.querySelectorAll('.main-nav a[href^="#"]:not([href="#"])').forEach((link) => {
    link.addEventListener("click", cerrarSubmenus);
  });
}

function cerrarSubmenus() {
  document
    .querySelectorAll(".submenu.show, .dropdown-menu.show")
    .forEach((menu) => menu.classList.remove("show"));
  document
    .querySelectorAll('.has-submenu > a[aria-expanded="true"]')
    .forEach((link) => link.setAttribute("aria-expanded", "false"));
}

/* =========================
   CARRUSELES
========================= */
function initCarruseles() {
  // Los carruseles de las tarjetas de noticias solo muestran la primera
  // foto; se activan dentro de la ventana de la noticia (abrirNoticia).
  document.querySelectorAll(".carousel").forEach((carousel) => {
    if (!carousel.closest(".noticia")) initCarrusel(carousel);
  });
}

function initCarrusel(carousel) {
  const track = carousel.querySelector(".carousel-track");
  if (!track) return;

  const images = track.querySelectorAll("img");
  let index = 0;

  // Desplazamiento en %: no depende del ancho en píxeles,
  // así funciona igual al cambiar el tamaño de la ventana.
  const update = () => {
    track.style.transform = `translateX(-${index * 100}%)`;
  };

  carousel
    .querySelector(".carousel-button.next")
    ?.addEventListener("click", () => {
      index = (index + 1) % images.length;
      update();
    });

  carousel
    .querySelector(".carousel-button.prev")
    ?.addEventListener("click", () => {
      index = (index - 1 + images.length) % images.length;
      update();
    });

  update();
}

/* =========================
   NOTICIAS: TARJETAS + VENTANA
========================= */
const NOTICIAS_VISIBLES = 9; // cuántas tarjetas se ven antes de "Ver noticias anteriores"
let modalNoticia = null;

// Sirve para todas las cuadrículas de tarjetas (.noticias-grid):
// INICIO y las secciones de PROYECTOS.
// Los enlaces directos a una noticia (index.html#noticia-20) los atiende mostrarRuta().
function initNoticias() {
  document.querySelectorAll(".noticias-grid").forEach(initGridNoticias);
}

function initGridNoticias(grid) {
  const noticias = [...grid.querySelectorAll(".noticia")];

  noticias.forEach((noticia) => {
    // "Leer más" al pie de la tarjeta
    const leer = document.createElement("span");
    leer.className = "noticia-leer";
    leer.setAttribute("aria-hidden", "true");
    leer.textContent = "Leer más →";
    noticia.appendChild(leer);

    // Etiqueta con la cantidad de fotos
    const fotos = noticia.querySelectorAll(".noticia-media.carousel img").length;
    if (fotos > 1) {
      noticia.querySelector(".noticia-media").dataset.fotos = `${fotos} fotos`;
    }

    noticia.querySelector(".noticia-titulo a")?.addEventListener("click", (e) => {
      e.preventDefault();
      abrirNoticia(noticia);
    });
  });

  // Mostrar solo las más recientes, con un botón para ver el resto
  if (noticias.length > NOTICIAS_VISIBLES) {
    noticias
      .slice(NOTICIAS_VISIBLES)
      .forEach((n) => n.classList.add("noticia-oculta"));

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "noticias-mas";
    boton.textContent = "Ver noticias anteriores";
    boton.addEventListener("click", () => {
      noticias.forEach((n) => n.classList.remove("noticia-oculta"));
      boton.remove();
    });
    grid.after(boton);
  }
}

function crearModalNoticia() {
  const modal = document.createElement("dialog");
  modal.className = "noticia-modal";
  modal.setAttribute("aria-labelledby", "modal-titulo");
  modal.innerHTML = `
    <button type="button" class="modal-cerrar" aria-label="Cerrar noticia">&times;</button>
    <div class="modal-scroll">
      <div class="modal-media"></div>
      <div class="modal-cuerpo">
        <p class="noticia-fecha"></p>
        <h2 id="modal-titulo"></h2>
        <div class="modal-texto"></div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  modal.querySelector(".modal-cerrar").addEventListener("click", () => modal.close());
  // Clic fuera de la ventana (en el fondo oscuro) la cierra
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
  modal.addEventListener("close", () => {
    document.body.classList.remove("modal-abierto");
    modal.querySelector(".modal-media").innerHTML = "";

    // Si la dirección sigue siendo la de la noticia, se vuelve a la de su sección.
    // (Si se cerró con "atrás", la dirección ya cambió y no hay nada que hacer.)
    if (location.hash !== "#" + modal.dataset.noticia) return;
    if (modal.dataset.empujada === "si") {
      history.back(); // quita la entrada de la noticia del historial
    } else {
      history.replaceState(null, "", "#" + modal.dataset.seccion);
    }
  });
  return modal;
}

// desdeRuta: la noticia se abre porque la dirección ya la indica (enlace
// directo, "atrás"/"adelante"); si no, se agrega su dirección al historial
// para que el botón "atrás" del celular cierre la noticia.
function abrirNoticia(noticia, { desdeRuta = false } = {}) {
  modalNoticia ??= crearModalNoticia();
  const modal = modalNoticia;

  if (!desdeRuta) history.pushState(null, "", "#" + noticia.id);
  modal.dataset.noticia = noticia.id;
  modal.dataset.seccion = noticia.closest(".content-section").id;
  modal.dataset.empujada = desdeRuta ? "no" : "si";

  // Fotos / video: copia del contenido de la tarjeta
  const destino = modal.querySelector(".modal-media");
  destino.innerHTML = "";
  const media = noticia.querySelector(".noticia-media");
  if (media) {
    const copia = media.cloneNode(true);
    delete copia.dataset.fotos;
    copia.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
    destino.appendChild(copia);
    if (copia.classList.contains("carousel")) initCarrusel(copia);
  }

  const fecha = noticia.querySelector(".noticia-fecha");
  const fechaModal = modal.querySelector(".noticia-fecha");
  fechaModal.textContent = fecha ? fecha.textContent : "";
  fechaModal.hidden = !fecha;

  modal.querySelector("#modal-titulo").innerHTML =
    noticia.querySelector(".noticia-titulo a").innerHTML;
  modal.querySelector(".modal-texto").innerHTML =
    noticia.querySelector(".noticia-texto")?.innerHTML ?? "";

  document.body.classList.add("modal-abierto");
  if (!modal.open) modal.showModal();
  modal.querySelector(".modal-scroll").scrollTop = 0;
}

/* =========================
   PUBLICACIONES: VISOR DE PDF
========================= */
let modalPdf = null;

function initPublicaciones() {
  document.querySelectorAll(".publicacion-titulo a").forEach((enlace) => {
    enlace.addEventListener("click", (e) => {
      // En celulares, o en navegadores que no muestran PDF dentro de la
      // página, el enlace abre el PDF en una pestaña nueva (comportamiento normal).
      const esCelular = window.matchMedia("(max-width: 768px)").matches;
      if (esCelular || navigator.pdfViewerEnabled === false) return;

      e.preventDefault();
      abrirPdf(enlace.getAttribute("href"), enlace.textContent.trim());
    });
  });
}

function crearModalPdf() {
  const modal = document.createElement("dialog");
  modal.className = "pdf-modal";
  modal.setAttribute("aria-labelledby", "pdf-modal-titulo");
  modal.innerHTML = `
    <div class="pdf-modal-barra">
      <h2 class="pdf-modal-titulo" id="pdf-modal-titulo"></h2>
      <a class="pdf-modal-nueva" target="_blank" rel="noopener">Abrir en pestaña nueva</a>
      <a class="pdf-modal-descargar" download>Descargar</a>
      <button type="button" class="pdf-modal-cerrar" aria-label="Cerrar revista" autofocus>&times;</button>
    </div>
    <iframe title="Revista"></iframe>`;
  document.body.appendChild(modal);

  modal.querySelector(".pdf-modal-cerrar").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
  modal.addEventListener("close", () => {
    document.body.classList.remove("modal-abierto");
    modal.querySelector("iframe").src = "about:blank"; // deja de cargar el PDF
  });
  return modal;
}

function abrirPdf(url, titulo) {
  modalPdf ??= crearModalPdf();
  modalPdf.querySelector(".pdf-modal-titulo").textContent = titulo;
  modalPdf.querySelector(".pdf-modal-nueva").href = url;
  modalPdf.querySelector(".pdf-modal-descargar").href = url;
  const iframe = modalPdf.querySelector("iframe");
  iframe.title = titulo;
  iframe.src = url;
  document.body.classList.add("modal-abierto");
  modalPdf.showModal();
}

/* =========================
   RESIZE GLOBAL (DEBOUNCE)
   Solo cuando cambia el ANCHO (por ejemplo, al girar el celular).
   En celulares, al hacer scroll la barra del navegador se esconde y cambia
   el alto de la ventana: eso no debe cerrar el submenú que se está usando.
========================= */
let resizeTimeout;
let anchoAnterior = window.innerWidth;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    if (window.innerWidth === anchoAnterior) return;
    anchoAnterior = window.innerWidth;
    cerrarSubmenus();
  }, 300);
});
