/* ==========================================================================
   Universe Explorer — интерактив сайта
   Без внешних зависимостей. Работает и при открытии файла напрямую (file://).
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var $ = function (selector, ctx) {
    return (ctx || doc).querySelector(selector);
  };
  var $$ = function (selector, ctx) {
    return Array.prototype.slice.call((ctx || doc).querySelectorAll(selector));
  };
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Год в подвале ---------- */
  var yearEl = $("#year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Тост ---------- */
  var toastEl = $("#toast");
  var toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2300);
  }

  /* ---------- Звёздное небо на canvas ---------- */
  (function initStars() {
    var canvas = $("#stars");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var stars = [];
    var width = 0;
    var height = 0;
    var rafId = null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function build() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(70, Math.min(230, Math.round((width * height) / 9500)));
      stars = [];
      for (var i = 0; i < count; i++) {
        var tint = Math.random();
        var color =
          tint > 0.88
            ? "255, 214, 170"
            : tint > 0.68
            ? "170, 215, 255"
            : "255, 255, 255";
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.25 + 0.35,
          a: Math.random() * 0.55 + 0.25,
          speed: Math.random() * 1.3 + 0.4,
          phase: Math.random() * Math.PI * 2,
          color: color,
        });
      }
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var twinkle = reduceMotion
          ? 1
          : 0.72 + 0.28 * Math.sin(time * 0.001 * s.speed + s.phase);
        var alpha = s.a * twinkle;
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + s.color + ", " + alpha.toFixed(3) + ")";
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.3) {
          ctx.beginPath();
          ctx.fillStyle =
            "rgba(" + s.color + ", " + (alpha * 0.14).toFixed(3) + ")";
          ctx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function loop(time) {
      draw(time);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (rafId === null) rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    build();
    if (reduceMotion) {
      draw(0);
    } else {
      start();
    }

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        build();
        draw(window.performance ? window.performance.now() : 0);
      }, 150);
    });

    doc.addEventListener("visibilitychange", function () {
      if (reduceMotion) return;
      if (doc.hidden) stop();
      else start();
    });
  })();

  /* ---------- Шапка и мобильное меню ---------- */
  var header = $("#site-header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var burger = $("#burger");
  var nav = $("#primary-nav");

  function setNav(open) {
    if (!nav || !burger) return;
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    doc.body.classList.toggle("nav-open", open);
  }

  if (burger && nav) {
    burger.addEventListener("click", function () {
      setNav(!nav.classList.contains("is-open"));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNav(false);
    });

    doc.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (event.target.closest("#primary-nav") || event.target.closest("#burger")) {
        return;
      }
      setNav(false);
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setNav(false);
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980 && nav.classList.contains("is-open")) {
        setNav(false);
      }
    });
  }

  /* ---------- Подсветка активного пункта меню ---------- */
  (function initScrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var links = $$('#primary-nav a[href^="#"]:not(.btn)');
    var pairs = [];
    links.forEach(function (link) {
      var section = doc.querySelector(link.getAttribute("href"));
      if (section) pairs.push({ link: link, section: section });
    });
    if (!pairs.length) return;

    function setCurrent(id) {
      pairs.forEach(function (pair) {
        if (pair.section.id === id) pair.link.setAttribute("aria-current", "true");
        else pair.link.removeAttribute("aria-current");
      });
    }

    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    pairs.forEach(function (pair) {
      spy.observe(pair.section);
    });
  })();

  /* ---------- Определение платформы и кнопка в hero ---------- */
  var FILES = {
    android: {
      href: "files/UniverseExplorer-v67-android.apk",
      label: "Скачать для Android",
    },
    windows: {
      href: "files/UniverseExplorer-v67-windows-x64.zip",
      label: "Скачать для Windows",
    },
    linux: {
      href: "files/UniverseExplorer-v67-linux-x64.tar.gz",
      label: "Скачать для Linux",
    },
  };

  function detectPlatform() {
    var ua = navigator.userAgent || "";
    var platform =
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      "";
    var touchMac = /Mac/i.test(platform) && navigator.maxTouchPoints > 1;

    if (/Android/i.test(ua)) return "android";
    if (/iPhone|iPad|iPod/i.test(ua) || touchMac) return "ios";
    if (/CrOS/i.test(ua)) return "other";
    if (/Win/i.test(platform) || /Windows/i.test(ua)) return "windows";
    if (/Linux|X11/i.test(platform) || /Linux|X11/i.test(ua)) return "linux";
    return "other";
  }

  (function initPlatform() {
    var platform = detectPlatform();
    var heroBtn = $("[data-hero-download]");
    var heroLabel = $("#hero-download-label");

    if (FILES[platform]) {
      var file = FILES[platform];
      if (heroBtn) {
        heroBtn.setAttribute("href", file.href);
        heroBtn.setAttribute("download", "");
      }
      if (heroLabel) heroLabel.textContent = file.label;
      var card = doc.querySelector('.platform[data-platform="' + platform + '"]');
      if (card) card.classList.add("is-recommended");
    } else if (platform === "ios") {
      if (heroLabel) heroLabel.textContent = "Выбрать версию для скачивания";
      var note = $("#ios-note");
      if (note) note.hidden = false;
    }
  })();

  /* ---------- Копирование контрольных сумм ---------- */
  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () {
            resolve(true);
          },
          function () {
            resolve(fallbackCopy(text));
          }
        );
        return;
      }
      resolve(fallbackCopy(text));
    });
  }

  function fallbackCopy(text) {
    try {
      var area = doc.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      doc.body.appendChild(area);
      area.select();
      var ok = doc.execCommand("copy");
      doc.body.removeChild(area);
      return ok;
    } catch (error) {
      return false;
    }
  }

  doc.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-copy]");
    if (!btn) return;
    copyText(btn.getAttribute("data-copy") || "").then(function (ok) {
      if (ok) {
        btn.classList.add("is-copied");
        showToast("Контрольная сумма скопирована");
        window.setTimeout(function () {
          btn.classList.remove("is-copied");
        }, 1800);
      } else {
        showToast("Не удалось скопировать — выделите сумму вручную");
      }
    });
  });

  /* ---------- Вкладки «Компьютер / Телефон» ---------- */
  (function initTabs() {
    var tabs = $$(".tab");
    if (!tabs.length) return;

    function activate(tab, focus) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
        var panel = doc.getElementById(item.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activate(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          next = (index + 1) % tabs.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          next = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = tabs.length - 1;
        }
        if (next !== null) {
          event.preventDefault();
          activate(tabs[next], true);
        }
      });
    });
  })();

  /* ---------- Появление блоков при прокрутке ---------- */
  (function initReveal() {
    var elements = $$("[data-reveal]");
    if (!elements.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      elements.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  })();

  /* ---------- Галерея: полноэкранный просмотр ---------- */
  (function initLightbox() {
    var lightbox = $("#lightbox");
    if (!lightbox) return;

    var image = $("#lb-img");
    var caption = $("#lb-caption");
    var counter = $("#lb-counter");
    var prevBtn = $("#lb-prev");
    var nextBtn = $("#lb-next");
    var closeBtn = $(".lb-close", lightbox);

    var shots = [
      {
        src: "assets/img/landscape.jpg",
        alt: "Зелёная планета: холмы, хвойные деревья, полевые цветы и озеро под облачным небом",
        title: "Планеты, по которым можно гулять",
        text: "Леса, озёра, цветы и облака — вид от первого лица.",
      },
      {
        src: "assets/img/planet.jpg",
        alt: "Полосатый газовый гигант с кольцами на фоне сине-розовой туманности",
        title: "Газовые гиганты и кольца",
        text: "У каждой планеты свой климат, узоры и атмосфера.",
      },
      {
        src: "assets/img/blackhole.jpg",
        alt: "Чёрная дыра: тёмный центр, окружённый ярким оранжево-жёлтым аккреционным диском",
        title: "Чёрная дыра",
        text: "Фотонное кольцо, джеты и детализированный аккреционный диск.",
      },
    ];

    var current = 0;
    var lastFocus = null;

    function render() {
      var shot = shots[current];
      image.src = shot.src;
      image.alt = shot.alt;
      caption.textContent = shot.title + " — " + shot.text;
      counter.textContent = current + 1 + " / " + shots.length;
    }

    function open(index) {
      current = index;
      lastFocus = doc.activeElement;
      render();
      lightbox.hidden = false;
      doc.body.classList.add("lb-open");
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      lightbox.hidden = true;
      doc.body.classList.remove("lb-open");
      image.removeAttribute("src");
      image.alt = "";
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    function step(direction) {
      current = (current + direction + shots.length) % shots.length;
      render();
    }

    $$(".shot").forEach(function (button) {
      button.addEventListener("click", function () {
        open(Number(button.getAttribute("data-shot")) || 0);
      });
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target.closest("[data-close]")) close();
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        step(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        step(1);
      });
    }

    doc.addEventListener("keydown", function (event) {
      if (lightbox.hidden) return;
      if (event.key === "Escape") {
        close();
      } else if (event.key === "ArrowLeft") {
        step(-1);
      } else if (event.key === "ArrowRight") {
        step(1);
      } else if (event.key === "Tab") {
        var focusable = $$("button", lightbox);
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && doc.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    /* Свайпы на телефоне */
    var startX = 0;
    var startY = 0;
    var startTime = 0;

    lightbox.addEventListener(
      "touchstart",
      function (event) {
        if (event.touches.length !== 1) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        startTime = Date.now();
      },
      { passive: true }
    );

    lightbox.addEventListener(
      "touchend",
      function (event) {
        if (!event.changedTouches || !event.changedTouches.length) return;
        var dx = event.changedTouches[0].clientX - startX;
        var dy = event.changedTouches[0].clientY - startY;
        var dt = Date.now() - startTime;
        if (dt > 650 || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) {
          return;
        }
        step(dx < 0 ? 1 : -1);
      },
      { passive: true }
    );
  })();
})();
