const windows = [...document.querySelectorAll(".window")];
const desktop = document.querySelector("#desktop");
const desktopMenu = document.querySelector("#desktop-menu");
const startMenu = document.querySelector("#start-menu");
const startButton = document.querySelector("#start-button");
const taskButtons = document.querySelector("#task-buttons");
const clock = document.querySelector("#clock");
const imageLightbox = document.querySelector("#image-lightbox");
const lightboxImage = imageLightbox.querySelector("img");
const lightboxCaption = imageLightbox.querySelector("figcaption");
const lightboxClose = imageLightbox.querySelector(".lightbox-close");
let lightboxTrigger;
const windowStack = [];

const windowNames = {
  welcome: "Bem-vindo",
  about: "Sobre mim",
  projects: "Meus projetos",
  events: "Eventos",
  skills: "Habilidades",
  certificates: "Certificados",
  contact: "Contato",
  readme: "LEIA-ME.txt",
  settings: "Propriedades"
};

function getWindow(name) {
  return document.querySelector(`[data-window="${name}"]`);
}

function updateStack(windowElement, visible) {
  const index = windowStack.indexOf(windowElement);
  if (index !== -1) windowStack.splice(index, 1);
  if (visible) windowStack.push(windowElement);

  const active = windowStack.at(-1);
  windows.forEach((item) => item.classList.toggle("is-active", item === active));
  windowStack.forEach((item, i) => { item.style.zIndex = 20 + i; });
  taskButtons.querySelectorAll(".task-button").forEach((button) => {
    const selected = button.dataset.task === active?.dataset.window;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function bringToFront(windowElement) {
  if (windowStack.at(-1) !== windowElement) updateStack(windowElement, true);
}

function ensureTaskButton(name) {
  let button = taskButtons.querySelector(`[data-task="${name}"]`);
  if (button) return button;

  button = document.createElement("button");
  button.type = "button";
  button.className = "task-button";
  button.dataset.task = name;
  button.title = windowNames[name];
  button.setAttribute("aria-label", windowNames[name]);
  const icon = getWindow(name).querySelector(".window-title > :first-child").cloneNode(true);
  icon.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "task-label";
  label.textContent = windowNames[name];
  button.append(icon, label);
  button.addEventListener("click", () => {
    const windowElement = getWindow(name);
    const isActive = button.classList.contains("is-active");

    if (isActive && !windowElement.classList.contains("is-minimized")) {
      minimizeWindow(windowElement);
    } else {
      openWindow(name);
    }
  });
  taskButtons.appendChild(button);
  return button;
}

function openWindow(name) {
  desktopMenu.hidden = true;
  const windowElement = getWindow(name);
  if (!windowElement) return;

  windowElement.getAnimations().forEach(animation => animation.cancel());
  windowElement.classList.add("is-open");
  windowElement.classList.remove("is-minimized");
  windowElement.inert = false;
  ensureTaskButton(name);
  bringToFront(windowElement);
  closeStartMenu();
  windowElement.focus({ preventScroll: true });
}

function closeWindow(windowElement) {
  const name = windowElement.dataset.window;
  windowElement.getAnimations().forEach(animation => animation.cancel());
  windowElement.classList.remove("is-open", "is-minimized", "is-maximized");
  windowElement.querySelector('[data-action="maximize"]').setAttribute("aria-label", "Maximizar");
  taskButtons.querySelector(`[data-task="${name}"]`)?.remove();
  updateStack(windowElement, false);
  (windowStack.at(-1) || startButton).focus({ preventScroll: true });
}

function minimizeWindow(windowElement) {
  const button = taskButtons.querySelector(`[data-task="${windowElement.dataset.window}"]`);
  updateStack(windowElement, false);
  windowElement.inert = true;
  if (windowStack.length === 0 || document.activeElement === document.body) {
    button.focus({ preventScroll: true });
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    windowElement.classList.add("is-minimized");
    return;
  }

  const from = windowElement.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  const x = to.left + (to.width - from.width) / 2 - from.left;
  const y = to.top + (to.height - from.height) / 2 - from.top;
  const motion = windowElement.animate([
    { transform: "none", opacity: 1 },
    { transform: `translate(${x}px, ${y}px) scale(.12)`, opacity: 0 }
  ], { duration: 190, easing: "ease-in" });
  motion.onfinish = () => {
    if (windowElement.inert) windowElement.classList.add("is-minimized");
  };
}

function maximizeWindow(windowElement) {
  const maximized = windowElement.classList.toggle("is-maximized");
  windowElement.querySelector('[data-action="maximize"]').setAttribute("aria-label", maximized ? "Restaurar" : "Maximizar");
  bringToFront(windowElement);
}

function closeStartMenu() {
  startMenu.classList.remove("is-open");
  startButton.classList.remove("is-active");
  startButton.setAttribute("aria-expanded", "false");
}

function toggleStartMenu() {
  desktopMenu.hidden = true;
  const isOpen = startMenu.classList.toggle("is-open");
  startButton.classList.toggle("is-active", isOpen);
  startButton.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) startMenu.querySelector("button").focus();
}

function makeDraggable(windowElement) {
  const titlebar = windowElement.querySelector(".window-titlebar");
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;

  titlebar.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button") || windowElement.classList.contains("is-maximized")) return;

    dragging = true;
    offsetX = event.clientX - windowElement.offsetLeft;
    offsetY = event.clientY - windowElement.offsetTop;
    titlebar.setPointerCapture(event.pointerId);
  });

  titlebar.addEventListener("pointermove", (event) => {
    if (!dragging) return;

    const taskbarHeight = 48;
    const maxX = Math.max(0, window.innerWidth - windowElement.offsetWidth);
    const maxY = Math.max(0, window.innerHeight - taskbarHeight - titlebar.offsetHeight);
    const nextX = Math.min(Math.max(0, event.clientX - offsetX), maxX);
    const nextY = Math.min(Math.max(0, event.clientY - offsetY), maxY);

    windowElement.style.left = `${nextX}px`;
    windowElement.style.top = `${nextY}px`;
  });

  titlebar.addEventListener("pointerup", (event) => {
    dragging = false;
    if (titlebar.hasPointerCapture(event.pointerId)) {
      titlebar.releasePointerCapture(event.pointerId);
    }
  });

  titlebar.addEventListener("lostpointercapture", () => { dragging = false; });
  titlebar.addEventListener("dblclick", (event) => {
    if (!event.target.closest("button")) maximizeWindow(windowElement);
  });
}

