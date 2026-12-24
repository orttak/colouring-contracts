/* Country field: suggests names from the UN list (countries.json, with the four
   countries of the United Kingdom listed separately) and accepts nothing else.
   Several countries can be chosen. Everyday names, ISO codes and names in the browser's
   language also find the country, but the UN name is what is shown and saved. */
(function () {
  "use strict";
  var UK = "UK, United Kingdom, Great Britain";
  var ALSO = { "GB-ENG": UK, "GB-SCT": UK, "GB-WLS": UK, "GB-NIR": "UK, United Kingdom", USA: "US, America", NLD: "Holland", TUR: "Turkey",
    KOR: "South Korea", PRK: "North Korea", CZE: "Czech Republic", COD: "DR Congo", ARE: "UAE", VAT: "Vatican",
    SWZ: "Swaziland", CPV: "Cape Verde", MMR: "Burma", TLS: "East Timor", NRU: "Nauru", MKD: "Macedonia" };

  function fold(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[’']/g, "'").trim();
  }
  function otherNames(iso2) {
    var languages = ["en"].concat(navigator.languages || []);
    return languages.map(function (l) {
      try { return new Intl.DisplayNames([l], { type: "region" }).of(iso2); } catch (e) { return ""; }
    });
  }

  window.countryPicker = function (input, list, chips, rows) {
    var chosen = [], matches = [], active = -1;
    var all = rows.map(function (r) {
      var names = [r[2], r[0]].concat(otherNames(r[1]), (ALSO[r[0]] || "").split(","));
      return { code: r[0], name: r[2], keys: names.map(fold).filter(Boolean) };
    });

    function rank(c, q) {       // 0 exact, 1 start of a name, 2 start of a later word, 9 no match
      return Math.min.apply(null, c.keys.map(function (k) {
        return k === q ? 0 : k.indexOf(q) === 0 ? 1 : (" " + k.replace(/[(,-]/g, " ")).indexOf(" " + q) >= 0 ? 2 : 9;
      }));
    }
    function find(text) {
      var q = fold(text);
      if (!q) return [];
      return all.filter(function (c) { return chosen.indexOf(c) < 0; })
        .map(function (c) { return { c: c, r: rank(c, q) }; })
        .filter(function (m) { return m.r < 9; })
        .sort(function (a, b) { return a.r - b.r; });
    }
    function close() {
      list.hidden = true; matches = []; active = -1;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    function mark(i) {
      active = i;
      Array.prototype.forEach.call(list.children, function (li, n) {
        li.setAttribute("aria-selected", n === i);
        if (n === i) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
      });
    }
    function suggest() {
      list.textContent = "";
      matches = find(input.value).slice(0, 8);
      if (!input.value.trim()) { close(); return; }
      matches.forEach(function (m, i) {
        var li = document.createElement("li");
        li.id = list.id + "-" + i;
        li.setAttribute("role", "option");
        li.textContent = m.c.name;
        li.onmousedown = function (e) { e.preventDefault(); add(m.c); };
        list.appendChild(li);
      });
      if (!matches.length) {
        var none = document.createElement("li");
        none.className = "none";
        none.textContent = "Not in the list";
        list.appendChild(none);
      }
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      if (matches.length) mark(0); else active = -1;
    }
    function draw() {
      chips.textContent = "";
      chosen.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = c.name + " ×";
        b.setAttribute("aria-label", "Remove " + c.name);
        b.onclick = function () { chosen.splice(chosen.indexOf(c), 1); draw(); input.focus(); };
        chips.appendChild(b);
      });
      input.placeholder = chosen.length ? "Add another" : "Start typing";
    }
    function add(c) { chosen.push(c); input.value = ""; draw(); close(); }

    input.oninput = suggest;
    input.onkeydown = function (e) {
      if (e.key === "Enter" && input.value.trim()) { e.preventDefault(); if (active >= 0) add(matches[active].c); }
      else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && matches.length) {
        e.preventDefault();
        mark((active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
      } else if (e.key === "Escape") close();
      else if (e.key === "Backspace" && !input.value && chosen.length) { chosen.pop(); draw(); }
    };
    input.onblur = function () {          // a full name that was typed but not picked still counts
      var exact = find(input.value).filter(function (m) { return m.r === 0; });
      if (exact.length === 1) add(exact[0].c); else close();
    };
    draw();
    return {
      codes: function () { return chosen.map(function (c) { return c.code; }); },
      set: function (codes) { chosen = all.filter(function (c) { return codes.indexOf(c.code) >= 0; }); input.value = ""; draw(); close(); },
      leftover: function () { return input.value.trim(); }
    };
  };
})();
