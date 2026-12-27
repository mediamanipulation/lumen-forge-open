/* Lumen Forge manual: theme, the contents drawer, search, clips and the print page.
   Loaded in <head> so a remembered theme applies before the page paints. No dependencies, and it
   works from file:// (the search index is search-index.js, which sets window.MANUAL_INDEX). */
(function () {
  "use strict";

  // ---------- theme ----------
  var KEY = "lumen.manual.theme";
  var root = document.documentElement;
  function loadTheme() {
    try {
      var v = window.localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch (e) {
      return null;
    }
  }
  function saveTheme(v) {
    try {
      window.localStorage.setItem(KEY, v);
    } catch (e) {
      /* storage blocked: the choice lasts for this page only */
    }
  }
  function systemDark() {
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function theme() {
    return root.getAttribute("data-theme") || (systemDark() ? "dark" : "light");
  }
  var saved = loadTheme();
  if (saved) root.setAttribute("data-theme", saved);

  function each(sel, fn, scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fn);
  }

  function themeButton() {
    var btn = document.querySelector(".theme-btn");
    if (!btn) return;
    function label() {
      var text = theme() === "dark" ? "Switch to the light theme" : "Switch to the dark theme";
      btn.setAttribute("aria-label", text);
      btn.title = text;
    }
    label();
    btn.addEventListener("click", function () {
      var next = theme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      saveTheme(next);
      label();
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) mq.addEventListener("change", label);
    }
  }

  // ---------- the contents drawer (under 800 px) ----------
  function drawer() {
    var body = document.body;
    var btn = document.querySelector(".menu-btn");
    var scrim = document.querySelector(".scrim");
    var side = document.querySelector(".sidebar");
    if (!btn || !side) return;
    function set(open) {
      body.classList.toggle("nav-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (scrim) scrim.hidden = !open;
    }
    btn.addEventListener("click", function () {
      set(!body.classList.contains("nav-open"));
    });
    if (scrim) scrim.addEventListener("click", function () { set(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && body.classList.contains("nav-open")) {
        set(false);
        btn.focus();
      }
    });
    side.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) set(false);
    });
    // Keep the current chapter in view in a long contents list.
    var cur = side.querySelector('.nav [aria-current="page"]');
    if (cur && cur.offsetTop > side.clientHeight - 80) side.scrollTop = cur.offsetTop - side.clientHeight / 3;
  }

  // ---------- search ----------
  function norm(s) {
    return String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  }
  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function search() {
    var input = document.querySelector(".search-input");
    var box = document.querySelector(".search-results");
    var nav = document.querySelector(".nav");
    if (!input || !box) return;
    var prepared = null;
    function index() {
      if (!prepared) {
        prepared = (window.MANUAL_INDEX || []).map(function (e, i) {
          return { e: e, i: i, h: norm(e.heading), t: norm(e.title), x: norm(e.text) };
        });
      }
      return prepared;
    }
    function find(words) {
      var out = [];
      index().forEach(function (p) {
        var score = 0;
        for (var k = 0; k < words.length; k++) {
          var w = words[k];
          if (p.h.indexOf(w) >= 0) score += 10;
          else if (p.t.indexOf(w) >= 0) score += 4;
          else if (p.x.indexOf(w) >= 0) score += 1;
          else return;
        }
        out.push({ p: p, score: score });
      });
      out.sort(function (a, b) {
        return b.score - a.score || a.p.i - b.p.i;
      });
      return out.slice(0, 30);
    }
    function snippet(p, words) {
      var text = p.e.text;
      var at = -1;
      for (var k = 0; k < words.length && at < 0; k++) at = p.x.indexOf(words[k]);
      if (at < 0) return text.length > 140 ? text.slice(0, 140).replace(/\s+\S*$/, "") + "…" : text;
      var start = Math.max(0, at - 50);
      if (start > 0) start = text.indexOf(" ", start) + 1 || start;
      var end = Math.min(text.length, at + 110);
      if (end < text.length) {
        var sp = text.lastIndexOf(" ", end);
        if (sp > at) end = sp;
      }
      return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
    }
    function highlighted(el, text, words) {
      var re = new RegExp("(" + words.map(escapeRe).join("|") + ")", "i");
      text.split(new RegExp("(" + words.map(escapeRe).join("|") + ")", "gi")).forEach(function (part) {
        if (!part) return;
        if (re.test(part) && part.length <= 80) {
          var m = document.createElement("mark");
          m.textContent = part;
          el.appendChild(m);
        } else el.appendChild(document.createTextNode(part));
      });
    }
    function span(cls, text, words) {
      var s = document.createElement("span");
      s.className = cls;
      if (words) highlighted(s, text, words);
      else s.textContent = text;
      return s;
    }
    function show() {
      var q = input.value.trim();
      box.textContent = "";
      if (!q) {
        box.hidden = true;
        if (nav) nav.hidden = false;
        return;
      }
      var words = norm(q).split(/\s+/).filter(Boolean);
      var found = find(words);
      box.hidden = false;
      if (nav) nav.hidden = true;
      var count = document.createElement("p");
      count.className = "search-count";
      count.textContent = found.length
        ? found.length + (found.length === 1 ? " result" : found.length === 30 ? " or more results" : " results")
        : "Nothing found for “" + q + "”.";
      box.appendChild(count);
      if (!found.length) return;
      var ol = document.createElement("ol");
      found.forEach(function (r) {
        var e = r.p.e;
        var a = document.createElement("a");
        a.href = e.page + ".html" + (e.slug ? "#" + e.slug : "");
        a.appendChild(span("r-head", e.heading, words));
        if (e.heading !== e.title) a.appendChild(span("r-page", e.title));
        a.appendChild(span("r-snip", snippet(r.p, words), words));
        var li = document.createElement("li");
        li.appendChild(a);
        ol.appendChild(li);
      });
      box.appendChild(ol);
    }
    input.addEventListener("input", show);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var first = box.querySelector("a");
        if (first) window.location.href = first.href;
      } else if (e.key === "Escape" && input.value) {
        e.stopPropagation();
        input.value = "";
        show();
      }
    });
    if (input.value) show();
  }

  // ---------- clips: play while on screen, unless the reader asks for reduced motion ----------
  function clips() {
    var vids = Array.prototype.slice.call(document.querySelectorAll("figure.shot video"));
    if (!vids.length) return;
    var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function apply(v) {
      if (mq && mq.matches) {
        v.controls = true;
        if (!v.paused) v.pause();
      } else if (v.onScreen) {
        v.controls = false;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.controls = false;
        if (!v.paused) v.pause();
      }
    }
    vids.forEach(function (v) {
      v.muted = true;
      v.onScreen = false;
      apply(v);
    });
    if (!("IntersectionObserver" in window)) {
      vids.forEach(function (v) { v.controls = true; });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          en.target.onScreen = en.isIntersecting;
          apply(en.target);
        });
      },
      { threshold: 0.25 }
    );
    vids.forEach(function (v) { io.observe(v); });
    if (mq && mq.addEventListener) mq.addEventListener("change", function () { vids.forEach(apply); });
  }

  // ---------- print.html: ?only=front | ?only=<chapter id>, ?pages={"id": n} ----------
  function book() {
    var q;
    try {
      q = new URLSearchParams(window.location.search);
    } catch (e) {
      return;
    }
    var only = q.get("only");
    if (only) {
      var front = only === "front";
      each(".front", function (el) { if (!front) el.parentNode.removeChild(el); });
      each("section.chapter", function (el) { if (front || el.id !== only) el.parentNode.removeChild(el); });
    }
    var pages = q.get("pages");
    if (pages) {
      var map = null;
      try {
        map = JSON.parse(pages);
      } catch (e) {
        map = null;
      }
      if (map) {
        each(".pg[data-for]", function (s) {
          var n = map[s.getAttribute("data-for")];
          s.textContent = n == null ? "" : String(n);
        });
      }
    }
  }

  function start() {
    if (document.body.classList.contains("book")) book();
    themeButton();
    drawer();
    search();
    clips();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