document.querySelectorAll("[data-open]").forEach((trigger) => {
  trigger.addEventListener("click", () => openWindow(trigger.dataset.open));
});

windows.forEach((windowElement) => {
  windowElement.tabIndex = -1;
  makeDraggable(windowElement);

  windowElement.addEventListener("pointerdown", () => bringToFront(windowElement));
  windowElement.addEventListener("focusin", () => bringToFront(windowElement));
  windowElement.querySelector('[data-action="close"]').addEventListener("click", () => closeWindow(windowElement));
  windowElement.querySelector('[data-action="minimize"]').addEventListener("click", () => minimizeWindow(windowElement));
  windowElement.querySelector('[data-action="maximize"]').addEventListener("click", () => maximizeWindow(windowElement));
});

startButton.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleStartMenu();
});

document.addEventListener("pointerdown", (event) => {
  if (!desktopMenu.contains(event.target)) desktopMenu.hidden = true;
  if (!startMenu.contains(event.target) && !startButton.contains(event.target)) {
    closeStartMenu();
  }
});

desktop.addEventListener("contextmenu", (event) => {
  if (!event.target.matches(".desktop, .desktop-icons, .desktop-brand, .desktop-brand *")) return;
  event.preventDefault();
  closeStartMenu();
  desktopMenu.hidden = false;
  const maxX = innerWidth - desktopMenu.offsetWidth - 6;
  const maxY = document.querySelector(".taskbar").offsetTop - desktopMenu.offsetHeight - 4;
  desktopMenu.style.left = Math.max(6, Math.min(event.clientX, maxX)) + "px";
  desktopMenu.style.top = Math.max(6, Math.min(event.clientY, maxY)) + "px";
  desktopMenu.querySelector("button").focus();
});

desktopMenu.addEventListener("focusout", event => {
  if (!desktopMenu.contains(event.relatedTarget)) desktopMenu.hidden = true;
});

document.querySelector("#show-desktop").addEventListener("click", () => {
  desktopMenu.hidden = true;
  [...windowStack].forEach(minimizeWindow);
});

document.querySelector("#refresh-desktop").addEventListener("click", () => location.reload());

