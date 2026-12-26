/*
 * The twenty evidence weights. Press to place or remove (mouse, touch or
 * keyboard); mouse and pen can also drag a weight onto the scale.
 */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, core = global.VUSTriage, signed = global.VUSAnalysis.signed;

  var SHORT = {
    PVS1: "Breaks the gene", PS1: "Known amino-acid change", PS2: "New in patient, confirmed", PS3: "Damaging in lab test",
    PS4: "More common in patients", PM1: "Key part of the protein", PM2: "Absent from population", PM5: "New change, known site",
    PM6: "New in patient, assumed", PP1: "Tracks with family", PP3: "Predicted damaging", PP4: "Symptoms fit this gene",
    BA1: "Over 5% frequency", BS1: "Too common for disease", BS2: "Seen in healthy adult", BS3: "Normal in lab test",
    BS4: "Does not track", BP1: "Wrong variant type", BP4: "Predicted harmless", BP7: "No change to the protein",
  };

  VUS.SHORT = SHORT;

  // options: { dropZone: Element, onToggle(code), onDrop(code) }
  VUS.tray = function (options) {
    var buttons = {}, order = [], endDrag = null;
    var lists = { benign: h("div", { class: "weights" }), pathogenic: h("div", { class: "weights" }) };
    var element = h("div", { class: "tray", role: "group", "aria-label": "Evidence weights. Press one to put it on the scale or take it off." },
      h("div", { class: "side benign" }, h("h2", { text: "Clues it is harmless (benign)" }), lists.benign),
      h("div", { class: "side pathogenic" }, h("h2", { text: "Clues it is harmful (pathogenic)" }), lists.pathogenic));

    Object.keys(core.EVIDENCE_CATALOG)
      .sort(function (a, b) { return (core.pointsFor(a) > 0) - (core.pointsFor(b) > 0); })
      .forEach(function (code) {
        var entry = core.EVIDENCE_CATALOG[code], points = core.pointsFor(code);
        var side = points > 0 ? "pathogenic" : "benign";
        var button = h("button", {
          type: "button", class: "card", "data-code": code, title: entry.label, tabindex: order.length ? "-1" : "0",
          "aria-label": code + ", " + SHORT[code] + ", " + Math.abs(points) + " points toward " + side,
          onclick: function () {
            if (button.dataset.dragged) { delete button.dataset.dragged; return; }
            options.onToggle(code);
          },
          onpointerdown: function (event) { startDrag(event, code, button, side); },
          onfocus: function () { rove(code); },
        }, h("b", { text: code }), h("span", { class: "pts", text: signed(points) }), h("span", { class: "name", text: SHORT[code] }));
        lists[side].appendChild(button);
        buttons[code] = button;
        order.push(code);
      });

    // One tab stop for the whole tray; arrows move inside it.
    function rove(code) {
      order.forEach(function (c) { buttons[c].tabIndex = c === code ? 0 : -1; });
    }
    element.addEventListener("keydown", function (event) {
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      var at = order.indexOf(event.target.dataset.code);
      if (!step || at < 0) return;
      event.preventDefault();
      buttons[order[(at + step + order.length) % order.length]].focus();
    });

    function startDrag(event, code, button, side) {
      delete button.dataset.dragged;
      if (event.pointerType === "touch" || event.button !== 0) return;
      var zone = options.dropZone, x = event.clientX, y = event.clientY, ghost = null;
      function over(e) {
        var r = zone.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      }
      function move(e) {
        if (!ghost) {
          if (Math.hypot(e.clientX - x, e.clientY - y) < 6) return;
          ghost = button.cloneNode(true);
          ghost.classList.add("ghost");
          ghost.setAttribute("aria-hidden", "true");
          ghost.style.width = button.offsetWidth + "px";
          document.body.appendChild(ghost);
          zone.dataset.target = side;
        }
        ghost.style.transform = "translate(" + (e.clientX - button.offsetWidth / 2) + "px," + (e.clientY - 24) + "px) rotate(-3deg)";
        zone.classList.toggle("over", over(e));
      }
      function cancel() {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        window.removeEventListener("keydown", escape);
        zone.classList.remove("over");
        delete zone.dataset.target;
        if (ghost) ghost.remove();
        endDrag = null;
      }
      function end(e) {
        var dragged = !!ghost;
        cancel();
        if (!dragged) return;
        button.dataset.dragged = "1"; // swallow the click that follows a drag
        setTimeout(function () { delete button.dataset.dragged; }, 0);
        if (e.type === "pointerup" && over(e)) options.onDrop(code);
      }
      function escape(e) { if (e.key === "Escape") end(e); }
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
      window.addEventListener("keydown", escape);
      endDrag = cancel;
    }

    return {
      element: element,
      update: function (evidence) {
        order.forEach(function (code) {
          var on = evidence.some(function (e) { return e.code === code; });
          buttons[code].setAttribute("aria-pressed", String(on));
          buttons[code].classList.toggle("clash", !on && core.excludedBy(code, evidence).length > 0);
        });
      },
      focus: function (code) { if (buttons[code]) buttons[code].focus({ preventScroll: true }); },
      destroy: function () { if (endDrag) endDrag(); },
    };
  };
})(window);
