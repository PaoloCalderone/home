/* Paolo Calderone — index page
   Small, hand-written, no dependencies. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Page ready: the name slides up once fonts are in --------------------- */
  function ready() {
    document.documentElement.classList.add("is-ready");
    document.querySelectorAll(".hero .reveal").forEach(function (el) {
      el.classList.add("is-in");
    });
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

  /* Index rows: accordion on small screens, direct link on desktop -------- */
  var compact = window.matchMedia("(max-width: 900px)");

  var loadLivePreview = function (frame, container, url, prop) {
    if (!frame || !container || !url) return;

    frame.style.setProperty(prop, (container.getBoundingClientRect().width / 1440).toFixed(4));

    if (frame.getAttribute("src") !== url) {
      frame.setAttribute("src", url);
    }
  };

  document.querySelectorAll(".entry__toggle").forEach(function (button) {
    button.addEventListener("click", function () {
      var entry = button.closest(".entry");

      if (!entry) return;

      if (compact.matches) {
        var open = !entry.classList.contains("is-open");
        entry.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));

        if (open) {
          var frame = entry.querySelector(".entry__thumb");
          loadLivePreview(frame, frame.parentNode, entry.getAttribute("data-url"), "--thumb-scale");
        }
      } else {
        window.open(entry.getAttribute("data-url"), "_blank", "noopener");
      }
    });
  });

  /* Floating preview over the index -------------------------------------- */
  var preview = document.querySelector(".preview");
  var previewFrame = preview ? preview.querySelector(".preview__frame") : null;

  if (preview && previewFrame && finePointer) {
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

    document.querySelectorAll(".entry__toggle").forEach(function (link) {
      link.addEventListener("pointerenter", function (e) {
        if (window.innerWidth <= 900) return;

        var entry = link.closest(".entry");
        if (!entry) return;

        loadLivePreview(previewFrame, preview, entry.getAttribute("data-url"), "--preview-scale");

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

  /* Background waveform -------------------------------------------------- */
  var canvas = document.querySelector(".bg-wave");

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var w = 0;
    var h = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var pointer = { x: 0, y: 0, active: false };
    var start = performance.now();
    var draw;

    var rows = 32;
    var linePositions = [];
    var rawGaps = [];
    var rawTotal = 0;
    var seed = 20261130;
    var span = 2.9;

    for (var i = 0; i < rows - 1; i++) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      var depth = i / (rows - 2);
      var raw = (0.25 + (seed / 4294967296) * 1.9) * (1 + depth * 0.3);
      rawGaps.push(raw);
      rawTotal += raw;
    }

    var minGap = 0.055;
    var extra = span - minGap * (rows - 1);
    var y = -0.25;

    linePositions.push(y);

    for (i = 0; i < rawGaps.length; i++) {
      y += minGap + (rawGaps[i] / rawTotal) * extra;
      linePositions.push(y);
    }

    var size = function () {
      w = canvas.clientWidth;
      h = canvas.clientHeight;

      if (w === 0 || h === 0) return;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (draw) draw(performance.now());
    };

    window.addEventListener("resize", size);

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () {
        size();
      });

      ro.observe(canvas);
    }

    window.addEventListener(
      "pointermove",
      function (e) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;

        if (reduceMotion && draw) draw(performance.now());
      },
      { passive: true }
    );

    draw = function (now) {
      var t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      var step = Math.max(4, w / 360);
      var radius = 270;
      var lime = [201, 242, 79];
      var intensities = [0.10, 0.22, 0.06, 0.16];
      var scrollShift = (window.scrollY / h) * 0.55;

      for (var r = 0; r < rows; r++) {
        var pos = linePositions[r] - scrollShift;

        if (pos < -0.08 || pos > 1.08) continue;

        var drift = Math.sin(t * (0.16 + r * 0.012) + r * 1.7) * (5 + r * 0.3);
        var baseY = h * pos + drift;
        var amp = 3 + (r % 4) * 1.2;

        var edgeFade = Math.sin(Math.max(0, Math.min(1, pos)) * Math.PI);
        var baseAlpha = intensities[r % intensities.length] * (0.4 + edgeFade * 0.6);
        var freq = 4 + (r % 5) * 1.3;
        var rowInfluence = 0;

        ctx.beginPath();

        for (var x = 0; x <= w; x += step) {
          var nx = x / w;
          var phase = t * (0.28 + r * 0.035);
          var wave =
            Math.sin(nx * freq + phase) * amp +
            Math.sin(nx * freq * 3.1 - phase * 0.7) * amp * 0.35;

          var dist = radius;
          var influence = 0;

          if (pointer.active) {
            var dx = x - pointer.x;
            var dy = baseY - pointer.y;
            dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < radius) {
              influence = Math.pow(1 - dist / radius, 2);

              if (influence > rowInfluence) rowInfluence = influence;
            }
          }

          var y =
            baseY +
            wave * (1 + influence * 3.4) +
            influence * Math.sin(dist * 0.03 - t * 2.2) * 7;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        var alpha = Math.min(baseAlpha * (1 + rowInfluence * 2.2), 0.55);
        ctx.strokeStyle = "rgba(" + lime[0] + "," + lime[1] + "," + lime[2] + "," + alpha.toFixed(3) + ")";
        ctx.lineWidth = baseAlpha >= 0.18 ? 1.2 : 1;

        if (baseAlpha >= 0.18) {
          ctx.shadowColor = "rgba(" + lime[0] + "," + lime[1] + "," + lime[2] + ",0.35)";
          ctx.shadowBlur = 10 + rowInfluence * 12;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.stroke();
      }

      ctx.shadowBlur = 0;
    };

    size();

    var loop = function (now) {
      draw(now);
      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
})();
