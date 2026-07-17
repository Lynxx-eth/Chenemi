/* ============================================================
   CHENEMI CHRISTIE — shared interactions
   ============================================================ */
(function () {
  "use strict";

  /* ---- Nav scroll state ---- */
  const nav = document.querySelector(".nav");
  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle("scrolled", window.scrollY > 40);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  const burger = document.querySelector(".burger");
  const links = document.querySelector(".nav-links");
  if (burger && links) {
    burger.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      burger.classList.toggle("open", open);
      document.body.style.overflow = open ? "hidden" : "";
    });
    links.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        links.classList.remove("open");
        burger.classList.remove("open");
        document.body.style.overflow = "";
      })
    );
  }

  /* ---- Scroll reveal ---- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

  /* ---- Count-up stats ---- */
  const nums = document.querySelectorAll("[data-count]");
  if (nums.length) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = parseFloat(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const dur = 1600;
        let start = null;
        const step = (t) => {
          if (!start) start = t;
          const p = Math.min((t - start) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = target % 1 ? (target * eased).toFixed(1) : Math.floor(target * eased);
          el.textContent = val + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        cio.unobserve(el);
      });
    }, { threshold: 0.6 });
    nums.forEach((n) => cio.observe(n));
  }

  /* ---- Timeline active dot ---- */
  const tlItems = document.querySelectorAll(".tl-item");
  if (tlItems.length) {
    const tio = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle("on", e.isIntersecting));
    }, { threshold: 0.6 });
    tlItems.forEach((i) => tio.observe(i));
  }

  /* ---- Year in footer ---- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = "2026"));

  /* ---- Lightbox ---- */
  // Collect every artwork tile that holds a real image and isn't a nav link
  const tiles = Array.from(document.querySelectorAll(".artwork")).filter(
    (a) => a.tagName !== "A" && a.querySelector(".art-img")
  );
  if (tiles.length) {
    const items = tiles.map((t) => {
      const img = t.querySelector(".art-img");
      const meta = t.querySelector(".meta");
      return {
        src: img.getAttribute("src"),
        title: meta ? (meta.querySelector("h4") || {}).textContent || "" : img.alt || "",
        sub: meta ? (meta.querySelector("span") || {}).textContent || "" : "",
      };
    });

    // Build overlay once
    const lb = document.createElement("div");
    lb.className = "lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.innerHTML =
      '<button class="lb-close" aria-label="Close">&times;</button>' +
      '<div class="lb-stage">' +
        '<button class="lb-btn lb-prev" aria-label="Previous">&#8249;</button>' +
        '<img alt="">' +
        '<button class="lb-btn lb-next" aria-label="Next">&#8250;</button>' +
      "</div>" +
      '<div class="lb-cap"><span></span><h4></h4></div>' +
      '<div class="lb-count"></div>';
    document.body.appendChild(lb);

    const lbImg = lb.querySelector("img");
    const lbTitle = lb.querySelector(".lb-cap h4");
    const lbSub = lb.querySelector(".lb-cap span");
    const lbCount = lb.querySelector(".lb-count");
    let idx = 0;

    const show = (i) => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      lbImg.src = it.src;
      lbImg.alt = it.title;
      lbTitle.textContent = it.title;
      lbSub.textContent = it.sub;
      lbCount.textContent = idx + 1 + " / " + items.length;
    };
    const open = (i) => {
      show(i);
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
    };
    const close = () => {
      lb.classList.remove("open");
      document.body.style.overflow = "";
    };

    tiles.forEach((t, i) => {
      t.classList.add("zoomable");
      t.style.pointerEvents = "auto";
      t.addEventListener("click", () => open(i));
    });

    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", (e) => { e.stopPropagation(); show(idx - 1); });
    lb.querySelector(".lb-next").addEventListener("click", (e) => { e.stopPropagation(); show(idx + 1); });
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lb-stage")) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
    });
  }
})();
