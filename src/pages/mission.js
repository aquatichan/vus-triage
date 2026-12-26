/* Page 1: the claim, the helix, and the line that must not be missed. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, A = global.VUSAnalysis, core = global.VUSTriage;

  VUS.pages.mission = {
    title: "Mission",
    mount: function (root, ctx) {
      var store = ctx.store, order = A.priorityOrder();
      var facts = A.facts();
      var band = facts.policies[2], always = facts.policies[0];

      var name = h("p", { class: "case-name" });
      var note = h("p", { class: "notice", role: "status" });
      var reasons = h("div");
      var open = h("a", { class: "go" });
      var restore = h("button", { type: "button", text: "Put the clues back", onclick: function () { store.resetCase(store.get().caseId); note.textContent = ""; } });
      var helix = VUS.helix({
        onRemove: function (code) {
          store.toggle(store.get().caseId, code);
          note.textContent = VUS.SHORT[code] + " taken off.";
        },
      });

      function stepCase(by) {
        note.textContent = "";
        var at = order.indexOf(store.get().caseId);
        store.setCase(order[(at + by + order.length) % order.length]);
      }

      root.appendChild(h("section", { class: "mission" },
        h("div", { class: "poster" },
          h("h1", { class: "anchor", tabindex: "-1", text: "This tool says \u201cnot sure\u201d instead of guessing about gene changes." }),
          h("p", { class: "full" }, "Many genetic test results come back as a ", h("b", { text: "variant of uncertain significance (VUS)" }),
            ": a change in a gene that there is not yet enough evidence to call harmful or harmless."),
          h("p", { class: "full" }, "VUS Triage is a learning prototype for students and people training to weigh that evidence. Open a case, add or remove clues, and see when it will answer."),
          h("p", { class: "go-row" }, open, h("a", { class: "plain", href: "#/coverage", text: "See how well it does" }), h("a", { class: "plain", href: "#/real", text: "Check against real expert reviews" })),
          h("p", { class: "proof" }, h("b", { text: core.percent(band.accuracyWhenAnswered) }), h("span", { text:
            "of its answers are right. It answers only " + core.percent(band.coverage) + " of cases (" + VUS.num(band.answered) + " of " + VUS.num(facts.records.length) +
            " made-up test variants). Forced to answer all of them, " + core.percent(always.accuracyWhenAnswered) + " are right." })),
          h("p", { class: "full" }, "This is common: about 86% of single-letter protein changes (missense variants) in the public ClinVar database were uncertain in August 2023 ", VUS.cite(5), ". Instead of a bare “uncertain”, this shows why it cannot answer and which clue would settle it."),
          h("p", { class: "warn" }, "Practice cases are synthetic; one page uses public ClinGen data. Never use a VUS, or this tool, to make a medical decision ", VUS.cite(1, 5), ".")),
        h("div", { class: "helix-stage" },
          h("div", { class: "stepper" },
            h("button", { type: "button", "aria-label": "Previous case", text: "←", onclick: function () { stepCase(-1); } }),
            name,
            h("button", { type: "button", "aria-label": "Next case", text: "→", onclick: function () { stepCase(1); } })),
          helix.element,
          reasons,
          h("p", { class: "helix-note" }, "Each bar is one clue about the gene change. Red (+) points toward harmful, blue (−) toward harmless. Press one to take it off."),
          h("p", { class: "helix-tools" }, restore), note)));

      return {
        update: function () {
          var v = store.caseOf(store.get().caseId), r = A.judge(v);
          document.body.dataset.state = r.status;
          name.textContent = v.id + " in " + v.gene;
          open.textContent = "Open " + v.id;
          open.href = "#/case/" + v.id;
          restore.hidden = !v.edited;
          helix.update(r);
          VUS.clear(reasons);
          if (r.abstain) reasons.appendChild(VUS.reasonColumns(A.reasons(r, v.gene)));
          VUS.announce(v.id + ": " + A.CALL[r.status] + ", " + core.percent(r.posterior));
        },
        key: function (event) {
          if (event.key === "ArrowLeft") { stepCase(-1); return true; }
          if (event.key === "ArrowRight") { stepCase(1); return true; }
          return false;
        },
      };
    },
  };
})(window);
