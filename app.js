/* Paolo Calderone — index page
   Small, hand-written, no dependencies. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Page ready: the name slides up once fonts are in --------------------- */
  function ready() {
    document.documentElement.classList.add("is-ready");
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(ready);
    setTimeout(ready, 900);
  } else {
    window.addEventListener("load", ready);
  }

  /* Clock ---------------------------------------------------------------- */
  var clockEl = document.getElementById("clock");

  if (clockEl) {
    var fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });

    var tick = function () {
      clockEl.textContent = fmt.format(new Date());
    };

    tick();
    setInterval(tick, 15000);
  }

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Header: solid after the hero, hidden while scrolling down ------------- */
  var header = document.querySelector(".top");
  var progressBar = document.querySelector(".progress i");
  var lastY = window.scrollY;

  function onScroll() {
    var y = window.scrollY;

    if (header) {
      header.classList.toggle("is-solid", y > 40);
      if (y > lastY && y > 240) {
        header.classList.add("is-hidden");
      } else {
        header.classList.remove("is-hidden");
      }
    }

    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(y / max, 1) : 0;
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }

    lastY = y;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Reveals -------------------------------------------------------------- */
  var revealables = document.querySelectorAll(".reveal, .entries");

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealer = new IntersectionObserver(
      function (rows) {
        rows.forEach(function (row) {
          if (row.isIntersecting) {
            row.target.classList.add("is-in");
            revealer.unobserve(row.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );

    revealables.forEach(function (el) {
      revealer.observe(el);
    });
  } else {
    revealables.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  /* Section nav state ---------------------------------------------------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
  var sections = navLinks
    .map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(
      function (rows) {
        rows.forEach(function (row) {
          if (!row.isIntersecting) return;
          navLinks.forEach(function (a) {
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + row.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    sections.forEach(function (s) {
      spy.observe(s);
    });
  }

  /* Cursor --------------------------------------------------------------- */
  var cursor = document.querySelector(".cursor");

  if (cursor && finePointer && !reduceMotion) {
    var ring = cursor.querySelector(".cursor__ring");
    var dot = cursor.querySelector(".cursor__dot");
    var mx = window.innerWidth / 2;
    var my = window.innerHeight / 2;
    var rx = mx;
    var ry = my;
    var shown = false;

    window.addEventListener("pointermove", function (e) {
      mx = e.clientX;
      my = e.clientY;

      if (!shown) {
        shown = true;
        rx = mx;
        ry = my;
        cursor.classList.add("is-live");
      }

      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0) translate(-50%,-50%)";
    });

    (function loop() {
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();

    document.addEventListener("pointerover", function (e) {
      var hot = e.target.closest("a, button");
      cursor.classList.toggle("is-hot", Boolean(hot));
    });

    document.addEventListener("pointerleave", function () {
      cursor.classList.remove("is-live");
      shown = false;
    });
  }

  /* Floating preview over the index -------------------------------------- */
  var preview = document.querySelector(".preview");
  var previewImg = preview ? preview.querySelector("img") : null;

  if (preview && previewImg && finePointer && !reduceMotion) {
    var px = 0;
    var py = 0;
    var tx = 0;
    var ty = 0;
    var visible = false;

    var follow = function () {
      px += (tx - px) * 0.12;
      py += (ty - py) * 0.12;
      preview.style.left = px + "px";
      preview.style.top = py + "px";
      requestAnimationFrame(follow);
    };

    document.querySelectorAll(".entry__link").forEach(function (link) {
      link.addEventListener("pointerenter", function (e) {
        var src = link.getAttribute("data-preview");
        if (!src) return;

        if (previewImg.getAttribute("src") !== src) {
          previewImg.setAttribute("src", src);
        }

        tx = px = e.clientX;
        ty = py = e.clientY;
        preview.classList.add("is-on");
        visible = true;
      });

      link.addEventListener("pointermove", function (e) {
        tx = e.clientX;
        ty = e.clientY;
      });

      link.addEventListener("pointerleave", function () {
        preview.classList.remove("is-on");
        visible = false;
      });
    });

    follow();
  }

  /* Magnetic contact link ------------------------------------------------ */
  var cta = document.querySelector(".contact__cta");

  if (cta && finePointer && !reduceMotion) {
    var label = cta.querySelector(".contact__cta-label");

    cta.addEventListener("pointermove", function (e) {
      var r = cta.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      label.style.transform = "translate(" + (dx * 10).toFixed(2) + "px," + (dy * 6).toFixed(2) + "px)";
    });

    cta.addEventListener("pointerleave", function () {
      label.style.transform = "";
    });
  }

  /* Hero waveform -------------------------------------------------------- */
  var canvas = document.querySelector(".hero__wave");

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var w = 0;
    var h = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pointer = { x: 0.5, y: 0.5, active: false };
    var start = performance.now();

    var size = function () {
      var rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (draw) draw(performance.now());
    };

    var draw;

    window.addEventListener("resize", size);

    window.addEventListener("pointermove", function (e) {
      pointer.x = e.clientX / window.innerWidth;
      pointer.y = e.clientY / window.innerHeight;
      pointer.active = true;
    });

    var draw = function (now) {
      var t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      var rows = 4;
      var step = Math.max(4, w / 320);

      for (var r = 0; r < rows; r++) {
        var baseY = h * (0.12 + r * 0.062);
        var amp = 9 + r * 4;
        var accent = r === 1;

        ctx.beginPath();

        for (var x = 0; x <= w; x += step) {
          var nx = x / w;
          var env = Math.sin(nx * Math.PI);
          var near = pointer.active ? Math.max(0, 1 - Math.abs(nx - pointer.x) * 3) : 0.25;
          var y =
            baseY +
            Math.sin(nx * 17 + t * (0.8 + r * 0.14)) * amp * env * (0.45 + near * 1.6) +
            Math.sin(nx * 43 - t * 0.55) * amp * 0.3 * env +
            (pointer.active ? (pointer.y - 0.35) * 26 * env : 0);

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        if (accent) {
          ctx.strokeStyle = "rgba(201, 242, 79, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.shadowColor = "rgba(201, 242, 79, 0.55)";
          ctx.shadowBlur = 16;
        } else {
          ctx.strokeStyle = "rgba(239, 236, 227, " + (0.09 + r * 0.025) + ")";
          ctx.lineWidth = 1;
          ctx.shadowBlur = 0;
        }

        ctx.stroke();
      }

      ctx.shadowBlur = 0;
    };

    size();

    if (!reduceMotion) {
      var loop = function (now) {
        draw(now);
        requestAnimationFrame(loop);
      };

      requestAnimationFrame(loop);
    }
  }
})();
