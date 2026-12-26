/* Page 3, the Case Room: evidence on a balance, and a gate that can slam. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, A = global.VUSAnalysis, core = global.VUSTriage;

  VUS.pages.case = {
    title: "Case Room",
    mount: function (root, ctx) {
      var store = ctx.store, id = ctx.arg || store.get().caseId, order = A.priorityOrder();
      if (!store.has(id)) {
        root.appendChild(h("section", { class: "missing" },
          h("h1", { tabindex: "-1", text: "No case called " + id }),
          h("p", null, "The queue holds SYN-Q01 to SYN-Q16."),
          h("p", null, h("a", { class: "go", href: "#/queue", text: "Back to the queue" }))));
        return { update: function () {} };
      }
      store.setCase(id);

      var at = order.indexOf(id);
      var verdict = h("p", { class: "verdict" }), why = h("p", { class: "why" });
      var gateWhy = h("div");
      var gate = h("div", { class: "gate", hidden: true }, h("p", { class: "verdict", text: "Not sure: a person should look" }), gateWhy);
      var posterior = h("p", { class: "posterior" }), tally = h("p", { class: "tally" });
      var scaleSvg = VUS.s("svg", { id: "scale", role: "img" });
      var scaleDesc = h("p", { class: "sr", id: "scale-desc" });
      scaleSvg.setAttribute("aria-describedby", "scale-desc");
      var wrap = h("div", { class: "scale-wrap" }, scaleSvg, scaleDesc);
      var next = h("p", { class: "next" }), notice = h("p", { class: "notice", role: "status" });

      var meterPath = h("i"), meterBenign = h("i"), meterText = h("p", { class: "meter-text" });
      var meter = h("div", { class: "meter" },
        h("h2", { text: "Do strong clues disagree?" }),
        h("div", { class: "meter-track", "aria-hidden": "true" },
          h("div", { class: "half benign" }, meterBenign, h("span", { class: "trigger" })),
          h("div", { class: "half pathogenic" }, meterPath, h("span", { class: "trigger" }))),
        meterText);

      var sum = h("p", { class: "formula" });
      var formula = h("div", { class: "math" },
        h("h2", { text: "How the score becomes a chance" }),
        sum,
        h("p", null, "Technical: odds 350", h("sup", { text: "points/8" }), ", prior 0.10 ", VUS.cite(2, 3), "."));

      var tray = VUS.tray({
        dropZone: wrap,
        onToggle: function (code) { say(code, store.toggle(id, code)); },
        onDrop: function (code) {
          if (!store.caseOf(id).evidence.some(function (e) { return e.code === code; })) say(code, store.toggle(id, code));
        },
      });
      function say(code, clash) {
        notice.textContent = clash.length ? code + " replaced " + clash.join(" and ") + ": one variant cannot carry both." : "";
      }

      var geneInputs = {};
      var genes = h("fieldset", { class: "genes" },
        h("legend", { text: "Try it in another gene. The number is that gene's average miss: 0 is perfect, and above 0.10 it will not answer." }),
        store.genes.map(function (gene) {
          var input = h("input", { type: "radio", name: "gene", value: gene, onchange: function () { notice.textContent = ""; store.setGene(id, gene); } });
          geneInputs[gene] = input;
          var ece = A.facts().eceOf[gene];
          input.setAttribute("aria-label", gene + ", calibration error " + ece.toFixed(3) + (A.facts().poor.indexOf(gene) >= 0 ? ", over the limit" : ""));
          return h("label", { class: A.facts().poor.indexOf(gene) >= 0 ? "over" : "" }, input,
            h("span", null, h("b", { text: gene.replace("SYN-", "") }), h("small", { text: ece.toFixed(3) })));
        }));

      var scale = global.VUSScale(scaleSvg, function (code) { say(code, store.toggle(id, code)); });
      function fit() { scale.resize(wrap.clientWidth || window.innerWidth); scale.set(last.items, last.points); }
      var last = A.judge(store.caseOf(id));

      root.appendChild(h("section", { class: "case-page" },
        h("div", { class: "case-bar" },
          h("a", { href: "#/case/" + order[(at + 15) % 16], class: "step", "aria-label": "Previous case in the queue", text: "←" }),
          h("h1", { tabindex: "-1", text: "Case " + id }),
          h("a", { href: "#/case/" + order[(at + 1) % 16], class: "step", "aria-label": "Next case in the queue", text: "→" }),
          h("p", { class: "place", text: (at + 1) + " of 16 by priority" + (at === 15 ? ", the last one" : "") })),
        h("div", { class: "call" },
          h("div", { class: "window" }, verdict, why, gate),
          h("div", { class: "readout" }, posterior, h("p", { text: "estimated chance this change is harmful" }), tally)),
        wrap,
        h("div", { class: "instruments" }, VUS.more("How the score works", meter, formula)),
        next, notice, tray.element,
        h("div", { class: "case-tools" },
          VUS.more("Try it in another gene", genes),
          h("div", { class: "actions" },
            h("button", { type: "button", text: "Reset this case", onclick: function () { notice.textContent = ""; store.resetCase(id); } }),
            h("button", { type: "button", text: "Clear the scale", onclick: function () { notice.textContent = ""; store.clearCase(id); } }),
            h("a", { class: "plain", href: "#/export", text: "See it in the report" })))));

      fit();
      window.addEventListener("resize", fit);

      var lastState = null;
      var CALLED = "Outside the not-sure range, clues agree, gene scores reliable";

      function hint(code, remove) {
        return h("button", { type: "button", class: "try", text: (remove ? "Take off: " : "Add: ") + VUS.SHORT[code], onclick: function () {
          say(code, store.toggle(id, code));
          tray.focus(code);
        } });
      }

      return {
        update: function () {
          var v = store.caseOf(id), r = A.judge(v), state = r.status;
          last = r;
          document.body.dataset.state = state;

          var shut = state === "abstain";
          gate.hidden = !shut;
          if (shut && lastState !== "abstain") {
            gate.classList.remove("slam");
            void gate.offsetWidth; // restart the animation
            gate.classList.add("slam");
          }
          lastState = state;
          verdict.textContent = shut ? "" : A.CALL[state];
          why.textContent = state === "empty"
            ? "An empty scale sits at the 10% starting assumption. That is not an answer either."
            : shut ? "" : CALLED + ", " + r.domainCount + " of 6 kinds of evidence" + (r.domainCount < 3 ? " (BA1 stands alone)." : ".");
          VUS.clear(gateWhy);
          if (shut) gateWhy.appendChild(VUS.reasonColumns(A.reasons(r, v.gene)));

          posterior.textContent = core.percent(r.posterior);
          VUS.clear(tally);
          tally.appendChild(h("span", { text: "Evidence score " + A.signed(r.points) + " (plus is harmful), " + r.domainCount + " of 6 kinds of evidence" }));
          tally.appendChild(h("span", { text: v.gene + (v.edited ? ", edited" : "") }));

          scale.set(r.items, r.points);
          scaleDesc.textContent = "Balance scale. " + (r.items.length
            ? "On it: " + r.items.map(function (i) { return i.code + " " + A.signed(i.points); }).join(", ") + ". "
            : "Both pans are empty. ") + "Net " + A.signed(r.points) + " points. " + A.CALL[state] + ".";

          var up = r.posPoints, down = -r.negPoints;
          meterPath.style.width = Math.min(100, up / 16 * 100) + "%";
          meterBenign.style.width = Math.min(100, down / 16 * 100) + "%";
          meter.classList.toggle("tripped", r.conflict);
          meterText.textContent = down + " points say harmless, " + up + " say harmful. " +
            (r.conflict ? "Both reach 4, so they disagree." : "They disagree when both reach 4 (our rule).");

          sum.textContent = (r.items.length ? r.items.map(function (i) { return i.code + " " + A.signed(i.points); }).join("  ") : "no evidence") +
            "  =  " + A.signed(r.points) + " points  →  " + core.percent(r.posterior);

          VUS.clear(next);
          var change = A.nextEvidence(v, r);
          if (state === "empty") next.textContent = "Drag a clue onto the scale, or press one.";
          else if (!shut) next.textContent = "Change a clue or the gene and see whether the answer holds.";
          else if (change.remove.length) {
            next.appendChild(h("span", { text: "What would change it? Take a clue off:" }));
            change.remove.forEach(function (c) { next.appendChild(hint(c, true)); });
          } else if (change.add.length) {
            next.appendChild(h("span", { text: "What would change it? One more clue:" }));
            change.add.slice(0, 4).forEach(function (c) { next.appendChild(hint(c, false)); });
          } else next.textContent = change.text;

          tray.update(v.evidence);
          store.genes.forEach(function (gene) { geneInputs[gene].checked = gene === v.gene; });
          VUS.announce(A.CALL[state] + ". " + core.percent(r.posterior) + ", " + A.signed(r.points) + " points.");
        },
        destroy: function () {
          window.removeEventListener("resize", fit);
          scale.destroy();
          tray.destroy();
        },
      };
    },
  };
})(window);
