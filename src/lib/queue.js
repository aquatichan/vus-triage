/* The 16-variant review queue. Every entry is SYNTHETIC and hand-written. */
(function (global) {
  "use strict";
  var ROWS = [
    ["SYN-Q01", "SYN-G1", "PM2 PP3 PP1 PP4"],
    ["SYN-Q02", "SYN-G2", "PS3 PM2"],
    ["SYN-Q03", "SYN-G4", "PVS1 PM2 PP4"],
    ["SYN-Q04", "SYN-G1", "PS3 BS2 PP3 PM2"],
    ["SYN-Q05", "SYN-G3", "BS1 BP4 BS3"],
    ["SYN-Q06", "SYN-G1", "PVS1 PM2 PP1"],
    ["SYN-Q07", "SYN-G2", "PM1 PP3"],
    ["SYN-Q08", "SYN-G5", "BS1 BP4 BS4"],
    ["SYN-Q09", "SYN-G3", "PM2 BP4 PP4"],
    ["SYN-Q10", "SYN-G1", "BA1"],
    ["SYN-Q11", "SYN-G2", "PS2 PM2 PP3 PP4"],
    ["SYN-Q12", "SYN-G3", "PM5 PP4"],
    ["SYN-Q13", "SYN-G1", "BS3 BP4 PP1"],
    ["SYN-Q14", "SYN-G2", "PP3"],
    ["SYN-Q15", "SYN-G3", "PM2 PM1 PP3 BS3"],
    ["SYN-Q16", "SYN-G1", "BS2 BP4 BS1"],
  ];
  var QUEUE = ROWS.map(function (row) {
    return {
      id: row[0],
      gene: row[1],
      evidence: row[2].split(" ").map(function (code) { return { code: code }; }),
    };
  });
  if (typeof module !== "undefined" && module.exports) module.exports = QUEUE;
  global.VUSQueue = QUEUE;
})(typeof window !== "undefined" ? window : globalThis);
