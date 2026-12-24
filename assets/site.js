(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) { return JSON.parse(localStorage.getItem(k) || "null"); } localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; }

  /* Menu */
  var burger = $("#burger"), nav = $("#nav");
  if (burger && nav) {
    var toggle = function (open) { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", open ? "true" : "false"); };
    burger.addEventListener("click", function () { toggle(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) { toggle(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { toggle(false); burger.focus(); } });
    document.addEventListener("click", function (e) { if (!e.target.closest(".site-head")) { toggle(false); } });
  }

  /* Email links are put together in the browser. */
  $$(".eml").forEach(function (a) { a.setAttribute("href", "mai" + "lto:" + atob(a.getAttribute("data-a")) + String.fromCharCode(64) + atob(a.getAttribute("data-b"))); });

  /* Notices that stop being true on a date remove themselves. */
  $$("[data-until]").forEach(function (n) { if (Date.now() > Date.parse(n.getAttribute("data-until"))) { n.hidden = true; } });

  /* Growth calculator */
  var c = $("#custSlider"), v = $("#valSlider");
  if (c && v) {
    var money = function (n) { return n >= 1e6 ? "$" + (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? "$" + Math.round(n / 1e3) + "K" : "$" + Math.round(n).toLocaleString("en-US"); };
    var calc = function () {
      var a = +c.value, b = +v.value;
      $("#custVal").textContent = a; $("#valVal").textContent = "$" + b.toLocaleString("en-US");
      $("#outMonth").textContent = money(a * b * 52 / 12); $("#outYear").textContent = money(a * b * 52); $("#outCust").textContent = (a * 52).toLocaleString("en-US");
      c.style.setProperty("--p", (a - 1) / 24 * 100 + "%"); v.style.setProperty("--p", (b - 50) / 4950 * 100 + "%");
      v.setAttribute("aria-valuetext", "$" + b);
      var g = $("#leadForm [name=customers_goal]"); if (g && calc.live) { g.value = a <= 5 ? "1 to 5" : a <= 10 ? "5 to 10" : a <= 20 ? "10 to 20" : "20 or more"; }
      calc.live = true;
    };
    c.addEventListener("input", calc); v.addEventListener("input", calc); calc();
  }

  /* Festival checklist: filter, tick, remember on this device */
  var list = $("#checklist");
  if (list) {
    var KEY = "bco-jan27", done = store(KEY) || {}, pick = $("#biz");
    var count = function () {
      var shown = $$("li", list).filter(function (l) { return !l.hidden; }), n = shown.filter(function (l) { return $("input", l).checked; }).length;
      $("#checkCount").textContent = n + " of " + shown.length + " done"; $("#checkBar").style.setProperty("width", (shown.length ? n / shown.length * 100 : 0) + "%");
    };
    var filter = function () {
      $$("li", list).forEach(function (l) { var f = l.getAttribute("data-for"); l.hidden = pick.value !== "all" && f && f.split(" ").indexOf(pick.value) < 0; });
      store(KEY + "-biz", pick.value); count();
    };
    $$("input[type=checkbox]", list).forEach(function (b) { b.checked = !!done[b.id]; b.addEventListener("change", function () { done[b.id] = b.checked; store(KEY, done); count(); }); });
    var saved = store(KEY + "-biz"); if (saved && $('option[value="' + String(saved).replace(/[^a-z]/g, "") + '"]', pick)) { pick.value = saved; }
    pick.addEventListener("change", filter); filter();
    $("#printList").addEventListener("click", function () { window.print(); });
  }

  /* Sign picker */
  var sp = $("#signPick");
  if (sp) {
    var show = function () { $$("[data-sign]").forEach(function (d) { d.hidden = d.getAttribute("data-sign") !== sp.value; }); };
    sp.addEventListener("change", show); show();
  }

  /* Cost helper: turns three answers into a scope, never a price */
  var ch = $("#scope");
  if (ch) {
    var T = {
      goal: { hold: 0, grow: 1, top: 2 }, comp: { few: 0, some: 1, crowded: 2 }, start: { known: 0, stalled: 1, fresh: 2 }
    };
    var size = [
      ["A few single tasks", "You may not need a campaign. Start with one or two a la carte tasks, check the effect, and stop there if it does the job."],
      ["A steady campaign", "Expect regular work each month: one or two pages improved or added, profile upkeep, reviews and a check on what changed."],
      ["A heavier campaign", "Expect several months of new pages, fixes and outreach. Before you sign with anyone, ask what gets done first and how you will both know it is working."]
    ];
    var first = {
      fresh: "First job: get the basics findable. A complete Business Profile, one clear page per service, and pages Google can index.",
      stalled: "First job: find out what is holding you back. Check Search Console for pages Google skipped and searches where you appear but nobody clicks.",
      known: "First job: protect what works. List the pages and searches that bring calls today, and do not change them without a reason."
    };
    var goals = { hold: "hold my position", grow: "get steady new customers", top: "go after the top spots" }, comps = { few: "a few competitors", some: "several active competitors", crowded: "a crowded field" }, starts = { fresh: "new or barely visible", stalled: "online for a while but stuck", known: "already showing up" };
    var val = function (n) { var r = $('input[name="' + n + '"]:checked', ch); return r ? r.value : ""; };
    var upd = function () {
      var g = val("goal"), k = val("comp"), s = val("start"); if (!g || !k || !s) { return; }
      var sum = T.goal[g] * 1.5 + T.comp[k] + T.start[s], i = sum <= 1.5 ? 0 : sum <= 4 ? 1 : 2;
      $("#scopeName").textContent = size[i][0]; $("#scopeText").textContent = size[i][1]; $("#scopeFirst").textContent = first[s]; $("#scopeOut").hidden = false;
      var m = $("#leadForm [name=scope]"); if (m) { m.value = "Goal: " + goals[g] + ". Competition: " + comps[k] + ". Starting point: " + starts[s] + ". Helper result: " + size[i][0] + "."; }
      var note = $("#scopeNote"); if (note) { note.hidden = false; note.textContent = "We will include your three answers: " + goals[g] + ", " + comps[k] + ", " + starts[s] + "."; }
    };
    ch.addEventListener("change", upd);
    var q = $("#beCost"), w = $("#beProfit"), be = function () {
      var a = +q.value, b = +w.value, o = $("#beOut");
      if (a > 0 && b > 0) { var n = Math.ceil(a / b); o.textContent = n.toLocaleString("en-US") + (n === 1 ? " extra customer" : " extra customers") + " a month to cover it. Anything past that is gain."; } else { o.textContent = "Enter both numbers to see the answer."; }
    };
    q.addEventListener("input", be); w.addEventListener("input", be);
  }

  /* Lead form */
  var form = $("#leadForm");
  if (form) {
    var shown = Date.now(), msg = $("#formMsg"), btn = $("[type=submit]", form), busy = false;
    $("[name=_jscheck]", form).value = "human-verified";
    var say = function (t, bad) { msg.textContent = t; msg.classList.toggle("bad", !!bad); };
    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) { return; }
      if ($("[name=_honey]", form).value) { return; }
      var need = $$("[required]", form), i;
      need.forEach(function (n) { n.removeAttribute("aria-invalid"); });
      for (i = 0; i < need.length; i++) {
        if (!String(need[i].value).trim()) { need[i].setAttribute("aria-invalid", "true"); need[i].focus(); say("Please fill in your name, email and phone.", true); return; }
      }
      var em = $("[name=email]", form), ph = $("[name=phone]", form);
      if (!/^\S+@\S+\.\S{2,}$/.test(em.value.trim())) { em.setAttribute("aria-invalid", "true"); em.focus(); say("Please check your email address.", true); return; }
      if (ph.value.replace(/\D/g, "").length < 10) { ph.setAttribute("aria-invalid", "true"); ph.focus(); say("Please enter a 10-digit phone number.", true); return; }
      if (Date.now() - shown < 3500) { say("Give the form a moment, then send again.", true); return; }
      $("[name=_timecheck]", form).value = ((Date.now() - shown) / 1000).toFixed(1);
      busy = true; btn.disabled = true; say("Sending...");
      var old = $(".lead-rescue", form); if (old) { old.remove(); }
      fetch(form.getAttribute("action"), { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) })
        .then(function (r) { return r.json().then(function (j) { return r.ok && j && String(j.success) === "true"; }, function () { return false; }); })
        .catch(function () { return false; })
        .then(function (ok) {
          busy = false; btn.disabled = false;
          if (ok) {
            form.reset(); $("[name=_jscheck]", form).value = "human-verified";
            say("Got it. You will typically hear back within 24 to 48 hours.");
            try { gtag("event", "generate_lead", { form_id: "leadForm" }); } catch (x) { }
          } else { say("That did not go through. Please try again, or call 1-800-481-8638.", true); }
        });
    });
  }
})();
