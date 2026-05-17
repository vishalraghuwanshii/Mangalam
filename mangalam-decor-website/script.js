document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const header = document.getElementById("site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const scrollTopButton = document.querySelector(".scroll-top");
  const floatingWhatsApp = document.querySelector(".floating-whatsapp");

  const setBodyScrollLock = (locked) => {
    body.classList.toggle("no-scroll", locked);
  };

  const handlePageScroll = () => {
    if (header) {
      header.classList.toggle("scrolled", window.scrollY > 80);
    }

    if (scrollTopButton) {
      scrollTopButton.classList.toggle("is-visible", window.scrollY > 400);
    }
  };

  handlePageScroll();
  window.addEventListener("scroll", handlePageScroll, { passive: true });

  // Mobile navigation menu.
  const openMobileMenu = () => {
    if (!header || !menuToggle || !mobileMenu) return;
    header.classList.add("menu-open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
    mobileMenu.setAttribute("aria-hidden", "false");
    setBodyScrollLock(true);
  };

  const closeMobileMenu = () => {
    if (!header || !menuToggle || !mobileMenu) return;
    header.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    mobileMenu.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".lightbox.is-open")) {
      setBodyScrollLock(false);
    }
  };

  if (menuToggle) {
    menuToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      if (header && header.classList.contains("menu-open")) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (!header || !header.classList.contains("menu-open")) return;
    const clickedOverlay = event.target === mobileMenu;
    const clickedOutsideHeader = !header.contains(event.target);
    if (clickedOverlay || clickedOutsideHeader) {
      closeMobileMenu();
    }
  });

  document.querySelectorAll(".mobile-link").forEach((link) => {
    link.addEventListener("click", closeMobileMenu);
  });

  // Smooth internal navigation with fixed-header offset.
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      closeMobileMenu();

      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });

      if (history.pushState) {
        history.pushState(null, "", href);
      }
    });
  });

  if (scrollTopButton) {
    scrollTopButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Active section highlighting.
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const observedSections = Array.from(document.querySelectorAll(".section-observed"));

  const setActiveNavLink = (sectionId) => {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${sectionId}`;
      link.classList.toggle("active", isActive);
    });
  };

  if ("IntersectionObserver" in window && observedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNavLink(entry.target.id);
          }
        });
      },
      {
        root: null,
        rootMargin: "-38% 0px -55% 0px",
        threshold: 0
      }
    );

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  // Scroll reveal animations.
  const animatedElements = Array.from(document.querySelectorAll(".animate-on-scroll"));

  if ("IntersectionObserver" in window && animatedElements.length) {
    const animationObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    animatedElements.forEach((element) => animationObserver.observe(element));
  } else {
    animatedElements.forEach((element) => element.classList.add("is-visible"));
  }

  // Portfolio filtering.
  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
  const portfolioItems = Array.from(document.querySelectorAll(".portfolio-item"));
  const emptyState = document.getElementById("portfolio-empty");
  let activePortfolioFilter = "all";
  let filterTransitionTimer = null;

  const matchesActiveFilter = (item) => {
    return activePortfolioFilter === "all" || item.dataset.category === activePortfolioFilter;
  };

  const getFilteredPortfolioItems = () => portfolioItems.filter(matchesActiveFilter);

  const applyPortfolioFilter = (filter) => {
    activePortfolioFilter = filter;
    let visibleCount = 0;

    if (filterTransitionTimer) {
      window.clearTimeout(filterTransitionTimer);
    }

    filterButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === filter);
    });

    portfolioItems.forEach((item) => {
      const shouldShow = matchesActiveFilter(item);
      item.dataset.visible = String(shouldShow);

      if (shouldShow) {
        visibleCount += 1;
        item.classList.remove("is-hidden");
        window.requestAnimationFrame(() => {
          item.classList.remove("is-filtering-out");
        });
      } else {
        item.classList.add("is-filtering-out");
      }
    });

    filterTransitionTimer = window.setTimeout(() => {
      portfolioItems.forEach((item) => {
        if (item.dataset.visible === "false") {
          item.classList.add("is-hidden");
        }
      });
    }, 300);

    if (emptyState) {
      emptyState.hidden = visibleCount !== 0;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => applyPortfolioFilter(button.dataset.filter || "all"));
  });

  // Lightbox for portfolio gallery.
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.querySelector(".lightbox-img");
  const lightboxCaptionCategory = document.querySelector(".lightbox-caption span");
  const lightboxCaptionTitle = document.querySelector(".lightbox-caption strong");
  const lightboxClose = document.querySelector(".lightbox-close");
  const lightboxPrev = document.querySelector(".lightbox-prev");
  const lightboxNext = document.querySelector(".lightbox-next");
  let currentLightboxItems = [];
  let currentLightboxIndex = 0;
  let previousFocusedElement = null;

  const preloadAdjacentImages = () => {
    if (!currentLightboxItems.length) return;
    const previousIndex = (currentLightboxIndex - 1 + currentLightboxItems.length) % currentLightboxItems.length;
    const nextIndex = (currentLightboxIndex + 1) % currentLightboxItems.length;
    [previousIndex, nextIndex].forEach((index) => {
      const item = currentLightboxItems[index];
      const src = item?.dataset.full || item?.querySelector("img")?.src;
      if (src) {
        const preloadImage = new Image();
        preloadImage.src = src;
      }
    });
  };

  const updateLightbox = () => {
    const item = currentLightboxItems[currentLightboxIndex];
    if (!item || !lightboxImage) return;

    const image = item.querySelector("img");
    const imageSrc = item.dataset.full || image?.src || "";
    const imageAlt = image?.alt || item.dataset.title || "Mangalam Decor portfolio image";

    lightboxImage.src = imageSrc;
    lightboxImage.alt = imageAlt;

    if (lightboxCaptionCategory) {
      lightboxCaptionCategory.textContent = item.dataset.label || "";
    }

    if (lightboxCaptionTitle) {
      lightboxCaptionTitle.textContent = item.dataset.title || "";
    }

    preloadAdjacentImages();
  };

  const openLightbox = (item) => {
    if (!lightbox || !item) return;

    currentLightboxItems = getFilteredPortfolioItems();
    currentLightboxIndex = currentLightboxItems.indexOf(item);

    if (currentLightboxIndex < 0) {
      currentLightboxItems = portfolioItems;
      currentLightboxIndex = currentLightboxItems.indexOf(item);
    }

    if (currentLightboxIndex < 0) return;

    previousFocusedElement = document.activeElement;
    updateLightbox();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    setBodyScrollLock(true);

    if (lightboxClose) {
      lightboxClose.focus();
    }
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (!header || !header.classList.contains("menu-open")) {
      setBodyScrollLock(false);
    }

    if (previousFocusedElement && typeof previousFocusedElement.focus === "function") {
      previousFocusedElement.focus();
    }
  };

  const showPreviousImage = () => {
    if (!currentLightboxItems.length) return;
    currentLightboxIndex = (currentLightboxIndex - 1 + currentLightboxItems.length) % currentLightboxItems.length;
    updateLightbox();
  };

  const showNextImage = () => {
    if (!currentLightboxItems.length) return;
    currentLightboxIndex = (currentLightboxIndex + 1) % currentLightboxItems.length;
    updateLightbox();
  };

  portfolioItems.forEach((item) => {
    item.addEventListener("click", () => {
      if (!matchesActiveFilter(item)) return;
      openLightbox(item);
    });

    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (matchesActiveFilter(item)) {
          openLightbox(item);
        }
      }
    });
  });

  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", showPreviousImage);
  if (lightboxNext) lightboxNext.addEventListener("click", showNextImage);

  const trapLightboxFocus = (event) => {
    if (!lightbox || !lightbox.classList.contains("is-open") || event.key !== "Tab") return;

    const focusable = Array.from(
      lightbox.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((element) => !element.hasAttribute("disabled") && element.offsetParent !== null);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // Testimonial slider.
  const testimonialShell = document.querySelector(".testimonial-shell");
  const testimonialViewport = document.getElementById("testimonial-viewport");
  const testimonialTrack = document.getElementById("testimonial-track");
  const testimonialSlides = Array.from(document.querySelectorAll(".testimonial-card"));
  const testimonialDots = Array.from(document.querySelectorAll("#testimonial-dots button"));
  const testimonialPrev = document.querySelector(".slider-prev");
  const testimonialNext = document.querySelector(".slider-next");
  let testimonialIndex = 0;
  let testimonialTimer = null;
  let testimonialsPaused = false;
  let touchStartX = 0;

  const updateTestimonialSlider = () => {
    if (!testimonialTrack || !testimonialViewport || !testimonialSlides.length) return;

    const targetSlide = testimonialSlides[testimonialIndex];
    const maxOffset = Math.max(0, testimonialTrack.scrollWidth - testimonialViewport.clientWidth);
    const offset = Math.min(targetSlide.offsetLeft, maxOffset);

    testimonialTrack.style.transform = `translateX(-${offset}px)`;

    testimonialDots.forEach((dot, index) => {
      dot.classList.toggle("active", index === testimonialIndex);
      dot.setAttribute("aria-current", index === testimonialIndex ? "true" : "false");
    });
  };

  const goToTestimonial = (index) => {
    if (!testimonialSlides.length) return;
    testimonialIndex = (index + testimonialSlides.length) % testimonialSlides.length;
    updateTestimonialSlider();
  };

  const startTestimonialTimer = () => {
    if (testimonialTimer || !testimonialSlides.length) return;
    testimonialTimer = window.setInterval(() => {
      if (!testimonialsPaused) {
        goToTestimonial(testimonialIndex + 1);
      }
    }, 5000);
  };

  const stopTestimonialTimer = () => {
    if (testimonialTimer) {
      window.clearInterval(testimonialTimer);
      testimonialTimer = null;
    }
  };

  if (testimonialPrev) {
    testimonialPrev.addEventListener("click", () => goToTestimonial(testimonialIndex - 1));
  }

  if (testimonialNext) {
    testimonialNext.addEventListener("click", () => goToTestimonial(testimonialIndex + 1));
  }

  testimonialDots.forEach((dot, index) => {
    dot.addEventListener("click", () => goToTestimonial(index));
  });

  if (testimonialShell) {
    testimonialShell.addEventListener("mouseenter", () => {
      testimonialsPaused = true;
    });
    testimonialShell.addEventListener("mouseleave", () => {
      testimonialsPaused = false;
    });
  }

  if (testimonialViewport) {
    testimonialViewport.addEventListener(
      "touchstart",
      (event) => {
        touchStartX = event.changedTouches[0].clientX;
      },
      { passive: true }
    );

    testimonialViewport.addEventListener(
      "touchend",
      (event) => {
        const touchEndX = event.changedTouches[0].clientX;
        const deltaX = touchStartX - touchEndX;

        if (Math.abs(deltaX) > 50) {
          goToTestimonial(testimonialIndex + (deltaX > 0 ? 1 : -1));
        }
      },
      { passive: true }
    );
  }

  window.addEventListener("resize", updateTestimonialSlider);
  updateTestimonialSlider();
  startTestimonialTimer();

  // FAQ accordion, single-open mode.
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));

  const closeFaqItem = (item) => {
    const question = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");
    item.classList.remove("is-open");
    if (question) question.setAttribute("aria-expanded", "false");
    if (answer) answer.style.maxHeight = "0px";
  };

  const openFaqItem = (item) => {
    const question = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");
    item.classList.add("is-open");
    if (question) question.setAttribute("aria-expanded", "true");
    if (answer) answer.style.maxHeight = `${answer.scrollHeight}px`;
  };

  faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");
    if (!question) return;

    question.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      faqItems.forEach(closeFaqItem);
      if (!isOpen) {
        openFaqItem(item);
      }
    });
  });

  window.addEventListener("resize", () => {
    faqItems.forEach((item) => {
      if (!item.classList.contains("is-open")) return;
      const answer = item.querySelector(".faq-answer");
      if (answer) answer.style.maxHeight = `${answer.scrollHeight}px`;
    });
  });

  // Floating WhatsApp remains present on mobile and desktop.
  const syncFloatingWhatsApp = () => {
    if (!floatingWhatsApp) return;
    if (window.innerWidth < 768) {
      floatingWhatsApp.style.display = "inline-flex";
    } else {
      floatingWhatsApp.style.display = "";
    }
  };

  syncFloatingWhatsApp();
  window.addEventListener("resize", syncFloatingWhatsApp);

  const loadMoreButton = document.getElementById("load-more-work");
  if (loadMoreButton) {
    loadMoreButton.addEventListener("click", () => {
      applyPortfolioFilter("all");
      const contactSection = document.getElementById("contact");
      if (contactSection) {
        const top = contactSection.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: "smooth" });
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
      closeLightbox();
    }

    if (lightbox && lightbox.classList.contains("is-open")) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showPreviousImage();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        showNextImage();
      }

      trapLightboxFocus(event);
    }
  });

  window.addEventListener("beforeunload", stopTestimonialTimer);
});
