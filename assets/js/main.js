(() => {
  "use strict";

  const nav = document.getElementById("nav");
  const toggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const body = document.body;

  /* ------------------------------------------------------------------
     Menu mobile
     ------------------------------------------------------------------ */
  if (toggle && navLinks) {
    const closeMenu = (returnFocus = false) => {
      navLinks.classList.remove("is-open");
      body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
      if (returnFocus) toggle.focus();
    };

    const openMenu = () => {
      navLinks.classList.add("is-open");
      body.classList.add("nav-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Fechar menu");
    };

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      isOpen ? closeMenu() : openMenu();
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu());
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        closeMenu(true);
      }
    });

    document.addEventListener("click", (event) => {
      if (nav && !nav.contains(event.target) && toggle.getAttribute("aria-expanded") === "true") {
        closeMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && toggle.getAttribute("aria-expanded") === "true") {
        closeMenu();
      }
    });
  }

  /* ------------------------------------------------------------------
     Sombra da navbar
     ------------------------------------------------------------------ */
  if (nav) {
    const updateNav = () => {
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
  }

  /* ------------------------------------------------------------------
     Revelação suave dos blocos
     ------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll("[data-reveal]");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealItems.forEach((item) => {
      const delay = Number.parseInt(item.dataset.delay || "0", 10);
      if (delay > 0) item.style.transitionDelay = `${delay}ms`;
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------
     Link ativo na navegação
     ------------------------------------------------------------------ */
  const sectionLinks = Array.from(
    document.querySelectorAll('.nav__links a[href^="#"]')
  ).filter((link) => !link.classList.contains("btn"));

  const sections = sectionLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          sectionLinks.forEach((link) => link.removeAttribute("aria-current"));

          const active = sectionLinks.find(
            (link) => link.getAttribute("href") === `#${entry.target.id}`
          );
          if (active) active.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );

    sections.forEach((section) => spyObserver.observe(section));
  }

  /* ------------------------------------------------------------------
     Status aberto/fechado (horário de Borborema/SP)
     ------------------------------------------------------------------ */
  const status = document.getElementById("storeStatus");
  const statusText = document.getElementById("statusText");

  const updateStoreStatus = () => {
    if (!status || !statusText) return;

    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());

      const get = (type) => parts.find((part) => part.type === type)?.value;
      const dayName = get("weekday");
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const dayIndex = days.indexOf(dayName);

      let hour = Number.parseInt(get("hour") || "0", 10);
      if (hour === 24) hour = 0;
      const minute = Number.parseInt(get("minute") || "0", 10);
      const nowMinutes = hour * 60 + minute;

      const opensAt = 8 * 60;
      const closesAt = dayIndex === 0 ? 11 * 60 + 30 : 18 * 60;
      const isOpen =
        dayIndex >= 0 && nowMinutes >= opensAt && nowMinutes < closesAt;

      if (isOpen) {
        const closingLabel = dayIndex === 0 ? "11h30" : "18h";
        statusText.textContent = `Aberto agora · fecha às ${closingLabel}`;
        status.dataset.state = "open";
        return;
      }

      const opensToday = nowMinutes < opensAt;
      statusText.textContent = `Fechado agora · abre ${opensToday ? "hoje" : "amanhã"} às 08h`;
      status.dataset.state = "closed";
    } catch (error) {
      statusText.textContent = "Seg a sáb, das 08h às 18h";
    }
  };

  updateStoreStatus();
  window.setInterval(updateStoreStatus, 60 * 1000);

  /* ------------------------------------------------------------------
     Ano do rodapé
     ------------------------------------------------------------------ */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
