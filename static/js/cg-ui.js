(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Cg / π: ring centroids, metal–Cg (hapto), π···π, X–H···π, Y–X···π.

    The numbers come from CIFLord.CgCalc (computed once when a CIF is loaded,
    state.cgModel). This module
    - gives every symmetry image used here a code of the CIF's own operator
      list (n_klm) and a symbol from the app-wide list (state.symmetryNotes),
      so the tab and the report use the same ′, ″, ‴, IV … as all other tables;
    - builds the tables once (cgTables) for the tab and for every report
      format (HTML cells; the report converts them like its other tables).
  */

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* same symbol sequence and markup as core.js: ', '', ''', IV, V, ... */
  function roman(n) {
    if (n === 1) return "'";
    if (n === 2) return "''";
    if (n === 3) return "'''";

    var value = n;
    var table = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
      [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    var out = "";

    table.forEach(function (e) {
      while (value >= e[0]) {
        out += e[1];
        value -= e[0];
      }
    });

    return out;
  }

  function symSup(symbol) {
    if (!symbol) return "";
    return /^'+$/.test(symbol) ? symbol : "<sup>" + symbol + "</sup>";
  }

  function ensureCgState(state) {
    state.cgOptions = state.cgOptions || {
      smallRings: false,
      stackingOnly: true,
      hideDuplicates: true
    };

    return state.cgOptions;
  }

  /* --- computation (called when a CIF is loaded, after the core state) --- */

  function compute(state, parsed) {
    state.cgModel = null;
    state.cgError = "";
    state.cgSymbolByAru = {};

    if (!CIFLord.CgCalc || !parsed || !parsed.rawLines) {
      return;
    }

    try {
      state.cgModel = CIFLord.CgCalc.compute(parsed.rawLines.join("\n"), parsed.dataName);
      assignSymbols(state);
    } catch (e) {
      state.cgModel = null;
      state.cgError = String(e && e.message ? e.message : e);
    }
  }

  /*
    Symmetry image (internal operator s, translation tr) -> CIF code n_klm.
    The calculation orders the operators itself; the matching CIF operator
    has the same rotation and a translation that differs by whole cells.
  */
  function cifCodeFor(model, s, tr) {
    var op = model.symops[s - 1];
    var list = model.cifSymops || [];

    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var sameR = c.R.every(function (row, r) {
        return row.every(function (v, k) { return v === op.R[r][k]; });
      });

      if (!sameR) continue;

      var shift = [0, 1, 2].map(function (k) {
        return op.t[k] + (tr ? tr[k] : 0) - c.t[k];
      });

      if (!shift.every(function (v) { return Math.abs(v - Math.round(v)) < 1e-4; })) continue;

      shift = shift.map(Math.round);

      if (!shift.every(function (v) { return v >= -5 && v <= 4; })) return "";

      return c.id + "_" + shift.map(function (v) { return v + 5; }).join("");
    }

    return "";
  }

  function parseAru(aru) {
    var code = String(aru || "").split(".")[0];

    if (code.length < 4) return null;

    return {
      s: parseInt(code.slice(0, code.length - 3), 10),
      tr: [0, 1, 2].map(function (i) {
        return parseInt(code.charAt(code.length - 3 + i), 10) - 5;
      })
    };
  }

  function assignSymbols(state) {
    var model = state.cgModel;
    var notes = state.symmetryNotes = state.symmetryNotes || [];
    var byCode = {};

    notes.forEach(function (n) {
      byCode[n.code] = n.symbol;
    });

    function symbolFor(aru) {
      if (Object.prototype.hasOwnProperty.call(state.cgSymbolByAru, aru)) {
        return state.cgSymbolByAru[aru];
      }

      var img = parseAru(aru);
      var symbol = "";

      if (img && !CIFLord.CgCalc.isIdentityImage(model, img.s, img.tr)) {
        var code = cifCodeFor(model, img.s, img.tr);
        var parts = code.split("_");
        var opDef = (state.symmetryOps || []).find(function (o) {
          return String(o.id) === parts[0];
        });

        if (code && code !== "1_555" && opDef) {
          if (!byCode[code]) {
            byCode[code] = roman(notes.length + 1);
            notes.push({
              symbol: byCode[code],
              code: code,
              operation: CIFLord.Core.applyTranslationToSymop(opDef.operation, parts[1])
            });
          }

          symbol = byCode[code];
        }
      }

      state.cgSymbolByAru[aru] = symbol;
      return symbol;
    }

    /* symbols are given on first use, so only codes that are shown count */
    state.cgSymbolFor = symbolFor;
  }

  /* --- table data shared by the tab and the report --- */

  function num(v, d) {
    return isFinite(v) ? Number(v).toFixed(d) : "—";
  }

  function ringOf(model, n) {
    var c = model.cg[n];
    return c && c.ring ? c.ring : null;
  }

  function ringVisible(model, n, opts) {
    var r = ringOf(model, n);
    return !!r && (opts.smallRings || r.atoms.length >= 5);
  }

  function unit(si, label, u) {
    return si ? label + " /" + u : label + " [" + u + "]";
  }

  /*
    Tables as { key, title, headers[], rows[][] (HTML cells), symbols[],
    cgs[] (rings to define in a note), note (plain explanation) }.
  */
  function cgTables(state) {
    var model = state.cgModel;

    if (!model) return [];

    var opts = ensureCgState(state);
    var si = !!(state.reportOptions && state.reportOptions.siUnits);
    var tables = [];
    var sym = state.cgSymbolFor || function () { return ""; };

    function collect(table, rowSymbols, rowCgs) {
      rowSymbols.forEach(function (s) {
        if (s && table.symbols.indexOf(s) < 0) table.symbols.push(s);
      });
      rowCgs.forEach(function (n) {
        if (table.cgs.indexOf(n) < 0) table.cgs.push(n);
      });
    }

    /* metal–Cg */
    var metal = {
      key: "metal",
      title: "Metal–ring centroid geometry",
      headers: ["M–Cg", "η", unit(si, "M–Cg", "Å"), unit(si, "M⊥", "Å"), unit(si, "Slippage", "Å"), unit(si, "Tilt", "°")],
      rows: [], symbols: [], cgs: [],
      note: "M⊥: distance of the metal from the ring plane; slippage: offset of the foot of that perpendicular from Cg; tilt: angle between M–Cg and the ring normal."
    };

    (model.mcg || []).filter(function (r) {
      return ringVisible(model, r.cg, opts);
    }).forEach(function (r) {
      r.symbol = sym(r.aru);
      metal.rows.push([
        esc(r.M) + "–Cg" + r.cg + symSup(r.symbol),
        "η<sup>" + r.hapto + "</sup>",
        r.mcg_s, r.perp_s, num(r.slip, 3), num(r.tilt, 1)
      ]);
      collect(metal, [r.symbol], [r.cg]);
    });

    if (metal.rows.length) tables.push(metal);

    var angles = {
      key: "metalAngles",
      title: "Ring centroid–metal–ring centroid angles",
      headers: ["Cg–M–Cg", unit(si, "Angle", "°")],
      rows: [], symbols: [], cgs: [], note: ""
    };

    (model.mcgAngles || []).filter(function (r) {
      return ringVisible(model, r.a.cg, opts) && ringVisible(model, r.b.cg, opts);
    }).forEach(function (r) {
      r.a.symbol = sym(r.a.aru);
      r.b.symbol = sym(r.b.aru);
      angles.rows.push([
        "Cg" + r.a.cg + symSup(r.a.symbol) + "–" + esc(r.M) + "–Cg" + r.b.cg + symSup(r.b.symbol),
        r.angle_s
      ]);
      collect(angles, [r.a.symbol, r.b.symbol], [r.a.cg, r.b.cg]);
    });

    if (angles.rows.length) tables.push(angles);

    /* pi..pi */
    var pipi = {
      key: "pipi",
      title: "π···π interactions",
      headers: ["Cg(I)···Cg(J)", unit(si, "Cg···Cg", "Å"), unit(si, "α", "°"), unit(si, "β", "°"), unit(si, "γ", "°"),
        unit(si, "CgI⊥", "Å"), unit(si, "CgJ⊥", "Å"), unit(si, "Slippage", "Å")],
      rows: [], symbols: [], cgs: [],
      note: "α: angle between the ring planes; β: angle between Cg(I)→Cg(J) and the normal of ring I; γ: the same for ring J; CgI⊥: distance of Cg(I) from ring J; CgJ⊥: of Cg(J) from ring I; slippage: distance between Cg(I) and the projection of Cg(J) on ring I."
    };
    var seen = {};

    (model.pipi || []).filter(function (r) {
      if (!ringVisible(model, r.cgI, opts) || !ringVisible(model, r.cgJ, opts)) return false;
      if (opts.stackingOnly && !(r.cgcg <= 4.0 && r.alpha <= 20)) return false;

      if (opts.hideDuplicates) {
        var key = (r.cgI < r.cgJ ? r.cgI + "|" + r.cgJ : r.cgJ + "|" + r.cgI) + "|" + r.cgcg_s + "|" + r.alpha_s;
        if (seen[key]) return false;
        seen[key] = true;
      }

      return true;
    }).forEach(function (r) {
      r.symbol = sym(r.aru);
      pipi.rows.push([
        "Cg" + r.cgI + "···Cg" + r.cgJ + symSup(r.symbol),
        r.cgcg_s, r.alpha_s, num(r.beta, 1), num(r.gamma, 1), r.perpI_s, r.perpJ_s,
        r.slip === null ? "—" : num(r.slip, 3)
      ]);
      collect(pipi, [r.symbol], [r.cgI, r.cgJ]);
    });

    if (pipi.rows.length) tables.push(pipi);

    /* X–H..pi */
    var xh = {
      key: "xh",
      title: "X–H···π interactions",
      headers: ["X–H···Cg", unit(si, "H···Cg", "Å"), unit(si, "H⊥", "Å"), unit(si, "X–H···Cg", "°"), unit(si, "X···Cg", "Å"), unit(si, "γ", "°")],
      rows: [], symbols: [], cgs: [],
      note: "H⊥: distance of H from the ring plane; γ: angle between H→Cg and the ring normal."
    };

    (model.chpi || []).filter(function (r) {
      return ringVisible(model, r.cgJ, opts);
    }).forEach(function (r) {
      r.symbol = sym(r.aru);
      xh.rows.push([
        esc(r.X) + "–" + esc(r.H) + "···Cg" + r.cgJ + symSup(r.symbol),
        r.hcg_s, num(Math.abs(r.hperp), 2), r.angle_s, r.xcg_s, num(r.gamma, 1)
      ]);
      collect(xh, [r.symbol], [r.cgJ]);
    });

    if (xh.rows.length) tables.push(xh);

    /* Y–X..pi */
    var yx = {
      key: "yx",
      title: "Y–X···π interactions",
      headers: ["Y–X···Cg", unit(si, "X···Cg", "Å"), unit(si, "X⊥", "Å"), unit(si, "Y–X···Cg", "°"), unit(si, "Y···Cg", "Å"), unit(si, "γ", "°")],
      rows: [], symbols: [], cgs: [],
      note: "X⊥: distance of X from the ring plane; γ: angle between X→Cg and the ring normal."
    };

    (model.yxpi || []).filter(function (r) {
      return ringVisible(model, r.cgJ, opts);
    }).forEach(function (r) {
      r.symbol = sym(r.aru);
      yx.rows.push([
        esc(r.Y) + "–" + esc(r.X) + "···Cg" + r.cgJ + symSup(r.symbol),
        r.xcg_s, num(Math.abs(r.xperp), 3), r.angle_s, r.ycg_s, num(r.gamma, 1)
      ]);
      collect(yx, [r.symbol], [r.cgJ]);
    });

    if (yx.rows.length) tables.push(yx);

    tables.forEach(function (t) {
      t.cgs.sort(function (a, b) { return a - b; });
    });

    return tables;
  }

  /* "Cg1 is the centroid of the C1–…–C6 ring. ..." */
  function cgDefinitions(state, cgs) {
    var model = state.cgModel;

    return (cgs || []).map(function (n) {
      var r = ringOf(model, n);
      return "Cg" + n + " is the centroid of the " + (r ? r.atoms.join("–") : "?") + " ring.";
    }).join(" ");
  }

  /* app-wide symmetry notes for the symbols of one table */
  function symmetryNotes(state, symbols) {
    var wanted = {};

    (symbols || []).forEach(function (s) {
      wanted[s] = true;
    });

    return (state.symmetryNotes || []).filter(function (n) {
      return wanted[n.symbol];
    });
  }

  /* --- tab --- */

  function htmlTable(headers, rows) {
    return "<table class=\"data-table cg-table\"><thead><tr>" +
      headers.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
      "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr>" + r.map(function (c, i) {
          return "<td" + (i > 0 ? " class=\"number\"" : "") + ">" + c + "</td>";
        }).join("") + "</tr>";
      }).join("") +
      "</tbody></table>";
  }

  function notesHtml(state, table) {
    var out = "";
    var sym = symmetryNotes(state, table.symbols);

    if (sym.length) {
      out += "<p class=\"hint\"><strong>Symmetry codes:</strong> " +
        sym.map(function (n) {
          return "(" + esc(n.symbol) + ") " + esc(n.operation);
        }).join("; ") + ".</p>";
    }

    if (table.cgs.length) {
      out += "<p class=\"hint\">" + esc(cgDefinitions(state, table.cgs)) + "</p>";
    }

    if (table.note) {
      out += "<p class=\"hint\">" + esc(table.note) + "</p>";
    }

    return out;
  }

  function ringsTableHtml(model, opts) {
    var rows = Object.keys(model.cg).map(Number).sort(function (a, b) { return a - b; })
      .filter(function (n) { return ringVisible(model, n, opts); })
      .map(function (n) {
        var c = model.cg[n];
        var r = c.ring;

        return ["Cg" + n, esc(r.atoms.join("–")), String(r.atoms.length), r.planar ? "yes" : "no",
          num(r.tau, 1), num(c.frac[0], 5), num(c.frac[1], 5), num(c.frac[2], 5)];
      });

    if (!rows.length) return "<p class=\"hint\">No rings found.</p>";

    return "<table class=\"data-table cg-table\"><thead><tr>" +
      ["Cg", "Ring atoms", "Size", "Planar", "Mean |torsion| (°)", "x", "y", "z"].map(function (h) {
        return "<th>" + esc(h) + "</th>";
      }).join("") +
      "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr>" + r.map(function (c, i) {
          return "<td" + (i >= 2 ? " class=\"number\"" : "") + ">" + c + "</td>";
        }).join("") + "</tr>";
      }).join("") +
      "</tbody></table>" +
      "<p class=\"hint\">Centroids in fractional coordinates. A ring counts as planar, and is used for the interactions, when its mean absolute ring torsion angle is below 10°.</p>";
  }

  var SECTION_TITLES = {
    metal: "Metal–Cg (η coordination)",
    metalAngles: "Cg–M–Cg",
    pipi: "π···π (Cg···Cg)",
    xh: "X–H···π",
    yx: "Y–X···π"
  };

  var CRITERIA = {
    metal: "Search: n ≥ 3 atoms of one planar ring within bonding distance of the metal (sum of covalent radii + 0.4 Å; (earth)alkali metals + 0.4 Å more).",
    pipi: "Search: Cg···Cg < 6.0 Å, β < 60°.",
    xh: "Search: H···Cg < 3.0 Å, γ < 40°.",
    yx: "Search: X···Cg < 4.0 Å, γ < 30°; X is a terminal atom (e.g. halogen, carbonyl O)."
  };

  function render(state) {
    var box = $("cg-content");

    if (!box) return;

    var opts = ensureCgState(state);

    ["smallRings", "stackingOnly", "hideDuplicates"].forEach(function (k) {
      var el = $("cg-opt-" + k);
      if (el) el.checked = !!opts[k];
    });

    if (!state.hasLoadedCif) {
      box.innerHTML = "<p class=\"hint\">Load a CIF file to calculate ring centroids and π interactions.</p>";
      return;
    }

    if (state.cgError || !state.cgModel) {
      box.innerHTML = "<p class=\"hint\">Ring centroids could not be calculated" +
        (state.cgError ? ": " + esc(state.cgError) : ".") + "</p>";
      return;
    }

    var model = state.cgModel;
    var tables = cgTables(state);
    var byKey = {};

    tables.forEach(function (t) {
      byKey[t.key] = t;
    });

    var html = "<section class=\"panel\"><h2>Ring centroids (Cg)</h2>" +
      ((model.warnings || []).length ? "<p class=\"hint\">" + model.warnings.map(esc).join(" ") + "</p>" : "") +
      ringsTableHtml(model, opts) + "</section>";

    ["metal", "pipi", "xh", "yx"].forEach(function (key) {
      html += "<section class=\"panel\"><h2>" + SECTION_TITLES[key] + "</h2>";

      if (byKey[key]) {
        html += htmlTable(byKey[key].headers, byKey[key].rows) + notesHtml(state, byKey[key]);
      } else {
        html += "<p class=\"hint\">None found.</p>";
      }

      if (key === "metal" && byKey.metalAngles) {
        html += "<h3>" + SECTION_TITLES.metalAngles + "</h3>" +
          htmlTable(byKey.metalAngles.headers, byKey.metalAngles.rows) + notesHtml(state, byKey.metalAngles);
      }

      html += "<p class=\"hint\">" + esc(CRITERIA[key]) + "</p></section>";
    });

    box.innerHTML = html;
  }

  function init(state, renderAll) {
    ensureCgState(state);

    ["smallRings", "stackingOnly", "hideDuplicates"].forEach(function (k) {
      var el = $("cg-opt-" + k);

      if (el) {
        el.addEventListener("change", function () {
          ensureCgState(state)[k] = el.checked;

          /* the filters also apply to the report tables */
          if (typeof renderAll === "function") {
            renderAll();
          } else {
            render(state);
          }
        });
      }
    });
  }

  CIFLord.CgUI = {
    init: init,
    render: render,
    compute: compute,
    reportTables: cgTables,
    cgDefinitions: cgDefinitions,
    symmetryNotes: symmetryNotes
  };
})();
