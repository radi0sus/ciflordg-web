(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  function $(id) {
    return document.getElementById(id);
  }

  function setHTML(id, html) {
    var el = $(id);
    if (el) el.innerHTML = html;
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }
  
  var toastTimer = null;
  var tabChangeHandler = null;

  function showToast(message, type) {
    var toast = $("toast");
  
    if (!toast) {
      return;
    }
  
    toast.textContent = message;
  
    toast.classList.remove("warning", "error");
  
    if (type === "warning") {
      toast.classList.add("warning");
    }
  
    if (type === "error") {
      toast.classList.add("error");
    }
  
    toast.classList.add("show");
  
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
  
    toastTimer = setTimeout(function () {
      toast.classList.remove("show", "warning", "error");
    }, 2400);
  }
  
  function hasLoadedCif(state) {
    return !!(state && state.hasLoadedCif);
  }

  function selectionTabIsActive() {
    var tab = document.querySelector(".tab[data-tab='selection']");
    return !!(tab && tab.classList.contains("active"));
  }

  function updateActionButtons(state) {
    var enabled = hasLoadedCif(state);
    var previewCopyEnabled = enabled && selectionTabIsActive();
  
    [
      "btn-copy-md",
      "btn-copy-text",
      "btn-download-html",
      "btn-download-rtf",
      "btn-download-md",
      "btn-download-text",
      "btn-download-csv",
      "btn-save-project"
    ].forEach(function (id) {
      var button = $(id);
  
      if (button) {
        button.disabled = !enabled;
      }
    });
  
    var formatted = $("btn-copy-formatted");
  
    if (formatted) {
      formatted.disabled = !previewCopyEnabled;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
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

  function filterItems(items, filter) {
    return items.filter(function (item) {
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

  function collectElements(state) {
    var elements = [];

    if (state.elements && state.elements.length) {
      elements = state.elements.slice();
    } else {
      state.bonds.concat(state.angles).concat(state.addedDistances).forEach(function (item) {
        itemAtomLabels(item).forEach(function (label) {
          var el = atomElement(label);
          if (el && elements.indexOf(el) === -1) {
            elements.push(el);
          }
        });
      });

      elements.sort();
    }

    if (!elements.length) {
      return ["all"];
    }

    return ["all"].concat(elements);
  }

  function collectAtomsForElement(state, element) {
    var atoms = [];

    if (state.atoms && state.atoms.length) {
      state.atoms.forEach(function (atom) {
        if (element === "all" || atom.element === element) {
          if (atoms.indexOf(atom.label) === -1) {
            atoms.push(atom.label);
          }
        }
      });
    } else {
      state.bonds.concat(state.angles).concat(state.addedDistances).forEach(function (item) {
        itemAtomLabels(item).forEach(function (label) {
          if (element === "all" || atomElement(label) === element) {
            if (atoms.indexOf(label) === -1) {
              atoms.push(label);
            }
          }
        });
      });
    }

    atoms.sort();

    if (!atoms.length) {
      return ["all"];
    }

    return ["all"].concat(atoms);
  }

  function setSelectOptions(selectId, values, preferredValue) {
    var select = $(selectId);
    if (!select) return "";

    values = values || [];

    var current = preferredValue || select.value || "";

    if (values.indexOf(current) === -1) {
      current = values[0] || "";
    }

    select.innerHTML = values.map(function (value) {
      return "<option value=\"" + escapeHtml(value) + "\">" + escapeHtml(value) + "</option>";
    }).join("");

    select.value = current;
    return current;
  }

  function updateSelectionControls(state) {
    state.selectionFilter = state.selectionFilter || { element: "all", atom: "all" };
    state.averageFilter = state.averageFilter || { element: "all", atom: "all" };

    var elements = collectElements(state);

    var selectedElement = setSelectOptions(
      "select-element",
      elements,
      state.selectionFilter.element
    );

    var selectedAtom = setSelectOptions(
      "select-atom",
      collectAtomsForElement(state, selectedElement),
      state.selectionFilter.atom
    );

    state.selectionFilter.element = selectedElement || "all";
    state.selectionFilter.atom = selectedAtom || "all";

    var avgElement = setSelectOptions(
      "avg-select-element",
      elements,
      state.averageFilter.element
    );

    var avgAtom = setSelectOptions(
      "avg-select-atom",
      collectAtomsForElement(state, avgElement),
      state.averageFilter.atom
    );

    state.averageFilter.element = avgElement || "all";
    state.averageFilter.atom = avgAtom || "all";

    updateInteratomicControls(state);
  }

  function updateInteratomicControls(state) {
    var symOps = state.symmetryOps || [];
    var elementValues = [];

    if (state.elements && state.elements.length) {
      elementValues = state.elements.slice();
    }

    setSelectOptions(
      "single-element-a",
      elementValues,
      $("single-element-a") ? $("single-element-a").value : ""
    );

    setSelectOptions(
      "single-element-b",
      elementValues,
      $("single-element-b") ? $("single-element-b").value : ""
    );

    var elementA = $("single-element-a") ? $("single-element-a").value : "";
    var elementB = $("single-element-b") ? $("single-element-b").value : "";

    var atomsA = collectAtomsForElement(state, elementA).filter(function (a) {
      return a !== "all";
    });

    var atomsB = collectAtomsForElement(state, elementB).filter(function (a) {
      return a !== "all";
    });

    setSelectOptions(
      "single-atom-a",
      atomsA,
      $("single-atom-a") ? $("single-atom-a").value : ""
    );

    setSelectOptions(
      "single-atom-b",
      atomsB,
      $("single-atom-b") ? $("single-atom-b").value : ""
    );

    setSelectOptions(
      "search-element-a",
      elementValues,
      $("search-element-a") ? $("search-element-a").value : ""
    );

    setSelectOptions(
      "search-element-b",
      elementValues,
      $("search-element-b") ? $("search-element-b").value : ""
    );

    var searchElementA = $("search-element-a") ? $("search-element-a").value : "";
    var searchElementB = $("search-element-b") ? $("search-element-b").value : "";

    var searchAtomsA = collectAtomsForElement(state, searchElementA);
    var searchAtomsB = collectAtomsForElement(state, searchElementB);

    setSelectOptions(
      "search-atom-a",
      searchAtomsA,
      $("search-atom-a") ? $("search-atom-a").value : "all"
    );

    setSelectOptions(
      "search-atom-b",
      searchAtomsB,
      $("search-atom-b") ? $("search-atom-b").value : "all"
    );

    var symSelect = $("single-symop");

    if (symSelect) {
      var old = symSelect.value || "";

      var symValues = symOps.map(function (op) {
        return String(op.id);
      });

      if (symValues.indexOf(old) === -1) {
        old = symValues[0] || "";
      }

      symSelect.innerHTML = symOps.map(function (op) {
        return "<option value=\"" + escapeHtml(op.id) + "\">" +
          escapeHtml(op.id + ": " + op.operation) +
          "</option>";
      }).join("");

      symSelect.value = old;
    }

    var searchMin = $("search-min");
    var searchMax = $("search-max");

    if (searchMin && searchMin.value === "") {
      searchMin.value = "1";
    }

    if (searchMax && searchMax.value === "") {
      searchMax.value = "4";
    }
  }

  function activateTab(name, onChange) {
    document.querySelectorAll(".tab").forEach(function (tab) {
      var isActive = tab.getAttribute("data-tab") === name;
      tab.classList.toggle("active", isActive);

      /* Phone layout: keep the active tab visible in the scrollable tab row. */
      var bar = tab.parentElement;

      if (isActive && bar && bar.scrollWidth > bar.clientWidth) {
        bar.scrollLeft = Math.max(0, tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2);
      }
    });

    document.querySelectorAll(".tab-page").forEach(function (page) {
      page.classList.toggle("active", page.id === "tab-" + name);
    });

    if (typeof onChange === "function") {
      onChange(name);
    }
  }

  function bindTabs(onChange) {
    document.querySelectorAll(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activateTab(tab.getAttribute("data-tab"), onChange);
      });
    });
  }

  function renderMeta(state) {
    setText("meta-file", state.fileName || "—");
    setText("meta-data-name", state.dataName || "—");
    setText("meta-status", state.status || "No CIF loaded");
    setText("meta-atoms", state.atoms && state.atoms.length ? state.atoms.length : "—");
    setText("meta-symops", state.symmetryOps && state.symmetryOps.length ? state.symmetryOps.length : "—");

    setHTML("warnings-list", state.warnings.map(function (w) {
      return "<li>" + escapeHtml(w) + "</li>";
    }).join(""));
  }

  function getSortOptions(state) {
    state.sortOptions = state.sortOptions || {
      bonds: "cif",
      angles: "cif",
      addedDistances: "cif"
    };
  
    if (!state.sortOptions.bonds) {
      state.sortOptions.bonds = "cif";
    }
  
    if (!state.sortOptions.angles) {
      state.sortOptions.angles = "cif";
    }
  
    if (!state.sortOptions.addedDistances) {
      state.sortOptions.addedDistances = "cif";
    }
  
    return state.sortOptions;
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

  function nextSortMode(currentMode, clickedKey) {
    if (clickedKey === "atoms") {
      if (currentMode === "atoms-asc") return "atoms-desc";
      if (currentMode === "atoms-desc") return "cif";
      return "atoms-asc";
    }

    if (clickedKey === "value") {
      if (currentMode === "value-asc") return "value-desc";
      if (currentMode === "value-desc") return "cif";
      return "value-asc";
    }

    return "cif";
  }

  function sortIndicator(currentMode, key) {
    if (key === "atoms") {
      if (currentMode === "atoms-asc") return " ↑";
      if (currentMode === "atoms-desc") return " ↓";
      return " ↕";
    }

    if (key === "value") {
      if (currentMode === "value-asc") return " ↑";
      if (currentMode === "value-desc") return " ↓";
      return " ↕";
    }

    return "";
  }

  function makeSortableValueTable(listName, items, valueHeader, sortMode) {
    if (!items.length) {
      return "<p class=\"hint\">No entries for current selection.</p>";
    }

    var rows = items.map(function (item) {
      return (
        "<tr>" +
          "<td>" + item.atomsHtml + "</td>" +
          "<td class=\"number\">" + item.value + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      "<table class=\"data-table\">" +
        "<thead><tr>" +
          "<th class=\"sortable\" data-sort-list=\"" + listName + "\" data-sort-key=\"atoms\">" +
            "Atoms" + sortIndicator(sortMode, "atoms") +
          "</th>" +
          "<th class=\"sortable number\" data-sort-list=\"" + listName + "\" data-sort-key=\"value\">" +
            valueHeader + sortIndicator(sortMode, "value") +
          "</th>" +
        "</tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>"
    );
  }

  function makeAddedDistancesManagerTable(items) {
    if (!items.length) {
      return "<p class=\"hint\">No added interatomic distances.</p>";
    }
  
    var rows = items.map(function (item) {
      var mode = item.ortep === "contact" || item.ortep === "bond" ? item.ortep : "off";
      var opt = function (value, text) {
        return "<option value=\"" + value + "\"" + (mode === value ? " selected" : "") + ">" + text + "</option>";
      };

      return (
        "<tr>" +
          "<td>" + item.atomsHtml + "</td>" +
          "<td class=\"number\">" + item.value + "</td>" +
          "<td>" + (item.operation ? formatSymmetryOperationHtml(item.operation) : "") + "</td>" +
          "<td class=\"added-ortep-cell\">" +
            "<select data-action=\"ortep-mode\" data-id=\"" + item.id + "\" title=\"Draw in the ORTEP plot: not at all, as dashed contact, or as solid bond (joins the molecules)\">" +
              opt("off", "—") + opt("contact", "contact") + opt("bond", "bond") +
            "</select>" +
            "<label title=\"Distance value at the line in the ORTEP plot\"><input type=\"checkbox\" data-action=\"ortep-value\" data-id=\"" + item.id + "\"" +
              (item.ortepValue ? " checked" : "") + (mode === "off" ? " disabled" : "") + "> value</label>" +
          "</td>" +
          "<td><button type=\"button\" data-action=\"remove-added\" data-id=\"" + item.id + "\">Remove</button></td>" +
        "</tr>"
      );
    }).join("");
  
    return (
      "<table class=\"data-table\">" +
        "<thead><tr>" +
          "<th>Atoms</th>" +
          "<th>Distance / Å</th>" +
          "<th>Symmetry operation</th>" +
          "<th>ORTEP</th>" +
          "<th>Remove</th>" +
        "</tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>"
    );
  }

  function formatSymmetrySymbolHtml(symbol) {
    if (!symbol) {
      return "";
    }

    if (symbol === "'" || symbol === "''" || symbol === "'''") {
      return symbol;
    }

    return "<sup>" + symbol + "</sup>";
  }

  function formatSymmetryOperationHtml(operation) {
    return escapeHtml(operation || "").replace(/([XYZxyz])/g, function (m) {
      return "<i>" + m.toLowerCase() + "</i>";
    });
  }

  function makeSymmetryBlock(state, items) {
    var notes = CIFLord.Core.usedSymmetryNotes(state, items);

    if (!notes.length) return "";

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    return (
      "<p class=\"symmetry-note\"><strong>" + label + "</strong> " +
      notes.map(function (n) {
        return "(" + escapeHtml(String(n.symbol || "")) + ") " + formatSymmetryOperationHtml(n.operation);
      }).join("; ") +
      ".</p>"
    );
  }

  function renderSelectionTables(state) {
    var filter = state.selectionFilter || { element: "all", atom: "all" };
    var sortOptions = getSortOptions(state);

    var bonds = filterItems(state.bonds, filter);
    var angles = filterItems(state.angles, filter);
    var added = filterItems(state.addedDistances, filter);

    bonds = applyIndependentOnly(bonds, state);
    angles = applyIndependentOnly(angles, state);
    angles = applyMiddleAtomOnlyToAngles(angles, state, filter);

    bonds = sortItems(bonds, sortOptions.bonds);
    angles = sortItems(angles, sortOptions.angles);
    added = sortItems(added, sortOptions.addedDistances);
    
    var html = "";
    
    html += "<h3>Selected bond lengths from CIF</h3>";
    html += makeSortableValueTable("bonds", bonds, "Distance / Å", sortOptions.bonds);
    
    html += "<h3>Selected bond angles from CIF</h3>";
    html += makeSortableValueTable("angles", angles, "Angle / deg", sortOptions.angles);
    
    html += "<h3>Added interatomic distances</h3>";
    html += makeSortableValueTable("addedDistances", added, "Distance / Å", sortOptions.addedDistances);

    html += makeSymmetryBlock(state, bonds.concat(angles).concat(added));

    setHTML("selection-tables", html);
  }

  function sampleStdDev(values, mean) {
    if (values.length < 2) return null;

    var sum = values.reduce(function (acc, v) {
      return acc + Math.pow(v - mean, 2);
    }, 0);

    return Math.sqrt(sum / (values.length - 1));
  }

  function mean(values) {
    if (!values.length) return null;

    return values.reduce(function (acc, v) {
      return acc + v;
    }, 0) / values.length;
  }

  function valueList(items) {
    return items
      .map(function (item) {
        return item.numericalValue;
      })
      .filter(function (v) {
        return typeof v === "number" && isFinite(v);
      });
  }

  function formatStat(value, digits) {
    if (value === null || value === undefined || !isFinite(value)) {
      return "-";
    }

    return Number(value).toFixed(digits);
  }

  function cleanAtomLabel(label) {
    return String(label || "")
      .replace(/\^[A-Za-zIVXLCDM]+/g, "")
      .replace(/'{1,3}$/g, "");
  }

  function splitItemAtoms(item) {
    var text = String(item.atomsText || "");

    text = text.replace(/\^[A-Za-zIVXLCDM]+/g, "");
    text = text.replace(/'{1,3}(?=\.{3}|-|$)/g, "");

    return text.split(/\.{3}|-/).filter(Boolean).map(cleanAtomLabel);
  }

  function elementOf(label) {
    var m = String(label || "").match(/^([A-Z][a-z]?)/);
    return m ? m[1] : "";
  }

  function groupKeyForDistance(item) {
    var atoms = splitItemAtoms(item);
    var e1 = elementOf(atoms[0]);
    var e2 = elementOf(atoms[1]);

    var connector = item.kind === "distance" || item.source === "calculated"
      ? "···"
      : "–";

    return e1 + connector + e2;
  }

  function groupKeyForAngle(item) {
    var atoms = splitItemAtoms(item);
    var e1 = elementOf(atoms[0]);
    var e2 = elementOf(atoms[1]);
    var e3 = elementOf(atoms[2]);

    return e1 + "–" + e2 + "–" + e3;
  }

  function groupItems(items, keyFn) {
    var groups = {};

    items.forEach(function (item) {
      var key = keyFn(item);

      if (!key || key.indexOf("undefined") !== -1) {
        return;
      }

      if (!groups[key]) {
        groups[key] = [];
      }

      groups[key].push(item);
    });

    return groups;
  }

  function makeGroupedStatsRows(groups, digits) {
    return Object.keys(groups).sort().map(function (key) {
      var items = groups[key];
      var values = valueList(items);
      var n = values.length;
      var avg = mean(values);
      var sStd = sampleStdDev(values, avg);

      var sortedItems = items.slice().sort(function (a, b) {
        return a.numericalValue - b.numericalValue;
      });

      var range = "-";

      if (sortedItems.length === 1) {
        range = sortedItems[0].value;
      } else if (sortedItems.length === 2) {
        range = sortedItems[0].value + " / " + sortedItems[1].value;
      } else if (sortedItems.length > 2) {
        range = sortedItems[0].value + " - " + sortedItems[sortedItems.length - 1].value;
      }

      return {
        key: key,
        count: n,
        mean: formatStat(avg, digits),
        range: range,
        sampleStdDev: formatStat(sStd, digits)
      };
    });
  }

  function makeGroupedStatsTable(unit, groups, digits) {
    var rows = makeGroupedStatsRows(groups, digits);

    if (!rows.length) {
      return "<p class=\"hint\">No values for current average selection.</p>";
    }

    var htmlRows = rows.map(function (row) {
      return (
        "<tr>" +
          "<td>" + escapeHtml(row.key) + "</td>" +
          "<td class=\"number\">" + row.count + "</td>" +
          "<td class=\"number\">" + row.mean + "</td>" +
          "<td class=\"number\">" + escapeHtml(row.range) + "</td>" +
          "<td class=\"number\">" + row.sampleStdDev + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      "<table class=\"data-table\">" +
        "<thead>" +
          "<tr>" +
            "<th>Atoms</th>" +
            "<th>Count</th>" +
            "<th>Mean /" + unit + "</th>" +
            "<th>Range /" + unit + "</th>" +
            "<th>Sam. std. dev.</th>" +
          "</tr>" +
        "</thead>" +
        "<tbody>" + htmlRows + "</tbody>" +
      "</table>"
    );
  }

  function averageSelectionLabel(filter) {
    filter = filter || { element: "all", atom: "all" };

    if (filter.atom && filter.atom !== "all") {
      return filter.atom;
    }

    if (filter.element && filter.element !== "all") {
      return "all " + filter.element;
    }

    return "all atoms";
  }

  function renderAverage(state) {
    var filter = state.averageFilter || { element: "all", atom: "all" };
    var label = averageSelectionLabel(filter);

    setText("average-bonds-title", "Average bond lengths / distances for " + label);
    setText("average-angles-title", "Average bond angles for " + label);

    var activeAdded = state.addedDistances;

    var distanceItems = filterItems(state.bonds.concat(activeAdded), filter);
    var angleItems = filterItems(state.angles, filter);

    angleItems = applyMiddleAtomOnlyToAngles(angleItems, state, filter);

    var distanceGroups = groupItems(distanceItems, groupKeyForDistance);
    var angleGroups = groupItems(angleItems, groupKeyForAngle);

    setHTML(
      "average-bonds",
      makeGroupedStatsTable("Å", distanceGroups, 4) +
      "<p class=\"hint\">Added interatomic distances are included if they are present in the Interatomic Distances tab.</p>" +
      "<p class=\"hint\">Sample standard deviation describes the scatter of grouped values; individual crystallographic e.s.d.s are not propagated.</p>"
    );

    setHTML(
      "average-angles",
      makeGroupedStatsTable("°", angleGroups, 2) +
      "<p class=\"hint\">Angles are grouped by element pattern, e.g. N–Fe–N.</p>" +
      "<p class=\"hint\">Sample standard deviation describes the scatter of grouped values; individual crystallographic e.s.d.s are not propagated.</p>"
    );
  }

  function renderSingleDistance(state) {
    var atomA = $("single-atom-a") ? $("single-atom-a").value : "";
    var atomB = $("single-atom-b") ? $("single-atom-b").value : "";
    var symOpId = $("single-symop") ? $("single-symop").value : "";
    var cx = $("single-code-x") ? $("single-code-x").value : "5";
    var cy = $("single-code-y") ? $("single-code-y").value : "5";
    var cz = $("single-code-z") ? $("single-code-z").value : "5";

    var res = null;

    if (atomA && atomB && symOpId) {
      res = CIFLord.Core.calculateInteratomicDistance(state, {
        atomA: atomA,
        atomB: atomB,
        symOpId: symOpId,
        code: cx + cy + cz
      });
    }

    state.lastSingleDistance = res;

    if (!res) {
      setHTML("single-result-operation", "—");
      setText("single-result-distance", "not available");
      return;
    }

    setHTML(
      "single-result-operation",
      isIdentitySymmetryOperation(res.operation) ? "—" : formatSymmetryOperationHtml(res.operation)
    );

    setText("single-result-distance", res.value + " Å");
  }

  function renderInteratomic(state) {
    renderSingleDistance(state);

    setHTML(
      "added-distances-table",
      makeAddedDistancesManagerTable(state.addedDistances)
    );
  }

  function renderPreview(state) {
    setHTML("report-preview", CIFLord.Reports.renderHTMLPreview(state));
  }

  function roman(n) {
    if (n === 1) return "'";
    if (n === 2) return "''";
    if (n === 3) return "'''";

    var value = n;
    var table = [
      [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
      [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
      [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
    ];

    var out = "";

    table.forEach(function (entry) {
      while (value >= entry[0]) {
        out += entry[1];
        value -= entry[0];
      }
    });

    return out;
  }

  function isIdentitySymmetryOperation(operation) {
    var normalized = String(operation || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/\+0/g, "")
      .replace(/-0/g, "");

    return normalized === "x,y,z";
  }

  function ensureSymmetryNoteForOperation(state, operation) {
    operation = String(operation || "").trim();

    if (!operation || isIdentitySymmetryOperation(operation)) {
      return "";
    }

    var existing = state.symmetryNotes.find(function (note) {
      return String(note.operation || "").trim() === operation;
    });

    if (existing) {
      return existing.symbol;
    }

    var symbol = roman(state.symmetryNotes.length + 1);

    state.symmetryNotes.push({
      symbol: symbol,
      code: "added_" + symbol,
      operation: operation
    });

    return symbol;
  }

  function formatSymmetrySymbolText(symbol) {
    if (!symbol) {
      return "";
    }

    if (symbol === "'" || symbol === "''" || symbol === "'''") {
      return symbol;
    }

    return "^" + symbol;
  }

  function makeAddedDistanceFromResult(state, result) {
    var operation = String(result.operation || "").trim();
    var hasNonIdentityOperation = operation && !isIdentitySymmetryOperation(operation);

    var symbol = hasNonIdentityOperation
      ? ensureSymmetryNoteForOperation(state, operation)
      : "";

    var htmlSymbol = formatSymmetrySymbolHtml(symbol);
    var textSymbol = formatSymmetrySymbolText(symbol);

    return {
      id: "d" + Date.now() + "_" + Math.random().toString(16).slice(2),
      source: "calculated",
      kind: "distance",
      atomsHtml:
        escapeHtml(result.atomA) +
        "&middot;&middot;&middot;" +
        escapeHtml(result.atomB) +
        htmlSymbol,
      atomsText:
        result.atomA +
        "..." +
        result.atomB +
        textSymbol,
      value: result.value,
      numericalValue: result.distance,
      esd: result.esd,
      report: true,
      average: true,
      symRefs: symbol ? [symbol] : [],
      operation: hasNonIdentityOperation ? operation : "",
      /* for the ORTEP plot: atoms and symmetry; ortep "off" | "contact" | "bond" */
      atomA: result.atomA,
      atomB: result.atomB,
      ortep: "off",
      ortepValue: false
    };
  }

  function makeAtomSelector(element, atom) {
    element = String(element || "");
    atom = String(atom || "");

    if (!element) {
      return "";
    }

    if (atom && atom !== "all") {
      return atom;
    }

    return "all " + element;
  }

  function bindDynamicTableEvents(state, renderAll) {
    /* added distances: how they are drawn in the ORTEP plot */
    document.body.addEventListener("change", function (event) {
      var el = event.target;
      var action = el && el.getAttribute ? el.getAttribute("data-action") : "";

      if (action !== "ortep-mode" && action !== "ortep-value") {
        return;
      }

      var item = (state.addedDistances || []).find(function (x) {
        return x.id === el.getAttribute("data-id");
      });

      if (!item) {
        return;
      }

      if (action === "ortep-mode") {
        item.ortep = el.value === "contact" || el.value === "bond" ? el.value : "off";
      } else {
        item.ortepValue = !!el.checked;
      }

      renderAll();
    });

    document.body.addEventListener("change", function (event) {
      var el = event.target;

      if (!el.matches("input[type='checkbox'][data-action]")) {
        return;
      }

      var action = el.getAttribute("data-action");
      var listName = el.getAttribute("data-list");
      var id = el.getAttribute("data-id");

      var list;

      if (listName === "lengths") {
        list = state.bonds.concat(state.addedDistances);
      } else {
        list = state[listName];
      }

      if (!list) return;

      var item = list.find(function (x) {
        return x.id === id;
      });

      if (!item) return;

      if (action === "report") {
        item.report = el.checked;
      }

      if (action === "average") {
        item.average = el.checked;
      }

      renderAll();
    });

    document.body.addEventListener("click", function (event) {
      var el = event.target;

      if (el.matches("button[data-action='remove-added']")) {
        var id = el.getAttribute("data-id");

        state.addedDistances = state.addedDistances.filter(function (item) {
          return item.id !== id;
        });

        renderAll();
        return;
      }

      if (el.matches("th.sortable")) {
        var listName = el.getAttribute("data-sort-list");
        var sortKey = el.getAttribute("data-sort-key");

        state.sortOptions = state.sortOptions || {
          bonds: "cif",
          angles: "cif",
          addedDistances: "cif"
        };
        
        if (!state.sortOptions.addedDistances) {
          state.sortOptions.addedDistances = "cif";
        }
        
        if (listName === "bonds") {
          state.sortOptions.bonds = nextSortMode(state.sortOptions.bonds, sortKey);
        }
        
        if (listName === "angles") {
          state.sortOptions.angles = nextSortMode(state.sortOptions.angles, sortKey);
        }
        
        if (listName === "addedDistances") {
          state.sortOptions.addedDistances = nextSortMode(state.sortOptions.addedDistances, sortKey);
        }

        renderAll();
      }
    });
  }

  function bindSelectionControls(state, renderAll) {
    $("select-element").addEventListener("change", function () {
      state.selectionFilter = state.selectionFilter || {};
      state.selectionFilter.element = this.value;
      state.selectionFilter.atom = "all";
      renderAll();
    });

    $("select-atom").addEventListener("change", function () {
      state.selectionFilter = state.selectionFilter || {};
      state.selectionFilter.atom = this.value;
      renderAll();
    });

    $("avg-select-element").addEventListener("change", function () {
      state.averageFilter = state.averageFilter || {};
      state.averageFilter.element = this.value;
      state.averageFilter.atom = "all";
      renderAll();
    });

    $("avg-select-atom").addEventListener("change", function () {
      state.averageFilter = state.averageFilter || {};
      state.averageFilter.atom = this.value;
      renderAll();
    });
  }

  function bindInteratomicControlChanges(renderAll) {
    [
      "single-element-a",
      "single-element-b",
      "single-atom-a",
      "single-atom-b",
      "single-symop",
      "single-code-x",
      "single-code-y",
      "single-code-z",

      "search-element-a",
      "search-atom-a",
      "search-element-b",
      "search-atom-b"
    ].forEach(function (id) {
      var el = $(id);
      if (el) {
        el.addEventListener("change", renderAll);
      }
    });
  }

  function bindOptions(state, renderAll) {
    state.reportOptions = state.reportOptions || {};
  
    if (typeof state.reportOptions.showBonds !== "boolean") {
      state.reportOptions.showBonds = true;
    }
  
    if (typeof state.reportOptions.showAngles !== "boolean") {
      state.reportOptions.showAngles = true;
    }

    if (typeof state.reportOptions.showHBonds !== "boolean") {
      state.reportOptions.showHBonds = true;
    }
  
    if (typeof state.reportOptions.showGeometry !== "boolean") {
      state.reportOptions.showGeometry = true;
    }

    if (typeof state.reportOptions.showRings !== "boolean") {
      state.reportOptions.showRings = true;
    }

    if (typeof state.reportOptions.showCg !== "boolean") {
      state.reportOptions.showCg = true;
    }
  
    if (typeof state.reportOptions.showDisorder !== "boolean") {
      state.reportOptions.showDisorder = true;
    }
  
    if (typeof state.reportOptions.showCaption !== "boolean") {
      state.reportOptions.showCaption = true;
    }
  
    if (typeof state.reportOptions.siUnits !== "boolean") {
      state.reportOptions.siUnits = false;
    }
  
    if (typeof state.reportOptions.middleAtomOnly !== "boolean") {
      state.reportOptions.middleAtomOnly = true;
    }
  
    if (!state.reportOptions.addedDisplay) {
      state.reportOptions.addedDisplay = "separate";
    }
  
    var showBonds = $("opt-show-bonds");
    var showAngles = $("opt-show-angles");
    var showHBonds = $("opt-show-hbonds");
    var showGeometry = $("opt-show-geometry");
    var showRings = $("opt-show-rings");
    var showCg = $("opt-show-cg");
    var showDisorder = $("opt-show-disorder");
    var showCaption = $("opt-show-caption");
    var middleAtomOnly = $("opt-middle-atom-only");
    var siUnits = $("opt-si-units");
    var addedDisplay = $("opt-added-display");
  
    if (showBonds) {
      showBonds.checked = !!state.reportOptions.showBonds;
  
      showBonds.addEventListener("change", function () {
        state.reportOptions.showBonds = this.checked;
        renderAll();
      });
    }
  
    if (showAngles) {
      showAngles.checked = !!state.reportOptions.showAngles;
  
      showAngles.addEventListener("change", function () {
        state.reportOptions.showAngles = this.checked;
        renderAll();
      });
    }

    if (showHBonds) {
      showHBonds.checked = !!state.reportOptions.showHBonds;
  
      showHBonds.addEventListener("change", function () {
        state.reportOptions.showHBonds = this.checked;
        renderAll();
      });
    }
  
    if (showGeometry) {
      showGeometry.checked = !!state.reportOptions.showGeometry;
  
      showGeometry.addEventListener("change", function () {
        state.reportOptions.showGeometry = this.checked;
        renderAll();
      });
    }
  
    if (showRings) {
      showRings.checked = !!state.reportOptions.showRings;
  
      showRings.addEventListener("change", function () {
        state.reportOptions.showRings = this.checked;
        renderAll();
      });
    }

    if (showCg) {
      showCg.checked = state.reportOptions.showCg !== false;

      showCg.addEventListener("change", function () {
        state.reportOptions.showCg = this.checked;
        renderAll();
      });
    }
  
    if (showDisorder) {
      showDisorder.checked = !!state.reportOptions.showDisorder;
  
      showDisorder.addEventListener("change", function () {
        state.reportOptions.showDisorder = this.checked;
        renderAll();
      });
    }

    if (showCaption) {
      showCaption.checked = !!state.reportOptions.showCaption;
  
      showCaption.addEventListener("change", function () {
        state.reportOptions.showCaption = this.checked;
        renderAll();
      });
    }
  
    if (middleAtomOnly) {
      middleAtomOnly.checked = !!state.reportOptions.middleAtomOnly;
  
      middleAtomOnly.addEventListener("change", function () {
        state.reportOptions.middleAtomOnly = this.checked;
        renderAll();
      });
    }
  
    if (siUnits) {
      siUnits.checked = !!state.reportOptions.siUnits;
  
      siUnits.addEventListener("change", function () {
        state.reportOptions.siUnits = this.checked;
        renderAll();
      });
    }
  
    if (addedDisplay) {
      addedDisplay.value = state.reportOptions.addedDisplay || "separate";
  
      addedDisplay.addEventListener("change", function () {
        state.reportOptions.addedDisplay = this.value;
        renderAll();
      });
    }
  }

  function bindIndependentOption(state, renderAll) {
    var checkbox = $("opt-independent");

    if (!checkbox) {
      return;
    }

    state.selectionOptions = state.selectionOptions || {
      independentOnly: false
    };

    checkbox.checked = !!state.selectionOptions.independentOnly;

    checkbox.addEventListener("change", function () {
      state.selectionOptions.independentOnly = this.checked;
      renderAll();
    });
  }

  function bindInteratomicButtons(state, renderAll) {
    $("btn-search-distances").addEventListener("click", function () {
      var progress = $("search-progress");
      if (progress) progress.value = 0;

      var searchElementA = $("search-element-a") ? $("search-element-a").value : "";
      var searchAtomA = $("search-atom-a") ? $("search-atom-a").value : "all";

      var searchElementB = $("search-element-b") ? $("search-element-b").value : "";
      var searchAtomB = $("search-atom-b") ? $("search-atom-b").value : "all";

      var origin = makeAtomSelector(searchElementA, searchAtomA);
      var target = makeAtomSelector(searchElementB, searchAtomB);

      var min = $("search-min") ? $("search-min").value : "";
      var max = $("search-max") ? $("search-max").value : "";

      if (!origin || !target) {
        renderAll();
        return;
      }

      var results = CIFLord.Core.searchInteratomicDistances(state, {
        origin: origin,
        target: target,
        min: min,
        max: max
      });

      results.forEach(function (res) {
        state.addedDistances.push(makeAddedDistanceFromResult(state, res));
      });

      if (progress) progress.value = 100;

      renderAll();

      showToast(
        "Added " +
        results.length +
        " distance" +
        (results.length === 1 ? "" : "s")
      );
    });

    $("btn-clear-added-distances").addEventListener("click", function () {
      state.addedDistances = [];
      renderAll();
      showToast("Cleared added distances");
    });

    $("btn-add-single-distance").addEventListener("click", function () {
      if (state.lastSingleDistance) {
        state.addedDistances.push(makeAddedDistanceFromResult(state, state.lastSingleDistance));
        renderAll();
        showToast("Added interatomic distance");
      }
    });
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");

    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();

    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 0);

    showToast("Saved " + filename);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }

    var textarea = document.createElement("textarea");

    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }

    return Promise.resolve();
  }

  function bindExportButtons(state) {
    function baseName() {
      return state.dataName || "ciflord-report";
    }

    function md() {
      return CIFLord.Reports.makeMarkdown(state);
    }

    function txt() {
      return CIFLord.Reports.makePlainText(state);
    }

    function csv() {
      return CIFLord.Reports.makeCSV(state);
    }

    function html() {
      return CIFLord.Reports.makeStandaloneHTML(state);
    }

    function rtf() {
      return CIFLord.Reports.makeRTF(state);
    }

    function bindClick(id, handler) {
      var button = $(id);

      if (!button) {
        return;
      }

      button.addEventListener("click", handler);
    }

    function requireCifLoaded() {
      if (!hasLoadedCif(state)) {
        showToast("Load a CIF first");
        return false;
      }

      return true;
    }

    bindClick("btn-download-html", function () {
      if (!requireCifLoaded()) return;
      download(baseName() + ".html", html(), "text/html;charset=utf-8");
    });

    bindClick("btn-download-md", function () {
      if (!requireCifLoaded()) return;
      download(baseName() + ".md", md(), "text/markdown;charset=utf-8");
    });

    bindClick("btn-download-text", function () {
      if (!requireCifLoaded()) return;
      download(baseName() + ".txt", txt(), "text/plain;charset=utf-8");
    });

    bindClick("btn-download-rtf", function () {
      if (!requireCifLoaded()) return;
      download(baseName() + ".rtf", rtf(), "application/rtf");
    });

    bindClick("btn-download-csv", function () {
      if (!requireCifLoaded()) return;
      download(baseName() + ".csv", csv(), "text/csv;charset=utf-8");
    });

    bindClick("btn-copy-md", function () {
      if (!requireCifLoaded()) return;

      copyText(md()).then(function () {
        showToast("Copied Markdown to clipboard");
      });
    });

    bindClick("btn-copy-text", function () {
      if (!requireCifLoaded()) return;

      copyText(txt()).then(function () {
        showToast("Copied plain text to clipboard");
      });
    });

    bindClick("btn-copy-formatted", function () {
      if (!requireCifLoaded()) return;

      var selectionTab = document.querySelector(".tab[data-tab='selection']");

      if (selectionTab && !selectionTab.classList.contains("active")) {
        showToast("Open Selection & Preview to copy the formatted report", "warning");
        return;
      }

      var preview = $("report-preview");

      if (!preview) {
        showToast("Report preview not available");
        return;
      }

      var copyNode = preview.cloneNode(true);

      Array.prototype.slice.call(copyNode.querySelectorAll(".ortep-preview-figure")).forEach(function (node) {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      });

      copyNode.style.position = "fixed";
      copyNode.style.left = "-10000px";
      copyNode.style.top = "0";
      copyNode.style.width = preview.offsetWidth ? preview.offsetWidth + "px" : "800px";
      copyNode.setAttribute("aria-hidden", "true");

      document.body.appendChild(copyNode);

      var range = document.createRange();
      var selection = window.getSelection();

      selection.removeAllRanges();
      range.selectNodeContents(copyNode);
      selection.addRange(range);

      try {
        var ok = document.execCommand("copy");

        if (ok) {
          showToast("Copied report preview to clipboard");
        } else {
          showToast("Formatted copy failed", "error");
        }
      } catch (e) {
        alert("Formatted copy failed. Please select the preview manually and press Ctrl+C.");
      }

      selection.removeAllRanges();

      if (copyNode.parentNode) {
        copyNode.parentNode.removeChild(copyNode);
      }
    });
  }

  // -- Multi-block CIF picker ----------------------------------------------
  //
  // A single .cif file can contain several structures (data_ blocks), e.g.
  // Acta E "sup1" files with one data_global block plus one block per
  // structure. data_global itself never shows up as a choice (see
  // Parser.parse -> looksLikeStructureBlock). If more than one real
  // structure block remains, ask the user which one to load instead of
  // silently taking the first one.

  function blockPickerEscapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var blockPicker = {
    overlay: null,
    list: null,
    resolve: null
  };

  function initBlockPicker() {
    blockPicker.overlay = $("block-picker-overlay");
    blockPicker.list = $("block-picker-list");

    if (!blockPicker.overlay || !blockPicker.list) {
      return;
    }

    $("block-picker-cancel").addEventListener("click", function () {
      closeBlockPicker(null);
    });

    blockPicker.overlay.addEventListener("click", function (e) {
      if (e.target === blockPicker.overlay) closeBlockPicker(null);
    });
  }

  function blockPickerSummary(block) {
    var formula = block.items._chemical_formula_sum || block.items._chemical_formula_moiety || "";
    return formula ? formula.replace(/^'|'$/g, "") : "no formula in CIF";
  }

  // Shows the picker and resolves with the chosen block, or null if the
  // user cancelled.
  function askUserToPickBlock(blocks) {
    return new Promise(function (resolve) {
      blockPicker.resolve = resolve;

      blockPicker.list.innerHTML = blocks.map(function (block, i) {
        return (
          '<label class="block-picker-item">' +
            '<input type="radio" name="block-picker-choice" value="' + i + '"' + (i === 0 ? " checked" : "") + '>' +
            '<span class="block-picker-name">' +
              blockPickerEscapeHtml(block.dataName || ("block " + (i + 1))) +
            '</span>' +
            '<span class="block-picker-formula">' +
              blockPickerEscapeHtml(blockPickerSummary(block)) +
            '</span>' +
          '</label>'
        );
      }).join("");

      $("block-picker-confirm").onclick = function () {
        var checked = blockPicker.list.querySelector("input[type=radio]:checked");
        var chosenIndex = checked ? parseInt(checked.value, 10) : 0;
        closeBlockPicker(blocks[chosenIndex]);
      };

      blockPicker.overlay.classList.remove("hidden");
    });
  }

  function closeBlockPicker(chosenBlock) {
    blockPicker.overlay.classList.add("hidden");
    var resolve = blockPicker.resolve;
    blockPicker.resolve = null;
    if (resolve) resolve(chosenBlock);
  }

  function bindFileLoading(state, renderAll) {
    initBlockPicker();

    var fileInput = $("file-input");

    function openFileDialog() {
      fileInput.click();
    }

    $("btn-load-proxy").addEventListener("click", openFileDialog);
    $("btn-file-select").addEventListener("click", openFileDialog);

    if ($("btn-save-project")) {
      $("btn-save-project").addEventListener("click", function () {
        saveProject(state);
      });
    }

    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files[0]) {
        readFile(fileInput.files[0], state, renderAll);
      }

      /* allow loading the same file again */
      fileInput.value = "";
    });

    /*
      The whole browser window accepts dropped CIF files. Only drags that
      carry files are handled, so selecting/dragging text inside the app
      keeps working. A depth counter keeps the overlay stable while the
      pointer moves across child elements.
    */
    var dz = $("dropzone");
    var overlay = document.createElement("div");
    var dragDepth = 0;

    overlay.id = "drop-overlay";
    overlay.className = "drop-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="drop-overlay-box"><strong>Drop CIF, SHELX .res, Diamond or project file</strong><span>anywhere in the window</span></div>';
    document.body.appendChild(overlay);

    function hasFiles(e) {
      var types = e.dataTransfer && e.dataTransfer.types;

      if (!types) {
        return false;
      }

      for (var i = 0; i < types.length; i++) {
        if (types[i] === "Files") {
          return true;
        }
      }

      return false;
    }

    function showDropState(active) {
      overlay.classList.toggle("active", active);

      if (dz) {
        dz.classList.toggle("dragover", active);
      }
    }

    window.addEventListener("dragenter", function (e) {
      if (!hasFiles(e)) {
        return;
      }

      e.preventDefault();
      dragDepth += 1;
      showDropState(true);
    });

    window.addEventListener("dragover", function (e) {
      if (!hasFiles(e)) {
        return;
      }

      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    });

    window.addEventListener("dragleave", function (e) {
      if (!hasFiles(e)) {
        return;
      }

      dragDepth = Math.max(0, dragDepth - 1);

      if (dragDepth === 0) {
        showDropState(false);
      }
    });

    window.addEventListener("drop", function (e) {
      if (!hasFiles(e)) {
        return;
      }

      e.preventDefault();
      dragDepth = 0;
      showDropState(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        readFile(e.dataTransfer.files[0], state, renderAll);
      }
    });
  }

  function finishLoadingCIF(parsed, file, state, renderAll, loadedBlockLabel, opts) {
    opts = opts || {};

    /* the CIF text is kept for saving a project file */
    state.cifText = opts.text || "";

    /* database exports without _geom_bond: calculate bonds and angles */
    if (CIFLord.BondGenerator) {
      CIFLord.BondGenerator.ensureGeometry(parsed);
    }

    CIFLord.Core.updateStateFromParsedCIF(state, parsed, file.name);

    /*
      Structures read from a Diamond document (directly or from a project
      file made from one) carry _ciflord_source_format diamond.
    */
    var sourceItem = parsed.items && (parsed.items._ciflord_source_format || parsed.items["_ciflord_source_format"]);

    var sourceName = String(sourceItem || "").toLowerCase();

    state.sourceFormat = sourceName === "diamond" || sourceName === "shelx" ? sourceName : "cif";

    if (state.sourceFormat === "shelx") {
      state.status = "SHELX file loaded";
      state.warnings = (state.warnings || []).filter(function (w) {
        return !/^No CIF loaded/.test(w);
      }).map(function (w) {
        return w === "CIF loaded successfully." ? "SHELX file loaded successfully." : w;
      });
      state.warnings.unshift(
        "Read from a SHELX .res/.ins file: atom coordinates and ADPs have no standard uncertainties, " +
        "so bonds and angles are calculated without them; data collection details, mu, Flack parameter " +
        "and H-bond tables are not stored in .res files."
      );
    }

    if (state.sourceFormat === "diamond") {
      state.status = "Diamond document loaded";
      state.warnings = (state.warnings || []).filter(function (w) {
        return !/^No CIF loaded/.test(w);
      }).map(function (w) {
        return w === "CIF loaded successfully." ? "Diamond document loaded successfully." : w;
      });
      state.warnings.unshift(
        "Read from a Diamond document: refinement and data collection details, " +
        "H-bond and contact tables and the embedded .res file are not stored in Diamond documents."
      );
    }

    /*
      Ring centroids and pi interactions from the raw CIF text; their
      symmetry codes join the app-wide list (after the CIF's own codes).
    */
    if (CIFLord.CgUI) {
      CIFLord.CgUI.compute(state, parsed);
    }

    state.selectionFilter = { element: "all", atom: "all" };
    state.averageFilter = { element: "all", atom: "all" };
    state.sortOptions = {
      bonds: "cif",
      angles: "cif",
      addedDistances: "cif"
    };
    state.selectionOptions = { independentOnly: false };

    if (!state.reportOptions) {
      state.reportOptions = {};
    }

    if (typeof state.reportOptions.middleAtomOnly !== "boolean") {
      state.reportOptions.middleAtomOnly = true;
    }

    if (CIFLord.OrtepUI) {
      CIFLord.OrtepUI.reset(state);
    }

    if (opts.quiet) {
      return;
    }

    activateTab("selection");

    renderAll();

    showToast(
      loadedBlockLabel
        ? "Loaded " + file.name + " — block '" + loadedBlockLabel + "'"
        : "Loaded " + file.name
    );
  }

  /* ---------- project files (*.ciflord.json) ---------- */

  function activeTabName() {
    var tab = document.querySelector(".tab.active");

    return tab ? tab.getAttribute("data-tab") : "selection";
  }

  function saveProject(state) {
    if (!hasLoadedCif(state) || !CIFLord.Project) {
      return;
    }

    if (!state.cifText) {
      showToast("Project not saved: the CIF text is not available.");
      return;
    }

    var text = CIFLord.Project.stringify(state, { activeTab: activeTabName() });
    var name = CIFLord.Project.projectFileName(state);

    download(name, text, "application/json;charset=utf-8");
    showToast("Saved project " + name);
  }

  function loadProject(data, file, state, renderAll) {
    var parsed = CIFLord.Parser.parse(data.cif);
    var blocks = parsed.structureBlocks || [];
    var label = null;

    if (blocks.length > 1) {
      var chosen = blocks.filter(function (b) {
        return b.dataName === data.dataName;
      })[0] || blocks[0];

      parsed.dataName = chosen.dataName;
      parsed.items = chosen.items;
      parsed.loops = chosen.loops;
      parsed.loopByHeader = chosen.loopByHeader;
      label = chosen.dataName;
    }

    var cifName = data.fileName || file.name.replace(/\.ciflord\.json$|\.json$/i, ".cif");

    finishLoadingCIF(parsed, { name: cifName }, state, renderAll, label, {
      text: data.cif,
      quiet: true
    });

    CIFLord.Project.applyState(state, data.state);

    var tab = data.activeTab && document.querySelector(".tab[data-tab='" + data.activeTab + "']")
      ? data.activeTab
      : "selection";

    activateTab(tab, tabChangeHandler);
    renderAll();

    showToast("Opened project " + file.name);
  }

  /* Diamond 3 document (*.diamdoc): read as CIF, style and view for ORTEP */
  function loadDiamond(buffer, file, state, renderAll) {
    var result = CIFLord.DiamondReader.read(buffer, file.name);
    var parsed = CIFLord.Parser.parse(result.cif);

    finishLoadingCIF(parsed, file, state, renderAll, null, {
      text: result.cif,
      quiet: true
    });

    var styleName = "ciflordg classic";

    if (CIFLord.OrtepUI && CIFLord.OrtepUI.applyDiamondPicture) {
      styleName = CIFLord.OrtepUI.applyDiamondPicture(state, result.picture, result.pictures || []);
    }

    activateTab("selection", tabChangeHandler);
    renderAll();

    var pictureNote = result.pictures && result.pictures.length > 1
      ? " (" + result.pictures.length + " pictures to choose from in ORTEP → Style)"
      : "";

    showToast("Loaded " + file.name + " (Diamond document) — ORTEP style: " + styleName + pictureNote);
  }

  /* SHELX instruction/result file (*.res, *.ins): read as CIF */
  function loadShelx(text, file, state, renderAll) {
    var result = CIFLord.ResReader.read(text, file.name);
    var parsed = CIFLord.Parser.parse(result.cif);

    parsed.warnings = (parsed.warnings || []).concat(result.warnings || []);

    finishLoadingCIF(parsed, file, state, renderAll, null, {
      text: result.cif,
      quiet: true
    });

    activateTab("selection", tabChangeHandler);
    renderAll();

    showToast(
      "Loaded " + file.name + " (SHELX ." + result.kind + " file, " + result.atomCount + " atoms" +
      (result.spaceGroup ? ", " + result.spaceGroup.name : "") + ")" +
      (result.hasResults ? "" : " — no refinement results in this file")
    );
  }

  function readFile(file, state, renderAll) {
    var reader = new FileReader();

    reader.onload = function () {
      var buffer = reader.result;

      if (CIFLord.DiamondReader && CIFLord.DiamondReader.isDiamondDocument(buffer)) {
        try {
          loadDiamond(buffer, file, state, renderAll);
        } catch (e) {
          console.error(e);
          showToast("Could not read the Diamond document: " + e.message);
        }
        return;
      }

      if (/\.diamdoc$/i.test(file.name || "")) {
        showToast("Not a Diamond 3 document.");
        return;
      }

      var text = new TextDecoder("utf-8").decode(buffer);
      var project = null;

      if (CIFLord.Project) {
        try {
          project = CIFLord.Project.parse(text);
        } catch (e) {
          showToast(e.message);
          return;
        }
      }

      if (project) {
        try {
          loadProject(project, file, state, renderAll);
        } catch (e) {
          console.error(e);
          showToast("Could not open the project: " + e.message);
        }
        return;
      }

      if (CIFLord.ResReader && CIFLord.ResReader.isShelxFile(text)) {
        try {
          loadShelx(text, file, state, renderAll);
        } catch (e) {
          console.error(e);
          showToast("Could not read the SHELX file: " + e.message);
        }
        return;
      }

      var parsed = CIFLord.Parser.parse(text);
      var structureBlocks = parsed.structureBlocks || [];

      if (structureBlocks.length > 1) {
        // Several structures in this one file: let the user pick which one
        // to load. The chosen block becomes the primary block, exactly like
        // the automatic "use the first one" path below, just user-driven.
        askUserToPickBlock(structureBlocks).then(function (chosenBlock) {
          if (!chosenBlock) {
            showToast("Load cancelled");
            return;
          }

          parsed.dataName = chosenBlock.dataName;
          parsed.items = chosenBlock.items;
          parsed.loops = chosenBlock.loops;
          parsed.loopByHeader = chosenBlock.loopByHeader;

          finishLoadingCIF(parsed, file, state, renderAll, chosenBlock.dataName, { text: text });
        });
        return;
      }

      finishLoadingCIF(parsed, file, state, renderAll, null, { text: text });
    };

    reader.readAsArrayBuffer(file);
  }

  CIFLord.UI = {
    renderPreview: renderPreview,
    makeAddedDistance: makeAddedDistanceFromResult,

    init: function (state) {
      state.selectionFilter = { element: "all", atom: "all" };
      state.averageFilter = { element: "all", atom: "all" };
      state.sortOptions = state.sortOptions || {
        bonds: "cif",
        angles: "cif",
        addedDistances: "cif"
      };
      
      if (!state.sortOptions.addedDistances) {
        state.sortOptions.addedDistances = "cif";
      }
      state.selectionOptions = state.selectionOptions || { independentOnly: false };

      state.reportOptions = state.reportOptions || {};
      
      if (typeof state.reportOptions.showBonds !== "boolean") {
        state.reportOptions.showBonds = true;
      }
      
      if (typeof state.reportOptions.showAngles !== "boolean") {
        state.reportOptions.showAngles = true;
      }

      if (typeof state.reportOptions.showHBonds !== "boolean") {
        state.reportOptions.showHBonds = true;
      }
      
      if (typeof state.reportOptions.showGeometry !== "boolean") {
        state.reportOptions.showGeometry = true;
      }

      if (typeof state.reportOptions.showRings !== "boolean") {
        state.reportOptions.showRings = true;
      }

      if (typeof state.reportOptions.showCg !== "boolean") {
        state.reportOptions.showCg = true;
      }
      
      if (typeof state.reportOptions.showDisorder !== "boolean") {
        state.reportOptions.showDisorder = true;
      }
      
      if (typeof state.reportOptions.showCaption !== "boolean") {
        state.reportOptions.showCaption = true;
      }
      
      if (typeof state.reportOptions.siUnits !== "boolean") {
        state.reportOptions.siUnits = false;
      }
      
      if (typeof state.reportOptions.middleAtomOnly !== "boolean") {
        state.reportOptions.middleAtomOnly = true;
      }
      
      if (!state.reportOptions.addedDisplay) {
        state.reportOptions.addedDisplay = "separate";
      }

      bindTabs(tabChangeHandler = function (name) {
        if (name === "ortep" && CIFLord.OrtepUI) {
          CIFLord.OrtepUI.ensureInitialized(state);
        }

        if (name === "powder" && CIFLord.PowderUI) {
          CIFLord.PowderUI.render(state);
        }

        updateActionButtons(state);
      });

      var renderAll = function () {
        updateSelectionControls(state);
        renderMeta(state);
        renderSelectionTables(state);
        renderAverage(state);

        if (CIFLord.GeometryParameters) {
          CIFLord.GeometryParameters.render(state);
        }

        if (CIFLord.Rings) {
          CIFLord.Rings.render(state);
        }

        if (CIFLord.CgUI) {
          CIFLord.CgUI.render(state);
        }

        if (CIFLord.DisorderHelper) {
          CIFLord.DisorderHelper.render(state);
        }

        if (CIFLord.OrtepUI) {
          CIFLord.OrtepUI.renderShell(state);
        }

        if (CIFLord.PowderUI) {
          CIFLord.PowderUI.render(state);
        }

        renderInteratomic(state);
        renderPreview(state);
        updateActionButtons(state);
      };

      bindDynamicTableEvents(state, renderAll);
      bindSelectionControls(state, renderAll);
      bindIndependentOption(state, renderAll);
      bindInteratomicControlChanges(renderAll);
      bindOptions(state, renderAll);
      bindInteratomicButtons(state, renderAll);
      bindExportButtons(state);
      bindFileLoading(state, renderAll);

      if (CIFLord.GeometryParameters) {
        CIFLord.GeometryParameters.init(state, renderAll);
      }

      if (CIFLord.Rings) {
        CIFLord.Rings.init(state, renderAll);
      }

      if (CIFLord.CgUI) {
        CIFLord.CgUI.init(state, renderAll);
      }

      if (CIFLord.DisorderHelper) {
        CIFLord.DisorderHelper.init(state, renderAll);
      }

      if (CIFLord.OrtepUI) {
        CIFLord.OrtepUI.init(state, renderAll);
      }

      if (CIFLord.PowderUI) {
        CIFLord.PowderUI.init(state);
      }

      renderAll();
    }
  };
})();