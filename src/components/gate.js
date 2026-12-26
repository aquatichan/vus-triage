/*
 * Why the gate is shut, split by where the rule comes from: the published
 * uncertain band, or this project's own unvalidated rules.
 */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h;

  VUS.reasonColumns = function (reasons) {
    var groups = [
      { basis: "framework", title: ["Published rule ", VUS.cite(3)] },
      { basis: "ours", title: ["Our own rules (untested)"] },
    ];
    return h("div", { class: "why-columns" }, groups.map(function (group) {
      var mine = reasons.filter(function (r) { return r.basis === group.basis; });
      if (!mine.length) return null;
      return h("div", null, h("h2", null, group.title),
        h("ul", null, mine.map(function (r) { return h("li", { text: r.text }); })));
    }));
  };
})(window);
