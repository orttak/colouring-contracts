/* Short tour of the page. It starts only from its button and stores nothing.
   A step is skipped when its element is not on the page (for example when a filter hides all rows). */
(function () {
  "use strict";
  var STEPS = [
    ["#join-form", "Join", "Enter the community code, your name and the countries you know. You can read everything without joining."],
    ["#session", "Your session", "Your name and countries are shown here. You can change your countries or log out."],
    ["#cats", "Choose a category", "Start with one you know. You do not have to review them all."],
    ["#rows .row", "Vote on an attribute", "Read the definition, then choose Agree, Needs revision or Disagree. Click your vote again to take it back. Others see only the number of votes."],
    ["#rows .row .link", "Details and comment", "See the technical details. Add a comment, a better definition or a missing term. Only you and the organisers can read it."],
    ["#rows .row .prompt-btn", "Discuss it with your AI assistant", "Copy the background on this attribute, paste it into your assistant and continue in your own words. The button at the top does the same for the whole category."],
    [".propose", "Something missing?", "Propose an attribute that is not in the list. Only you and the organisers can see it."]
  ];
  var box = document.getElementById("tour"), ring = box.querySelector(".tour-ring"), card = box.querySelector(".tour-card");
  var back = document.getElementById("tour-back"), next = document.getElementById("tour-next");
  var steps = [], at = 0;

  function target(step) {
    var n = document.querySelector(step[0]);
    return n && n.getClientRects().length ? n : null;
  }
  function clamp(v, max) { return Math.max(12, Math.min(v, max)); }
  function place() {
    var n = steps.length && target(steps[at]);
    if (!n) return;
    var r = n.getBoundingClientRect(), pad = 6, gap = 14;
    var w = document.documentElement.clientWidth, h = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
    ring.style.left = r.left - pad + "px";
    ring.style.top = r.top - pad + "px";
    ring.style.width = r.width + 2 * pad + "px";
    ring.style.height = r.height + 2 * pad + "px";
    var left = r.left, top = r.bottom + gap;
    if (top + ch > h - 12) {
      if (r.top - gap - ch >= 12) top = r.top - gap - ch;
      else if (r.right + gap + cw <= w - 12) { left = r.right + gap; top = r.top; }
      else top = h;                       // no free side: bottom of the window
    }
    card.style.left = clamp(left, w - cw - 12) + "px";
    card.style.top = clamp(top, h - ch - 12) + "px";
  }
  function show(i) {
    at = i;
    document.getElementById("tour-count").textContent = (i + 1) + " of " + steps.length;
    document.getElementById("tour-title").textContent = steps[i][1];
    document.getElementById("tour-text").textContent = steps[i][2];
    back.hidden = i === 0;
    next.textContent = i === steps.length - 1 ? "Done" : "Next";
    target(steps[i]).scrollIntoView({ block: "center", behavior: "instant" });
    place();
    next.focus({ preventScroll: true });
  }
  document.getElementById("tour-start").onclick = function () {
    steps = STEPS.filter(target);
    if (!steps.length) return;
    box.showModal();
    show(0);
  };
  next.onclick = function () { if (at === steps.length - 1) box.close(); else show(at + 1); };
  back.onclick = function () { show(at - 1); };
  document.getElementById("tour-close").onclick = function () { box.close(); };
  box.onkeydown = function (e) {
    if (e.key === "ArrowRight" && at < steps.length - 1) show(at + 1);
    if (e.key === "ArrowLeft" && at > 0) show(at - 1);
  };
  window.addEventListener("resize", function () { if (box.open) place(); });
  window.addEventListener("scroll", function () { if (box.open) place(); }, { passive: true });
})();
