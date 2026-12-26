/*
 * The judge tour: the two-minute demo, driven through the real app with
 * captions. It borrows the session and gives it back untouched.
 */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h;

  function add(code) {
    return function (store) {
      if (!store.caseOf("SYN-Q02").evidence.some(function (e) { return e.code === code; })) store.toggle("SYN-Q02", code);
    };
  }

  var STEPS = [
    {
      at: "0:00", seconds: 25, hash: "#/",
      caption: "This tool answers 910 of 2,000 synthetic variants and says “not sure” on the rest. This case has clues pulling both ways, so it gets no answer.",
    },
    {
      at: "0:25", seconds: 30, hash: "#/case/SYN-Q02",
      caption: "PS3 and PM2 make 6 points, 90.0%. Still not sure: only two kinds of evidence, and our rule asks for three.",
      then: [[10, add("PP3"), "Add PP3, a third kind. 7 points, and now it answers."]],
    },
    {
      at: "0:55", seconds: 25, hash: "#/case/SYN-Q02", setup: add("PP3"),
      caption: "Now suppose a healthy adult carries it. That is BS2, strong evidence the other way.",
      then: [[6, add("BS2"), "Back to not sure. Strong evidence both ways is not something to average out."]],
    },
    {
      at: "1:20", seconds: 25, hash: "#/calibration",
      caption: "Across all genes the average miss is 0.0344, where 0 is perfect. It looks fine.",
      then: [
        [7, function (s) { s.setCalGene("SYN-G4"); }, "Split by gene: SYN-G4 is at 0.1404. We planted that error to show the check catching it."],
        [16, function (s) { s.setCalGene("SYN-G5"); }, "SYN-G5 is at 0.1484. A good average hid both."],
      ],
    },
    {
      at: "1:45", seconds: 10, hash: "#/coverage",
      caption: "Saying not sure from 10% to 90%: 868 of 910 answered are correct, 95.4%.",
      then: [[5, function (s) { s.setBand(0.5); }, "Forced to answer all 2,000: 1,581 correct, 79.1%."]],
    },
    {
      at: "1:55", seconds: 5, hash: "#/export",
      caption: "Every case leaves with its reasons and what would change it. Synthetic practice cases, not for clinical use.",
    },
  ];

  VUS.createTour = function (store, go) {
    var active = null, bar = null;

    function show(index) {
      var step = STEPS[index];
      active.index = index;
      active.elapsed = 0;
      active.fired = 0;
      store.reset();
      if (step.setup) step.setup(store);
      go(step.hash);
      bar.count.textContent = step.at + " | step " + (index + 1) + " of " + STEPS.length;
      bar.caption.textContent = step.caption;
      bar.back.disabled = index === 0;
      bar.next.textContent = index === STEPS.length - 1 ? "Finish" : "Next";
      window.scrollTo(0, 0);
    }

    function setPlaying(playing) {
      active.playing = playing;
      bar.play.textContent = playing ? "Pause" : "Play";
      bar.element.classList.toggle("paused", !playing);
    }

    function tick() {
      if (!active.playing) return;
      var step = STEPS[active.index];
      active.elapsed += 0.25;
      (step.then || []).forEach(function (action, i) {
        if (i === active.fired && active.elapsed >= action[0]) {
          active.fired += 1;
          action[1](store);
          bar.caption.textContent = action[2];
        }
      });
      bar.progress.style.width = Math.min(100, active.elapsed / step.seconds * 100) + "%";
      if (active.elapsed >= step.seconds) {
        if (active.index < STEPS.length - 1) show(active.index + 1);
        else setPlaying(false);
      }
    }

    // Pressing Next early still applies what the step would have done.
    function advance() {
      var step = STEPS[active.index], pending = (step.then || []).slice(active.fired);
      if (pending.length) {
        pending[0][1](store);
        bar.caption.textContent = pending[0][2];
        active.elapsed = Math.max(active.elapsed, pending[0][0]);
        active.fired += 1;
      } else if (active.index < STEPS.length - 1) {
        show(active.index + 1);
      } else {
        stop();
      }
    }

    function start() {
      if (active) return;
      var origin = window.location.hash || "#/";
      active = { snapshot: store.hold(), origin: origin, index: 0, playing: false };
      bar = {
        count: h("p", { class: "tour-count" }),
        caption: h("p", { class: "tour-caption", "aria-live": "polite" }),
        progress: h("i"),
        back: h("button", { type: "button", text: "Back", onclick: function () { show(Math.max(0, active.index - 1)); } }),
        play: h("button", { type: "button", text: "Pause", onclick: function () { setPlaying(!active.playing); } }),
        next: h("button", { type: "button", text: "Next", onclick: advance }),
      };
      bar.element = h("aside", { class: "tour", "aria-label": "Guided tour" },
        h("div", { class: "tour-track", "aria-hidden": "true" }, bar.progress),
        h("div", { class: "tour-text" }, bar.count, bar.caption),
        h("div", { class: "tour-buttons" }, bar.back, bar.play, bar.next, h("button", { type: "button", text: "End tour", onclick: stop })));
      document.body.appendChild(bar.element);
      document.body.classList.add("touring");
      // Anyone who asked for less motion steps through at their own pace.
      setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      active.timer = setInterval(tick, 250);
      show(0);
      bar.next.focus({ preventScroll: true });
    }

    function stop() {
      if (!active) return;
      var done = active;
      clearInterval(done.timer);
      bar.element.remove();
      document.body.classList.remove("touring");
      active = null;
      store.release(done.snapshot);
      go(done.origin);
      var button = document.getElementById("tour-start");
      if (button) button.focus({ preventScroll: true });
    }

    return { start: start, stop: stop, isActive: function () { return !!active; } };
  };
  VUS.tourSteps = STEPS;
})(window);
