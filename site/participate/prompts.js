/* Background text that people copy into their own AI assistant. It only informs: no tasks, no
   questions, no output format. People continue in their own words. Edit the wording here.
   Only the attribute texts go in, never anything about the reviewer or other people. */
(function () {
  "use strict";

  function describe(a) {
    var lines = [a.id + " " + a.name, "  Definition: " + a.definition,
      "  Tier: " + (a.tier === "TBD" ? "not yet decided" : a.tier),
      "  Type: " + a.type + (a.unit ? ", unit: " + a.unit : "")];
    if (a.allowed_values.length) lines.push("  Draft values: " + a.allowed_values.join(", "));
    else if (a.type.indexOf("Enum") === 0) lines.push("  Draft values: not yet specified");
    if (a.reference) lines.push("  Candidate reference: " + a.reference);
    if (a.notes) lines.push("  Note: " + a.notes);
    return lines.join("\n");
  }

  function build(category, list, single) {
    return [
      "Some background first.",
      "Colouring Cities is an international research programme. Research institutions in different countries run open platforms that collect and map data about buildings, such as their age, use and size.",
      "For Colouring Cities we are developing the Colouring Building Contract: a shared way to describe buildings, so that data from different countries can be compared. At its centre is a draft list of building attributes, which experts from different countries are now reviewing. Nothing in it is agreed yet.",
      "Each attribute has a tier. Tier 1 can mean the same in every country. Tier 2 depends on national or local rules. The tier is about meaning, not about whether data exists.",
      (single ? "The topic here is one attribute from the category \"" + category + "\":"
        : "The topic here is the category \"" + category + "\". It has these attributes:"),
      list.map(describe).join("\n\n"),
      "That is the background. I want to talk about " + (single ? "this attribute." : "this category.")
    ].join("\n\n") + "\n\n";
  }

  window.reviewPrompts = {
    category: function (category, list) { return build(category, list, false); },
    attribute: function (a) { return build(a.category, [a], true); }
  };
})();
