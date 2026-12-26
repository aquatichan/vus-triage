/*
 * One shared state for every page: the evidence on each case, the band, the
 * selected gene, and which pages have been seen. Saved in localStorage when the
 * browser allows it; anything unreadable falls back to the seeded queue.
 */
(function (global) {
  "use strict";
  var node = typeof module !== "undefined" && module.exports;
  var core = node ? require("./lib/core.js") : global.VUSTriage;
  var QUEUE = node ? require("./lib/queue.js") : global.VUSQueue;
  var KEY = "vus-triage:v1";
  var GENES = ["SYN-G1", "SYN-G2", "SYN-G3", "SYN-G4", "SYN-G5"];
  var SORTS = ["priority", "posterior", "conflict"];

  var seed = {};
  QUEUE.forEach(function (v) { seed[v.id] = { gene: v.gene, codes: v.evidence.map(function (e) { return e.code; }) }; });
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  function fresh() {
    return { caseId: "SYN-Q04", band: 0.1, calGene: "all", sort: "priority", visited: {}, cases: {} };
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  // Put a code on the list, taking off whatever cannot coexist with it.
  function place(codes, code) {
    var evidence = codes.map(function (c) { return { code: c }; });
    var clash = core.excludedBy(code, evidence);
    var kept = codes.filter(function (c) { return clash.indexOf(c) < 0 && c !== code; });
    kept.push(code);
    return { codes: kept, clash: clash };
  }

  function sanitize(raw) {
    var state = fresh();
    if (!raw || typeof raw !== "object") return state;
    if (typeof raw.caseId === "string" && has(seed, raw.caseId)) state.caseId = raw.caseId;
    if (typeof raw.band === "number" && raw.band >= 0.01 && raw.band <= 0.5) state.band = Math.round(raw.band * 100) / 100;
    if (raw.calGene === "all" || GENES.indexOf(raw.calGene) >= 0) state.calGene = raw.calGene;
    if (SORTS.indexOf(raw.sort) >= 0) state.sort = raw.sort;
    if (raw.visited && typeof raw.visited === "object") {
      Object.keys(raw.visited).forEach(function (page) { if (raw.visited[page] === true) state.visited[page] = true; });
    }
    var cases = raw.cases && typeof raw.cases === "object" ? raw.cases : {};
    Object.keys(cases).forEach(function (id) {
      var saved = cases[id];
      if (!has(seed, id) || !saved || !Array.isArray(saved.codes)) return;
      var codes = [];
      saved.codes.forEach(function (code) {
        if (typeof code === "string" && has(core.EVIDENCE_CATALOG, code)) codes = place(codes, code).codes;
      });
      state.cases[id] = { gene: GENES.indexOf(saved.gene) >= 0 ? saved.gene : seed[id].gene, codes: codes };
    });
    return state;
  }

  function createStore(options) {
    var storage = options && options.storage;
    var state = fresh();
    var held = false;
    var listeners = [];
    try {
      if (storage) state = sanitize(JSON.parse(storage.getItem(KEY)));
    } catch (e) {
      state = fresh();
    }

    function changed() {
      if (!held && storage) {
        try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode or full */ }
      }
      listeners.slice().forEach(function (fn) { fn(); });
    }
    function entry(id) {
      if (!has(seed, id)) throw new Error("Unknown case: " + id);
      return state.cases[id] || seed[id];
    }
    function write(id, gene, codes) {
      var original = seed[id];
      var same = gene === original.gene && codes.length === original.codes.length &&
        codes.every(function (c) { return original.codes.indexOf(c) >= 0; });
      if (same) delete state.cases[id];
      else state.cases[id] = { gene: gene, codes: codes };
      changed();
    }

    return {
      get: function () { return state; },
      has: function (id) { return has(seed, id); },
      ids: function () { return QUEUE.map(function (v) { return v.id; }); },
      genes: GENES,
      caseOf: function (id) {
        var e = entry(id);
        return { id: id, gene: e.gene, evidence: e.codes.map(function (c) { return { code: c }; }), edited: has(state.cases, id) };
      },
      // Returns the codes that had to come off to make room.
      toggle: function (id, code) {
        var e = entry(id);
        if (e.codes.indexOf(code) >= 0) {
          write(id, e.gene, e.codes.filter(function (c) { return c !== code; }));
          return [];
        }
        if (!has(core.EVIDENCE_CATALOG, code)) throw new Error("Unknown evidence code: " + code);
        var placed = place(e.codes, code);
        write(id, e.gene, placed.codes);
        return placed.clash;
      },
      setGene: function (id, gene) {
        if (GENES.indexOf(gene) >= 0) write(id, gene, entry(id).codes.slice());
      },
      resetCase: function (id) { delete state.cases[id]; changed(); },
      clearCase: function (id) { write(id, entry(id).gene, []); },
      setCase: function (id) { if (has(seed, id) && state.caseId !== id) { state.caseId = id; changed(); } },
      setBand: function (t) {
        var v = Math.round(Math.min(0.5, Math.max(0.01, Number(t) || 0.1)) * 100) / 100;
        if (v !== state.band) { state.band = v; changed(); }
      },
      setCalGene: function (g) { if ((g === "all" || GENES.indexOf(g) >= 0) && g !== state.calGene) { state.calGene = g; changed(); } },
      setSort: function (s) { if (SORTS.indexOf(s) >= 0 && s !== state.sort) { state.sort = s; changed(); } },
      visit: function (page) { if (!state.visited[page]) { state.visited[page] = true; changed(); } },
      reset: function () { state = fresh(); changed(); },
      // The tour borrows the app, then gives it back untouched.
      hold: function () { var snapshot = clone(state); held = true; return snapshot; },
      release: function (snapshot) { held = false; state = clone(snapshot); changed(); },
      subscribe: function (fn) {
        listeners.push(fn);
        return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
      },
    };
  }

  if (node) module.exports = createStore;
  global.VUSStore = createStore;
})(typeof window !== "undefined" ? window : globalThis);