function openLightbox(photo) {
  lightboxTrigger = photo;
  desktop.inert = true;
  const image = photo.querySelector("img");
  lightboxImage.src = image.src;
  lightboxImage.alt = image.alt;
  lightboxCaption.textContent = lightboxImage.alt;
  imageLightbox.classList.add("is-open");
  imageLightbox.setAttribute("aria-hidden", "false");
  lightboxClose.focus();
}

function closeLightbox() {
  desktop.inert = false;
  lightboxTrigger?.focus({ preventScroll: true });
  imageLightbox.classList.remove("is-open");
  imageLightbox.setAttribute("aria-hidden", "true");
  lightboxImage.removeAttribute("src");
}

const emailLink = document.querySelector('.contact-links a[href^="mailto:"]');
if (emailLink) {
  const copy = document.createElement("button");
  copy.type = "button";
  copy.append(...emailLink.childNodes);
  emailLink.replaceWith(copy);
  const address = copy.querySelector("strong").textContent;
  const label = copy.querySelector("small");
  label.setAttribute("aria-live", "polite");
  const originalLabel = label.textContent;
  copy.querySelector("b").outerHTML = `
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"
         fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
      <rect x="8" y="8" width="13" height="13" rx="2"/>
      <path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>
    </svg>`;
  let resetLabel;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address);
      label.textContent = "E-mail copiado!";
      clearTimeout(resetLabel);
      resetLabel = setTimeout(() => { label.textContent = originalLabel; }, 2500);
    } catch {
      window.prompt("Copie o endereço de e-mail:", address);
    }
  });
}

document.querySelectorAll("[data-certificate]").forEach((button) => {
  button.addEventListener("click", () => openLightbox(button));
});

document.querySelectorAll(".timeline-photo").forEach((photo) => {
  photo.addEventListener("click", () => openLightbox(photo));
  photo.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLightbox(photo);
    }
  });
});

lightboxClose.addEventListener("click", closeLightbox);
imageLightbox.addEventListener("click", (event) => {
  if (event.target === imageLightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab" && imageLightbox.classList.contains("is-open")) {
    event.preventDefault();
    lightboxClose.focus();
  }
  if (event.key === "Escape") desktopMenu.hidden = true;
  if (event.key === "Escape" && startMenu.classList.contains("is-open")) {
    closeStartMenu();
    startButton.focus();
  }
  if (event.key === "Escape" && imageLightbox.classList.contains("is-open")) {
    closeLightbox();
  }
});

function updateClock() {
  clock.textContent = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date());
}

function updateAge() {
  const birthDate = new Date(2005, 9, 28);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayHasPassed =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());

  if (!birthdayHasPassed) age -= 1;
  document.querySelector("#current-age").textContent = age;
}

function updateResolution() {
  desktopMenu.hidden = true;
  for (const item of windows) {
    item.style.removeProperty("left");
    item.style.removeProperty("top");
  }
  document.querySelector("#screen-size").textContent = `${innerWidth} × ${innerHeight} px`;
}

function setupProjectExplorer() {
  const explorer = getWindow("projects");
  const content = explorer.querySelector(".projects-content");
  const views = explorer.querySelectorAll(".project-views button");
  views.forEach(button => button.addEventListener("click", () => {
    if (content.dataset.view === button.dataset.view) return;
    content.dataset.view = button.dataset.view;
    views.forEach(view => view.setAttribute("aria-pressed", String(view === button)));
    content.scrollTop = 0;
  }));
}

window.addEventListener("resize", updateResolution);
updateResolution();
setupProjectExplorer();
ensureTaskButton("welcome");
bringToFront(getWindow("welcome"));
updateClock();
updateAge();
setInterval(updateClock, 1000);

function setupBoot() {
  const screen = document.querySelector("#boot-screen");
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const fallback = setTimeout(finish, 1400);

  function finish() {
    clearTimeout(fallback);
    listeners.abort();
    screen.classList.add("is-hidden");
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  screen.addEventListener("animationend", finish, options);
  screen.addEventListener("click", finish, options);
  document.addEventListener("keydown", event => {
    if (event.key !== "Tab") event.preventDefault();
    finish();
  }, options);
}

function openLinkedWindow() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches(".window[data-window]")) return false;
  openWindow(target.dataset.window);
  return true;
}

window.addEventListener("hashchange", openLinkedWindow);
if (openLinkedWindow()) document.querySelector("#boot-screen").classList.add("is-hidden");
else setupBoot();
