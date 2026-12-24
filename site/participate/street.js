/* The illustrated street. All buildings are invented; terms come from the attribute list. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", GROUND = 196;
  var NEUTRAL = "#d3cabb";
  var B = [
    { x: 24, w: 74, m: 13, roof: "gable", year: 1895, use: "Residential", mat: "masonry", life: "existing", her: 1, acc: "no", ctx: "Residential" },
    { x: 98, w: 58, m: 15, roof: "gable", year: 1908, use: "Residential", mat: "masonry", life: "existing", acc: "limited", ctx: "Residential" },
    { x: 156, w: 58, m: 14, roof: "gable", year: 1931, use: "Residential", mat: "timber", life: "existing", pv: 1, acc: "no", ctx: "Residential" },
    { x: 244, w: 86, m: 10, roof: "flat", year: 2004, use: "retail", mat: "steel", life: "existing", pv: 1, acc: "yes", ctx: "Commercial" },
    { x: 354, w: 46, m: 20, roof: "spire", year: 1872, use: "religious/community", mat: "masonry", life: "existing", her: 1, acc: "limited", ctx: "Commercial" },
    { x: 424, w: 82, m: 25, roof: "flat", year: 1998, use: "office", mat: "concrete", life: "existing", green: 1, acc: "yes", ctx: "Commercial" },
    { x: 530, w: 92, m: 11, roof: "flat", year: 1974, use: "education", mat: "concrete", life: "existing", green: 1, acc: "yes", ctx: "Public services" },
    { x: 648, w: 66, m: 16, roof: "flat", year: 1962, use: "health", mat: "concrete", life: "under_demolition", acc: "yes", ctx: "Public services" },
    { x: 740, w: 84, m: 9, roof: "shed", year: 1955, use: "manufacturing", mat: "steel", life: "existing", pv: 1, acc: "limited", ctx: "Industrial" },
    { x: 852, w: 78, m: 18, roof: "flat", year: 2026, use: "Residential", mat: "timber", life: "under_construction", pv: 1, green: 1, acc: "yes", ctx: "Residential" }
  ];
  function lookup(key, map) { return { colour: function (b) { return map[b[key]]; }, legend: map }; }
  function bins(value, list) {
    var legend = {};
    list.forEach(function (x) { legend[x[1]] = x[2]; });
    return { legend: legend, colour: function (b) { return list.filter(function (x) { return value(b) < x[0]; })[0][2]; } };
  }
  function attached(b) { return B.filter(function (o) { return o !== b && (o.x === b.x + b.w || o.x + o.w === b.x); }).length; }

  var THEMES = {
    "Age": Object.assign({ by: "Construction year" }, bins(function (b) { return b.year; }, [[1900, "before 1900", "#4b2f68"], [1945, "1900–1944", "#6f4f9c"], [1970, "1945–1969", "#9a78c2"], [2000, "1970–1999", "#c2a6de"], [9999, "2000 and later", "#e7dbf3"]])),
    "Spatial Context": Object.assign({ by: "Land use context (example classes)", ground: true }, lookup("ctx", { "Residential": "#e8a33d", "Commercial": "#d4622f", "Public services": "#3b6fb6", "Industrial": "#7a5aa6" })),
    "Land Use & Ownership": Object.assign({ by: "Current building use" }, lookup("use", { "Residential": "#e8a33d", "retail": "#d4622f", "office": "#3b6fb6", "education": "#45a3a8", "health": "#c2457a", "manufacturing": "#7a5aa6", "religious/community": "#6fae5a" })),
    "Building Type": Object.assign({ by: "Number of adjacent buildings" }, bins(attached, [[1, "0", "#d4ebdf"], [2, "1", "#6fb798"], [9, "2", "#1f604b"]])),
    "Size & Geometry": Object.assign({ by: "Total building height" }, bins(function (b) { return b.m; }, [[12, "under 12 m", "#cfe4f2"], [16, "12–16 m", "#8fc1e0"], [20, "16–20 m", "#3f8fc4"], [99, "20 m and more", "#16507d"]])),
    "Construction & Materials": Object.assign({ by: "Main structural material" }, lookup("mat", { masonry: "#b5583a", concrete: "#8d9196", steel: "#4f6d9a", timber: "#d0a25c" })),
    "Building Condition & Lifecycle": Object.assign({ by: "Building lifecycle status" }, lookup("life", { existing: "#5c9a78", under_construction: "#e0b32f", under_demolition: "#b5583a" })),
    "Energy Performance & Sustainability": { by: "Photovoltaic system present", mark: "pv", legend: { "true": "#2b86bd" } },
    "Heritage & Cultural Significance": { by: "Individual heritage protection", colour: function (b) { return b.her ? "#c2457a" : NEUTRAL; }, legend: { "true": "#c2457a", "false": NEUTRAL } },
    "Environment, Resilience & Risk": { by: "Green roof present", mark: "green", legend: { "true": "#5b9a3f" } },
    "Accessibility & Building Facilities": Object.assign({ by: "Wheelchair accessibility", door: true }, lookup("acc", { yes: "#2f7d4f", limited: "#e0b32f", no: "#b5583a" }))
  };

  var svg = document.getElementById("street");
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return (parent || svg).appendChild(n);
  }
  el("rect", { width: 960, height: 230, fill: "#fbf8f2" });
  el("rect", { y: GROUND, width: 960, height: 34, fill: "#ece4d4" });
  var shapes = B.map(function (b) {
    var h = b.m * 5.6, top = GROUND - h, r = b.x + b.w, mid = b.x + b.w / 2, s = { b: b };
    s.plot = el("rect", { class: "fill", x: b.x - 12, y: GROUND, width: b.w + 24, height: 34, fill: "#ece4d4" });
    var body = el("rect", { class: "fill", x: b.x, y: top, width: b.w, height: h, fill: NEUTRAL, stroke: "#1c1a17", "stroke-opacity": .35 });
    s.fills = [body];
    var pts = { gable: [b.x - 3, top, mid, top - 26, r + 3, top], spire: [b.x, top, mid, top - 52, r, top], shed: [b.x, top, b.x, top - 16, r, top] }[b.roof];
    if (pts) s.fills.push(el("polygon", { class: "fill", points: pts.join(" "), fill: NEUTRAL, stroke: "#1c1a17", "stroke-opacity": .35 }));
    for (var y = top + 10; y < GROUND - 34; y += 20)
      for (var x = b.x + 9; x < r - 14; x += 17) el("rect", { x: x, y: y, width: 9, height: 11, fill: "#fff", "fill-opacity": .6 });
    s.door = el("rect", { class: "fill", x: mid - 7, y: GROUND - 20, width: 14, height: 20, fill: "#6f675b" });
    if (b.green) s.green = el("path", { d: "M" + b.x + " " + top + " q" + b.w / 8 + " -13 " + b.w / 4 + " 0 t" + b.w / 4 + " 0 t" + b.w / 4 + " 0 t" + b.w / 4 + " 0 z", fill: "#5b9a3f" });
    if (b.pv) s.pv = b.roof === "gable"
      ? el("polygon", { points: [mid + 5, top - 23, r - 3, top - 5, r - 9, top + 3, mid - 1, top - 15].join(" "), fill: "#2b86bd", stroke: "#fff" })
      : el("path", { d: [0.2, 0.45, 0.7].map(function (f) { return "M" + (b.x + b.w * f) + " " + (top - (b.roof === "shed" ? 16 * (1 - f) : 0)) + " l14 -9 l3 3 l-11 8 z"; }).join(" "), fill: "#2b86bd", stroke: "#2b86bd", "stroke-width": 2 });
    return s;
  });
  el("line", { x1: 0, x2: 960, y1: GROUND, y2: GROUND, stroke: "#1c1a17", "stroke-width": 1.5 });

  window.paintStreet = function (category) {
    var t = THEMES[category];
    shapes.forEach(function (s) {
      var c = t && t.colour ? t.colour(s.b) : NEUTRAL;
      s.fills.forEach(function (n) { n.style.fill = t && (t.ground || t.door) ? NEUTRAL : c; });
      s.plot.style.fill = t && t.ground ? c : "#ece4d4";
      s.door.style.fill = t && t.door ? c : "#6f675b";
      ["pv", "green"].forEach(function (k) { if (s[k]) s[k].style.opacity = t && t.mark === k ? 1 : 0; });
    });
    document.getElementById("street-caption").textContent = t ? "Example: " + t.by : "";
    var legend = document.getElementById("street-legend");
    legend.textContent = "";
    Object.keys(t ? t.legend : {}).forEach(function (k) {
      var item = document.createElement("span"), dot = document.createElement("i");
      dot.style.background = t.legend[k];
      item.append(dot, k);
      legend.append(item);
    });
  };
})();
