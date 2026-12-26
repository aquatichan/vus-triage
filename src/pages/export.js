/* Page 7: the thing an operator takes away. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, A = global.VUSAnalysis;

  var PLAIN = { refused: "not sure", "leans pathogenic": "likely harmful", "leans benign": "likely harmless" };

  VUS.pages.export = {
    title: "Triage report",
    mount: function (root, ctx) {
      var store = ctx.store;
      var summary = h("p", { class: "summary" }), body = h("tbody"), note = h("p", { class: "notice", role: "status" });

      function download(name, type, text) {
        var url = URL.createObjectURL(new Blob([text], { type: type + ";charset=utf-8" }));
        var link = h("a", { href: url, download: name });
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        note.textContent = "Saved " + name + " to your downloads.";
      }
      function save(extension, type, make) {
        return h("button", { type: "button", class: extension === "csv" ? "go" : "", text: "Download " + extension.toUpperCase(),
          onclick: function () { download("vus-triage-report." + extension, type, make(A.report(store))); } });
      }

      // Two presses, so one stray click cannot wipe the session.
      var armed = null;
      var reset = h("button", { type: "button", text: "Reset all cases", onclick: function () {
        if (armed) {
          disarm();
          store.reset();
          note.textContent = "All sixteen cases are back to the seeded evidence.";
          return;
        }
        reset.textContent = "Press again to reset";
        armed = setTimeout(disarm, 4000);
      } });
      function disarm() {
        clearTimeout(armed);
        armed = null;
        reset.textContent = "Reset all cases";
      }

      root.appendChild(h("section", { class: "export-page" },
        h("h1", { tabindex: "-1", text: "Triage report" }),
        summary,
        h("div", { class: "actions no-print" },
          save("csv", "text/csv", A.toCSV), save("json", "application/json", A.toJSON), save("txt", "text/plain", A.toText),
          h("button", { type: "button", text: "Print or save as PDF", onclick: function () { window.print(); } }), reset),
        note,
        h("table", { class: "report" },
          h("thead", null, h("tr", null, ["Case", "Clue codes", "Score and chance harmful", "Answer", "Why not sure", "What would change it"].map(function (t) { return h("th", { scope: "col", text: t }); }))),
          body,
          // Printed at the foot of every page, so a loose sheet still cites itself.
          h("tfoot", null, h("tr", null, h("td", { colspan: "6", text: A.FOOTER })))),
        h("p", { class: "report-footer", text: A.FOOTER })));

      return {
        update: function () {
          var rows = A.report(store);
          var refused = rows.filter(function (r) { return r.decision === "refused"; }).length;
          var edited = rows.filter(function (r) { return r.edited; }).length;
          summary.textContent = (rows.length - refused) + " answered and " + refused + " not sure, out of " + rows.length + " made-up cases. Score: plus points toward harmful, minus toward harmless. " +
            (edited ? edited + " edited from the seeded evidence." : "None edited.");
          VUS.clear(body);
          rows.forEach(function (row) {
            body.appendChild(h("tr", { class: row.decision === "refused" ? "refused" : "" },
              h("th", { scope: "row" }, h("a", { href: "#/case/" + row.id, text: row.id }), h("span", { text: row.gene + (row.edited ? ", edited" : "") })),
              h("td", { "data-label": "Clue codes", text: row.evidence || "none" }),
              h("td", { "data-label": "Score and chance harmful", text: A.signed(row.points) + " points, " + row.posterior }),
              h("td", { "data-label": "Answer", class: "decision", text: PLAIN[row.decision] }),
              h("td", { "data-label": "Why not sure" }, row.reasons.length ? row.reasons.map(function (r) { return h("p", { text: r }); }) : "answered"),
              h("td", { "data-label": "What would change it", text: row.next })));
          });
        },
        destroy: function () { clearTimeout(armed); },
      };
    },
  };
})(window);
