/* Attribute review page. Attribute texts come from attributes.json; votes and comments from the API.
   Everything people write is inserted as plain text, never as HTML. */
(function () {
  "use strict";
  var API = "/api/", KEY = "colouring-participation-token";
  var VOTES = [["agree", "Agree"], ["needs_revision", "Needs revision"], ["disagree", "Disagree"]];
  var TYPES = [["comment", "Comment"], ["alternative_definition", "Alternative definition"], ["term", "Term for the value list"]];
  var attributes = [], categories = [], current, tier = "", online = false;
  var state = { votes: {}, mine: {}, comments: {}, proposals: [], me: null };
  var open = {}, drafts = {}, picker, editing = false;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function say(node, text, ok) { node.textContent = text; node.classList.toggle("ok", !!ok); }
  function inCategory(c) { return attributes.filter(function (a) { return a.category === c; }); }
  function reviewable(a) { return a.decision_status !== "Deferred"; }
  function slug(c) { return c.toLowerCase().replace(/[^a-z]+/g, "-"); }

  function call(path, body) {
    var headers = {}, token = localStorage.getItem(KEY);
    if (token) headers.Authorization = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    return fetch(API + path, { method: body ? "POST" : "GET", headers: headers, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error("No connection. Your last change was not saved."); })
      .then(function (r) {
        return r.json().catch(function () { throw new Error("The server did not answer as expected."); })
          .then(function (d) { if (!r.ok) throw new Error(d.error || "Something went wrong."); return d; });
      });
  }
  function canWrite() {
    if (online && state.me) return true;
    say($("msg"), online ? "Enter the community code and your name first." : "Voting is not open yet.");
    $("join").scrollIntoView({ block: "center" });
    if (online) $("join-form").elements.code.focus({ preventScroll: true });
    return false;
  }

  function renderJoin() {
    var form = $("join-form");
    form.hidden = !online || (!!state.me && !editing);
    form.style.display = form.hidden ? "none" : "";
    Array.prototype.forEach.call(form.querySelectorAll(":scope > label"), function (l) { l.hidden = editing; });
    $("join-send").textContent = editing ? "Save countries" : "Start reviewing";
    $("session").hidden = !online || !state.me || editing;
    $("join-note").textContent = !online ? "You can read the full list. Voting is not open yet."
      : state.me ? "You are reviewing as " + [state.me.name, state.me.country].filter(Boolean).join(", ") + ". Votes are saved as you go. Only vote counts are public."
      : "Anyone can read. The code lets you vote and comment. You can choose several countries. Only vote counts are public. Your name, countries and comments are seen by the organisers only, and your name is needed only during the review." +
        (state.test_code ? " Local test version, code: " + state.test_code : "");
  }

  function renderCategories() {
    var nav = $("cats");
    nav.textContent = "";
    categories.forEach(function (c, i) {
      var b = el("button", "", null, nav), list = inCategory(c).filter(reviewable);
      var done = list.filter(function (a) { return state.mine[a.id]; }).length;
      b.type = "button";
      b.style.setProperty("--cat", "var(--cat-" + (i + 1) + ")");
      if (c === current) b.setAttribute("aria-current", "true");
      el("i", "", null, b);
      b.append(c);
      el("span", "", state.me ? done + "/" + list.length : list.length, b);
      b.onclick = function () { location.hash = slug(c); };
    });
  }

  function renderTiers() {
    var box = $("tiers");
    box.textContent = "";
    [["", "All"], ["1", "Tier 1"], ["2", "Tier 2"], ["TBD", "TBD"]].forEach(function (t) {
      var b = el("button", "pill", t[1], box);
      b.type = "button";
      b.setAttribute("aria-pressed", tier === t[0]);
      b.onclick = function () { tier = t[0]; renderTiers(); renderPanel(); };
    });
  }

  function comment(c, parent, title, text) {
    var li = el("li", "", null, parent);
    if (title) el("strong", "", title, li);
    el("p", "", text, li);
    el("small", "", "Yours · " + c.created_at.slice(0, 10), li);
  }

  /* Prompt window: one attribute, or every reviewable attribute in its category. */
  function promptLabel(button, text) {
    button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4h14v10H9l-4 3v-3H3z"/><path d="M6.5 7.5h7M6.5 10.5h4"/></svg>';
    button.append(text);
  }
  function openPrompt(a) {
    var box = $("prompt-scope"), scopes = a ? [["attribute", "Only: " + a.name], ["category", "All of " + current]] : [["category", "All of " + current]];
    function show(scope) {
      $("prompt-text").value = scope === "attribute" ? window.reviewPrompts.attribute(a)
        : window.reviewPrompts.category(current, inCategory(current).filter(reviewable));
      $("prompt-text").scrollTop = 0;
      say($("prompt-msg"), "");
      Array.prototype.forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", b.dataset.scope === scope); });
    }
    box.textContent = "";
    box.hidden = !a;
    scopes.forEach(function (s) {
      var b = el("button", "pill", s[1], box);
      b.type = "button";
      b.dataset.scope = s[0];
      b.onclick = function () { show(s[0]); };
    });
    $("prompt-box").showModal();
    show(scopes[0][0]);
    $("prompt-copy").focus();
  }
  $("cat-prompt").onclick = function () { openPrompt(null); };
  $("prompt-close").onclick = function () { $("prompt-box").close(); };
  $("prompt-copy").onclick = function () {
    var text = $("prompt-text");
    new Promise(function (done) { done(navigator.clipboard.writeText(text.value)); }).then(function () {
      say($("prompt-msg"), "Copied. Paste it and continue in your own words.", true);
    }, function () {
      text.focus(); text.select();
      say($("prompt-msg"), "Automatic copying is blocked here. The text is selected: press Ctrl+C or ⌘C.");
    });
  };

  function renderTalk(a, row) {
    var box = el("div", "talk", null, row), facts = el("dl", "facts", null, box);
    [["Field name", a.field], ["Type", a.type + (a.unit ? ", " + a.unit : "")], ["Reference (candidate)", a.reference],
      ["Value list", a.code_list_status], ["Open issue", a.notes], ["Role", a.role]].forEach(function (f) {
      if (f[1]) { el("dt", "", f[0], facts); el("dd", "", f[1], facts); }
    });
    var list = el("ul", "comments", null, box);
    (state.comments[a.id] || []).forEach(function (c) {
      var type = TYPES.filter(function (t) { return t[0] === c.type; })[0];
      var title = c.type === "comment" ? "" : type[1];
      if (c.rev !== a.rev) title += (title ? " " : "") + "(on an earlier wording)";
      comment(c, list, title, c.text);
    });
    var form = el("form", "", null, box), draft = drafts[a.id] = drafts[a.id] || { type: "comment", text: "" };
    form.noValidate = true;
    var l1 = el("label", "", "This is a", form), select = el("select", "", null, l1);
    TYPES.forEach(function (t) {
      if (t[0] === "term" && a.type.indexOf("Enum") !== 0) return;
      el("option", "", t[1], select).value = t[0];
    });
    select.value = draft.type;
    select.onchange = function () { draft.type = select.value; };
    var l2 = el("label", "", "Your text", form), text = el("textarea", "", null, l2);
    text.rows = 3; text.maxLength = 3000; text.value = draft.text;
    text.oninput = function () { draft.text = text.value; say(msg, ""); };
    el("button", "btn btn-ink", "Send", form).type = "submit";
    var msg = el("p", "msg", "", form);
    msg.setAttribute("role", "status");
    form.onsubmit = function (e) {
      e.preventDefault();
      if (!canWrite()) return;
      if (!text.value.trim()) { say(msg, "Write something first."); text.focus(); return; }
      call("entries", { kind: "comment", attribute_id: a.id, rev: a.rev, type: select.value, text: text.value })
        .then(function (s) { state = s; delete drafts[a.id]; renderAll(); }, function (err) { say(msg, err.message); });
    };
  }

  function renderRow(a, parent) {
    var row = el("article", "row", null, parent), top = el("div", "row-top", null, row);
    row.id = a.id;
    el("h3", "", a.name, top);
    el("span", "row-id", a.id, top);
    el("span", "badge" + (a.tier === "1" ? " t1" : ""), a.tier === "TBD" ? "Tier TBD" : "Tier " + a.tier, top);
    el("p", "", a.definition, row);
    if (a.allowed_values.length || a.type.indexOf("Enum") === 0) {
      var terms = el("div", "terms", null, row);
      el("b", "", "Values", terms);
      if (a.allowed_values.length) a.allowed_values.forEach(function (v) { el("span", "", v, terms); });
      else el("em", "", "Not yet specified. Which terms do you use?", terms);
    }
    var votes = el("div", "votes", null, row), counts = state.votes[a.id] || {}, mine = state.mine[a.id];
    VOTES.forEach(function (v) {
      var b = el("button", "pill", v[1], votes);
      b.type = "button";
      b.dataset.vote = v[0];
      b.setAttribute("aria-pressed", mine === v[0]);
      if (counts[v[0]]) el("span", "n", counts[v[0]], b);
      b.onclick = function () {
        if (!canWrite()) return;
        var value = mine === v[0] ? null : v[0];
        call("entries", { kind: "vote", attribute_id: a.id, rev: a.rev, value: value }).then(function (s) {
          state = s;
          if (value && value !== "agree") open[a.id] = true;
          renderAll();
          document.querySelector("#" + a.id + (open[a.id] && value && value !== "agree" ? " textarea" : ' [data-vote="' + v[0] + '"]')).focus();
        }, function (err) { say(note, err.message); });
      };
    });
    var n = (state.comments[a.id] || []).length;
    var toggle = el("button", "link", open[a.id] ? "Close" : n ? "Details and your " + n + (n === 1 ? " comment" : " comments") : "Details and comment", votes);
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", !!open[a.id]);
    toggle.onclick = function () { open[a.id] = !open[a.id]; renderPanel(); document.querySelector("#" + a.id + " .link").focus(); };
    var ask = el("button", "prompt-btn", null, votes);
    ask.type = "button";
    promptLabel(ask, "Get prompt");
    ask.setAttribute("aria-label", "Get prompt for " + a.name);
    ask.onclick = function () { openPrompt(a); };
    var note = el("p", "msg", "", row);
    note.setAttribute("role", "status");
    if (open[a.id]) renderTalk(a, row);
  }

  function renderPanel() {
    var all = inCategory(current), list = all.filter(reviewable), rows = $("rows");
    $("cat-name").textContent = current;
    promptLabel($("cat-prompt"), "Get prompt for " + current);
    var done = list.filter(function (a) { return state.mine[a.id]; }).length;
    $("progress").textContent = state.me ? "You reviewed " + done + " of " + list.length : list.length + " attributes to review";
    rows.textContent = "";
    var shown = list.filter(function (a) { return !tier || a.tier === tier; });
    shown.forEach(function (a) { renderRow(a, rows); });
    if (!shown.length) el("p", "empty", "No attributes to review with this tier in this category.", rows);
    var later = all.filter(function (a) { return !reviewable(a); }), box = $("deferred");
    box.hidden = !later.length;
    box.querySelector("summary").textContent = "Deferred, not in initial scope (" + later.length + ")";
    var ul = box.querySelector("ul");
    ul.textContent = "";
    later.forEach(function (a) { el("li", "", a.name + ": " + a.definition, ul); });
    var props = $("proposals");
    props.textContent = "";
    state.proposals.filter(function (p) { return p.category === current; }).forEach(function (p) {
      comment(p, props, p.name, p.definition + "\nExists in: " + p.source + (p.purpose ? "\nUsed for: " + p.purpose : ""));
    });
  }

  function renderAll() { renderJoin(); renderCategories(); renderPanel(); }
  function route(first) {
    var wanted = categories.filter(function (c) { return slug(c) === location.hash.slice(1); })[0];
    if (!wanted && !first) return;
    current = wanted || categories[0];
    $("deferred").open = false;
    window.paintStreet(current);
    renderCategories();
    renderPanel();
    if (first && !wanted) return;
    if (!first) $("cat-name").focus({ preventScroll: true });
    var top = $("review").getBoundingClientRect().top;
    if (first || top < 0) $("review").scrollIntoView({ behavior: "instant" });
  }

  $("join-form").onsubmit = function (e) {
    e.preventDefault();
    var f = e.target.elements, countries = picker.codes();
    if (picker.leftover() || !countries.length) {
      say($("msg"), picker.leftover() ? "Please choose the country from the suggestions." : "Please choose at least one country.");
      $("country").focus();
      return;
    }
    if (editing) {
      call("countries", { countries: countries })
        .then(function (s) { state = s; editing = false; say($("msg"), ""); renderAll(); }, function (err) { say($("msg"), err.message); });
      return;
    }
    call("join", { code: f.code.value, name: f.name.value, countries: countries, organisation: f.organisation.value })
      .then(function (r) { localStorage.setItem(KEY, r.token); return call("state"); })
      .then(function (s) { state = s; say($("msg"), ""); renderAll(); }, function (err) { say($("msg"), err.message); });
  };
  function askLogout(show) {
    $("logout-box").hidden = !show;
    $("logout").setAttribute("aria-expanded", show);
    $(show ? "logout-no" : "logout").focus();
  }
  $("logout").onclick = function () { askLogout($("logout-box").hidden); };
  $("logout-no").onclick = function () { askLogout(false); };
  $("logout-yes").onclick = function () {
    localStorage.removeItem(KEY);
    state.me = null; state.mine = {}; open = {}; drafts = {};
    picker.set([]);
    $("join-form").reset();
    $("logout-box").hidden = true;
    $("logout").setAttribute("aria-expanded", "false");
    renderAll();
    say($("msg"), "You are logged out.", true);
    $("join-form").elements.code.focus();
  };
  $("edit-countries").onclick = function () {
    $("logout-box").hidden = true;
    $("logout").setAttribute("aria-expanded", "false");
    editing = true;
    picker.set(state.me.countries || []);
    renderJoin();
    $("country").focus();
  };
  $("propose-form").onsubmit = function (e) {
    e.preventDefault();
    if (!canWrite()) return;
    var form = e.target, f = form.elements, msg = form.querySelector(".msg");
    call("entries", { kind: "proposal", category: current, name: f.name.value, definition: f.definition.value, source: f.source.value, purpose: f.purpose.value })
      .then(function (s) { state = s; form.reset(); renderAll(); say(msg, "Thank you. Your proposal is saved. Only you and the organisers can see it.", true); }, function (err) { say(msg, err.message); });
  };
  window.addEventListener("hashchange", function () { route(false); });

  Promise.all(["attributes.json", "countries.json"].map(function (u) {
    return fetch(u).then(function (r) { return r.json(); });
  })).then(function (loaded) {
    var d = loaded[0];
    picker = window.countryPicker($("country"), $("country-list"), $("country-chips"), loaded[1].countries);
    attributes = d.attributes;
    attributes.forEach(function (a) { if (categories.indexOf(a.category) < 0) categories.push(a.category); });
    return call("state").then(function (s) { state = s; online = true; }, function () { online = false; });
  }).then(function () { renderTiers(); renderJoin(); route(true); },
    function () { say($("msg"), "The attribute list could not be loaded. Please reload the page."); });
})();
