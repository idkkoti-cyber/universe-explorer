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

  /* ---------- Звёздное небо на canvas + метеоры ---------- */
  (function initStars() {
    var canvas = $("#stars");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var stars = [];
    var meteors = [];
    var width = 0;
    var height = 0;
    var rafId = null;
    var lastTime = 0;
    var dpr = 1;
    var nextMeteorAt = 0;

    var PALETTE = [
      "255, 255, 255",
      "255, 255, 255",
      "255, 255, 255",
      "170, 215, 255",
      "255, 214, 170",
      "208, 188, 255",
    ];

    function rand(min, max) {
      return min + Math.random() * (max - min);
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(90, Math.min(320, Math.round((width * height) / 8200)));
      stars = [];
      for (var i = 0; i < count; i++) {
        var bright = Math.random();
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.35 + Math.pow(Math.random(), 2.2) * 1.7,
          a: rand(0.25, 0.85),
          speed: rand(0.4, 1.7),
          phase: Math.random() * Math.PI * 2,
          color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          flare: bright > 0.86,
        });
      }
    }

    function spawnMeteor(now) {
      var fromLeft = Math.random() > 0.5;
      var angle = fromLeft ? rand(0.32, 0.62) : Math.PI - rand(0.32, 0.62);
      var speed = rand(430, 720);
      var life = rand(0.7, 1.2);
      meteors.push({
        x: fromLeft ? rand(-0.05, 0.5) * width : rand(0.5, 1.05) * width,
        y: rand(-0.05, 0.3) * height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: life,
        ttl: life,
        len: rand(90, 170),
      });
      nextMeteorAt = now + rand(3000, 7500);
    }

    function draw(time, dt) {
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

        if (s.flare) {
          ctx.beginPath();
          ctx.fillStyle =
            "rgba(" + s.color + ", " + (alpha * 0.15).toFixed(3) + ")";
          ctx.arc(s.x, s.y, s.r * 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle =
            "rgba(" + s.color + ", " + (alpha * 0.32).toFixed(3) + ")";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(s.x - s.r * 3.8, s.y);
          ctx.lineTo(s.x + s.r * 3.8, s.y);
          ctx.moveTo(s.x, s.y - s.r * 3.8);
          ctx.lineTo(s.x, s.y + s.r * 3.8);
          ctx.stroke();
        }
      }

      if (reduceMotion) return;

      if (time > nextMeteorAt && meteors.length < 2) {
        spawnMeteor(time);
      }

      for (var m = meteors.length - 1; m >= 0; m--) {
        var me = meteors[m];
        me.x += me.vx * dt;
        me.y += me.vy * dt;
        me.ttl -= dt;
        if (me.ttl <= 0) {
          meteors.splice(m, 1);
          continue;
        }
        var fade = Math.min(1, (me.life - me.ttl) * 7, me.ttl * 1.6);
        var speed = Math.sqrt(me.vx * me.vx + me.vy * me.vy) || 1;
        var tx = me.x - (me.vx / speed) * me.len;
        var ty = me.y - (me.vy / speed) * me.len;
        var grad = ctx.createLinearGradient(me.x, me.y, tx, ty);
        grad.addColorStop(0, "rgba(255, 255, 255, " + (0.92 * fade).toFixed(3) + ")");
        grad.addColorStop(
          0.25,
          "rgba(170, 220, 255, " + (0.5 * fade).toFixed(3) + ")"
        );
        grad.addColorStop(1, "rgba(170, 220, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(me.x, me.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }

    function loop(time) {
      var dt = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
      lastTime = time;
      draw(time, dt);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    build();
    if (reduceMotion) {
      draw(0, 0);
    } else {
      nextMeteorAt =
        (window.performance ? window.performance.now() : 0) + 1800;
      start();
    }

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        build();
        if (reduceMotion) draw(0, 0);
      }, 150);
    });

    doc.addEventListener("visibilitychange", function () {
      if (reduceMotion) return;
      if (doc.hidden) stop();
      else start();
    });
  })();

  /* ---------- Шапка, прогресс прокрутки, мобильное меню ---------- */
  var header = $("#site-header");
  var progressBar = $("#scroll-progress-bar");
  var scrollTicking = false;

  function updateScroll() {
    scrollTicking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    if (progressBar) {
      var root = doc.documentElement;
      var max = root.scrollHeight - window.innerHeight;
      var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScroll);
  }

  updateScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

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

  /* ---------- Появление блоков при прокрутке (Web Animations API) ---------- */
  (function initReveal() {
    var elements = $$("[data-reveal]");
    if (!elements.length) return;

    function parseDelay(el) {
      var raw =
        el.style.getPropertyValue("--reveal-delay") ||
        el.getAttribute("data-reveal-delay") ||
        "0";
      var value = parseFloat(raw);
      return isNaN(value) ? 0 : value;
    }

    function reveal(el) {
      if (el.classList.contains("is-visible")) return;
      el.classList.add("is-visible");
      if (reduceMotion || typeof el.animate !== "function") return;
      el.animate(
        [
          { opacity: 0, transform: "translateY(28px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 800,
          delay: parseDelay(el),
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        }
      );
    }

    if (reduceMotion || !("IntersectionObserver" in window)) {
      elements.forEach(reveal);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          obs.unobserve(entry.target);
          reveal(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  })();

  /* ---------- Точечная подсветка карточек за курсором ---------- */
  (function initSpotlight() {
    if (reduceMotion) return;
    if (
      !window.matchMedia ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    $$(".spotlight").forEach(function (el) {
      var pending = false;
      var mx = 50;
      var my = 0;

      function apply() {
        pending = false;
        el.style.setProperty("--mx", mx + "%");
        el.style.setProperty("--my", my + "%");
      }

      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mx = Math.round(((event.clientX - rect.left) / rect.width) * 100);
        my = Math.round(((event.clientY - rect.top) / rect.height) * 100);
        if (!pending) {
          pending = true;
          window.requestAnimationFrame(apply);
        }
      });
    });
  })();

  /* ---------- Лёгкий параллакс сцены в hero ---------- */
  (function initHeroParallax() {
    var hero = $("#hero");
    var visual = hero && $(".hero-visual", hero);
    if (!hero || !visual || reduceMotion) return;
    if (
      !window.matchMedia ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }

    var targetX = 0;
    var targetY = 0;
    var curX = 0;
    var curY = 0;
    var raf = null;

    function tick() {
      curX += (targetX - curX) * 0.09;
      curY += (targetY - curY) * 0.09;
      visual.style.setProperty("--px", curX.toFixed(3));
      visual.style.setProperty("--py", curY.toFixed(3));
      if (
        Math.abs(targetX - curX) > 0.002 ||
        Math.abs(targetY - curY) > 0.002
      ) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    }

    function kick() {
      if (raf === null) raf = window.requestAnimationFrame(tick);
    }

    hero.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.max(
        -1,
        Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2)
      );
      targetY = Math.max(
        -1,
        Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2)
      );
      kick();
    });

    hero.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      kick();
    });
  })();

  /* ---------- Галерея: полноэкранный просмотр ---------- */
  (function initLightbox() {
    var lightbox = $("#lightbox");
    if (!lightbox) return;

    var image = $("#lb-img");
    var caption = $("#lb-caption");
    var textEl = $("#lb-text");
    var tagEl = $("#lb-tag");
    var counter = $("#lb-counter");
    var prevBtn = $("#lb-prev");
    var nextBtn = $("#lb-next");
    var thumbsEl = $("#lb-thumbs");
    var closeBtn = $(".lb-close", lightbox);

    var shots = [
      {
        slug: "earth-meadow",
        tag: "Прогулка",
        title: "Утро на зелёной планете",
        text: "Травы, цветы, хвойные деревья и горы вдалеке — вид от первого лица.",
        alt: "Зелёная лужайка с высокими травами и цветами, хвойные деревья и горные вершины под облачным небом",
      },
      {
        slug: "space-earth",
        tag: "Космос",
        title: "Земля у другой звезды",
        text: "Голубая планета, её луна и соседние миры на фоне туманности.",
        alt: "Голубая планета, похожая на Землю, с луной и другими планетами на фоне сине-розовой туманности",
      },
      {
        slug: "saturn",
        tag: "Газовый гигант",
        title: "Властелин колец",
        text: "Золотистый газовый гигант с ледяными кольцами в сиянии туманности.",
        alt: "Золотистый газовый гигант с широкими кольцами на фоне сине-розовой туманности",
      },
      {
        slug: "blackhole",
        tag: "Чёрная дыра",
        title: "Чёрная дыра",
        text: "Фотонное кольцо, джеты и яркий аккреционный диск.",
        alt: "Чёрная дыра: тёмный центр, окружённый ярким оранжево-жёлтым аккреционным диском",
      },
      {
        slug: "jupiter",
        tag: "Газовый гигант",
        title: "Полосатый гигант",
        text: "Оранжевые пояса, вихри и маленькие спутники.",
        alt: "Оранжево-бежевый полосатый газовый гигант с небольшими спутниками на фоне туманности",
      },
      {
        slug: "ocean-planet",
        tag: "Планета",
        title: "Океанический мир",
        text: "Планета-океан с зелёными островами и маленькой луной.",
        alt: "Сине-зелёная планета-океан с облаками и маленькой луной на фоне туманности",
      },
      {
        slug: "volcano-planet",
        tag: "Планета",
        title: "Раскалённый мир",
        text: "Лавовые разломы, пепел и спутник в чёрном небе.",
        alt: "Тёмная планета с раскалёнными оранжевыми разломами и полосатым спутником на фоне туманности",
      },
      {
        slug: "gas-giant-blue",
        tag: "Газовый гигант",
        title: "Ледяной гигант",
        text: "Сине-фиолетовые полосы и розовое сияние у полюса.",
        alt: "Сине-фиолетовый полосатый газовый гигант с розовым сиянием на фоне туманности",
      },
      {
        slug: "alien-ridge",
        tag: "Прогулка",
        title: "Хребет на краю света",
        text: "Крутые скалы чужой планеты под глубоким синим небом.",
        alt: "Светлые скалистые хребты чужой планеты под глубоким синим небом — вид от первого лица",
      },
      {
        slug: "landscape",
        tag: "Прогулка",
        title: "Планеты, по которым можно гулять",
        text: "Леса, озёра, цветы и облака — вид от первого лица.",
        alt: "Зелёная планета: холмы, хвойные деревья, полевые цветы и озеро под облачным небом",
      },
      {
        slug: "planet",
        tag: "Газовый гигант",
        title: "Газовые гиганты и кольца",
        text: "У каждой планеты свой климат, узоры и атмосфера.",
        alt: "Полосатый газовый гигант с кольцами на фоне сине-розовой туманности",
      },
    ];

    var current = 0;
    var lastFocus = null;

    function fullSrc(slug) {
      return "assets/img/" + slug + ".jpg";
    }

    function buildThumbs() {
      if (!thumbsEl) return;
      shots.forEach(function (shot, index) {
        var btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "lb-thumb";
        btn.setAttribute(
          "aria-label",
          "Открыть кадр " + (index + 1) + ": " + shot.title
        );

        var pic = doc.createElement("picture");
        var source = doc.createElement("source");
        source.type = "image/webp";
        source.srcset = "assets/img/" + shot.slug + "-sm.webp";
        var img = doc.createElement("img");
        img.src = "assets/img/" + shot.slug + "-sm.jpg";
        img.alt = "";
        img.width = 86;
        img.height = 54;
        img.loading = "lazy";
        img.decoding = "async";
        pic.appendChild(source);
        pic.appendChild(img);
        btn.appendChild(pic);

        btn.addEventListener("click", function () {
          current = index;
          render();
        });
        thumbsEl.appendChild(btn);
      });
    }

    function preload(index) {
      var shot = shots[(index + shots.length) % shots.length];
      if (!shot) return;
      var pre = new Image();
      pre.src = fullSrc(shot.slug);
    }

    function render() {
      var shot = shots[current];
      if (!shot) return;

      image.src = fullSrc(shot.slug);
      image.alt = shot.alt;
      if (caption) caption.textContent = shot.title;
      if (textEl) textEl.textContent = shot.text;
      if (tagEl) tagEl.textContent = shot.tag;
      if (counter) counter.textContent = current + 1 + " / " + shots.length;

      if (thumbsEl) {
        var thumbs = $$(".lb-thumb", thumbsEl);
        thumbs.forEach(function (thumb, index) {
          var active = index === current;
          thumb.classList.toggle("is-active", active);
          if (active) thumb.setAttribute("aria-current", "true");
          else thumb.removeAttribute("aria-current");
        });
        var activeThumb = thumbs[current];
        if (activeThumb && thumbsEl.scrollWidth > thumbsEl.clientWidth + 4) {
          var box = thumbsEl.getBoundingClientRect();
          var chip = activeThumb.getBoundingClientRect();
          var left =
            thumbsEl.scrollLeft +
            (chip.left - box.left) -
            (box.width - chip.width) / 2;
          left = Math.max(0, left);
          if (typeof thumbsEl.scrollTo === "function") {
            thumbsEl.scrollTo({
              left: left,
              behavior: reduceMotion ? "auto" : "smooth",
            });
          } else {
            thumbsEl.scrollLeft = left;
          }
        }
      }

      preload(current + 1);
      preload(current - 1);
    }

    function open(index) {
      current = (index + shots.length) % shots.length;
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

    buildThumbs();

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
