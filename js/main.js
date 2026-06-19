/* NovaVolt advertorial — runtime behaviors.
 * Ported from the source page's inline scripts:
 *   1. inject today's date into #last-updated
 *   2. inject the current year into every .yr span
 *   3. lazy-load .lazy[data-src] media (portrait feature videos) via
 *      IntersectionObserver, with a native loading="lazy" fallback for images.
 */
(function () {
  "use strict";

  // 1. Article dates — en-US long form (e.g. "June 20, 2026").
  //    "Last Updated" = today; "Published" = 2 days before today (rolls
  //    months/years correctly via Date arithmetic).
  function fmtLong(d) {
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }
  var updated = document.getElementById("last-updated");
  if (updated) updated.textContent = fmtLong(new Date());

  var published = document.getElementById("published-date");
  if (published) {
    var pub = new Date();
    pub.setDate(pub.getDate() - 2);
    published.textContent = fmtLong(pub);
  }

  // 2. Copyright year
  document.querySelectorAll(".yr").forEach(function (e) {
    e.textContent = String(new Date().getFullYear());
  });

  // 3. Lazy media: native loading=lazy for images + IntersectionObserver for video & fallback
  var lazy = document.querySelectorAll(".lazy[data-src]");
  if (!lazy.length) return;
  var nativeLazy = "loading" in HTMLImageElement.prototype;
  var io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries, observer) {
            for (var j = 0; j < entries.length; j++) {
              if (entries[j].isIntersecting) {
                reveal(entries[j].target);
                observer.unobserve(entries[j].target);
              }
            }
          },
          { rootMargin: "300px 0px" },
        )
      : null;

  function reveal(el) {
    el.src = el.getAttribute("data-src");
    el.removeAttribute("data-src");
    el.classList.remove("lazy");
    if (el.tagName === "VIDEO") {
      try {
        el.load();
        var p = el.play();
        if (p && p.catch) p.catch(function () {});
      } catch (x) {}
    }
  }

  for (var i = 0; i < lazy.length; i++) {
    var el = lazy[i];
    if (el.tagName === "IMG" && nativeLazy) {
      reveal(el);
    } else if (io) {
      io.observe(el);
    } else {
      reveal(el);
    }
  }
})();

/* Sticky bottom CTA — appear once the reader passes 30% scroll depth,
 * vanish again once the footer scrolls into view. */
(function () {
  "use strict";
  var cta = document.getElementById("floatCta");
  if (!cta) return;
  var footer = document.querySelector(".site-footer");
  var hasIO = footer && "IntersectionObserver" in window;

  var pastThreshold = false;
  var footerVisible = false;

  function render() {
    var show = pastThreshold && !footerVisible;
    cta.classList.toggle("is-visible", show);
    cta.setAttribute("aria-hidden", show ? "false" : "true");
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var docEl = document.documentElement;
      var max =
        (docEl.scrollHeight || document.body.scrollHeight) - window.innerHeight;
      var progress = max > 0 ? window.scrollY / max : 0;
      pastThreshold = progress >= 0.3;
      /* fallback when IntersectionObserver is unavailable: treat the last
         ~12% of the page as the footer zone and hide there. */
      if (!hasIO) footerVisible = progress >= 0.88;
      render();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  if (hasIO) {
    var io = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].target === footer) {
            footerVisible = entries[i].isIntersecting;
            render();
          }
        }
      },
      { threshold: 0 },
    );
    io.observe(footer);
  }

  onScroll();
})();
