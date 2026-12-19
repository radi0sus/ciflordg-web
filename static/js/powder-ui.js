(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Powder Pattern tab: settings, SVG plot with zoom and hover read-out,
    reflection list, and XY / CSV / SVG / PNG export.
    The calculation itself lives in powder-pattern.js.
  */

  var PP = null;

  // Above this many (reflections x atom sites) the calculation is refused;
  // above HEAVY_WORK the UI shows "Calculating..." before running it.
  var MAX_WORK = 4e8;
  var HEAVY_WORK = 2e7;

  var EXPORT_PALETTE = {
    background: "#ffffff",
    curve: "#1d4ed8",
    axis: "#374151",
    text: "#1f2933",
    muted: "#6b7280",
    grid: "#e5e7eb",
    tickPrimary: "#1f2933",
    tickSecondary: "#9ca3af"
  };

  var LIVE_PALETTE = {
    background: "transparent",
    curve: "var(--accent)",
    axis: "var(--muted)",
    text: "var(--text)",
    muted: "var(--muted)",
    grid: "var(--border)",
    tickPrimary: "var(--text)",
    tickSecondary: "var(--muted)"
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(message, type) {
    var el = $("toast");

    if (!el) {
      return;
    }

    el.textContent = message;
    el.classList.remove("warning", "error");

    if (type) {
      el.classList.add(type);
    }

    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      el.classList.remove("show");
    }, 2600);
  }

  function isTabActive() {
    var page = $("tab-powder");

    return !!(page && page.classList.contains("active"));
  }

  /* ---------- state ---------- */

  function ensureState(state) {
    if (!state.powder) {
      state.powder = {
        options: {
          anode: "Cu",
          kaMode: "ka1",
          tthMin: PP.RADIATION.Cu.defaultRange[0],
          tthMax: PP.RADIATION.Cu.defaultRange[1],
          fwhm: 0.1,
          eta: 0.5,
          dispersion: true,
          showTicks: true,
          threshold: 0.1
        },
        model: null,
        modelSource: null,
        refl: null,
        reflKey: "",
        reflLimit: 0,
        dispersion: null,
        pattern: null,
        view: null,
        error: "",
        busy: false
      };
    }

    return state.powder;
  }

  function hklText(hkl) {
    return hkl
      .map(function (v) {
        return v < 0 ? "̅" + Math.abs(v) : String(v);
      })
      .join(" ");
  }

  function hklHtml(hkl) {
    return hkl
      .map(function (v) {
        return v < 0
          ? "<span class=\"powder-bar\">" + Math.abs(v) + "</span>"
          : String(v);
      })
      .join(" ");
  }

  function hklPlain(hkl) {
    return hkl.join(" ");
  }

  /* ---------- calculation ---------- */

  function stepFor(fwhm) {
    return Math.max(0.002, Math.min(0.02, fwhm / 8));
  }

  function siteCount(model) {
    return model.atoms.reduce(function (sum, atom) {
      return sum + atom.sites.length;
    }, 0);
  }

  function estimateWork(model, dstarMax) {
    var half = (4 / 3) * Math.PI * Math.pow(dstarMax, 3) * model.metric.volume / 2;

    return { reflections: half, work: half * siteCount(model) };
  }

  function compute(state, done) {
    var p = ensureState(state);
    var o = p.options;

    p.error = "";

    if (!state.hasLoadedCif || !state.parsedCif) {
      p.pattern = null;
      done();
      return;
    }

    if (p.modelSource !== state.parsedCif) {
      p.model = PP.buildModel(state.parsedCif, state.cell, state.symmetryOps);
      p.modelSource = state.parsedCif;
      p.refl = null;
      p.reflKey = "";
      /* a zoom restored from a project file survives the first calculation */
      p.view = p.pendingView || null;
      p.pendingView = null;
    }

    if (p.model.error) {
      p.error = p.model.error;
      p.pattern = null;
      done();
      return;
    }

    var dstarMax = PP.dstarLimit(o.anode, o.kaMode, o.tthMax);
    var key = o.anode + "|" + (o.dispersion ? 1 : 0);

    var finish = function () {
      p.pattern = PP.buildPattern(p.refl, {
        anode: o.anode,
        kaMode: o.kaMode,
        tthMin: o.tthMin,
        tthMax: o.tthMax,
        step: stepFor(o.fwhm),
        fwhm: o.fwhm,
        eta: o.eta
      });
      done();
    };

    if (p.refl && p.reflKey === key && p.reflLimit >= dstarMax) {
      finish();
      return;
    }

    var est = estimateWork(p.model, dstarMax);

    if (est.work > MAX_WORK) {
      p.error =
        "Too many reflections for this cell (about " +
        Math.round(est.reflections * 2).toLocaleString("en") +
        " up to 2θ = " + o.tthMax + "°). Reduce 2θ max.";
      p.pattern = null;
      done();
      return;
    }

    var run = function () {
      var elements = [];

      p.model.atoms.forEach(function (atom) {
        if (elements.indexOf(atom.element) === -1) {
          elements.push(atom.element);
        }
      });

      p.dispersion = PP.dispersionFor(state.parsedCif, elements, o.anode, o.dispersion);
      p.refl = PP.computeReflections(p.model, p.dispersion, dstarMax);
      p.reflKey = key;
      p.reflLimit = dstarMax;
      p.busy = false;
      finish();
    };

    if (est.work > HEAVY_WORK) {
      p.busy = true;
      renderInfo(state);
      setTimeout(run, 30);
    } else {
      run();
    }
  }

  /* ---------- plot ---------- */

  function niceStep(range, targetTicks) {
    var raw = range / targetTicks;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;

    return step * mag;
  }

  function fmt(value, digits) {
    return Number(value.toFixed(digits)).toString();
  }

  function currentView(p) {
    var o = p.options;

    if (p.view && p.view[1] > p.view[0]) {
      return p.view;
    }

    return [o.tthMin, o.tthMax];
  }

  function radiationCaption(p) {
    var o = p.options;
    var em = PP.emissionLines(o.anode, o.kaMode);
    var base = o.anode + " ";

    return (
      em.map(function (e) {
        return base + e.name + " " + e.lambda + " Å";
      }).join(" + ") +
      (em.length > 1 ? " (2:1)" : "") +
      ", FWHM " + fmt(o.fwhm, 3) + "°"
    );
  }

  /*
    Builds the plot as an SVG string. layout is returned through `out` so
    the interactive layer can map mouse positions to 2theta.
  */
  function buildSvg(state, width, height, palette, out) {
    var p = state.powder;
    var pat = p.pattern;
    var view = currentView(p);
    var x0 = view[0];
    var x1 = view[1];

    var m = { left: 54, right: 16, top: 26, bottom: 44 };
    var tickBand = p.options.showTicks ? 18 : 0;
    var pw = width - m.left - m.right;
    var ph = height - m.top - m.bottom - tickBand;

    var X = function (tth) {
      return m.left + (tth - x0) / (x1 - x0) * pw;
    };

    // y range from the visible part
    var yMax = 0;
    var n = pat.x.length;

    for (var i = 0; i < n; i++) {
      if (pat.x[i] >= x0 && pat.x[i] <= x1 && pat.y[i] > yMax) {
        yMax = pat.y[i];
      }
    }

    if (!(yMax > 0)) {
      yMax = 100;
    }

    var yTop = yMax * 1.05;
    var Y = function (v) {
      return m.top + ph - v / yTop * ph;
    };

    var parts = [];

    parts.push(
      "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" + width + "\" height=\"" + height +
      "\" viewBox=\"0 0 " + width + " " + height + "\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\">"
    );

    if (palette.background !== "transparent") {
      parts.push("<rect width=\"100%\" height=\"100%\" fill=\"" + palette.background + "\"/>");
    }

    // grid + x ticks
    var xs = niceStep(x1 - x0, Math.max(4, Math.round(pw / 90)));
    var t;

    for (t = Math.ceil(x0 / xs) * xs; t <= x1 + 1e-9; t += xs) {
      var gx = X(t).toFixed(1);

      parts.push("<line x1=\"" + gx + "\" y1=\"" + m.top + "\" x2=\"" + gx + "\" y2=\"" + (m.top + ph) + "\" style=\"stroke:" + palette.grid + "\" stroke-width=\"1\"/>");
      parts.push("<line x1=\"" + gx + "\" y1=\"" + (m.top + ph + tickBand) + "\" x2=\"" + gx + "\" y2=\"" + (m.top + ph + tickBand + 5) + "\" style=\"stroke:" + palette.axis + "\"/>");
      parts.push("<text x=\"" + gx + "\" y=\"" + (m.top + ph + tickBand + 18) + "\" text-anchor=\"middle\" style=\"fill:" + palette.text + "\">" + fmt(t, 3) + "</text>");
    }

    // y ticks
    var ys = niceStep(yTop, 5);

    for (t = 0; t <= yTop + 1e-9; t += ys) {
      var gy = Y(t).toFixed(1);

      parts.push("<line x1=\"" + (m.left - 5) + "\" y1=\"" + gy + "\" x2=\"" + m.left + "\" y2=\"" + gy + "\" style=\"stroke:" + palette.axis + "\"/>");
      parts.push("<text x=\"" + (m.left - 8) + "\" y=\"" + (Number(gy) + 4) + "\" text-anchor=\"end\" style=\"fill:" + palette.text + "\">" + fmt(t, 2) + "</text>");
    }

    // axes
    parts.push(
      "<path d=\"M" + m.left + " " + m.top + " V" + (m.top + ph + tickBand) + " H" + (m.left + pw) + "\" fill=\"none\" style=\"stroke:" + palette.axis + "\" stroke-width=\"1\"/>"
    );

    parts.push(
      "<text x=\"" + (m.left + pw / 2) + "\" y=\"" + (height - 6) + "\" text-anchor=\"middle\" style=\"fill:" + palette.text + "\">2θ / °</text>"
    );
    parts.push(
      "<text transform=\"translate(14 " + (m.top + ph / 2) + ") rotate(-90)\" text-anchor=\"middle\" style=\"fill:" + palette.text + "\">Intensity (rel.)</text>"
    );
    parts.push(
      "<text x=\"" + (m.left + pw) + "\" y=\"16\" text-anchor=\"end\" style=\"fill:" + palette.muted + "\">" + escapeHtml(radiationCaption(p)) + "</text>"
    );

    // curve: min/max per pixel column keeps narrow peaks visible
    var pts = [];
    var col = null;
    var cMin = 0;
    var cMax = 0;
    var cMinX = 0;
    var cMaxX = 0;

    var flush = function () {
      if (col === null) {
        return;
      }

      if (cMinX <= cMaxX) {
        pts.push(col + "," + Y(cMin).toFixed(1));
        if (cMax !== cMin) pts.push(col + "," + Y(cMax).toFixed(1));
      } else {
        pts.push(col + "," + Y(cMax).toFixed(1));
        if (cMax !== cMin) pts.push(col + "," + Y(cMin).toFixed(1));
      }
    };

    for (i = 0; i < n; i++) {
      var xv = pat.x[i];

      if (xv < x0 || xv > x1) {
        continue;
      }

      var c = Math.round(X(xv) * 2) / 2;
      var yv = pat.y[i];

      if (c !== col) {
        flush();
        col = c;
        cMin = cMax = yv;
        cMinX = cMaxX = i;
      } else {
        if (yv < cMin) { cMin = yv; cMinX = i; }
        if (yv > cMax) { cMax = yv; cMaxX = i; }
      }
    }

    flush();

    parts.push(
      "<polyline points=\"" + pts.join(" ") + "\" fill=\"none\" style=\"stroke:" + palette.curve + "\" stroke-width=\"1.3\" stroke-linejoin=\"round\"/>"
    );

    // reflection marks
    if (p.options.showTicks) {
      var tickTop = m.top + ph + 3;
      var marks = [];

      pat.peaks.forEach(function (peak) {
        if (peak.tth < x0 || peak.tth > x1) {
          return;
        }

        var tx = X(peak.tth).toFixed(1);
        var len = peak.primary ? 12 : 7;
        var color = peak.primary ? palette.tickPrimary : palette.tickSecondary;

        marks.push("<line x1=\"" + tx + "\" y1=\"" + tickTop + "\" x2=\"" + tx + "\" y2=\"" + (tickTop + len) + "\" style=\"stroke:" + color + "\" stroke-width=\"1\"/>");
      });

      parts.push(marks.join(""));
    }

    parts.push("</svg>");

    if (out) {
      out.layout = { m: m, pw: pw, ph: ph, tickBand: tickBand, x0: x0, x1: x1 };
    }

    return parts.join("");
  }

  function renderPlot(state) {
    var host = $("powder-plot");
    var p = state.powder;

    if (!host) {
      return;
    }

    if (!p || !p.pattern) {
      host.innerHTML =
        "<p class=\"hint\">" +
        escapeHtml(p && p.error ? p.error : (state.hasLoadedCif ? "" : "Load a CIF to simulate its powder pattern.")) +
        "</p>";
      return;
    }

    var width = Math.max(320, host.clientWidth || 900);
    var height = width < 600 ? 300 : 380;
    var out = {};

    host.innerHTML =
      buildSvg(state, width, height, LIVE_PALETTE, out) +
      "<div class=\"powder-selection\" hidden></div>" +
      "<div class=\"powder-cursor\" hidden></div>" +
      "<div class=\"powder-tooltip\" hidden></div>";

    host._layout = out.layout;
  }

  function nearestPeak(p, tth, tolerance) {
    var best = null;
    var bestDist = tolerance;

    p.pattern.peaks.forEach(function (peak) {
      var dist = Math.abs(peak.tth - tth);

      if (dist < bestDist) {
        bestDist = dist;
        best = peak;
      }
    });

    return best;
  }

  function bindPlotInteraction(state) {
    var host = $("powder-plot");

    if (!host) {
      return;
    }

    var dragStart = null;

    function tthAt(evt) {
      var L = host._layout;

      if (!L) {
        return null;
      }

      var rect = host.querySelector("svg").getBoundingClientRect();
      var px = evt.clientX - rect.left;

      if (px < L.m.left || px > L.m.left + L.pw) {
        return null;
      }

      return { px: px, tth: L.x0 + (px - L.m.left) / L.pw * (L.x1 - L.x0) };
    }

    host.addEventListener("mousedown", function (evt) {
      var at = tthAt(evt);

      if (!at || evt.button !== 0) {
        return;
      }

      dragStart = at;
      evt.preventDefault();
    });

    host.addEventListener("mousemove", function (evt) {
      var p = state.powder;
      var L = host._layout;
      var at = tthAt(evt);
      var cursor = host.querySelector(".powder-cursor");
      var tip = host.querySelector(".powder-tooltip");
      var sel = host.querySelector(".powder-selection");

      if (!cursor || !tip || !L) {
        return;
      }

      if (!at) {
        cursor.hidden = true;
        tip.hidden = true;
        return;
      }

      if (dragStart) {
        var a = Math.min(dragStart.px, at.px);
        var b = Math.max(dragStart.px, at.px);

        sel.hidden = false;
        sel.style.left = a + "px";
        sel.style.width = (b - a) + "px";
        sel.style.top = L.m.top + "px";
        sel.style.height = L.ph + "px";
      }

      cursor.hidden = false;
      cursor.style.left = at.px + "px";
      cursor.style.top = L.m.top + "px";
      cursor.style.height = (L.ph + L.tickBand) + "px";

      var tolerance = 6 / L.pw * (L.x1 - L.x0);
      var peak = nearestPeak(p, at.tth, Math.max(tolerance, p.options.fwhm / 2));
      var html = "2θ = " + at.tth.toFixed(3) + "°";

      if (peak) {
        var line = p.refl.lines[peak.lineIndex];

        html =
          "<strong>" + hklHtml(line.hkl) + "</strong> " + escapeHtml(peak.emission) +
          "<br>2θ = " + peak.tth.toFixed(3) + "°, d = " + line.d.toFixed(4) + " Å" +
          "<br>m = " + line.mult + ", |F| = " + Math.sqrt(line.f2).toFixed(1);
      }

      tip.innerHTML = html;
      tip.hidden = false;

      var hostWidth = host.clientWidth;
      var left = at.px + 12;

      if (left + 190 > hostWidth) {
        left = at.px - 12 - Math.min(190, tip.offsetWidth || 190);
      }

      tip.style.left = left + "px";
      tip.style.top = (L.m.top + 4) + "px";
    });

    function endDrag(evt) {
      if (!dragStart) {
        return;
      }

      var at = tthAt(evt);
      var start = dragStart;
      var sel = host.querySelector(".powder-selection");

      dragStart = null;

      if (sel) {
        sel.hidden = true;
      }

      if (!at || Math.abs(at.px - start.px) < 6) {
        return;
      }

      var p = state.powder;

      p.view = [Math.min(start.tth, at.tth), Math.max(start.tth, at.tth)];
      renderPlot(state);
    }

    host.addEventListener("mouseup", endDrag);

    host.addEventListener("mouseleave", function (evt) {
      var cursor = host.querySelector(".powder-cursor");
      var tip = host.querySelector(".powder-tooltip");

      if (cursor) cursor.hidden = true;
      if (tip) tip.hidden = true;

      if (dragStart) {
        endDrag(evt);
      }
    });

    host.addEventListener("dblclick", function () {
      if (state.powder && state.powder.view) {
        state.powder.view = null;
        renderPlot(state);
      }
    });
  }

  /* ---------- info + table ---------- */

  function renderInfo(state) {
    var host = $("powder-info");
    var p = state.powder;

    if (!host) {
      return;
    }

    if (!state.hasLoadedCif) {
      host.innerHTML = "";
      return;
    }

    if (p.busy) {
      host.innerHTML = "<p><strong>Calculating…</strong></p>";
      return;
    }

    if (p.error) {
      host.innerHTML = "<p class=\"powder-error\">" + escapeHtml(p.error) + "</p>";
      return;
    }

    if (!p.model || !p.refl) {
      host.innerHTML = "";
      return;
    }

    var items = [];
    var em = PP.emissionLines(p.options.anode, p.options.kaMode);

    items.push(
      "λ: " + em.map(function (e) {
        return e.name + " " + e.lambda + " Å" + (e.weight !== 1 ? " (×" + e.weight + ")" : "");
      }).join(", ")
    );

    items.push(
      "Unit cell: " + fmt(p.model.cellAtomCount, 2) + " atoms from " +
      p.model.atoms.length + " sites and " + p.model.opCount + " symmetry operations; " +
      p.refl.lines.length.toLocaleString("en") + " distinct lines up to the 2θ limit"
    );

    if (p.dispersion) {
      items.push(escapeHtml(p.dispersion.source));
    }

    (p.model.warnings || []).forEach(function (w) {
      items.push("<span class=\"powder-error\">" + escapeHtml(w) + "</span>");
    });

    host.innerHTML = "<ul>" + items.map(function (t) {
      return "<li>" + t + "</li>";
    }).join("") + "</ul>";
  }

  function tableRows(state) {
    var p = state.powder;
    var threshold = p.options.threshold;

    return p.pattern.table
      .filter(function (r) {
        return r.iRel >= threshold - 1e-12;
      })
      .sort(function (a, b) {
        return a.tth - b.tth;
      });
  }

  function renderTable(state) {
    var host = $("powder-reflections");
    var p = state.powder;

    if (!host) {
      return;
    }

    if (!p || !p.pattern) {
      host.innerHTML = "";
      return;
    }

    var rows = tableRows(state);
    var limit = 3000;
    var shown = rows.slice(0, limit);
    var lineName = p.pattern.emission[0].name;

    var html =
      "<table class=\"data-table powder-table\"><thead><tr>" +
      "<th>h k l</th>" +
      "<th class=\"number\">2θ (" + escapeHtml(lineName) + ") /°</th>" +
      "<th class=\"number\">d /Å</th>" +
      "<th class=\"number\">m</th>" +
      "<th class=\"number\">|F|</th>" +
      "<th class=\"number\">I rel.</th>" +
      "</tr></thead><tbody>" +
      shown.map(function (r) {
        return (
          "<tr><td>" + hklHtml(r.hkl) + "</td>" +
          "<td class=\"number\">" + r.tth.toFixed(3) + "</td>" +
          "<td class=\"number\">" + r.d.toFixed(4) + "</td>" +
          "<td class=\"number\">" + r.mult + "</td>" +
          "<td class=\"number\">" + r.F.toFixed(2) + "</td>" +
          "<td class=\"number\">" + r.iRel.toFixed(r.iRel >= 10 ? 1 : 2) + "</td></tr>"
        );
      }).join("") +
      "</tbody></table>";

    var note =
      "<p class=\"hint\">" + rows.length.toLocaleString("en") + " reflections" +
      (rows.length > limit ? " (first " + limit + " shown; the CSV export has all)" : "") +
      ". Symmetry-equivalent reflections are merged (m = multiplicity, Friedel mates included); " +
      "I rel. is the integrated intensity m·|F|²·LP for " + escapeHtml(lineName) + ", strongest line in range = 100.</p>";

    host.innerHTML = note + html;
  }

  /* ---------- exports ---------- */

  function baseName(state) {
    var name = String(state.fileName || "structure").replace(/\.[^.]+$/, "");
    var o = state.powder.options;

    return (name + "_powder_" + o.anode + "_" + o.kaMode).replace(/[^A-Za-z0-9._-]+/g, "_");
  }

  function downloadBlob(filename, blob) {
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
  }

  function requirePattern(state) {
    if (!state.powder || !state.powder.pattern) {
      toast("No powder pattern calculated yet", "warning");
      return false;
    }

    return true;
  }

  function exportXy(state) {
    if (!requirePattern(state)) {
      return;
    }

    var p = state.powder;
    var pat = p.pattern;
    var lines = [
      "# CIFLord Web powder pattern simulation",
      "# file: " + (state.fileName || "") + ", block: " + (state.dataName || ""),
      "# " + radiationCaption(p) + ", Lorentz fraction eta = " + p.options.eta,
      "# 2theta/deg  intensity(rel)"
    ];

    for (var i = 0; i < pat.x.length; i++) {
      lines.push(pat.x[i].toFixed(4) + " " + pat.y[i].toFixed(4));
    }

    downloadBlob(baseName(state) + ".xy", new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" }));
  }

  function exportCsv(state) {
    if (!requirePattern(state)) {
      return;
    }

    var p = state.powder;
    var rows = tableRows(state);
    var lines = ["h,k,l,2theta_" + p.pattern.emission[0].name.replace("α", "a") + ",d,multiplicity,F,I_rel"];

    rows.forEach(function (r) {
      lines.push([
        r.hkl[0], r.hkl[1], r.hkl[2],
        r.tth.toFixed(4), r.d.toFixed(5), r.mult, r.F.toFixed(3), r.iRel.toFixed(3)
      ].join(","));
    });

    downloadBlob(baseName(state) + "_reflections.csv", new Blob([lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" }));
  }

  function exportSvgText(state) {
    return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" + buildSvg(state, 1000, 440, EXPORT_PALETTE, null);
  }

  function exportSvg(state) {
    if (!requirePattern(state)) {
      return;
    }

    downloadBlob(baseName(state) + ".svg", new Blob([exportSvgText(state)], { type: "image/svg+xml;charset=utf-8" }));
  }

  function pngBlobPromise(state) {
    var svgText = buildSvg(state, 1000, 440, EXPORT_PALETTE, null);
    var scale = 2;

    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml;charset=utf-8" }));
      var img = new Image();

      img.onload = function () {
        var canvas = document.createElement("canvas");

        canvas.width = 1000 * scale;
        canvas.height = 440 * scale;

        var ctx = canvas.getContext("2d");

        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);

        canvas.toBlob(function (blob) {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("PNG rendering failed"));
          }
        }, "image/png");
      };

      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("SVG could not be rendered"));
      };

      img.src = url;
    });
  }

  function exportPng(state) {
    if (!requirePattern(state)) {
      return;
    }

    pngBlobPromise(state).then(function (blob) {
      downloadBlob(baseName(state) + ".png", blob);
    }).catch(function () {
      toast("PNG export failed", "error");
    });
  }

  function copyPng(state) {
    if (!requirePattern(state)) {
      return;
    }

    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) {
      toast("Copy PNG is not supported by this browser or context", "error");
      return;
    }

    if (window.isSecureContext === false) {
      toast("Copy PNG requires HTTPS or localhost", "error");
      return;
    }

    try {
      /*
        clipboard.write() must run directly in the click handler, so the
        PNG is handed to ClipboardItem as a Promise (same as ORTEP Copy PNG).
      */
      var item = new ClipboardItem({ "image/png": pngBlobPromise(state) });

      navigator.clipboard.write([item]).then(function () {
        toast("Powder pattern copied as PNG");
      }).catch(function (error) {
        console.error("Copy PNG failed:", error);
        toast("Copy PNG failed", "error");
      });
    } catch (error) {
      console.error("Copy PNG failed:", error);
      toast("Copy PNG failed", "error");
    }
  }

  /* ---------- controls ---------- */

  function syncControls(state) {
    var o = state.powder.options;

    $("powder-anode").value = o.anode;
    $("powder-ka-mode").value = o.kaMode;
    $("powder-tth-min").value = o.tthMin;
    $("powder-tth-max").value = o.tthMax;
    $("powder-fwhm").value = o.fwhm;
    $("powder-eta").value = o.eta;
    $("powder-dispersion").checked = !!o.dispersion;
    $("powder-show-ticks").checked = !!o.showTicks;
    $("powder-list-threshold").value = String(o.threshold);
  }

  function readNumber(id, fallback, min, max) {
    var v = parseFloat($(id).value);

    if (!isFinite(v)) {
      return fallback;
    }

    return Math.min(max, Math.max(min, v));
  }

  function readControls(state) {
    var o = state.powder.options;
    var anode = $("powder-anode").value === "Mo" ? "Mo" : "Cu";

    if (anode !== o.anode) {
      // New radiation: use its default 2theta range.
      o.anode = anode;
      o.tthMin = PP.RADIATION[anode].defaultRange[0];
      o.tthMax = PP.RADIATION[anode].defaultRange[1];
      state.powder.view = null;
    } else {
      var tMin = readNumber("powder-tth-min", o.tthMin, 0.5, 169);
      var tMax = readNumber("powder-tth-max", o.tthMax, 1, 170);

      if (tMax - tMin < 1) {
        tMax = Math.min(170, tMin + 1);
      }

      if (tMin !== o.tthMin || tMax !== o.tthMax) {
        state.powder.view = null;
      }

      o.tthMin = tMin;
      o.tthMax = tMax;
    }

    o.kaMode = $("powder-ka-mode").value;
    o.fwhm = readNumber("powder-fwhm", o.fwhm, 0.005, 3);
    o.eta = readNumber("powder-eta", o.eta, 0, 1);
    o.dispersion = $("powder-dispersion").checked;
    o.showTicks = $("powder-show-ticks").checked;
    o.threshold = parseFloat($("powder-list-threshold").value) || 0;
  }

  function update(state) {
    var p = ensureState(state);

    syncControls(state);

    if (!isTabActive()) {
      return;
    }

    if (p.busy) {
      return;
    }

    compute(state, function () {
      renderInfo(state);
      renderPlot(state);
      renderTable(state);

      // Settings changed while a long calculation was running: catch up.
      var o = p.options;
      var key = o.anode + "|" + (o.dispersion ? 1 : 0);

      if (
        p.refl && !p.error &&
        (p.reflKey !== key || p.reflLimit < PP.dstarLimit(o.anode, o.kaMode, o.tthMax))
      ) {
        update(state);
      }
    });
  }

  function init(state) {
    PP = CIFLord.PowderPattern;

    if (!PP || !$("tab-powder")) {
      return;
    }

    ensureState(state);
    syncControls(state);

    var timer = null;
    var onChange = function () {
      readControls(state);
      clearTimeout(timer);
      timer = setTimeout(function () {
        update(state);
      }, 200);
    };

    [
      "powder-anode",
      "powder-ka-mode",
      "powder-tth-min",
      "powder-tth-max",
      "powder-fwhm",
      "powder-eta",
      "powder-dispersion",
      "powder-show-ticks",
      "powder-list-threshold"
    ].forEach(function (id) {
      var el = $(id);

      el.addEventListener("change", onChange);

      if (el.tagName === "INPUT" && el.type === "number") {
        el.addEventListener("input", onChange);
      }
    });

    $("btn-powder-xy").addEventListener("click", function () { exportXy(state); });
    $("btn-powder-csv").addEventListener("click", function () { exportCsv(state); });
    $("btn-powder-svg").addEventListener("click", function () { exportSvg(state); });
    $("btn-powder-copy-png").addEventListener("click", function () { copyPng(state); });
    $("btn-powder-png").addEventListener("click", function () { exportPng(state); });

    bindPlotInteraction(state);

    var resizeTimer = null;

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (isTabActive() && state.powder && state.powder.pattern) {
          renderPlot(state);
        }
      }, 150);
    });
  }

  /* ---------- project file ---------- */

  function exportProject(state) {
    var p = ensureState(state);

    return {
      options: JSON.parse(JSON.stringify(p.options)),
      view: p.view ? p.view.slice() : null
    };
  }

  function importProject(state, saved) {
    var p = ensureState(state);
    var o = p.options;

    if (!saved || typeof saved !== "object") {
      return;
    }

    var so = saved.options || {};
    var num = function (v, fallback, min, max) {
      v = Number(v);
      return isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
    };

    if (so.anode === "Cu" || so.anode === "Mo") {
      o.anode = so.anode;
    }

    if (typeof so.kaMode === "string") {
      o.kaMode = so.kaMode;
    }

    o.tthMin = num(so.tthMin, o.tthMin, 0.5, 169);
    o.tthMax = num(so.tthMax, o.tthMax, 1, 170);
    o.fwhm = num(so.fwhm, o.fwhm, 0.001, 10);
    o.eta = num(so.eta, o.eta, 0, 1);
    o.threshold = num(so.threshold, o.threshold, 0, 100);

    if (typeof so.dispersion === "boolean") {
      o.dispersion = so.dispersion;
    }

    if (typeof so.showTicks === "boolean") {
      o.showTicks = so.showTicks;
    }

    var v = saved.view;

    p.pendingView = Array.isArray(v) && v.length === 2 && isFinite(v[0]) && isFinite(v[1]) && v[1] > v[0]
      ? [Number(v[0]), Number(v[1])]
      : null;
    p.view = null;
  }

  CIFLord.PowderUI = {
    init: init,
    render: update,
    exportProject: exportProject,
    importProject: importProject,
    exportSvgText: exportSvgText,
    hklText: hklText,
    hklPlain: hklPlain
  };
})();
