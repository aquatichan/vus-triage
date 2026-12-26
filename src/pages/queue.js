/* Page 2: the gate splits sixteen cases into refused and called. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, A = global.VUSAnalysis, core = global.VUSTriage;

  var SORTS = [
    ["priority", "Most urgent (our rule)"],
    ["posterior", "Chance harmful"],
    ["conflict", "Disagreeing clues first"],
  ];
  var SHORT_REASON = {
    "posterior-in-vus-band": "score in the middle",
    "insufficient-evidence-breadth": "too few kinds of clue",
    "conflicting-strong-evidence": "clues disagree",
    "gene-calibration-poor": "unreliable for this gene",
  };

  VUS.pages.queue = {
    title: "Queue",
    mount: function (root, ctx) {
      var store = ctx.store, order = A.priorityOrder();
      var lanes = {
        refused: { list: h("ol", { class: "rows" }), head: h("h2") },
        called: { list: h("ol", { class: "rows" }), head: h("h2") },
      };
      var rows = {};
      order.forEach(function (id) {
        var parts = {
          gene: h("span", { class: "row-gene" }),
          dot: h("i"),
          value: h("span", { class: "row-value" }),
          why: h("span", { class: "row-why" }),
        };
        parts.link = h("a", { href: "#/case/" + id, class: "row", "data-id": id },
          h("b", { text: id.replace("SYN-", "") }), parts.gene,
          h("span", { class: "strip", "aria-hidden": "true" }, h("span", { class: "band" }), parts.dot),
          parts.value, parts.why);
        parts.item = h("li", null, parts.link);
        rows[id] = parts;
      });

      var sortInputs = {};
      var sorter = h("fieldset", { class: "sorter" }, h("legend", { text: "Order by" }), SORTS.map(function (sort) {
        var input = h("input", { type: "radio", name: "sort", value: sort[0], onchange: function () { store.setSort(sort[0]); } });
        sortInputs[sort[0]] = input;
        return h("label", null, input, h("span", { text: sort[1] }));
      }));

      var next = h("a", { class: "go" });
      var title = h("h1", { tabindex: "-1" });
      var status = h("p", { class: "queue-status" });

      root.appendChild(h("section", { class: "queue-page" },
        title,
        h("p", { class: "lead" }, "Made-up gene changes. Each line shows the chance of harm, 0% to 100%."),
        VUS.more("How to read this",
          h("p", null, "The shaded middle, 10% to 90%, is too unsure to answer. Clues and scores follow a 20-code subset of the ACMG/AMP rules ", VUS.cite(1, 3), ".")),
        h("div", { class: "queue-tools" }, sorter, next),
        h("div", { class: "lanes" },
          h("div", { class: "lane refused" }, lanes.refused.head, lanes.refused.list),
          h("div", { class: "lane-gate", "aria-hidden": "true" }, h("span", { text: "" })),
          h("div", { class: "lane called" }, lanes.called.head, lanes.called.list)),
        status));

      function visible() {
        return Array.prototype.slice.call(root.querySelectorAll("a.row"));
      }

      return {
        update: function () {
          var sort = store.get().sort;
          var active = document.activeElement;
          var judged = order.map(function (id, i) {
            var v = store.caseOf(id);
            return { id: id, v: v, r: A.judge(v), rank: i };
          });
          judged.sort(function (a, b) {
            if (sort === "posterior") return b.r.posterior - a.r.posterior || a.rank - b.rank;
            if (sort === "conflict") return (b.r.conflict - a.r.conflict) || a.rank - b.rank;
            return a.rank - b.rank;
          });

          var count = { refused: 0, called: 0 }, edited = 0;
          judged.forEach(function (entry) {
            var row = rows[entry.id], r = entry.r;
            var lane = r.abstain ? "refused" : "called";
            count[lane] += 1;
            if (entry.v.edited) edited += 1;
            var why = r.abstain
              ? r.abstainReasons.map(function (code) { return SHORT_REASON[code]; }).join(", ")
              : A.CALL[r.status].toLowerCase();
            row.gene.textContent = "gene " + entry.v.gene.replace("SYN-", "") + (entry.v.edited ? " edited" : "");
            row.dot.style.left = (r.posterior * 100) + "%";
            row.value.textContent = core.percent(r.posterior);
            row.why.textContent = entry.v.evidence.length ? why : "no evidence";
            row.link.className = "row " + r.status;
            row.link.setAttribute("aria-label", entry.id + ", " + entry.v.gene + ", " + core.percent(r.posterior) + ", " +
              (r.abstain ? "not sure: " : "") + why + (entry.v.edited ? ", edited" : ""));
            lanes[lane].list.appendChild(row.item);
          });
          if (active && active.classList && active.classList.contains("row")) active.focus({ preventScroll: true });

          title.textContent = "It answers " + count.called + " of 16 cases and passes " + count.refused + " to a person";
          lanes.refused.head.textContent = "Not sure, a person should look: " + count.refused;
          lanes.called.head.textContent = "Answered: " + count.called;
          ["refused", "called"].forEach(function (lane) {
            var list = lanes[lane].list, empty = list.querySelector(".lane-empty");
            if (empty) empty.remove();
            if (!count[lane]) list.appendChild(h("li", { class: "lane-empty", text: lane === "refused" ? "Nothing is waiting." : "Nothing is answered." }));
          });
          Object.keys(sortInputs).forEach(function (key) { sortInputs[key].checked = key === sort; });

          var first = judged.slice().sort(function (a, b) { return a.rank - b.rank; })
            .filter(function (e) { return e.r.abstain; })[0];
          next.textContent = first ? "Review " + first.id + " next" : "Open the triage report";
          next.href = first ? "#/case/" + first.id : "#/export";
          status.textContent = edited ? edited + (edited === 1 ? " case differs" : " cases differ") + " from the seeded queue." : "All cases are as seeded.";
        },
        key: function (event) {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return false;
          var links = visible(), at = links.indexOf(document.activeElement);
          if (at < 0) {
            if (document.activeElement !== document.body && document.activeElement.tagName !== "H1") return false;
            links[0].focus();
            return true;
          }
          links[(at + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length].focus();
          return true;
        },
      };
    },
  };
})(window);
