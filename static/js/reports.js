(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function cleanValue(value) {
    value = String(value || "").trim();

    if (
      (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'") ||
      (value.charAt(0) === "\"" && value.charAt(value.length - 1) === "\"")
    ) {
      value = value.slice(1, -1);
    }

    return value;
  }

  function isMissing(value) {
    value = String(value || "").trim();
    return !value || value === "." || value === "?";
  }

  function getItem(state, names) {
    var items = state.items || {};

    for (var i = 0; i < names.length; i++) {
      var value = items[names[i]];

      if (!isMissing(value)) {
        return cleanValue(value);
      }
    }

    return "";
  }

  function typographicMinus(value) {
    return String(value || "").replace(/-/g, "–");
  }

  var subDigits = {
    "0": "₀",
    "1": "₁",
    "2": "₂",
    "3": "₃",
    "4": "₄",
    "5": "₅",
    "6": "₆",
    "7": "₇",
    "8": "₈",
    "9": "₉",
    ".": "."
  };

  var supChars = {
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
    "+": "⁺",
    "-": "⁻"
  };

  var unicodeSubscriptMap = {
    "0": "₀",
    "1": "₁",
    "2": "₂",
    "3": "₃",
    "4": "₄",
    "5": "₅",
    "6": "₆",
    "7": "₇",
    "8": "₈",
    "9": "₉",
    "+": "₊",
    "-": "₋",
    "a": "ₐ",
    "e": "ₑ",
    "h": "ₕ",
    "i": "ᵢ",
    "j": "ⱼ",
    "k": "ₖ",
    "l": "ₗ",
    "m": "ₘ",
    "n": "ₙ",
    "o": "ₒ",
    "p": "ₚ",
    "r": "ᵣ",
    "s": "ₛ",
    "t": "ₜ",
    "u": "ᵤ",
    "v": "ᵥ",
    "x": "ₓ"
  };

  function toSubscript(str) {
    return String(str || "").replace(/[0-9.]/g, function (ch) {
      return subDigits[ch] || ch;
    });
  }

  function toSuperscript(str) {
    return String(str || "").replace(/[0-9+-]/g, function (ch) {
      return supChars[ch] || ch;
    });
  }

  function toUnicodeSubscriptText(str) {
    return String(str || "").replace(/[A-Za-z0-9+\-]/g, function (ch) {
      return unicodeSubscriptMap[ch.toLowerCase()] || ch;
    });
  }

  function formatFormulaText(formula) {
    formula = cleanValue(formula);

    if (!formula) {
      return "";
    }

    var parts = formula.split(/(,\s*)/);

    return parts.map(function (part) {
      if (/^,\s*$/.test(part)) {
        return ", ";
      }

      var s = part.trim();

      s = s.replace(/([A-Z][a-z]?)(\d+(?:\.\d+)?)/g, function (_, el, num) {
        return el + toSubscript(num);
      });

      s = s.replace(/\s+/g, "");

      s = s.replace(/(\d+)([+-])/g, function (_, num, sign) {
        return toSuperscript(num + sign);
      });

      s = s.replace(/([+-])/g, function (_, sign) {
        return toSuperscript(sign);
      });

      return s;
    }).join("");
  }

  function formatSpaceGroupHtml(spaceGroup, itNumber) {
    var sg = cleanValue(spaceGroup).replace(/\s+/g, "");

    if (!sg) {
      return "";
    }

    sg = sg.replace(/([2346])([123456])/g, function (_, axis, screw) {
      return axis + toSubscript(screw);
    });

    sg = sg.replace(/[A-Za-z]+/g, function (letters) {
      return "<i>" + letters + "</i>";
    });

    if (itNumber) {
      sg += " (No. " + escapeHtml(itNumber) + ")";
    }

    return sg;
  }

  function atomElement(label) {
    var m = String(label || "").match(/^([A-Z][a-z]?)/);
    return m ? m[1] : "";
  }

  function itemAtomLabels(item) {
    var text = String(item.atomsText || "");

    text = text.replace(/\^[A-Za-zIVXLCDM]+/g, "");
    text = text.replace(/'{1,3}(?=\.{3}|-|$)/g, "");

    return text.split(/\.{3}|-/).filter(Boolean);
  }

  function itemMatchesFilter(item, filter) {
    filter = filter || {};

    var element = filter.element || "all";
    var atom = filter.atom || "all";
    var labels = itemAtomLabels(item);

    if (atom !== "all") {
      return labels.indexOf(atom) !== -1;
    }

    if (element !== "all") {
      return labels.some(function (label) {
        return atomElement(label) === element;
      });
    }

    return true;
  }

  function filtered(list, filter) {
    return list.filter(function (item) {
      return itemMatchesFilter(item, filter);
    });
  }

  function isIndependentItem(item) {
    return !item.symRefs || item.symRefs.length === 0;
  }

  function independentOnlyEnabled(state) {
    return !!(
      state.selectionOptions &&
      state.selectionOptions.independentOnly
    );
  }

  function applyIndependentOnly(items, state) {
    if (!independentOnlyEnabled(state)) {
      return items;
    }

    return items.filter(isIndependentItem);
  }

  function middleAtomOnlyEnabled(state) {
    return !!(
      state.reportOptions &&
      state.reportOptions.middleAtomOnly
    );
  }

  function itemMatchesMiddleAtomFilter(item, filter) {
    var labels = itemAtomLabels(item);

    if (labels.length !== 3) {
      return true;
    }

    var middle = labels[1] || "";
    var element = filter.element || "all";
    var atom = filter.atom || "all";

    if (atom !== "all") {
      return middle === atom;
    }

    if (element !== "all") {
      return atomElement(middle) === element;
    }

    return true;
  }

  function applyMiddleAtomOnlyToAngles(items, state, filter) {
    if (!middleAtomOnlyEnabled(state)) {
      return items;
    }

    return items.filter(function (item) {
      return itemMatchesMiddleAtomFilter(item, filter);
    });
  }

  function isPrimeSymmetrySymbol(symbol) {
    return symbol === "'" || symbol === "''" || symbol === "'''";
  }

  function formatSymmetrySymbolText(symbol) {
    return String(symbol || "");
  }

  function formatSymmetryOperationHtml(operation) {
    return escapeHtml(typographicMinus(operation || "")).replace(/([XYZxyz])/g, function (m) {
      return "<i>" + m.toLowerCase() + "</i>";
    });
  }

  function formatSymmetryOperationMarkdown(operation) {
    return typographicMinus(operation || "").replace(/([XYZxyz])/g, function (m) {
      return "*" + m.toLowerCase() + "*";
    });
  }
  
  function decodeHtmlEntities(str) {
    return String(str || "")
      .replace(/&ndash;/g, "–")
      .replace(/&middot;&middot;&middot;/g, "···")
      .replace(/&middot;/g, "·")
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&amp;/g, "&");
  }

  function inlineHtmlToMarkdown(str) {
    var s = String(str || "");

    s = decodeHtmlEntities(s);

    s = s.replace(/<strong>(.*?)<\/strong>/g, function (_, inner) {
      return "**" + inlineHtmlToMarkdown(inner) + "**";
    });

    s = s.replace(/<b>(.*?)<\/b>/g, function (_, inner) {
      return "**" + inlineHtmlToMarkdown(inner) + "**";
    });

    s = s.replace(/<i>(.*?)<\/i>/g, function (_, inner) {
      return "*" + inlineHtmlToMarkdown(inner) + "*";
    });

    s = s.replace(/<sub>(.*?)<\/sub>/g, function (_, inner) {
      return toUnicodeSubscriptText(decodeHtmlEntities(inner));
    });

    s = s.replace(/<sup>(.*?)<\/sup>/g, function (_, inner) {
      inner = decodeHtmlEntities(inner);

      if (inner === "'" || inner === "''" || inner === "'''") {
        return inner;
      }

      return "^" + inner;
    });

    s = s.replace(/<[^>]+>/g, "");

    return decodeHtmlEntities(s);
  }

  function markdownCell(str) {
    return inlineHtmlToMarkdown(str).replace(/\|/g, "\\|");
  }

  function stripHtml(html) {
    return String(html || "")
      .replace(/<sup>(.*?)<\/sup>/g, "^$1")
      .replace(/<sub>(.*?)<\/sub>/g, "$1")
      .replace(/<i>(.*?)<\/i>/g, "$1")
      .replace(/<strong>(.*?)<\/strong>/g, "$1")
      .replace(/<b>(.*?)<\/b>/g, "$1")
      .replace(/<[^>]+>/g, "")
      .replace(/&ndash;/g, "–")
      .replace(/&middot;&middot;&middot;/g, "···")
      .replace(/&middot;/g, "·")
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&amp;/g, "&");
  }

  function useSiUnits(state) {
    return !!(state.reportOptions && state.reportOptions.siUnits);
  }

  function labelWithUnit(state, label, unit) {
    if (!unit) {
      return label;
    }

    return useSiUnits(state)
      ? label + " /" + unit
      : label + " [" + unit + "]";
  }

  function titleWithUnit(state, title, unit) {
    if (!unit) {
      return title;
    }

    return useSiUnits(state)
      ? title + " /" + unit
      : title + " [" + unit + "]";
  }

  function getSortOptions(state) {
    var sortOptions = state.sortOptions || {
      bonds: "cif",
      angles: "cif",
      addedDistances: "cif"
    };
  
    if (!sortOptions.addedDistances) {
      sortOptions.addedDistances = "cif";
    }
  
    return sortOptions;
  }

  function sortLabel(item) {
    return String(item.atomsText || "")
      .replace(/\^[A-Za-zIVXLCDM]+/g, "")
      .replace(/'{1,3}(?=\.{3}|-|$)/g, "")
      .toLowerCase();
  }

  function sortItems(items, mode) {
    var withIndex = items.map(function (item, index) {
      return {
        item: item,
        index: index
      };
    });

    if (!mode || mode === "cif") {
      return items.slice();
    }

    withIndex.sort(function (a, b) {
      if (mode === "atoms-asc") {
        return sortLabel(a.item).localeCompare(sortLabel(b.item)) || a.index - b.index;
      }

      if (mode === "atoms-desc") {
        return sortLabel(b.item).localeCompare(sortLabel(a.item)) || a.index - b.index;
      }

      if (mode === "value-asc") {
        return (a.item.numericalValue - b.item.numericalValue) || a.index - b.index;
      }

      if (mode === "value-desc") {
        return (b.item.numericalValue - a.item.numericalValue) || a.index - b.index;
      }

      return a.index - b.index;
    });

    return withIndex.map(function (entry) {
      return entry.item;
    });
  }

  function hklPart(min, max) {
    if (isMissing(min) || isMissing(max)) {
      return "";
    }

    var minNum = parseInt(min, 10);
    var maxNum = parseInt(max, 10);

    if (
      isFinite(minNum) &&
      isFinite(maxNum) &&
      minNum === -maxNum
    ) {
      return "±" + Math.abs(maxNum);
    }

    return typographicMinus(min) + " - " + typographicMinus(max);
  }

  function hklRange(state) {
    var h = hklPart(
      getItem(state, ["_diffrn_reflns_limit_h_min"]),
      getItem(state, ["_diffrn_reflns_limit_h_max"])
    );

    var k = hklPart(
      getItem(state, ["_diffrn_reflns_limit_k_min"]),
      getItem(state, ["_diffrn_reflns_limit_k_max"])
    );

    var l = hklPart(
      getItem(state, ["_diffrn_reflns_limit_l_min"]),
      getItem(state, ["_diffrn_reflns_limit_l_max"])
    );

    return [h, k, l].filter(Boolean).join(", ");
  }

  function makeCrystalRows(state) {
    var rows = [];

    var formula = getItem(state, ["_chemical_formula_sum"]);
    var moiety = getItem(state, ["_chemical_formula_moiety"]);
    var formulaWeight = getItem(state, ["_chemical_formula_weight"]);
    var temp = getItem(state, ["_diffrn_ambient_temperature", "_cell_measurement_temperature"]);
    var crystalSystem = getItem(state, ["_space_group_crystal_system", "_symmetry_cell_setting"]);
    var spaceGroup = getItem(state, ["_space_group_name_H-M_alt", "_symmetry_space_group_name_H-M"]);
    var itNumber = getItem(state, ["_space_group_IT_number"]);
    var sizeMax = getItem(state, ["_exptl_crystal_size_max"]);
    var sizeMid = getItem(state, ["_exptl_crystal_size_mid"]);
    var sizeMin = getItem(state, ["_exptl_crystal_size_min"]);
    var thetaMin = getItem(state, ["_diffrn_reflns_theta_min", "_cell_measurement_theta_min"]);
    var thetaMax = getItem(state, ["_diffrn_reflns_theta_max", "_cell_measurement_theta_max"]);
    var rInt = getItem(state, ["_diffrn_reflns_av_R_equivalents"]);
    var unique = getItem(state, ["_reflns_number_total"]);
    var rGt = getItem(state, ["_refine_ls_R_factor_gt"]);
    var wrGt = getItem(state, ["_refine_ls_wR_factor_gt"]);
    var rAll = getItem(state, ["_refine_ls_R_factor_all"]);
    var wrAll = getItem(state, ["_refine_ls_wR_factor_ref"]);
    var diffMin = getItem(state, ["_refine_diff_density_min"]);
    var diffMax = getItem(state, ["_refine_diff_density_max"]);
    var flack = getItem(state, ["_refine_ls_abs_structure_Flack"]);
    var tMin = getItem(state, [
      "_exptl_absorpt_correction_T_min",
      "_exptl_transmission_factor_min",
      "_shelx_estimated_absorpt_T_min"
    ]);
    var tMax = getItem(state, [
      "_exptl_absorpt_correction_T_max",
      "_exptl_transmission_factor_max",
      "_shelx_estimated_absorpt_T_max"
    ]);

    /*
      Structures read from a Diamond document: the refinement and data
      collection rows are kept and marked instead of being left out.
    */
    var fromDiamond = state.sourceFormat === "diamond";
    var fromShelx = state.sourceFormat === "shelx";
    var NOT_IN_DIAMOND = fromShelx ? "not in .res file" : "not in Diamond file";

    function add(labelHtml, valueHtml, labelText, valueText) {
      if (!isMissing(valueText !== undefined ? valueText : valueHtml)) {
        rows.push({
          labelHtml: labelHtml,
          valueHtml: valueHtml,
          labelText: labelText || stripHtml(labelHtml),
          valueText: valueText || stripHtml(valueHtml)
        });
      }
    }

    function addOrNote(labelHtml, valueHtml, labelText, valueText) {
      var value = valueText !== undefined ? valueText : valueHtml;

      if (!isMissing(value)) {
        add(labelHtml, valueHtml, labelText, valueText);
      } else if (fromDiamond || fromShelx) {
        rows.push({
          labelHtml: labelHtml,
          valueHtml: "<i>" + NOT_IN_DIAMOND + "</i>",
          labelText: labelText || stripHtml(labelHtml),
          valueText: NOT_IN_DIAMOND,
          missing: true
        });
      }
    }

    add("empirical formula", escapeHtml(formatFormulaText(formula)), "empirical formula", formatFormulaText(formula));
    add("moiety formula", escapeHtml(formatFormulaText(moiety)), "moiety formula", formatFormulaText(moiety));
    add("formula weight", escapeHtml(formulaWeight));

    addOrNote(labelWithUnit(state, "<i>T</i>", "K"), escapeHtml(temp), labelWithUnit(state, "T", "K"), temp);

    if (sizeMax || sizeMid || sizeMin) {
      var size = [sizeMax, sizeMid, sizeMin].filter(Boolean).join(" × ");
      add(labelWithUnit(state, "crystal size", "mm³"), escapeHtml(size), labelWithUnit(state, "crystal size", "mm³"), size);
    } else {
      addOrNote(labelWithUnit(state, "crystal size", "mm³"), "", labelWithUnit(state, "crystal size", "mm³"), "");
    }

    add("crystal system", escapeHtml(crystalSystem));

    if (spaceGroup) {
      var sgHtml = formatSpaceGroupHtml(spaceGroup, itNumber);
      var sgText = stripHtml(sgHtml);
      add("space group", sgHtml, "space group", sgText);
    } else if (fromDiamond && itNumber) {
      /* Diamond stores the number; the symbol is known only for common settings */
      add("space group", "No. " + escapeHtml(itNumber) + " <i>(symbol not in Diamond file)</i>", "space group", "No. " + itNumber + " (symbol not in Diamond file)");
    } else if (fromShelx) {
      /* operations of an unusual setting/origin: no symbol in the table */
      rows.push({
        labelHtml: "space group",
        valueHtml: "<i>not identified from the .res symmetry operations</i>",
        labelText: "space group",
        valueText: "not identified from the .res symmetry operations",
        missing: true
      });
    }

    add(labelWithUnit(state, "<i>a</i>", "Å"), escapeHtml(getItem(state, ["_cell_length_a"])), labelWithUnit(state, "a", "Å"), getItem(state, ["_cell_length_a"]));
    add(labelWithUnit(state, "<i>b</i>", "Å"), escapeHtml(getItem(state, ["_cell_length_b"])), labelWithUnit(state, "b", "Å"), getItem(state, ["_cell_length_b"]));
    add(labelWithUnit(state, "<i>c</i>", "Å"), escapeHtml(getItem(state, ["_cell_length_c"])), labelWithUnit(state, "c", "Å"), getItem(state, ["_cell_length_c"]));
    add(labelWithUnit(state, "<i>α</i>", "°"), escapeHtml(getItem(state, ["_cell_angle_alpha"])), labelWithUnit(state, "α", "°"), getItem(state, ["_cell_angle_alpha"]));
    add(labelWithUnit(state, "<i>β</i>", "°"), escapeHtml(getItem(state, ["_cell_angle_beta"])), labelWithUnit(state, "β", "°"), getItem(state, ["_cell_angle_beta"]));
    add(labelWithUnit(state, "<i>γ</i>", "°"), escapeHtml(getItem(state, ["_cell_angle_gamma"])), labelWithUnit(state, "γ", "°"), getItem(state, ["_cell_angle_gamma"]));
    add(labelWithUnit(state, "<i>V</i>", "Å³"), escapeHtml(getItem(state, ["_cell_volume"])), labelWithUnit(state, "V", "Å³"), getItem(state, ["_cell_volume"]));

    add("<i>Z</i>", escapeHtml(getItem(state, ["_cell_formula_units_Z"])), "Z", getItem(state, ["_cell_formula_units_Z"]));
    add(labelWithUnit(state, "<i>ρ</i>", "g·cm⁻³"), escapeHtml(getItem(state, ["_exptl_crystal_density_diffrn"])), labelWithUnit(state, "ρ", "g·cm⁻³"), getItem(state, ["_exptl_crystal_density_diffrn"]));
    addOrNote("<i>F</i>(000)", escapeHtml(getItem(state, ["_exptl_crystal_F_000"])), "F(000)", getItem(state, ["_exptl_crystal_F_000"]));
    addOrNote(labelWithUnit(state, "<i>µ</i>", "mm⁻¹"), escapeHtml(getItem(state, ["_exptl_absorpt_coefficient_mu"])), labelWithUnit(state, "µ", "mm⁻¹"), getItem(state, ["_exptl_absorpt_coefficient_mu"]));

    if (tMin || tMax) {
      add("<i>T</i><sub>min</sub> / <i>T</i><sub>max</sub>", escapeHtml((tMin || "?") + " / " + (tMax || "?")), "Tmin / Tmax", (tMin || "?") + " / " + (tMax || "?"));
    }

    if (thetaMin || thetaMax) {
      var theta = typographicMinus(thetaMin || "?") + " - " + typographicMinus(thetaMax || "?");
      add(labelWithUnit(state, "<i>θ</i>-range", "°"), escapeHtml(theta), labelWithUnit(state, "θ-range", "°"), theta);
    } else {
      addOrNote(labelWithUnit(state, "<i>θ</i>-range", "°"), "", labelWithUnit(state, "θ-range", "°"), "");
    }

    var hkl = hklRange(state);

    if (hkl) {
      add("<i>hkl</i>-range", escapeHtml(hkl), "hkl-range", hkl);
    }

    addOrNote("measured refl.", escapeHtml(getItem(state, ["_diffrn_reflns_number"])), "measured refl.", getItem(state, ["_diffrn_reflns_number"]));

    if (unique || rInt) {
      var uniqueText = (unique || "?") + (rInt ? " [" + rInt + "]" : "");
      add("unique refl. [<i>R</i><sub>int</sub>]", escapeHtml(uniqueText), "unique refl. [Rint]", uniqueText);
    } else {
      addOrNote("unique refl. [<i>R</i><sub>int</sub>]", "", "unique refl. [Rint]", "");
    }

    addOrNote("observed refl. (<i>I</i> &gt; 2σ(<i>I</i>))", escapeHtml(getItem(state, ["_reflns_number_gt"])), "observed refl. (I > 2σ(I))", getItem(state, ["_reflns_number_gt"]));

    var reflns = getItem(state, ["_refine_ls_number_reflns", "_reflns_number_total"]);
    var restraints = getItem(state, ["_refine_ls_number_restraints"]);
    var params = getItem(state, ["_refine_ls_number_parameters"]);

    if (reflns || restraints || params) {
      var d = [reflns || "?", restraints || "?", params || "?"].join(" / ");
      add("data / restraints / param.", escapeHtml(d), "data / restraints / param.", d);
    } else {
      addOrNote("data / restraints / param.", "", "data / restraints / param.", "");
    }

    addOrNote("goodness-of-fit (<i>F</i>²)", escapeHtml(getItem(state, ["_refine_ls_goodness_of_fit_ref"])), "goodness-of-fit (F²)", getItem(state, ["_refine_ls_goodness_of_fit_ref"]));

    if (fromShelx && rGt && !wrGt) {
      /* SHELXL writes wR2 only for all data into the .res file */
      add("<i>R</i>1, <i>wR</i>2 (<i>I</i> &gt; 2σ(<i>I</i>))", escapeHtml(rGt) + " / <i>" + NOT_IN_DIAMOND + "</i>", "R1, wR2 (I > 2σ(I))", rGt + " / " + NOT_IN_DIAMOND);
    } else if (rGt || wrGt) {
      var rgtText = (rGt || "?") + " / " + (wrGt || "?");
      add("<i>R</i>1, <i>wR</i>2 (<i>I</i> &gt; 2σ(<i>I</i>))", escapeHtml(rgtText), "R1, wR2 (I > 2σ(I))", rgtText);
    } else {
      addOrNote("<i>R</i>1, <i>wR</i>2 (<i>I</i> &gt; 2σ(<i>I</i>))", "", "R1, wR2 (I > 2σ(I))", "");
    }

    if (rAll || wrAll) {
      var rallText = (rAll || "?") + " / " + (wrAll || "?");
      add("<i>R</i>1, <i>wR</i>2 (all data)", escapeHtml(rallText), "R1, wR2 (all data)", rallText);
    } else {
      addOrNote("<i>R</i>1, <i>wR</i>2 (all data)", "", "R1, wR2 (all data)", "");
    }

    if (flack) {
      add("abs. struct. param.", escapeHtml(typographicMinus(flack)), "abs. struct. param.", typographicMinus(flack));
    }

    if (diffMin || diffMax) {
      var diff = typographicMinus(diffMin || "?") + " / " + typographicMinus(diffMax || "?");
      add(labelWithUnit(state, "res. el. dens.", "e·Å⁻³"), escapeHtml(diff), labelWithUnit(state, "res. el. dens.", "e·Å⁻³"), diff);
    } else {
      addOrNote(labelWithUnit(state, "res. el. dens.", "e·Å⁻³"), "", labelWithUnit(state, "res. el. dens.", "e·Å⁻³"), "");
    }

    return rows;
  }

  function geometryCshmEntries(result) {
    var cshm = result.cshm || {};
  
    return Object.keys(cshm).map(function (key) {
      return {
        label: key,
        value: cshm[key]
      };
    }).filter(function (entry) {
      return typeof entry.value === "number" && isFinite(entry.value);
    }).sort(function (a, b) {
      return a.value - b.value;
    });
  }
  
  function ringAtomsHtml(result) {
    return (result.atomsHtml || "") + (result.reversed ? " <span class=\"hint\">(reversed)</span>" : "");
  }

  function ringConformationText(result) {
    var c = result.classification;

    if (!c) {
      return "—";
    }

    if (c.family === "Planar") {
      return "Planar";
    }

    return c.family + " (" + c.symbol + ")" + (c.approximate ? " (approx.)" : "");
  }

  function ringBoeyensText(result) {
    var decomp = result.boeyens;

    if (!decomp) {
      return "—";
    }

    function pct(f) { return (f * 100).toFixed(1); }

    if (decomp.N === 6) {
      var chairNote = decomp.chair.sign < 0 ? ", inverted" : "";

      return (
        pct(decomp.chair.fraction) + "% Chair" + chairNote + " + " +
        pct(decomp.boat.fraction) + "% Boat (φ=" + decomp.boat.phase + "°) + " +
        pct(decomp.twistBoat.fraction) + "% Twist-Boat (φ=" + decomp.twistBoat.phase + "°)"
      );
    }

    return (
      pct(decomp.envelope.fraction) + "% Envelope (φ=" + decomp.envelope.phase + "°) + " +
      pct(decomp.twist.fraction) + "% Twist (φ=" + decomp.twist.phase + "°)"
    );
  }

  function ringValueWithEsd(value, esd) {
    if (typeof value !== "number" || !isFinite(value)) {
      return "—";
    }

    if (typeof esd !== "number" || !isFinite(esd) || esd <= 0) {
      return Number(value).toFixed(4);
    }

    var exp = Math.floor(Math.log10(esd));
    var decimals = Math.max(0, Math.min(6, -exp + 1));
    var esdDigits = Math.round(esd * Math.pow(10, decimals));

    return Number(value).toFixed(decimals) + "(" + esdDigits + ")";
  }

  function geometryHasValues(result) {
    var descriptors = result.descriptors || {};
    var keys = ["τ₄", "τ₄′", "τ₅", "V /Å³"];
  
    if (geometryCshmEntries(result).length) {
      return true;
    }
  
    return keys.some(function (key) {
      return typeof descriptors[key] === "number" && isFinite(descriptors[key]);
    });
  }
  
  function geometryLigandsHtml(result) {
    return (result.ligands || []).map(function (ligand) {
      var label = escapeHtml(ligand.label || "");
      var symbol = ligand.symmetry && ligand.symmetry !== "—" ? ligand.symmetry : "";
      var sup = isPrimeSymmetrySymbol(symbol) ? symbol : (symbol ? "<sup>" + symbol + "</sup>" : "");

      return label + sup;
    }).join(", ");
  }
  
  function geometryCshmHtml(result) {
    var entries = geometryCshmEntries(result);
  
    if (!entries.length) {
      return "—";
    }
  
    return entries.map(function (entry, index) {
      var text = escapeHtml(entry.label + " " + Number(entry.value).toFixed(4));
  
      return index === 0
        ? "<strong>" + text + "</strong>"
        : text;
    }).join("; ");
  }
  
  function geometryCshmText(result) {
    var entries = geometryCshmEntries(result);
  
    if (!entries.length) {
      return "—";
    }
  
    return entries.map(function (entry) {
      return entry.label + " " + Number(entry.value).toFixed(4);
    }).join("; ");
  }
  
  function geometryCshmRtf(result) {
    var entries = geometryCshmEntries(result);
  
    if (!entries.length) {
      return rtfEscape("—");
    }
  
    return entries.map(function (entry, index) {
      var text = rtfEscape(entry.label + " " + Number(entry.value).toFixed(4));
  
      return index === 0
        ? "{\\b " + text + "}"
        : text;
    }).join(rtfEscape("; "));
  }
  
  function geometryCshmMarkdown(result) {
    var entries = geometryCshmEntries(result);
  
    if (!entries.length) {
      return "—";
    }
  
    return entries.map(function (entry, index) {
      var text = entry.label + " " + Number(entry.value).toFixed(4);
  
      return index === 0
        ? "**" + text + "**"
        : text;
    }).join("; ");
  }
  
  function geometryValue(value) {
    return typeof value === "number" && isFinite(value)
      ? Number(value).toFixed(4)
      : "—";
  }

  function disorderRowsForReport(state) {
    if (!state.reportOptions || state.reportOptions.showDisorder === false) {
      return [];
    }
  
    return (state.disorderRows || []).filter(function (row) {
      return row;
    });
  }
  
  function disorderCell(value) {
    value = String(value || "").trim();
    return value || "—";
  }

  function getReportModel(state) {
    var reportFilter = state.selectionFilter || {
      element: "all",
      atom: "all"
    };

    var sortOptions = getSortOptions(state);

    var bonds = state.reportOptions.showBonds
      ? filtered(state.bonds, reportFilter)
      : [];

    var angles = state.reportOptions.showAngles
      ? filtered(state.angles, reportFilter)
      : [];

    var hbonds = state.reportOptions.showHBonds
      ? (state.hbonds || [])
      : [];

    bonds = applyIndependentOnly(bonds, state);
    angles = applyIndependentOnly(angles, state);
    angles = applyMiddleAtomOnlyToAngles(angles, state, reportFilter);

    bonds = sortItems(bonds, sortOptions.bonds);
    angles = sortItems(angles, sortOptions.angles);

    var added = filtered(
      state.addedDistances || [],
      reportFilter
    );

    added = sortItems(added, sortOptions.addedDistances);

    var mergedBonds = bonds.slice();
    var separateAdded = [];

    if (state.reportOptions.addedDisplay === "merge") {
      mergedBonds = mergedBonds.concat(added);
    } else {
      separateAdded = added;
    }

    var allForSymmetry = mergedBonds
      .concat(separateAdded)
      .concat(angles)
      .concat(hbonds);

    var symmetryNotes = CIFLord.Core.usedSymmetryNotes(state, allForSymmetry);

    // Figure captions only ever list bonds/angles/added distances, never
    // H-bonds. A symmetry code that is used exclusively by an H-bond must
    // not appear in the figure caption's symmetry sentence, since it does
    // not actually occur among the values shown in that caption.
    var figureForSymmetry = mergedBonds
      .concat(separateAdded)
      .concat(angles);

    var figureSymmetryNotes = CIFLord.Core.usedSymmetryNotes(state, figureForSymmetry);

    var geometryResults = state.reportOptions.showGeometry === false
      ? []
      : (state.geometryResults || []).filter(function (result) {
          return geometryHasValues(result);
        });
    
    var ringResults = state.reportOptions.showRings === false
      ? []
      : (state.ringResults || []);

    var geometrySymmetryNotes = symmetryNotesForSymbols(
      state,
      collectGeometrySymmetrySymbols(geometryResults)
    );

    var ringSymmetryNotes = symmetryNotesForSymbols(
      state,
      collectRingSymmetrySymbols(ringResults)
    );

    var disorderRows = disorderRowsForReport(state);

    /* Cg / pi tables (filters of the Cg / pi tab apply) */
    var cgTables = state.reportOptions.showCg === false || !CIFLord.CgUI
      ? []
      : CIFLord.CgUI.reportTables(state);
    
    return {
      dataName: state.dataName || "untitled",
      crystalRows: makeCrystalRows(state),
      bonds: mergedBonds,
      angles: angles,
      hbonds: hbonds,
      addedDistances: separateAdded,
      geometryResults: geometryResults,
      ringResults: ringResults,
      cgTables: cgTables,
      disorderRows: disorderRows,
      symmetryNotes: symmetryNotes,
      figureSymmetryNotes: figureSymmetryNotes,
      geometrySymmetryNotes: geometrySymmetryNotes,
      ringSymmetryNotes: ringSymmetryNotes,
      ortepFigureSvg: state.ortep && state.ortep.figureSvg
        ? state.ortep.figureSvg
        : ""
    };
  }

  // The Geometry-Parameters and Rings tables carry their own symmetry
  // codes (independent of the "independent only" bond/angle filter, which
  // does not apply to them). Their footnotes are scoped to exactly the
  // symbols shown in those tables, rather than reusing the Bonds/Angles
  // footnote, so nothing is missing and nothing unused is listed.
  function symmetryNotesForSymbols(state, symbols) {
    if (!symbols || !symbols.length) {
      return [];
    }

    var wanted = {};

    symbols.forEach(function (symbol) {
      wanted[symbol] = true;
    });

    return (state.symmetryNotes || []).filter(function (note) {
      return wanted[note.symbol];
    });
  }

  function collectGeometrySymmetrySymbols(results) {
    var seen = {};
    var symbols = [];

    (results || []).forEach(function (result) {
      (result.ligands || []).forEach(function (ligand) {
        var symbol = ligand.symmetry;

        if (symbol && symbol !== "—" && !seen[symbol]) {
          seen[symbol] = true;
          symbols.push(symbol);
        }
      });
    });

    return symbols;
  }

  function collectRingSymmetrySymbols(results) {
    var seen = {};
    var symbols = [];

    (results || []).forEach(function (result) {
      (result.symmetrySymbols || []).forEach(function (symbol) {
        if (symbol && !seen[symbol]) {
          seen[symbol] = true;
          symbols.push(symbol);
        }
      });
    });

    return symbols;
  }

  function htmlKeyValueTable(tableNumber, title, rows, dataName) {
    if (!rows.length) {
      return "";
    }
  
    return (
      "<h2>Table " + tableNumber + ": " +
        escapeHtml(title) +
        " for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table>" +
        "<tbody>" +
          rows.map(function (row) {
            return (
              "<tr>" +
                "<td>" + row.labelHtml + "</td>" +
                "<td>" + row.valueHtml + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }

  function htmlValueTable(tableNumber, title, items, valueHeader, dataName) {
    if (!items.length) {
      return "";
    }
  
    return (
      "<h2>Table " + tableNumber + ": " +
        escapeHtml(title) +
        " for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table>" +
        "<thead>" +
          "<tr>" +
            "<th>Atoms</th>" +
            "<th>" + escapeHtml(valueHeader) + "</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          items.map(function (item) {
            return (
              "<tr>" +
                "<td>" + item.atomsHtml + "</td>" +
                "<td class=\"number\">" + escapeHtml(item.value) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }

  function hbondTitle(state, dataName) {
    var unitText = useSiUnits(state)
      ? " /Å and /°"
      : " [Å] and [°]";

    return "Hydrogen bonds for <strong>" + escapeHtml(dataName) + "</strong>" + unitText + ".";
  }

  function hbondTitleText(state, dataName) {
    var unitText = useSiUnits(state)
      ? " /Å and /°"
      : " [Å] and [°]";

    return "Hydrogen bonds for " + dataName + unitText + ".";
  }

  function htmlHbondTable(tableNumber, state, hbonds, dataName) {
    if (!hbonds || !hbonds.length) {
      return "";
    }

    return (
      "<h2>Table " + tableNumber + ": " +
        hbondTitle(state, dataName) +
      "</h2>" +
      "<table class=\"hbond-report-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>D–H···A</th>" +
            "<th>d(D–H)</th>" +
            "<th>d(H···A)</th>" +
            "<th>d(D···A)</th>" +
            "<th>∠(DHA)</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          hbonds.map(function (item) {
            return (
              "<tr>" +
                "<td>" + item.atomsHtml + "</td>" +
                "<td class=\"number\">" + escapeHtml(item.distanceDH || "—") + "</td>" +
                "<td class=\"number\">" + escapeHtml(item.distanceHA || "—") + "</td>" +
                "<td class=\"number\">" + escapeHtml(item.distanceDA || "—") + "</td>" +
                "<td class=\"number\">" + escapeHtml(item.angleDHA || "—") + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }

  function htmlGeometryTable(tableNumber, state, results, dataName) {
    if (!results || !results.length) {
      return "";
    }
  
    var volumeHeader = titleWithUnit(state, "V", "Å³");
  
    return (
      "<h2>Table " + tableNumber + ": Geometry parameters for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"geometry-report-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Central atom</th>" +
            "<th>CN</th>" +
            "<th>Ligand atoms</th>" +
            "<th>CShM comparison</th>" +
            "<th>τ<sub>4</sub></th>" +
            "<th>τ<sub>4</sub>′</th>" +
            "<th>τ<sub>5</sub></th>" +
            "<th>" + escapeHtml(volumeHeader) + "</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          results.map(function (result) {
            var d = result.descriptors || {};
  
            return (
              "<tr>" +
                "<td>" + escapeHtml(result.centerLabel) + "</td>" +
                "<td class=\"number\">" + escapeHtml(String(result.cn)) + "</td>" +
                "<td>" + geometryLigandsHtml(result) + "</td>" +
                "<td>" + geometryCshmHtml(result) + "</td>" +
                "<td class=\"number\">" + geometryValue(d["τ₄"]) + "</td>" +
                "<td class=\"number\">" + geometryValue(d["τ₄′"]) + "</td>" +
                "<td class=\"number\">" + geometryValue(d["τ₅"]) + "</td>" +
                "<td class=\"number\">" + geometryValue(d["V /Å³"]) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }
  
  // ---- Octahedral distortion parameters (CN 6, OctaDist definitions) ----

  function octaResults(results) {
    return (results || []).filter(function (result) {
      return result && result.octahedral;
    });
  }

  function octaValue(value, digits) {
    return typeof value === "number" && isFinite(value)
      ? Number(value).toFixed(digits)
      : "—";
  }

  function octaRowValues(result) {
    var o = result.octahedral || {};

    return [
      octaValue(o.dMean, 4),
      octaValue(o.zeta, 4),
      octaValue(o.delta, 6),
      octaValue(o.sigma, 4),
      octaValue(o.theta, 4),
      octaValue(o.thetaMin, 4),
      octaValue(o.thetaMax, 4)
    ];
  }

  function octaCaptionText(dataName) {
    return "Octahedral distortion parameters for " + dataName + ".";
  }

  function htmlOctahedralTable(tableNumber, state, results, dataName) {
    results = octaResults(results);

    if (!results.length) {
      return "";
    }

    return (
      "<h2>Table " + tableNumber + ": Octahedral distortion parameters for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"octahedral-report-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Central atom</th>" +
            "<th>" + labelWithUnit(state, "<i>d</i><sub>mean</sub>", "Å") + "</th>" +
            "<th>" + labelWithUnit(state, "ζ", "Å") + "</th>" +
            "<th>Δ</th>" +
            "<th>" + labelWithUnit(state, "Σ", "°") + "</th>" +
            "<th>" + labelWithUnit(state, "Θ", "°") + "</th>" +
            "<th>" + labelWithUnit(state, "Θ<sub>min</sub>", "°") + "</th>" +
            "<th>" + labelWithUnit(state, "Θ<sub>max</sub>", "°") + "</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          results.map(function (result) {
            return (
              "<tr>" +
                "<td>" + escapeHtml(result.centerLabel) + "</td>" +
                octaRowValues(result).map(function (v) {
                  return "<td class=\"number\">" + escapeHtml(v) + "</td>";
                }).join("") +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }

  function mdOctahedralTable(tableNumber, state, results, dataName) {
    results = octaResults(results);

    if (!results.length) {
      return "";
    }

    var out = "";

    out += "## Table " + tableNumber + ": Octahedral distortion parameters for **" + dataName + "**.\n\n";
    out +=
      "| Central atom | " + labelWithUnit(state, "d(mean)", "Å") +
      " | " + labelWithUnit(state, "ζ", "Å") +
      " | Δ | " + labelWithUnit(state, "Σ", "°") +
      " | " + labelWithUnit(state, "Θ", "°") +
      " | " + labelWithUnit(state, "Θmin", "°") +
      " | " + labelWithUnit(state, "Θmax", "°") + " |\n";
    out += "|---|---:|---:|---:|---:|---:|---:|---:|\n";

    results.forEach(function (result) {
      out += "| " + markdownCell(result.centerLabel) + " | " + octaRowValues(result).join(" | ") + " |\n";
    });

    out += "\n";
    return out;
  }

  function plainOctahedralTable(tableNumber, state, results, dataName) {
    results = octaResults(results);

    if (!results.length) {
      return "";
    }

    var out = "";
    var headers = [
      "Central atom",
      labelWithUnit(state, "d(mean)", "Å"),
      labelWithUnit(state, "ζ", "Å"),
      "Δ",
      labelWithUnit(state, "Σ", "°"),
      labelWithUnit(state, "Θ", "°"),
      labelWithUnit(state, "Θmin", "°"),
      labelWithUnit(state, "Θmax", "°")
    ];

    var rows = results.map(function (result) {
      return [result.centerLabel].concat(octaRowValues(result));
    });

    var widths = headers.map(function (h) {
      return h.length;
    });

    rows.forEach(function (row) {
      row.forEach(function (cell, i) {
        widths[i] = Math.max(widths[i], String(cell || "").length);
      });
    });

    function rowLine(cells) {
      return cells.map(function (cell, i) {
        return padRight(cell, widths[i]);
      }).join("    ") + "\n";
    }

    out += plainLine("Table " + tableNumber + ": " + octaCaptionText(dataName));
    out += rowLine(headers);
    out += rowLine(widths.map(function (w) {
      return "-".repeat(w);
    }));

    rows.forEach(function (row) {
      out += rowLine(row);
    });

    out += "\n";
    return out;
  }

  function rtfOctahedralTable(tableNumber, state, results) {
    results = octaResults(results);

    if (!results.length) {
      return "";
    }

    var out = "";
    var widths = [1400, 2600, 3800, 5100, 6300, 7500, 8700, 9800];
    var si = useSiUnits(state);

    function unit(u) {
      return rtfEscape(si ? " /" + u : " [" + u + "]");
    }

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape("Octahedral distortion parameters for ") +
      "{\\b " + rtfEscape((state.dataName || "untitled")) + "}."
    );

    out += rtfGridRow([
      rtfEscape("Central atom"),
      "{\\i d}{\\sub mean}" + unit("Å"),
      rtfEscape("ζ") + unit("Å"),
      rtfEscape("Δ"),
      rtfEscape("Σ") + unit("°"),
      rtfEscape("Θ") + unit("°"),
      rtfEscape("Θ") + "{\\sub min}" + unit("°"),
      rtfEscape("Θ") + "{\\sub max}" + unit("°")
    ], widths, true);

    results.forEach(function (result) {
      out += rtfGridRow(
        [rtfEscape(result.centerLabel)].concat(octaRowValues(result).map(rtfEscape)),
        widths,
        false
      );
    });

    out += rtfBlankLine();

    return out;
  }

  function htmlRingTable(tableNumber, state, results, dataName) {
    if (!results || !results.length) {
      return "";
    }

    var hasBoeyens = results.some(function (result) { return !!result.boeyens; });
    var mainLabel = hasBoeyens ? tableNumber + ".1" : String(tableNumber);

    var main = (
      "<h2>Table " + mainLabel + ": Ring puckering parameters for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"ring-report-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Ring atoms</th>" +
            "<th>N</th>" +
            "<th>" + labelWithUnit(state, "Q", "Å") + "</th>" +
            "<th>" + labelWithUnit(state, "θ", "°") + "</th>" +
            "<th>" + labelWithUnit(state, "φ<sub>2</sub>", "°") + "</th>" +
            "<th>" + labelWithUnit(state, "q<sub>2</sub>", "Å") + "</th>" +
            "<th>" + labelWithUnit(state, "q<sub>3</sub>", "Å") + "</th>" +
            "<th>Conformation</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          results.map(function (result) {
            return (
              "<tr>" +
                "<td>" + ringAtomsHtml(result) + "</td>" +
                "<td class=\"number\">" + escapeHtml(String(result.N)) + "</td>" +
                "<td class=\"number\">" + ringValueWithEsd(result.Q, result.QEsd) + "</td>" +
                "<td class=\"number\">" + (result.N === 6 ? ringValueWithEsd(result.theta, result.thetaEsd) : "—") + "</td>" +
                "<td class=\"number\">" + ringValueWithEsd(result.phi2, result.phi2Esd) + "</td>" +
                "<td class=\"number\">" + ringValueWithEsd(result.q2, result.q2Esd) + "</td>" +
                "<td class=\"number\">" + (result.N === 6 ? ringValueWithEsd(result.q3, result.q3Esd) : "—") + "</td>" +
                "<td>" + escapeHtml(ringConformationText(result)) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );

    if (!hasBoeyens) {
      return main;
    }

    var boeyens = (
      "<h2>Table " + tableNumber + ".2: Evans-Boeyens conformational decomposition for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"ring-boeyens-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Ring atoms</th>" +
            "<th>N</th>" +
            "<th>Evans-Boeyens decomposition</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          results.map(function (result) {
            return (
              "<tr>" +
                "<td>" + ringAtomsHtml(result) + "</td>" +
                "<td class=\"number\">" + escapeHtml(String(result.N)) + "</td>" +
                "<td>" + escapeHtml(ringBoeyensText(result)) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );

    return main + boeyens;
  }
  
  /*
    Cg / pi tables (see cg-ui.js): headers are plain text, cells are HTML
    like the atom labels of the other tables (symmetry symbols as <sup>).
    Below each table: its symmetry codes, the ring definitions
    ("Cg1 is the centroid of ...") and a short explanation.
  */
  function cgSymmetryNotes(state, table) {
    return CIFLord.CgUI ? CIFLord.CgUI.symmetryNotes(state, table.symbols) : [];
  }

  function cgNoteText(state, table) {
    var defs = CIFLord.CgUI ? CIFLord.CgUI.cgDefinitions(state, table.cgs) : "";
    return [defs, table.note].filter(Boolean).join(" ");
  }

  function htmlCgTable(tableNumber, state, table, dataName) {
    var note = cgNoteText(state, table);

    return (
      "<h2>Table " + tableNumber + ": " + escapeHtml(table.title) + " for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"cg-report-table\">" +
        "<thead><tr>" +
          table.headers.map(function (h) {
            return "<th>" + escapeHtml(h) + "</th>";
          }).join("") +
        "</tr></thead>" +
        "<tbody>" +
          table.rows.map(function (row) {
            return "<tr>" + row.map(function (cell, i) {
              return "<td" + (i > 0 ? " class=\"number\"" : "") + ">" + cell + "</td>";
            }).join("") + "</tr>";
          }).join("") +
        "</tbody>" +
      "</table>" +
      htmlSymmetryNotes(cgSymmetryNotes(state, table)) +
      (note ? "<p class=\"symmetry-note\">" + escapeHtml(note) + "</p>" : "")
    );
  }

  function mdCgTable(tableNumber, state, table, dataName) {
    var out = "## Table " + tableNumber + ": " + table.title + " for **" + dataName + "**.\n\n";
    var notes = cgSymmetryNotes(state, table);
    var note = cgNoteText(state, table);

    out += "| " + table.headers.map(markdownCell).join(" | ") + " |\n";
    out += "|" + table.headers.map(function (h, i) {
      return i > 0 ? "---:" : "---";
    }).join("|") + "|\n";

    table.rows.forEach(function (row) {
      out += "| " + row.map(markdownCell).join(" | ") + " |\n";
    });

    out += "\n";

    if (notes.length) {
      out += markdownSymmetrySentence(notes) + "\n\n";
    }

    if (note) {
      out += note + "\n\n";
    }

    return out;
  }

  function plainCgTable(tableNumber, state, table, dataName) {
    var out = "";
    var headers = table.headers.slice();
    var rows = table.rows.map(function (row) {
      return row.map(plainInline);
    });
    var widths = headers.map(function (h) {
      return h.length;
    });
    var note = cgNoteText(state, table);

    rows.forEach(function (row) {
      row.forEach(function (cell, i) {
        widths[i] = Math.max(widths[i], String(cell || "").length);
      });
    });

    function rowLine(cells) {
      return cells.map(function (cell, i) {
        return padRight(cell, widths[i]);
      }).join("    ") + "\n";
    }

    out += plainLine("Table " + tableNumber + ": " + table.title + " for " + dataName + ".");
    out += rowLine(headers);
    out += rowLine(widths.map(function (w) {
      return "-".repeat(w);
    }));

    rows.forEach(function (row) {
      out += rowLine(row);
    });

    out += "\n";
    out += plainSymmetrySentence(cgSymmetryNotes(state, table));

    if (note) {
      out += note + "\n\n";
    }

    return out;
  }

  function rtfCgRow(cells, bold) {
    /* first column wider, the others share the rest of 10000 twips */
    var first = cells.length > 2 ? 2600 : 6000;
    var step = (10000 - first) / Math.max(1, cells.length - 1);
    var out = "{\\trowd\\trgaph108\\trql";

    cells.forEach(function (c, i) {
      out += "\\cellx" + Math.round(i === 0 ? first : first + step * i);
    });

    cells.forEach(function (cell, i) {
      out += "\\pard\\intbl" + (i > 0 ? "\\qr" : "") + " \\f0\\fs18 " +
        (bold ? "{\\b " + cell + "}" : cell) +
        "\\cell";
    });

    out += "\\row}\n";

    return out;
  }

  function rtfCgTable(tableNumber, state, table, dataName) {
    var out = "";
    var note = cgNoteText(state, table);

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape(table.title + " for ") +
      "{\\b " + rtfEscape(dataName) + "}."
    );

    out += rtfCgRow(table.headers.map(rtfEscape), true);

    table.rows.forEach(function (row) {
      out += rtfCgRow(row.map(rtfInlineFromHtml), false);
    });

    out += rtfBlankLine();
    out += rtfSymmetryNotes(cgSymmetryNotes(state, table));

    if (note) {
      out += rtfParagraph(rtfEscape(note));
    }

    return out;
  }

  function htmlDisorderTable(tableNumber, rows, dataName) {
    if (!rows || !rows.length) {
      return "";
    }
  
    return (
      "<h2>Table " + tableNumber + ": Disorder model for <strong>" +
        escapeHtml(dataName) +
        "</strong>.</h2>" +
      "<table class=\"disorder-report-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Assembly</th>" +
            "<th>Part</th>" +
            "<th>Occupancy</th>" +
            "<th>Atoms</th>" +
            "<th>Moiety</th>" +
            "<th>Restraints</th>" +
            "<th>Constraints</th>" +
            "<th>Comment</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" +
          rows.map(function (row) {
            return (
              "<tr>" +
                "<td>" + escapeHtml(disorderCell(row.assembly)) + "</td>" +
                "<td class=\"number\">" + escapeHtml(disorderCell(row.part)) + "</td>" +
                "<td class=\"number\">" + escapeHtml(disorderCell(row.occupancy)) + "</td>" +
                "<td>" + escapeHtml(disorderCell(row.atomsText)) + "</td>" +
                "<td>" + escapeHtml(disorderCell(row.moiety)) + "</td>" +
                "<td>" + escapeHtml(disorderCell(row.restraints)) + "</td>" +
                "<td>" + escapeHtml(disorderCell(row.constraints)) + "</td>" +
                "<td>" + escapeHtml(disorderCell(row.comment)) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody>" +
      "</table>"
    );
  }  
  
  function htmlSymmetrySentence(notes) {
    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    var text = notes.map(function (note) {
      return "(" + escapeHtml(formatSymmetrySymbolText(note.symbol)) + ") " +
        formatSymmetryOperationHtml(note.operation);
    }).join("; ");

    return label + " " + text + ".";
  }

  function markdownSymmetrySentence(notes) {
    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    var text = notes.map(function (note) {
      return "(" + formatSymmetrySymbolText(note.symbol) + ") " +
        formatSymmetryOperationMarkdown(note.operation);
    }).join("; ");

    return label + " " + text + ".";
  }

  function htmlSymmetryNotes(notes) {
    var sentence = htmlSymmetrySentence(notes);

    if (!sentence) {
      return "";
    }

    var split = sentence.indexOf(":");

    if (split !== -1) {
      return (
        "<p class=\"symmetry-note\"><strong>" +
        sentence.slice(0, split + 1) +
        "</strong>" +
        sentence.slice(split + 1) +
        "</p>"
      );
    }

    return "<p class=\"symmetry-note\">" + sentence + "</p>";
  }

  function htmlOrtepFigure(model) {
    if (!model.ortepFigureSvg) {
      return "";
    }

    return (
      "<div class=\"ortep-preview-figure\">" +
        "<div class=\"ortep-preview-figure-svg\">" +
          model.ortepFigureSvg +
        "</div>" +
      "</div>"
    );
  }

  function makeCaptionHtml(model, state) {
    var distances = model.bonds.concat(model.addedDistances);
    var parts = [];
    var body;
    var sym;

    if (distances.length) {
      parts.push(
        distances.map(function (item) {
          return item.atomsHtml + " " + item.value;
        }).join(", ")
      );
    }

    if (model.angles.length) {
      parts.push(
        model.angles.map(function (item) {
          return item.atomsHtml + " " + item.value;
        }).join(", ")
      );
    }

    if (parts.length) {
      body =
        "Selected distances " +
        (useSiUnits(state) ? "/Å" : "[Å]") +
        " and angles " +
        (useSiUnits(state) ? "/°" : "[°]") +
        " for <strong>" +
        escapeHtml(model.dataName) +
        "</strong>: " +
        parts.join("; ") +
        ".";
    } else {
      body =
        "No values selected for <strong>" +
        escapeHtml(model.dataName) +
        "</strong>.";
    }

    sym = htmlSymmetrySentence(model.figureSymmetryNotes);

    if (sym) {
      body += " " + sym;
    }

    return body;
  }

  function makeCaptionMarkdown(model, state) {
    var distances = model.bonds.concat(model.addedDistances);
    var parts = [];
    var body;
    var sym;

    if (distances.length) {
      parts.push(
        distances.map(function (item) {
          return inlineHtmlToMarkdown(item.atomsHtml) + " " + item.value;
        }).join(", ")
      );
    }

    if (model.angles.length) {
      parts.push(
        model.angles.map(function (item) {
          return inlineHtmlToMarkdown(item.atomsHtml) + " " + item.value;
        }).join(", ")
      );
    }

    if (parts.length) {
      body =
        "Selected distances " +
        (useSiUnits(state) ? "/Å" : "[Å]") +
        " and angles " +
        (useSiUnits(state) ? "/°" : "[°]") +
        " for **" +
        model.dataName +
        "**: " +
        parts.join("; ") +
        ".";
    } else {
      body = "No values selected for **" + model.dataName + "**.";
    }

    sym = markdownSymmetrySentence(model.figureSymmetryNotes);

    if (sym) {
      body += " " + sym;
    }

    return body;
  }

  function htmlDocumentTitle(state) {
    var title = state.dataName || state.fileName || "CIFLord report";

    return String(title || "CIFLord report")
      .replace(/\s+/g, " ")
      .trim();
  }

  function standaloneHtmlCss() {
    return [
      "html {",
      "  background: #f3f4f6;",
      "}",
      "",
      "body {",
      "  margin: 0;",
      "  background: #f3f4f6;",
      "  color: #111827;",
      "  font-family: system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;",
      "  font-size: 15px;",
      "  line-height: 1.45;",
      "}",
      "",
      ".report-document {",
      "  max-width: 980px;",
      "  margin: 2rem auto;",
      "  padding: 2rem;",
      "  background: #ffffff;",
      "  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);",
      "}",
      "",
      "h1 {",
      "  margin: 0 0 1.4rem;",
      "  font-size: 1.65rem;",
      "  line-height: 1.2;",
      "}",
      "",
      "h2 {",
      "  margin: 1.6rem 0 0.55rem;",
      "  font-size: 1.02rem;",
      "  line-height: 1.3;",
      "}",
      "",
      "h3 {",
      "  margin: 1.2rem 0 0.45rem;",
      "  font-size: 0.95rem;",
      "}",
      "",
      "p {",
      "  margin: 0.55rem 0;",
      "}",
      "",
      "table {",
      "  width: 100%;",
      "  border-collapse: collapse;",
      "  margin: 0.55rem 0 1.1rem;",
      "  font-size: 0.92rem;",
      "}",
      "",
      "th,",
      "td {",
      "  border: 1px solid #d1d5db;",
      "  padding: 0.32rem 0.45rem;",
      "  vertical-align: top;",
      "}",
      "",
      "th {",
      "  background: #f3f4f6;",
      "  text-align: left;",
      "  font-weight: 650;",
      "}",
      "",
      "td.number,",
      "th.number {",
      "  text-align: right;",
      "  font-variant-numeric: tabular-nums;",
      "  white-space: nowrap;",
      "}",
      "",
      ".symmetry-note {",
      "  margin: 1rem 0;",
      "  color: #374151;",
      "}",
      "",
      ".hint {",
      "  color: #6b7280;",
      "}",
      "",
      ".geometry-report-table,",
      ".octahedral-report-table,",
      ".cg-report-table,",
      ".disorder-report-table {",
      "  font-size: 0.86rem;",
      "}",
      "",
      ".ortep-preview-figure {",
      "  margin: 1.4rem 0 0.8rem;",
      "  padding: 0.75rem;",
      "  background: #ffffff;",
      "  border: 1px solid #d1d5db;",
      "  overflow-x: auto;",
      "}",
      "",
      ".ortep-preview-figure-svg {",
      "  max-width: 100%;",
      "  margin: 0 auto;",
      "  background: #ffffff;",
      "}",
      "",
      ".ortep-preview-figure-svg svg {",
      "  display: block;",
      "  max-width: 100%;",
      "  height: auto;",
      "  margin: 0 auto;",
      "  background: #ffffff;",
      "}",
      "",
      "@media print {",
      "  html,",
      "  body {",
      "    background: #ffffff;",
      "  }",
      "",
      "  body {",
      "    font-size: 11pt;",
      "  }",
      "",
      "  .report-document {",
      "    max-width: none;",
      "    margin: 0;",
      "    padding: 0;",
      "    box-shadow: none;",
      "  }",
      "",
      "  table,",
      "  .ortep-preview-figure {",
      "    break-inside: avoid;",
      "    page-break-inside: avoid;",
      "  }",
      "}"
    ].join("\n");
  }

  function renderHTMLPreview(state) {
    var model = getReportModel(state);
    var tableNumber = 1;
    var html = "";
  
    html += "<h1>" + escapeHtml(model.dataName) + "</h1>";
  
    if (model.crystalRows.length) {
      html += htmlKeyValueTable(
        tableNumber++,
        "Crystal data and refinement details",
        model.crystalRows,
        model.dataName
      );
    }
  
    if (model.bonds.length) {
      html += htmlValueTable(
        tableNumber++,
        state.reportOptions.addedDisplay === "merge"
          ? titleWithUnit(state, "Selected bond lengths and interatomic distances", "Å")
          : titleWithUnit(state, "Selected bond lengths", "Å"),
        model.bonds,
        "Distance",
        model.dataName
      );
    }
  
    if (model.addedDistances.length) {
      html += htmlValueTable(
        tableNumber++,
        titleWithUnit(state, "Additional interatomic distances", "Å"),
        model.addedDistances,
        "Distance",
        model.dataName
      );
    }
  
    if (model.angles.length) {
      html += htmlValueTable(
        tableNumber++,
        titleWithUnit(state, "Selected bond angles", "°"),
        model.angles,
        "Angle",
        model.dataName
      );
    }

    if (model.hbonds.length) {
      html += htmlHbondTable(
        tableNumber++,
        state,
        model.hbonds,
        model.dataName
      );
    }

    // Scoped to Bonds/Angles/H-bonds/Added distances only, so this
    // respects "independent only" the same way those tables do.
    html += htmlSymmetryNotes(model.symmetryNotes);
  
    if (model.geometryResults.length) {
      html += htmlGeometryTable(
        tableNumber++,
        state,
        model.geometryResults,
        model.dataName
      );

      // "independent only" does not apply to the Geometry Parameters
      // table, so its footnote is scoped to exactly the symmetry codes
      // used by the ligands actually shown there.
      html += htmlSymmetryNotes(model.geometrySymmetryNotes);

      if (octaResults(model.geometryResults).length) {
        html += htmlOctahedralTable(
          tableNumber++,
          state,
          model.geometryResults,
          model.dataName
        );
      }
    }
  
    if (model.ringResults.length) {
      html += htmlRingTable(
        tableNumber++,
        state,
        model.ringResults,
        model.dataName
      );

      // Same reasoning as the Geometry Parameters footnote above.
      html += htmlSymmetryNotes(model.ringSymmetryNotes);
    }

    model.cgTables.forEach(function (table) {
      html += htmlCgTable(tableNumber++, state, table, model.dataName);
    });
  
    if (model.disorderRows.length) {
      html += htmlDisorderTable(
        tableNumber++,
        model.disorderRows,
        model.dataName
      );
    }
  
    if (
      !model.bonds.length &&
      !model.addedDistances.length &&
      !model.angles.length &&
      !model.hbonds.length &&
      !model.geometryResults.length &&
      !model.ringResults.length &&
      !model.cgTables.length &&
      !model.disorderRows.length
    ) {
      html += "<p class=\"hint\">No values selected for the current element/atom selection.</p>";
    }

    html += htmlOrtepFigure(model);
  
    if (state.reportOptions.showCaption) {
      if (!model.ortepFigureSvg) {
        html += "<h2>Figure caption</h2>";
      }

      html += "<p><strong>Figure x.</strong> " + makeCaptionHtml(model, state) + "</p>";
    }
  
    return html;
  }

  function makeStandaloneHTML(state) {
    var title = htmlDocumentTitle(state);
    var previewHtml = renderHTMLPreview(state);

    return (
      "<!doctype html>\n" +
      "<html lang=\"en\">\n" +
      "<head>\n" +
      "  <meta charset=\"utf-8\">\n" +
      "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" +
      "  <title>" + escapeHtml(title) + "</title>\n" +
      "  <style>\n" +
      standaloneHtmlCss()
        .split("\n")
        .map(function (line) {
          return "    " + line;
        })
        .join("\n") +
      "\n" +
      "  </style>\n" +
      "</head>\n" +
      "<body>\n" +
      "  <main class=\"report-document\">\n" +
      previewHtml
        .split("\n")
        .map(function (line) {
          return "    " + line;
        })
        .join("\n") +
      "\n" +
      "  </main>\n" +
      "</body>\n" +
      "</html>\n"
    );
  }

  function mdKeyValueTable(tableNumber, title, rows, dataName) {
    var out = "";
  
    if (!rows.length) {
      return "";
    }
  
    out += "## Table " + tableNumber + ": " + title + " for **" + dataName + "**.\n\n";
    out += "| Parameter | Value |\n";
    out += "|---|---|\n";
  
    rows.forEach(function (row) {
      out += "| " + markdownCell(row.labelHtml) + " | " + markdownCell(row.valueHtml) + " |\n";
    });
  
    out += "\n";
    return out;
  }

  function mdValueTable(tableNumber, title, items, valueHeader, dataName) {
    var out = "";
  
    if (!items.length) {
      return "";
    }
  
    out += "## Table " + tableNumber + ": " + title + " for **" + dataName + "**.\n\n";
    out += "| Atoms | " + valueHeader + " |\n";
    out += "|---|---:|\n";
  
    items.forEach(function (item) {
      out += "| " + markdownCell(item.atomsHtml) + " | " + markdownCell(item.value) + " |\n";
    });
  
    out += "\n";
    return out;
  }

  function mdHbondTable(tableNumber, state, hbonds, dataName) {
    var out = "";

    if (!hbonds || !hbonds.length) {
      return "";
    }

    out += "## Table " + tableNumber + ": " + hbondTitleText(state, dataName) + "\n\n";
    out += "| D–H···A | d(D–H) | d(H···A) | d(D···A) | ∠(DHA) |\n";
    out += "|---|---:|---:|---:|---:|\n";

    hbonds.forEach(function (item) {
      out +=
        "| " + markdownCell(item.atomsHtml) +
        " | " + markdownCell(item.distanceDH || "—") +
        " | " + markdownCell(item.distanceHA || "—") +
        " | " + markdownCell(item.distanceDA || "—") +
        " | " + markdownCell(item.angleDHA || "—") +
        " |\n";
    });

    out += "\n";
    return out;
  }

  function mdGeometryTable(tableNumber, state, results, dataName) {
    var out = "";
  
    if (!results || !results.length) {
      return "";
    }
  
    var volumeHeader = titleWithUnit(state, "V", "Å³");
  
    out += "## Table " + tableNumber + ": Geometry parameters for **" + dataName + "**.\n\n";
    out += "| Central atom | CN | Ligand atoms | CShM comparison | τ₄ | τ₄′ | τ₅ | " + volumeHeader + " |\n";
    out += "|---|---:|---|---|---:|---:|---:|---:|\n";
  
    results.forEach(function (result) {
      var d = result.descriptors || {};
  
      out +=
        "| " + markdownCell(result.centerLabel) +
        " | " + result.cn +
        " | " + markdownCell(geometryLigandsHtml(result)) +
        " | " + markdownCell(geometryCshmMarkdown(result)) +
        " | " + geometryValue(d["τ₄"]) +
        " | " + geometryValue(d["τ₄′"]) +
        " | " + geometryValue(d["τ₅"]) +
        " | " + geometryValue(d["V /Å³"]) +
        " |\n";
    });
  
    out += "\n";
    return out;
  }

  function mdRingTable(tableNumber, state, results, dataName) {
    var out = "";
  
    if (!results || !results.length) {
      return "";
    }

    var hasBoeyens = results.some(function (result) { return !!result.boeyens; });
    var mainLabel = hasBoeyens ? tableNumber + ".1" : tableNumber;
  
    out += "## Table " + mainLabel + ": Ring puckering parameters for **" + dataName + "**.\n\n";
    out +=
      "| Ring atoms | N | " + labelWithUnit(state, "Q", "Å") +
      " | " + labelWithUnit(state, "θ", "°") +
      " | " + labelWithUnit(state, "φ₂", "°") +
      " | " + labelWithUnit(state, "q₂", "Å") +
      " | " + labelWithUnit(state, "q₃", "Å") +
      " | Conformation |\n";
    out += "|---|---:|---:|---:|---:|---:|---:|---|\n";
  
    results.forEach(function (result) {
      out +=
        "| " + markdownCell(ringAtomsHtml(result)) +
        " | " + result.N +
        " | " + ringValueWithEsd(result.Q, result.QEsd) +
        " | " + (result.N === 6 ? ringValueWithEsd(result.theta, result.thetaEsd) : "—") +
        " | " + ringValueWithEsd(result.phi2, result.phi2Esd) +
        " | " + ringValueWithEsd(result.q2, result.q2Esd) +
        " | " + (result.N === 6 ? ringValueWithEsd(result.q3, result.q3Esd) : "—") +
        " | " + markdownCell(ringConformationText(result)) +
        " |\n";
    });
  
    out += "\n";

    if (!hasBoeyens) {
      return out;
    }

    out += "## Table " + tableNumber + ".2: Evans-Boeyens conformational decomposition for **" + dataName + "**.\n\n";
    out += "| Ring atoms | N | Evans-Boeyens decomposition |\n";
    out += "|---|---:|---|\n";

    results.forEach(function (result) {
      out +=
        "| " + markdownCell(ringAtomsHtml(result)) +
        " | " + result.N +
        " | " + markdownCell(ringBoeyensText(result)) +
        " |\n";
    });

    out += "\n";
    return out;
  }

  function mdDisorderTable(tableNumber, rows, dataName) {
    var out = "";
  
    if (!rows || !rows.length) {
      return "";
    }
  
    out += "## Table " + tableNumber + ": Disorder model for **" + dataName + "**.\n\n";
    out += "| Assembly | Part | Occupancy | Atoms | Moiety | Restraints | Constraints | Comment |\n";
    out += "|---|---:|---:|---|---|---|---|---|\n";
  
    rows.forEach(function (row) {
      out +=
        "| " + markdownCell(disorderCell(row.assembly)) +
        " | " + markdownCell(disorderCell(row.part)) +
        " | " + markdownCell(disorderCell(row.occupancy)) +
        " | " + markdownCell(disorderCell(row.atomsText)) +
        " | " + markdownCell(disorderCell(row.moiety)) +
        " | " + markdownCell(disorderCell(row.restraints)) +
        " | " + markdownCell(disorderCell(row.constraints)) +
        " | " + markdownCell(disorderCell(row.comment)) +
        " |\n";
    });
  
    out += "\n";
    return out;
  }

  function makeMarkdown(state) {
    var model = getReportModel(state);
    var tableNumber = 1;
    var out = "# " + model.dataName + "\n\n";
  
    if (model.crystalRows.length) {
      out += mdKeyValueTable(
        tableNumber++,
        "Crystal data and refinement details",
        model.crystalRows,
        model.dataName
      );
    }

    if (model.bonds.length) {
      out += mdValueTable(
        tableNumber++,
        state.reportOptions.addedDisplay === "merge"
          ? titleWithUnit(state, "Selected bond lengths and interatomic distances", "Å")
          : titleWithUnit(state, "Selected bond lengths", "Å"),
        model.bonds,
        "Distance",
        model.dataName
      );
    }

    if (model.addedDistances.length) {
      out += mdValueTable(
        tableNumber++,
        titleWithUnit(state, "Additional interatomic distances", "Å"),
        model.addedDistances,
        "Distance",
        model.dataName
      );
    }

    if (model.angles.length) {
      out += mdValueTable(
        tableNumber++,
        titleWithUnit(state, "Selected bond angles", "°"),
        model.angles,
        "Angle",
        model.dataName
      );
    }

    if (model.hbonds.length) {
      out += mdHbondTable(
        tableNumber++,
        state,
        model.hbonds,
        model.dataName
      );
    }

    if (model.symmetryNotes.length) {
      out += markdownSymmetrySentence(model.symmetryNotes) + "\n\n";
    }
    
    if (model.geometryResults.length) {
      out += mdGeometryTable(
        tableNumber++,
        state,
        model.geometryResults,
        model.dataName
      );

      if (model.geometrySymmetryNotes.length) {
        out += markdownSymmetrySentence(model.geometrySymmetryNotes) + "\n\n";
      }

      if (octaResults(model.geometryResults).length) {
        out += mdOctahedralTable(
          tableNumber++,
          state,
          model.geometryResults,
          model.dataName
        );
      }
    }
    
    if (model.ringResults.length) {
      out += mdRingTable(
        tableNumber++,
        state,
        model.ringResults,
        model.dataName
      );

      if (model.ringSymmetryNotes.length) {
        out += markdownSymmetrySentence(model.ringSymmetryNotes) + "\n\n";
      }
    }

    model.cgTables.forEach(function (table) {
      out += mdCgTable(tableNumber++, state, table, model.dataName);
    });
    
    if (model.disorderRows.length) {
      out += mdDisorderTable(
        tableNumber++,
        model.disorderRows,
        model.dataName
      );
    }
    
    if (
      !model.bonds.length &&
      !model.addedDistances.length &&
      !model.angles.length &&
      !model.hbonds.length &&
      !model.geometryResults.length &&
      !model.ringResults.length &&
      !model.cgTables.length &&
      !model.disorderRows.length
    ) {
      out += "No values selected for the current element/atom selection.\n\n";
    }

    if (state.reportOptions.showCaption) {
      out += "## Figure caption\n\n";
      out += "**Figure x.** " + makeCaptionMarkdown(model, state) + "\n";
    }

    return out;
  }

  function padRight(str, width) {
    str = String(str || "");

    if (str.length >= width) {
      return str;
    }

    return str + " ".repeat(width - str.length);
  }

  function plainLine(title) {
    var line = String(title || "");
    return line + "\n" + "-".repeat(line.length) + "\n";
  }

  function plainInline(html) {
    return stripHtml(html)
      .replace(/\^'/g, "'")
      .replace(/\^''/g, "''")
      .replace(/\^'''/g, "'''");
  }

  function plainKeyValueTable(tableNumber, title, rows, dataName) {
    if (!rows.length) {
      return "";
    }
  
    var out = "";
    var width = 0;
    var caption = "Table " + tableNumber + ": " + title + " for " + dataName + ".";
  
    rows.forEach(function (row) {
      var label = row.labelText || plainInline(row.labelHtml);
      width = Math.max(width, label.length);
    });
  
    out += plainLine(caption);
  
    rows.forEach(function (row) {
      var label = row.labelText || plainInline(row.labelHtml);
      var value = row.valueText || plainInline(row.valueHtml);
  
      out += padRight(label, width) + "    " + value + "\n";
    });
  
    out += "\n";
    return out;
  }

  function plainValueTable(tableNumber, title, items, valueHeader, dataName) {
    if (!items.length) {
      return "";
    }
  
    var out = "";
    var atomWidth = "Atoms".length;
    var caption = "Table " + tableNumber + ": " + title + " for " + dataName + ".";
  
    items.forEach(function (item) {
      atomWidth = Math.max(atomWidth, plainInline(item.atomsHtml).length);
    });
  
    out += plainLine(caption);
    out += padRight("Atoms", atomWidth) + "    " + valueHeader + "\n";
  
    items.forEach(function (item) {
      out += padRight(plainInline(item.atomsHtml), atomWidth) + "    " + item.value + "\n";
    });
  
    out += "\n";
    return out;
  }

  function plainHbondTable(tableNumber, state, hbonds, dataName) {
    if (!hbonds || !hbonds.length) {
      return "";
    }

    var headers = [
      "D-H...A",
      "d(D-H)",
      "d(H...A)",
      "d(D...A)",
      "<(DHA)"
    ];

    var rows = hbonds.map(function (item) {
      return [
        plainInline(item.atomsHtml),
        item.distanceDH || "—",
        item.distanceHA || "—",
        item.distanceDA || "—",
        item.angleDHA || "—"
      ];
    });

    var widths = headers.map(function (header) {
      return header.length;
    });

    rows.forEach(function (row) {
      row.forEach(function (cell, index) {
        widths[index] = Math.max(widths[index], String(cell || "").length);
      });
    });

    function rowLine(cells) {
      return cells.map(function (cell, index) {
        return padRight(cell, widths[index]);
      }).join("    ") + "\n";
    }

    var out = "";

    out += plainLine("Table " + tableNumber + ": " + hbondTitleText(state, dataName));
    out += rowLine(headers);
    out += rowLine(widths.map(function (width) {
      return "-".repeat(width);
    }));

    rows.forEach(function (row) {
      out += rowLine(row);
    });

    out += "\n";
    return out;
  }

  function plainGeometryTable(tableNumber, state, results, dataName) {
    if (!results || !results.length) {
      return "";
    }
  
    var out = "";
    var volumeHeader = titleWithUnit(state, "V", "Å³");
    var caption = "Table " + tableNumber + ": Geometry parameters for " + dataName + ".";
  
    var headers = [
      "Central atom",
      "CN",
      "Ligand atoms",
      "CShM comparison",
      "τ₄",
      "τ₄′",
      "τ₅",
      volumeHeader
    ];
  
    var rows = results.map(function (result) {
      var d = result.descriptors || {};
  
      return [
        result.centerLabel,
        String(result.cn),
        plainInline(geometryLigandsHtml(result)),
        geometryCshmText(result),
        geometryValue(d["τ₄"]),
        geometryValue(d["τ₄′"]),
        geometryValue(d["τ₅"]),
        geometryValue(d["V /Å³"])
      ];
    });
  
    var widths = headers.map(function (h) {
      return h.length;
    });
  
    rows.forEach(function (row) {
      row.forEach(function (cell, i) {
        widths[i] = Math.max(widths[i], String(cell || "").length);
      });
    });
  
    function rowLine(cells) {
      return cells.map(function (cell, i) {
        return padRight(cell, widths[i]);
      }).join("    ") + "\n";
    }
  
    out += plainLine(caption);
    out += rowLine(headers);
    out += rowLine(widths.map(function (w) {
      return "-".repeat(w);
    }));
  
    rows.forEach(function (row) {
      out += rowLine(row);
    });
  
    out += "\n";
    return out;
  }

  function plainRingTable(tableNumber, state, results, dataName) {
    if (!results || !results.length) {
      return "";
    }
  
    var out = "";
    var hasBoeyens = results.some(function (result) { return !!result.boeyens; });
    var caption = "Table " + (hasBoeyens ? tableNumber + ".1" : tableNumber) + ": Ring puckering parameters for " + dataName + ".";
  
    var headers = [
      "Ring atoms",
      "N",
      labelWithUnit(state, "Q", "Å"),
      labelWithUnit(state, "θ", "°"),
      labelWithUnit(state, "φ₂", "°"),
      labelWithUnit(state, "q₂", "Å"),
      labelWithUnit(state, "q₃", "Å"),
      "Conformation"
    ];
  
    var rows = results.map(function (result) {
      return [
        plainInline(ringAtomsHtml(result)),
        String(result.N),
        ringValueWithEsd(result.Q, result.QEsd),
        result.N === 6 ? ringValueWithEsd(result.theta, result.thetaEsd) : "—",
        ringValueWithEsd(result.phi2, result.phi2Esd),
        ringValueWithEsd(result.q2, result.q2Esd),
        result.N === 6 ? ringValueWithEsd(result.q3, result.q3Esd) : "—",
        ringConformationText(result)
      ];
    });
  
    var widths = headers.map(function (h) {
      return h.length;
    });
  
    rows.forEach(function (row) {
      row.forEach(function (cell, i) {
        widths[i] = Math.max(widths[i], String(cell || "").length);
      });
    });
  
    function rowLine(cells, colWidths) {
      return cells.map(function (cell, i) {
        return padRight(cell, colWidths[i]);
      }).join("    ") + "\n";
    }
  
    out += plainLine(caption);
    out += rowLine(headers, widths);
    out += rowLine(widths.map(function (w) {
      return "-".repeat(w);
    }), widths);
  
    rows.forEach(function (row) {
      out += rowLine(row, widths);
    });
  
    out += "\n";

    if (!hasBoeyens) {
      return out;
    }

    var boeyensCaption = "Table " + tableNumber + ".2: Evans-Boeyens conformational decomposition for " + dataName + ".";

    var boeyensHeaders = ["Ring atoms", "N", "Evans-Boeyens decomposition"];

    var boeyensRows = results.map(function (result) {
      return [
        plainInline(ringAtomsHtml(result)),
        String(result.N),
        ringBoeyensText(result)
      ];
    });

    var boeyensWidths = boeyensHeaders.map(function (h) {
      return h.length;
    });

    boeyensRows.forEach(function (row) {
      row.forEach(function (cell, i) {
        boeyensWidths[i] = Math.max(boeyensWidths[i], String(cell || "").length);
      });
    });

    out += plainLine(boeyensCaption);
    out += rowLine(boeyensHeaders, boeyensWidths);
    out += rowLine(boeyensWidths.map(function (w) {
      return "-".repeat(w);
    }), boeyensWidths);

    boeyensRows.forEach(function (row) {
      out += rowLine(row, boeyensWidths);
    });

    out += "\n";
    return out;
  }

  function plainDisorderTable(tableNumber, rows, dataName) {
    if (!rows || !rows.length) {
      return "";
    }
  
    var out = "";
    var caption = "Table " + tableNumber + ": Disorder model for " + dataName + ".";
  
    var headers = [
      "Assembly",
      "Part",
      "Occupancy",
      "Atoms",
      "Moiety",
      "Restraints",
      "Constraints",
      "Comment"
    ];
  
    var tableRows = rows.map(function (row) {
      return [
        disorderCell(row.assembly),
        disorderCell(row.part),
        disorderCell(row.occupancy),
        disorderCell(row.atomsText),
        disorderCell(row.moiety),
        disorderCell(row.restraints),
        disorderCell(row.constraints),
        disorderCell(row.comment)
      ];
    });
  
    var widths = headers.map(function (h) {
      return h.length;
    });
  
    tableRows.forEach(function (row) {
      row.forEach(function (cell, i) {
        widths[i] = Math.max(widths[i], String(cell || "").length);
      });
    });
  
    function rowLine(cells) {
      return cells.map(function (cell, i) {
        return padRight(cell, widths[i]);
      }).join("    ") + "\n";
    }
  
    out += plainLine(caption);
    out += rowLine(headers);
    out += rowLine(widths.map(function (w) {
      return "-".repeat(w);
    }));
  
    tableRows.forEach(function (row) {
      out += rowLine(row);
    });
  
    out += "\n";
    return out;
  }

  function plainSymmetrySentence(notes) {
    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    var text = notes.map(function (note) {
      return "(" + formatSymmetrySymbolText(note.symbol) + ") " +
        typographicMinus(note.operation || "").replace(/[XYZ]/g, function (m) {
          return m.toLowerCase();
        });
    }).join("; ");

    return label + " " + text + ".\n\n";
  }

  function plainCaption(model, state) {
    var distances = model.bonds.concat(model.addedDistances);
    var parts = [];
    var out = "";

    if (distances.length) {
      parts.push(
        distances.map(function (item) {
          return plainInline(item.atomsHtml) + " " + item.value;
        }).join(", ")
      );
    }

    if (model.angles.length) {
      parts.push(
        model.angles.map(function (item) {
          return plainInline(item.atomsHtml) + " " + item.value;
        }).join(", ")
      );
    }

    out += plainLine("Figure caption");

    if (parts.length) {
      out +=
        "Figure x. Selected distances " +
        (useSiUnits(state) ? "/Å" : "[Å]") +
        " and angles " +
        (useSiUnits(state) ? "/°" : "[°]") +
        " for " +
        model.dataName +
        ": " +
        parts.join("; ") +
        ".";
    } else {
      out += "Figure x. No values selected for " + model.dataName + ".";
    }

    if (model.figureSymmetryNotes.length) {
      out += " " + plainSymmetrySentence(model.figureSymmetryNotes).trim();
    }

    out += "\n";
    return out;
  }

  function makePlainText(state) {
    var model = getReportModel(state);
    var tableNumber = 1;
    var out = "";

    out += model.dataName + "\n";
    out += "=".repeat(model.dataName.length) + "\n\n";

    if (model.crystalRows.length) {
      out += plainKeyValueTable(
        tableNumber++,
        "Crystal data and refinement details",
        model.crystalRows,
        model.dataName
      );
    }

    if (model.bonds.length) {
      out += plainValueTable(
        tableNumber++,
        state.reportOptions.addedDisplay === "merge"
          ? titleWithUnit(state, "Selected bond lengths and interatomic distances", "Å")
          : titleWithUnit(state, "Selected bond lengths", "Å"),
        model.bonds,
        "Distance",
        model.dataName
      );
    }

    if (model.addedDistances.length) {
      out += plainValueTable(
        tableNumber++,
        titleWithUnit(state, "Additional interatomic distances", "Å"),
        model.addedDistances,
        "Distance",
        model.dataName
      );
    }

    if (model.angles.length) {
      out += plainValueTable(
        tableNumber++,
        titleWithUnit(state, "Selected bond angles", "°"),
        model.angles,
        "Angle",
        model.dataName
      );
    }

    if (model.hbonds.length) {
      out += plainHbondTable(
        tableNumber++,
        state,
        model.hbonds,
        model.dataName
      );
    }

    out += plainSymmetrySentence(model.symmetryNotes);
    
    if (model.geometryResults.length) {
      out += plainGeometryTable(
        tableNumber++,
        state,
        model.geometryResults,
        model.dataName
      );

      out += plainSymmetrySentence(model.geometrySymmetryNotes);

      if (octaResults(model.geometryResults).length) {
        out += plainOctahedralTable(
          tableNumber++,
          state,
          model.geometryResults,
          model.dataName
        );
      }
    }
    
    if (model.ringResults.length) {
      out += plainRingTable(
        tableNumber++,
        state,
        model.ringResults,
        model.dataName
      );

      out += plainSymmetrySentence(model.ringSymmetryNotes);
    }

    model.cgTables.forEach(function (table) {
      out += plainCgTable(tableNumber++, state, table, model.dataName);
    });
    
    if (model.disorderRows.length) {
      out += plainDisorderTable(
        tableNumber++,
        model.disorderRows,
        model.dataName
      );
    }
    
    if (
      !model.bonds.length &&
      !model.addedDistances.length &&
      !model.angles.length &&
      !model.hbonds.length &&
      !model.geometryResults.length &&
      !model.ringResults.length &&
      !model.cgTables.length &&
      !model.disorderRows.length
    ) {
      out += "No values selected for the current element/atom selection.\n\n";
    }

    if (state.reportOptions.showCaption) {
      out += plainCaption(model, state);
    }

    return out.trim() + "\n";
  }

  function makeCSV(state) {
    var model = getReportModel(state);
    var rows = [];
  
    function asciiText(value) {
      return String(value || "")
        .replace(/–/g, "-")
        .replace(/−/g, "-");
    }
  
    function csvString(value) {
      value = asciiText(value);
  
      return "\"" + value.replace(/"/g, "\"\"") + "\"";
    }
  
    function csvNumber(value) {
      if (typeof value === "number" && isFinite(value)) {
        return String(value);
      }
  
      return "";
    }
  
    function addItem(item) {
      rows.push([
        csvString(item.kind),
        csvString(stripHtml(item.atomsHtml)),
        csvString(item.value),
        csvString(item.source),
        csvNumber(item.numericalValue),
        "",
        "",
        "",
        "",
        "",
        "",
        ""
      ]);
    }
  
    function addDisorder(row) {
      rows.push([
        csvString("disorder"),
        csvString(disorderCell(row.atomsText)),
        "",
        csvString("disorder-helper"),
        "",
        csvString(disorderCell(row.assembly)),
        csvString(disorderCell(row.part)),
        csvString(disorderCell(row.occupancy)),
        csvString(disorderCell(row.moiety)),
        csvString(disorderCell(row.restraints)),
        csvString(disorderCell(row.constraints)),
        csvString(disorderCell(row.comment))
      ]);
    }
  
    rows.push([
      "type",
      "atoms",
      "cif-value",
      "source",
      "value",
      "assembly",
      "part",
      "occupancy",
      "moiety",
      "restraints",
      "constraints",
      "comment"
    ]);
  
    model.bonds.forEach(addItem);
    model.addedDistances.forEach(addItem);
    model.angles.forEach(addItem);

    /* Cg / pi: one row per table row with its main value */
    model.cgTables.forEach(function (table) {
      var main = table.key === "metal" ? 2 : 1;

      table.rows.forEach(function (row) {
        var value = stripHtml(row[main]);
        var parsed = CIFLord.Core.parseValueWithEsd(value);

        rows.push([
          csvString(table.title),
          csvString(plainInline(row[0])),
          csvString(value),
          csvString("calculated"),
          csvNumber(parsed && isFinite(parsed.numericalValue) ? parsed.numericalValue : NaN),
          "", "", "", "", "", "", ""
        ]);
      });
    });

    model.disorderRows.forEach(addDisorder);
  
    return rows.map(function (row) {
      return row.join(",");
    }).join("\n");
  }

  /*
    RTF helpers
  */

  function decodeBasicEntities(str) {
    return String(str || "")
      .replace(/&ndash;/g, "–")
      .replace(/&middot;&middot;&middot;/g, "···")
      .replace(/&middot;/g, "·")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
  }

  function rtfEscape(str) {
    str = String(str || "");
    var out = "";

    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      var code = ch.charCodeAt(0);

      if (ch === "\\") {
        out += "\\\\";
      } else if (ch === "{") {
        out += "\\{";
      } else if (ch === "}") {
        out += "\\}";
      } else if (ch === "\n") {
        out += "\\par\n";
      } else if (code > 127) {
        if (code > 32767) {
          code = code - 65536;
        }
        out += "\\u" + code + "?";
      } else {
        out += ch;
      }
    }

    return out;
  }

  function rtfInlineFromHtml(html) {
    var placeholders = [];

    function stash(rtf) {
      var key = "@@RTF_PLACEHOLDER_" + placeholders.length + "@@";
      placeholders.push({
        key: key,
        rtf: rtf
      });
      return key;
    }

    var s = String(html || "");

    s = decodeBasicEntities(s);

    s = s.replace(/<sup>(.*?)<\/sup>/g, function (_, inner) {
      return stash("{\\super " + rtfEscape(decodeBasicEntities(inner)) + "}");
    });

    s = s.replace(/<sub>(.*?)<\/sub>/g, function (_, inner) {
      return stash("{\\sub " + rtfEscape(decodeBasicEntities(inner)) + "}");
    });

    s = s.replace(/<i>(.*?)<\/i>/g, function (_, inner) {
      return stash("{\\i " + rtfEscape(decodeBasicEntities(inner)) + "}");
    });

    s = s.replace(/<strong>(.*?)<\/strong>/g, function (_, inner) {
      return stash("{\\b " + rtfEscape(decodeBasicEntities(inner)) + "}");
    });

    s = s.replace(/<b>(.*?)<\/b>/g, function (_, inner) {
      return stash("{\\b " + rtfEscape(decodeBasicEntities(inner)) + "}");
    });

    s = s.replace(/<[^>]+>/g, "");

    s = rtfEscape(s);

    placeholders.forEach(function (p) {
      s = s.replace(p.key, p.rtf);
    });

    return s;
  }

  function rtfSymmetrySymbol(symbol) {
    return rtfEscape(String(symbol || ""));
  }

  function rtfSymmetryComponent(component) {
    component = String(component || "").trim().replace(/\s+/g, "").toLowerCase();

    var m;
    var minus = rtfEscape("–");

    /*
      Prefer old-style output:
      -x+1   -> 1–x
      -z+1   -> 1–z
      -y+1/2 -> 1/2–y
    */
    m = component.match(/^-([xyz])\+(.+)$/);
    if (m) {
      return rtfEscape(m[2]) + minus + "{\\i " + m[1] + "}";
    }

    m = component.match(/^([xyz])\+(.+)$/);
    if (m) {
      return "{\\i " + m[1] + "}+" + rtfEscape(m[2]);
    }

    m = component.match(/^([xyz])-(.+)$/);
    if (m) {
      return "{\\i " + m[1] + "}" + minus + rtfEscape(m[2]);
    }

    m = component.match(/^-([xyz])$/);
    if (m) {
      return minus + "{\\i " + m[1] + "}";
    }

    m = component.match(/^([xyz])$/);
    if (m) {
      return "{\\i " + m[1] + "}";
    }

    var out = "";

    for (var i = 0; i < component.length; i++) {
      var ch = component.charAt(i);

      if (ch === "x" || ch === "y" || ch === "z") {
        out += "{\\i " + ch + "}";
      } else if (ch === "-") {
        out += minus;
      } else {
        out += rtfEscape(ch);
      }
    }

    return out;
  }

  function rtfSymmetryOperation(operation) {
    return String(operation || "")
      .split(",")
      .map(rtfSymmetryComponent)
      .join(", ");
  }

  function rtfParagraph(rtfContent) {
    return "{\\pard \\f0\\fs24 " + rtfContent + "\\par}\n";
  }

  function rtfBlankLine() {
    return "{\\pard\\plain \\f0\\fs24 \\par}\n";
  }

  function rtfTableRow(leftRtf, rightRtf, bold) {
    var l = bold ? "{\\b " + leftRtf + "}" : leftRtf;
    var r = bold ? "{\\b " + rightRtf + "}" : rightRtf;

    return (
      "{\\trowd\\trgaph108\\trql\\cellx3600\\cellx7200" +
        "\\pard\\intbl \\f0\\fs24 " + l + "\\cell" +
        "\\pard\\intbl \\f0\\fs24 " + r + "\\cell\\row}\n"
    );
  }

  function rtfKeyValueTable(tableNumber, title, rows, dataName) {
    if (!rows.length) {
      return "";
    }

    var out = "";

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape(title + " for ") +
      "{\\b " + rtfEscape(dataName) + "}."
    );

    rows.forEach(function (row) {
      out += rtfTableRow(
        rtfInlineFromHtml(row.labelHtml),
        rtfInlineFromHtml(row.valueHtml),
        false
      );
    });

    out += rtfBlankLine();

    return out;
  }

  function rtfValueTable(tableNumber, title, valueHeader, items, dataName) {
    if (!items.length) {
      return "";
    }

    var out = "";

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape(title + " for ") +
      "{\\b " + rtfEscape(dataName) + "}."
    );

    out += rtfTableRow(
      rtfEscape("Atoms"),
      rtfEscape(valueHeader),
      true
    );

    items.forEach(function (item) {
      out += rtfTableRow(
        rtfInlineFromHtml(item.atomsHtml),
        rtfEscape(item.value),
        false
      );
    });

    out += rtfBlankLine();

    return out;
  }

  function rtfHbondTable(tableNumber, state, hbonds, dataName) {
    if (!hbonds || !hbonds.length) {
      return "";
    }

    var out = "";

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape(hbondTitleText(state, dataName))
    );

    out += "{\\trowd\\trgaph108\\trql" +
      "\\cellx2600\\cellx3900\\cellx5200\\cellx6600\\cellx7800" +
      "\\pard\\intbl \\f0\\fs22 {\\b " + rtfEscape("D-H...A") + "}\\cell" +
      "\\pard\\intbl \\f0\\fs22 {\\b " + rtfEscape("d(D-H)") + "}\\cell" +
      "\\pard\\intbl \\f0\\fs22 {\\b " + rtfEscape("d(H...A)") + "}\\cell" +
      "\\pard\\intbl \\f0\\fs22 {\\b " + rtfEscape("d(D...A)") + "}\\cell" +
      "\\pard\\intbl \\f0\\fs22 {\\b " + rtfEscape("<(DHA)") + "}\\cell" +
      "\\row}\n";

    hbonds.forEach(function (item) {
      out += "{\\trowd\\trgaph108\\trql" +
        "\\cellx2600\\cellx3900\\cellx5200\\cellx6600\\cellx7800" +
        "\\pard\\intbl \\f0\\fs22 " + rtfInlineFromHtml(item.atomsHtml) + "\\cell" +
        "\\pard\\intbl \\f0\\fs22 " + rtfEscape(item.distanceDH || "—") + "\\cell" +
        "\\pard\\intbl \\f0\\fs22 " + rtfEscape(item.distanceHA || "—") + "\\cell" +
        "\\pard\\intbl \\f0\\fs22 " + rtfEscape(item.distanceDA || "—") + "\\cell" +
        "\\pard\\intbl \\f0\\fs22 " + rtfEscape(item.angleDHA || "—") + "\\cell" +
        "\\row}\n";
    });

    out += rtfBlankLine();

    return out;
  }

  function rtfTau(label) {
    if (label === "tau4") {
      return rtfEscape("τ") + "{\\sub 4}";
    }
  
    if (label === "tau4prime") {
      return rtfEscape("τ") + "{\\sub 4}" + rtfEscape("′");
    }
  
    if (label === "tau5") {
      return rtfEscape("τ") + "{\\sub 5}";
    }
  
    return rtfEscape(label);
  }
  
  function rtfGeometryRow(cells, bold) {
    var widths = [1200, 1700, 3900, 6700, 7400, 8100, 8800, 9800];
  
    var out = "{\\trowd\\trgaph108\\trql";
  
    widths.forEach(function (w) {
      out += "\\cellx" + w;
    });
  
    cells.forEach(function (cell) {
      out += "\\pard\\intbl \\f0\\fs20 " +
        (bold ? "{\\b " + cell + "}" : cell) +
        "\\cell";
    });
  
    out += "\\row}\n";
  
    return out;
  }

  function rtfGridRow(cells, widths, bold) {
    var out = "{\\trowd\\trgaph108\\trql";
  
    widths.forEach(function (w) {
      out += "\\cellx" + w;
    });
  
    cells.forEach(function (cell) {
      out += "\\pard\\intbl \\f0\\fs20 " +
        (bold ? "{\\b " + cell + "}" : cell) +
        "\\cell";
    });
  
    out += "\\row}\n";
  
    return out;
  }
  
  function rtfGeometryTable(tableNumber, state, results) {
    if (!results || !results.length) {
      return "";
    }
  
    var out = "";
    var volumeHeader = titleWithUnit(state, "V", "Å³");
  
    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape("Geometry parameters for ") +
      "{\\b " + rtfEscape((state.dataName || "untitled")) + "}."
    );
  
    out += rtfGeometryRow([
      rtfEscape("Central atom"),
      rtfEscape("CN"),
      rtfEscape("Ligand atoms"),
      rtfEscape("CShM comparison"),
      rtfTau("tau4"),
      rtfTau("tau4prime"),
      rtfTau("tau5"),
      rtfEscape(volumeHeader)
    ], true);
  
    results.forEach(function (result) {
      var d = result.descriptors || {};
  
      out += rtfGeometryRow([
        rtfEscape(result.centerLabel),
        rtfEscape(String(result.cn)),
        rtfInlineFromHtml(geometryLigandsHtml(result)),
        geometryCshmRtf(result),
        rtfEscape(geometryValue(d["τ₄"])),
        rtfEscape(geometryValue(d["τ₄′"])),
        rtfEscape(geometryValue(d["τ₅"])),
        rtfEscape(geometryValue(d["V /Å³"]))
      ], false);
    });
  
    out += rtfBlankLine();
  
    return out;
  }

  function rtfRingTable(tableNumber, state, results) {
    if (!results || !results.length) {
      return "";
    }
  
    var out = "";
    var hasBoeyens = results.some(function (result) { return !!result.boeyens; });
  
    out += rtfParagraph(
      "{\\b Table " + (hasBoeyens ? tableNumber + ".1" : tableNumber) + ": }" +
      rtfEscape("Ring puckering parameters.")
    );
  
    out += rtfGeometryRow([
      rtfEscape("Ring atoms"),
      rtfEscape("N"),
      rtfEscape(labelWithUnit(state, "Q", "Å")),
      rtfEscape(labelWithUnit(state, "θ", "°")),
      rtfEscape("φ") + "{\\sub 2}" + rtfEscape(useSiUnits(state) ? " /°" : " [°]"),
      rtfEscape("q") + "{\\sub 2}" + rtfEscape(useSiUnits(state) ? " /Å" : " [Å]"),
      rtfEscape("q") + "{\\sub 3}" + rtfEscape(useSiUnits(state) ? " /Å" : " [Å]"),
      rtfEscape("Conformation")
    ], true);
  
    results.forEach(function (result) {
      out += rtfGeometryRow([
        rtfInlineFromHtml(ringAtomsHtml(result)),
        rtfEscape(String(result.N)),
        rtfEscape(ringValueWithEsd(result.Q, result.QEsd)),
        rtfEscape(result.N === 6 ? ringValueWithEsd(result.theta, result.thetaEsd) : "—"),
        rtfEscape(ringValueWithEsd(result.phi2, result.phi2Esd)),
        rtfEscape(ringValueWithEsd(result.q2, result.q2Esd)),
        rtfEscape(result.N === 6 ? ringValueWithEsd(result.q3, result.q3Esd) : "—"),
        rtfEscape(ringConformationText(result))
      ], false);
    });
  
    out += rtfBlankLine();

    if (!hasBoeyens) {
      return out;
    }

    out += rtfParagraph(
      "{\\b Table " + tableNumber + ".2: }" +
      rtfEscape("Evans-Boeyens conformational decomposition.")
    );

    var boeyensWidths = [1200, 2200, 9800];

    out += rtfGridRow([
      rtfEscape("Ring atoms"),
      rtfEscape("N"),
      rtfEscape("Evans-Boeyens decomposition")
    ], boeyensWidths, true);

    results.forEach(function (result) {
      out += rtfGridRow([
        rtfInlineFromHtml(ringAtomsHtml(result)),
        rtfEscape(String(result.N)),
        rtfEscape(ringBoeyensText(result))
      ], boeyensWidths, false);
    });

    out += rtfBlankLine();
  
    return out;
  }

  function rtfDisorderRow(cells, bold) {
    var widths = [1000, 1600, 2500, 3900, 5200, 6500, 7900, 10000];
  
    var out = "{\\trowd\\trgaph108\\trql";
  
    widths.forEach(function (w) {
      out += "\\cellx" + w;
    });
  
    cells.forEach(function (cell) {
      out += "\\pard\\intbl \\f0\\fs18 " +
        (bold ? "{\\b " + cell + "}" : cell) +
        "\\cell";
    });
  
    out += "\\row}\n";
  
    return out;
  }
  
  function rtfDisorderTable(tableNumber, rows, dataName) {
    if (!rows || !rows.length) {
      return "";
    }
  
    var out = "";
  
    out += rtfParagraph(
      "{\\b Table " + tableNumber + ": }" +
      rtfEscape("Disorder model for ") +
      "{\\b " + rtfEscape(dataName) + "}."
    );
  
    out += rtfDisorderRow([
      rtfEscape("Assembly"),
      rtfEscape("Part"),
      rtfEscape("Occupancy"),
      rtfEscape("Atoms"),
      rtfEscape("Moiety"),
      rtfEscape("Restraints"),
      rtfEscape("Constraints"),
      rtfEscape("Comment")
    ], true);
  
    rows.forEach(function (row) {
      out += rtfDisorderRow([
        rtfEscape(disorderCell(row.assembly)),
        rtfEscape(disorderCell(row.part)),
        rtfEscape(disorderCell(row.occupancy)),
        rtfEscape(disorderCell(row.atomsText)),
        rtfEscape(disorderCell(row.moiety)),
        rtfEscape(disorderCell(row.restraints)),
        rtfEscape(disorderCell(row.constraints)),
        rtfEscape(disorderCell(row.comment))
      ], false);
    });
  
    out += rtfBlankLine();
  
    return out;
  }

  function rtfSymmetryNotes(notes) {
    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    var text = notes.map(function (note) {
      return "(" + rtfSymmetrySymbol(note.symbol) + ") " +
        rtfSymmetryOperation(note.operation);
    }).join("; ");

    return rtfParagraph(rtfEscape(label + " ") + text + ".");
  }

  function rtfJoinItems(items) {
    return items.map(function (item) {
      return rtfInlineFromHtml(item.atomsHtml) + " " + rtfEscape(item.value);
    }).join(", ");
  }

  function rtfCaptionSymmetrySentence(notes) {
    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    var text = notes.map(function (note) {
      return "(" + rtfSymmetrySymbol(note.symbol) + ") " +
        rtfSymmetryOperation(note.operation);
    }).join("; ");

    return rtfEscape(label + " ") + text + ".";
  }

  function rtfCaption(model, state) {
    var distances = model.bonds.concat(model.addedDistances);
    var parts = [];
    var out = "";

    if (distances.length) {
      parts.push(rtfJoinItems(distances));
    }

    if (model.angles.length) {
      parts.push(rtfJoinItems(model.angles));
    }

    out += "{\\b Figure x. }";

    if (parts.length) {
      out +=
        rtfEscape("Selected distances " + (useSiUnits(state) ? "/Å" : "[Å]") +
          " and angles " + (useSiUnits(state) ? "/°" : "[°]") + " for ") +
        "{\\b " + rtfEscape(model.dataName) + "}: " +
        parts.join("; ") +
        ".";
    } else {
      out +=
        rtfEscape("No values selected for ") +
        "{\\b " + rtfEscape(model.dataName) + "}.";
    }

    var sym = rtfCaptionSymmetrySentence(model.figureSymmetryNotes);

    if (sym) {
      out += " " + sym;
    }

    return rtfParagraph(out);
  }

  function makeRTF(state) {
    var model = getReportModel(state);
    var tableNumber = 1;
    var body = "";

    body += rtfParagraph(rtfEscape(model.dataName));
    body += rtfBlankLine();

    if (model.crystalRows.length) {
      body += rtfKeyValueTable(
        tableNumber++,
        "Crystal data and refinement details",
        model.crystalRows,
        model.dataName
      );
    }

    if (model.bonds.length) {
      body += rtfValueTable(
        tableNumber++,
        state.reportOptions.addedDisplay === "merge"
          ? titleWithUnit(state, "Selected bond lengths and interatomic distances", "Å")
          : titleWithUnit(state, "Selected bond lengths", "Å"),
        "Distance",
        model.bonds,
        model.dataName
      );
    }

    if (model.addedDistances.length) {
      body += rtfValueTable(
        tableNumber++,
        titleWithUnit(state, "Additional interatomic distances", "Å"),
        "Distance",
        model.addedDistances,
        model.dataName
      );
    }

    if (model.angles.length) {
      body += rtfValueTable(
        tableNumber++,
        titleWithUnit(state, "Selected bond angles", "°"),
        "Angle",
        model.angles,
        model.dataName
      );
    }

    if (model.hbonds.length) {
      body += rtfHbondTable(
        tableNumber++,
        state,
        model.hbonds,
        model.dataName
      );
    }

    body += rtfSymmetryNotes(model.symmetryNotes);
    
    if (model.geometryResults.length) {
      body += rtfGeometryTable(
        tableNumber++,
        state,
        model.geometryResults
      );

      body += rtfSymmetryNotes(model.geometrySymmetryNotes);

      if (octaResults(model.geometryResults).length) {
        body += rtfOctahedralTable(
          tableNumber++,
          state,
          model.geometryResults
        );
      }
    }    

    if (model.ringResults.length) {
      body += rtfRingTable(
        tableNumber++,
        state,
        model.ringResults
      );

      body += rtfSymmetryNotes(model.ringSymmetryNotes);
    }    

    model.cgTables.forEach(function (table) {
      body += rtfCgTable(tableNumber++, state, table, model.dataName);
    });

    if (model.disorderRows.length) {
      body += rtfDisorderTable(
        tableNumber++,
        model.disorderRows,
        model.dataName
      );
    }

    if (state.reportOptions.showCaption) {
      body += rtfBlankLine();
      body += rtfCaption(model, state);
    }

    return (
      "{\\rtf1\\ansi\\uc1\\deff0" +
      "{\\fonttbl{\\f0\\froman Times New Roman;}}" +
      "\\paperw11909\\paperh16834\\margl1138\\margt562\\margr562\\margb562\n" +
      "\\f0\\fs24\n" +
      body +
      "\n}"
    );
  }

  CIFLord.Reports = {
    renderHTMLPreview: renderHTMLPreview,
    makeStandaloneHTML: makeStandaloneHTML,
    makeMarkdown: makeMarkdown,
    makePlainText: makePlainText,
    makeCSV: makeCSV,
    makeRTF: makeRTF
  };
})();