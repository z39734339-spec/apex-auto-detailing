/**
 * Apex Auto Detailing & Ceramic Studio
 * GSAP clip-path image reveals, staggered line typography, scroll-gated mobile bar & booking form
 */
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Header scroll state
  const header = document.getElementById("site-header");
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 32);
  };
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  // 2. Show sticky mobile bottom bar ONLY after scrolling past hero section
  const heroSection = document.getElementById("hero");
  const mobileBar = document.getElementById("mobile-cta-bar");
  const setMobileBarVisible = (visible) => {
    if (!mobileBar) return;
    mobileBar.classList.toggle("is-visible", visible);
    mobileBar.setAttribute("aria-hidden", String(!visible));
    if (visible) {
      mobileBar.removeAttribute("inert");
    } else {
      mobileBar.setAttribute("inert", "");
    }
  };

  if (heroSection && mobileBar) {
    if ("IntersectionObserver" in window) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            setMobileBarVisible(!entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      heroObserver.observe(heroSection);
    } else {
      const onScrollFallback = () => {
        setMobileBarVisible(window.scrollY > heroSection.offsetHeight * 0.85);
      };
      window.addEventListener("scroll", onScrollFallback, { passive: true });
      onScrollFallback();
    }
  }

  // 3. Mobile menu toggle
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileNav.hidden = expanded;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileNav.hidden = true;
      });
    });
  }

  // 4. Hero video slot with reduced-motion guard
  const heroVideo = document.getElementById("hero-video");
  if (heroVideo) {
    if (prefersReducedMotion) {
      heroVideo.pause();
      heroVideo.removeAttribute("autoplay");
    } else {
      heroVideo.addEventListener("canplay", () => {
        heroVideo.classList.add("is-ready");
        heroVideo.play().catch(() => {});
      });
    }
    heroVideo.addEventListener("error", () => {
      heroVideo.classList.remove("is-ready");
    }, true);
  }

  // 5. Footer year & minimum booking date
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const dateInput = document.getElementById("preferred-date");
  if (dateInput) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    dateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  // 6. Pre-select service from section links
  const serviceSelect = document.getElementById("service-select");
  document.querySelectorAll(".select-service-link").forEach((link) => {
    link.addEventListener("click", () => {
      const chosen = link.getAttribute("data-service");
      if (serviceSelect && chosen) {
        serviceSelect.value = chosen;
      }
    });
  });

  // 7. Inspection form validation & confirmation
  const form = document.getElementById("inspection-form");
  const successPanel = document.getElementById("form-success");
  const successSummary = document.getElementById("success-summary");
  const resetBtn = document.getElementById("reset-form-btn");

  const setError = (id, msg) => {
    const field = document.getElementById(id);
    const err = document.getElementById(`error-${id}`);
    if (field) {
      if (msg) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
    }
    if (err) err.textContent = msg;
  };

  if (form && successPanel && successSummary) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const fullName = document.getElementById("full-name").value.trim();
      const phone = document.getElementById("phone-number").value.trim();
      const vehicle = document.getElementById("vehicle-model").value.trim();
      const date = document.getElementById("preferred-date").value;
      const service = document.getElementById("service-select").value;

      let ok = true;

      if (fullName.length < 2) {
        setError("full-name", "Enter your full name.");
        ok = false;
      } else setError("full-name", "");

      if (phone.replace(/\D/g, "").length < 10) {
        setError("phone-number", "Enter a valid 10-digit phone number.");
        ok = false;
      } else setError("phone-number", "");

      if (vehicle.length < 2) {
        setError("vehicle-model", "Enter your vehicle make and model.");
        ok = false;
      } else setError("vehicle-model", "");

      if (!date) {
        setError("preferred-date", "Select a preferred inspection date.");
        ok = false;
      } else setError("preferred-date", "");

      if (!ok) {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const ref = `APX-${Math.floor(1000 + Math.random() * 9000)}`;
      successSummary.textContent =
        `Reference ${ref} logged for ${fullName} — ${vehicle} (${service}) on ${date}. ` +
        `Our team will call ${phone} to confirm your free paint inspection.`;

      form.hidden = true;
      successPanel.hidden = false;
      successPanel.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        form.reset();
        form.hidden = false;
        successPanel.hidden = true;
        document.getElementById("full-name").focus();
      });
    }
  }

  // 8. GSAP clip-path image reveals + staggered line typography
  if (!prefersReducedMotion && typeof window.gsap !== "undefined") {
    const gsap = window.gsap;
    if (typeof window.ScrollTrigger !== "undefined") {
      gsap.registerPlugin(window.ScrollTrigger);
    }

    gsap.from(".hero-line", {
      yPercent: 105,
      opacity: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });

    if (typeof window.ScrollTrigger !== "undefined") {
      document.querySelectorAll(".clip-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: "inset(100% 0% 0% 0%)", opacity: 0.4 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            opacity: 1,
            duration: 1.0,
            ease: "power3.inOut",
            clearProps: "clipPath,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              once: true,
            },
          }
        );
      });

      document.querySelectorAll(".line-reveal").forEach((el) => {
        gsap.from(el, {
          yPercent: 100,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        });
      });

      document.querySelectorAll(".reveal-up").forEach((el) => {
        gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.7,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
        });
      });
    }
  }
})();
