/* Hash router, the persistent top bar, and keyboard shortcuts. */
(function (global) {
  "use strict";
  var VUS = global.VUS;
  if (!VUS || !global.VUSStore || !global.VUSAnalysis) return; // index.html shows the load message

  var PAGES = ["mission", "queue", "case", "calibration", "coverage", "method", "export", "real"];
  var app = document.getElementById("app");
  var storage = null;
  try { storage = global.localStorage; } catch (e) { /* blocked: the session just is not saved */ }
  var store = global.VUSStore({ storage: storage });
  var current = null, route = null;

  function parse(hash) {
    if (hash === "" || hash === "#" || hash === "#/") return { page: "mission" };
    if (hash.indexOf("#/") !== 0) return null;
    var parts = hash.slice(2).split("/");
    var page = parts[0], arg = parts[1];
    try { arg = arg && decodeURIComponent(arg); } catch (e) { /* keep it as typed */ }
    return PAGES.indexOf(page) > 0 ? { page: page, arg: arg } : { page: "mission" };
  }

  function href(page) {
    if (page === "mission") return "#/";
    return page === "case" ? "#/case/" + store.get().caseId : "#/" + page;
  }
  function go(hash) {
    if (global.location.hash === hash || (hash === "#/" && global.location.hash === "")) render(false);
    else global.location.hash = hash;
  }

  var links = Array.prototype.slice.call(document.querySelectorAll("nav a[data-page]"));
  function nav() {
    links.forEach(function (link) {
      var page = link.dataset.page;
      link.href = href(page);
      if (route && route.page === page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function render(moveFocus) {
    var next = parse(global.location.hash);
    if (!next) return;
    if (current && current.destroy) current.destroy();
    current = null;
    route = next;
    VUS.clear(app);
    document.body.dataset.page = route.page;
    document.getElementById("data-label").textContent = (route.page === "real" ? "Real public data on this page." : "Synthetic cases. One page uses public ClinGen data.") + " Not for clinical use.";
    delete document.body.dataset.state;
    var page = VUS.pages[route.page];
    var view = page.mount(app, { store: store, arg: route.arg, go: go });
    current = view;
    view.update();
    store.visit(route.page);
    nav();
    document.title = page.title + " | VUS Triage";
    if (moveFocus) {
      global.scrollTo(0, 0);
      var heading = app.querySelector("h1[tabindex]");
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  store.subscribe(function () {
    if (!current) return;
    current.update();
    nav();
  });

  var tour = VUS.createTour(store, go);
  document.getElementById("tour-start").addEventListener("click", tour.start);
  document.querySelector(".skip").addEventListener("click", function (event) {
    event.preventDefault();
    document.getElementById("main").focus();
  });

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    var target = event.target;
    if (event.key === "Escape" && tour.isActive()) { tour.stop(); return; }
    // Native controls keep their own arrow and typing behaviour.
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;
    if (event.key >= "1" && event.key <= "8") {
      go(href(PAGES[Number(event.key) - 1]));
      return;
    }
    if (current && current.key && current.key(event)) event.preventDefault();
  });

  global.addEventListener("hashchange", function () { render(true); });
  render(false);
  global.VUSReady = true;
})(window);
