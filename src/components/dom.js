/* Small DOM helpers. Text always goes through textContent, never innerHTML. */
(function (global) {
  "use strict";
  var VUS = global.VUS || (global.VUS = { pages: {} });
  var NS = "http://www.w3.org/2000/svg";

  function build(node, attrs, kids) {
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key.indexOf("on") === 0) node.addEventListener(key.slice(2), value);
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    kids.forEach(function add(kid) {
      if (Array.isArray(kid)) return kid.forEach(add);
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === "object" ? kid : document.createTextNode(String(kid)));
    });
    return node;
  }

  VUS.h = function (tag, attrs) {
    return build(document.createElement(tag), attrs, Array.prototype.slice.call(arguments, 2));
  };
  VUS.s = function (tag, attrs) {
    return build(document.createElementNS(NS, tag), attrs, Array.prototype.slice.call(arguments, 2));
  };
  VUS.clear = function (node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  };
  // Fine print that stays one click away.
  VUS.more = function (label) {
    return VUS.h("details", { class: "more" }, VUS.h("summary", { text: label }), Array.prototype.slice.call(arguments, 1));
  };

  VUS.num = function (n) { return n.toLocaleString("en-US"); };

  // [1, 5] as links into the reference list on the Method page.
  VUS.cite = function () {
    var numbers = Array.prototype.slice.call(arguments);
    var out = VUS.h("span", { class: "cite" }, "[");
    numbers.forEach(function (n, i) {
      if (i) out.appendChild(document.createTextNode(", "));
      out.appendChild(VUS.h("a", { href: "#/method/ref-" + n, "aria-label": "Reference " + n, text: n }));
    });
    out.appendChild(document.createTextNode("]"));
    return out;
  };

  VUS.announce = function (text) {
    var region = document.getElementById("announce");
    if (region && region.textContent !== text) region.textContent = text;
  };
})(window);
