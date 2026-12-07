(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Powder-pattern simulation from the CIF structure model.

    For every reflection up to the chosen 2theta limit:
      F(h) = sum_j occ_j (f0_j(s) + f'_j + i f''_j) T_j(h) exp(2 pi i h.r_j)
    over all atoms of the unit cell (independent atoms expanded with the
    CIF symmetry operations, duplicates on special positions removed).
    T_j is the Debye-Waller factor (anisotropic where an aniso row exists,
    otherwise isotropic from U_iso / B_iso).

    Friedel mates h and -h are treated together. With anomalous dispersion
    |F(h)|^2 and |F(-h)|^2 differ; a powder pattern sees their mean, which
    is |F1|^2 + |F2|^2 with F1 = sum w (f0+f') e^(i phi), F2 = sum w f'' e^(i phi).

    Reflections with the same d-spacing and the same intensity are merged;
    their count is the multiplicity, so no Laue group is needed and
    systematic absences come out automatically (F = 0).

    Intensity of a line:  I = m |F|^2 LP(theta),
    LP = (1 + cos^2 2theta) / (sin^2 theta cos theta)  (unpolarised beam,
    no monochromator correction, as in Mercury).
  */

  var RADIATION = {
    Cu: {
      label: "Cu Kα",
      ka1: 1.540598,
      ka2: 1.544426,
      kaWeighted: 1.54184,
      defaultRange: [3, 60]
    },
    Mo: {
      label: "Mo Kα",
      ka1: 0.709317,
      ka2: 0.713607,
      kaWeighted: 0.71073,
      defaultRange: [2, 35]
    }
  };

  var KA2_RATIO = 0.5;

  var DEFAULT_U = 0.05;

  var TWO_PI = 2 * Math.PI;

  /*
    Emission lines for a radiation and Kalpha mode:
      "ka1"  - Kalpha1 only (instrument with primary monochromator)
      "ka12" - Kalpha1 + Kalpha2 doublet, intensity ratio 2:1
      "ka"   - weighted Kalpha as a single line (as in Mercury)
  */
  function emissionLines(anode, mode) {
    var r = RADIATION[anode] || RADIATION.Cu;

    if (mode === "ka1") {
      return [{ name: "Kα1", lambda: r.ka1, weight: 1 }];
    }

    if (mode === "ka12") {
      return [
        { name: "Kα1", lambda: r.ka1, weight: 1 },
        { name: "Kα2", lambda: r.ka2, weight: KA2_RATIO }
      ];
    }

    return [{ name: "Kα", lambda: r.kaWeighted, weight: 1 }];
  }

  /* ---------- small helpers ---------- */

  function cleanValue(value) {
    value = String(value === undefined || value === null ? "" : value).trim();

    if (
      value.length > 1 &&
      (value.charAt(0) === "'" || value.charAt(0) === "\"") &&
      value.charAt(value.length - 1) === value.charAt(0)
    ) {
      value = value.slice(1, -1);
    }

    if (value === "?" || value === ".") {
      return "";
    }

    return value;
  }

  // "0.1234(5)" -> 0.1234 ; "" -> NaN
  function num(value) {
    value = cleanValue(value);

    if (!value) {
      return NaN;
    }

    return parseFloat(value.replace(/\([^)]*\)\s*$/, ""));
  }

  function findLoop(parsed, header) {
    var loops = (parsed && parsed.loops) || [];

    for (var i = 0; i < loops.length; i++) {
      if (loops[i].headers.indexOf(header) !== -1) {
        return loops[i];
      }
    }

    return null;
  }

  function getter(loop) {
    return function (row, names) {
      for (var i = 0; i < names.length; i++) {
        var idx = loop.headers.indexOf(names[i]);

        if (idx !== -1) {
          return row[idx];
        }
      }

      return "";
    };
  }

  /* ---------- cell metric ---------- */

  function reciprocalMetric(cell) {
    var d2r = Math.PI / 180;
    var a = cell.a, b = cell.b, c = cell.c;
    var ca = Math.cos(cell.alpha * d2r);
    var cb = Math.cos(cell.beta * d2r);
    var cg = Math.cos(cell.gamma * d2r);

    var G = [
      [a * a, a * b * cg, a * c * cb],
      [a * b * cg, b * b, b * c * ca],
      [a * c * cb, b * c * ca, c * c]
    ];

    var det =
      G[0][0] * (G[1][1] * G[2][2] - G[1][2] * G[2][1]) -
      G[0][1] * (G[1][0] * G[2][2] - G[1][2] * G[2][0]) +
      G[0][2] * (G[1][0] * G[2][1] - G[1][1] * G[2][0]);

    if (!(det > 0)) {
      return null;
    }

    var inv = [
      [
        (G[1][1] * G[2][2] - G[1][2] * G[2][1]) / det,
        (G[0][2] * G[2][1] - G[0][1] * G[2][2]) / det,
        (G[0][1] * G[1][2] - G[0][2] * G[1][1]) / det
      ],
      [
        (G[1][2] * G[2][0] - G[1][0] * G[2][2]) / det,
        (G[0][0] * G[2][2] - G[0][2] * G[2][0]) / det,
        (G[0][2] * G[1][0] - G[0][0] * G[1][2]) / det
      ],
      [
        (G[1][0] * G[2][1] - G[1][1] * G[2][0]) / det,
        (G[0][1] * G[2][0] - G[0][0] * G[2][1]) / det,
        (G[0][0] * G[1][1] - G[0][1] * G[1][0]) / det
      ]
    ];

    return {
      Gstar: inv,
      volume: Math.sqrt(det),
      astar: [Math.sqrt(inv[0][0]), Math.sqrt(inv[1][1]), Math.sqrt(inv[2][2])]
    };
  }

  /* ---------- symmetry operations ---------- */

  function parseFractionTerm(term) {
    if (term.indexOf("/") !== -1) {
      var p = term.split("/");
      var den = parseFloat(p[1]);

      return den ? parseFloat(p[0]) / den : NaN;
    }

    return parseFloat(term);
  }

  // "-x+y+1/2" -> { r: [-1, 1, 0], t: 0.5 }
  function parseComponent(text) {
    var s = String(text || "").replace(/\s+/g, "").toLowerCase();
    var out = { r: [0, 0, 0], t: 0 };

    if (!s) {
      return null;
    }

    var terms = s.replace(/-/g, "+-").split("+");

    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];

      if (!term) {
        continue;
      }

      var sign = 1;

      if (term.charAt(0) === "-") {
        sign = -1;
        term = term.slice(1);
      }

      var m = term.match(/^([0-9.\/]*)\*?([xyz])$/);

      if (m) {
        var coef = m[1] ? parseFractionTerm(m[1]) : 1;
        var axis = "xyz".indexOf(m[2]);

        if (!isFinite(coef)) {
          return null;
        }

        out.r[axis] += sign * coef;
        continue;
      }

      var value = parseFractionTerm(term);

      if (!isFinite(value)) {
        return null;
      }

      out.t += sign * value;
    }

    return out;
  }

  function parseSymop(text) {
    var parts = cleanValue(text).split(",");

    if (parts.length !== 3) {
      return null;
    }

    var rows = [];

    for (var i = 0; i < 3; i++) {
      var comp = parseComponent(parts[i]);

      if (!comp) {
        return null;
      }

      rows.push(comp);
    }

    return {
      R: [rows[0].r, rows[1].r, rows[2].r],
      t: [rows[0].t, rows[1].t, rows[2].t]
    };
  }

  /* ---------- structure model ---------- */

  function anisoBeta(row, get, astar) {
    var k = 2 * Math.PI * Math.PI;
    var names = ["11", "22", "33", "12", "13", "23"];
    var u = names.map(function (n) {
      return num(get(row, ["_atom_site_aniso_U_" + n]));
    });
    var scale = k;

    if (!u.every(isFinite)) {
      u = names.map(function (n) {
        return num(get(row, ["_atom_site_aniso_B_" + n]));
      });
      scale = 0.25;
    }

    if (!u.every(isFinite)) {
      return null;
    }

    var A = astar;

    // beta_ij = 2 pi^2 a*_i a*_j U_ij   (or 1/4 a*_i a*_j B_ij)
    return [
      [scale * A[0] * A[0] * u[0], scale * A[0] * A[1] * u[3], scale * A[0] * A[2] * u[4]],
      [scale * A[0] * A[1] * u[3], scale * A[1] * A[1] * u[1], scale * A[1] * A[2] * u[5]],
      [scale * A[0] * A[2] * u[4], scale * A[1] * A[2] * u[5], scale * A[2] * A[2] * u[2]]
    ];
  }

  function wrap01(v) {
    v = v - Math.floor(v);

    return v >= 1 - 1e-9 ? 0 : v;
  }

  /*
    Builds the unit-cell model from the parsed CIF block.
    Returns { atoms: [{label, element, occ, uiso, beta, sites: [{r, R}]}],
              warnings, cellAtomCount, metric }.
  */
  function buildModel(parsed, cell, symmetryOps) {
    var warnings = [];
    var SD = CIFLord.ScatteringData;

    if (!cell || !(cell.a > 0) || !(cell.b > 0) || !(cell.c > 0)) {
      return { error: "No valid unit cell in this CIF." };
    }

    var metric = reciprocalMetric(cell);

    if (!metric) {
      return { error: "The unit cell parameters do not give a valid metric." };
    }

    var siteLoop = findLoop(parsed, "_atom_site_label");

    if (!siteLoop) {
      return { error: "No _atom_site loop in this CIF." };
    }

    var ops = [];
    var badOps = 0;

    (symmetryOps || []).forEach(function (op) {
      var parsedOp = parseSymop(op.operation);

      if (parsedOp) {
        ops.push(parsedOp);
      } else {
        badOps++;
      }
    });

    if (badOps) {
      warnings.push(badOps + " symmetry operation(s) could not be read and were skipped.");
    }

    if (!ops.length) {
      ops.push({ R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] });
      warnings.push("No symmetry operations in the CIF: only the listed atoms are used (P1).");
    }

    var anisoByLabel = {};
    var anisoLoop = findLoop(parsed, "_atom_site_aniso_label");

    if (anisoLoop) {
      var getA = getter(anisoLoop);

      anisoLoop.rows.forEach(function (row) {
        var label = cleanValue(getA(row, ["_atom_site_aniso_label"]));
        var beta = anisoBeta(row, getA, metric.astar);

        if (label && beta) {
          anisoByLabel[label] = beta;
        }
      });
    }

    var get = getter(siteLoop);
    var atoms = [];
    var unknown = {};
    var missingU = [];
    var cellAtomCount = 0;

    siteLoop.rows.forEach(function (row) {
      var label = cleanValue(get(row, ["_atom_site_label"]));
      var calcFlag = cleanValue(get(row, ["_atom_site_calc_flag"])).toLowerCase();

      if (calcFlag === "dum") {
        return;
      }

      var typeSymbol = cleanValue(get(row, ["_atom_site_type_symbol"])) || label;
      var element = SD.normalizeElement(typeSymbol);

      if (!SD.hasElement(element)) {
        unknown[typeSymbol] = true;
        return;
      }

      var x = num(get(row, ["_atom_site_fract_x"]));
      var y = num(get(row, ["_atom_site_fract_y"]));
      var z = num(get(row, ["_atom_site_fract_z"]));

      if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
        return;
      }

      var occ = num(get(row, ["_atom_site_occupancy"]));

      if (!isFinite(occ)) {
        occ = 1;
      }

      var uiso = num(get(row, ["_atom_site_U_iso_or_equiv"]));

      if (!isFinite(uiso)) {
        var biso = num(get(row, ["_atom_site_B_iso_or_equiv"]));

        uiso = isFinite(biso) ? biso / (8 * Math.PI * Math.PI) : NaN;
      }

      var beta = anisoByLabel[label] || null;

      if (!beta && !isFinite(uiso)) {
        uiso = DEFAULT_U;
        missingU.push(label);
      }

      // Expand with the symmetry operations, dropping duplicates
      // (atoms on special positions).
      var sites = [];

      ops.forEach(function (op) {
        var p = [
          wrap01(op.R[0][0] * x + op.R[0][1] * y + op.R[0][2] * z + op.t[0]),
          wrap01(op.R[1][0] * x + op.R[1][1] * y + op.R[1][2] * z + op.t[1]),
          wrap01(op.R[2][0] * x + op.R[2][1] * y + op.R[2][2] * z + op.t[2])
        ];

        var duplicate = sites.some(function (s) {
          for (var i = 0; i < 3; i++) {
            var d = s.r[i] - p[i];

            if (Math.abs(d - Math.round(d)) > 1e-3) {
              return false;
            }
          }

          return true;
        });

        if (!duplicate) {
          sites.push({ r: p, R: op.R });
        }
      });

      cellAtomCount += sites.length * occ;

      atoms.push({
        label: label,
        element: element,
        occ: occ,
        uiso: beta ? null : uiso,
        beta: beta,
        sites: sites
      });
    });

    var unknownList = Object.keys(unknown);

    if (unknownList.length) {
      warnings.push(
        "No scattering factors for: " + unknownList.join(", ") + " (skipped)."
      );
    }

    if (missingU.length) {
      warnings.push(
        "No displacement parameter for " + missingU.join(", ") +
        "; U = " + DEFAULT_U + " Å² assumed."
      );
    }

    if (!atoms.length) {
      return { error: "No usable atoms in this CIF." };
    }

    return {
      atoms: atoms,
      metric: metric,
      cellAtomCount: cellAtomCount,
      opCount: ops.length,
      warnings: warnings
    };
  }

  /* ---------- anomalous dispersion ---------- */

  /*
    f' and f'' per element. The CIF _atom_type loop is used when its
    wavelength matches the chosen radiation within 1 %; otherwise f'' comes
    from the ITC table and f' = 0.
  */
  function dispersionFor(parsed, elements, anode, enabled) {
    var result = { fp: {}, fpp: {}, source: "" };

    elements.forEach(function (el) {
      result.fp[el] = 0;
      result.fpp[el] = 0;
    });

    if (!enabled) {
      result.source = "Anomalous dispersion switched off (f′ = f″ = 0).";
      return result;
    }

    var target = RADIATION[anode].kaWeighted;
    var cifLambda = num(parsed.items && parsed.items._diffrn_radiation_wavelength);

    if (!isFinite(cifLambda)) {
      var wlLoop = findLoop(parsed, "_diffrn_radiation_wavelength");

      if (wlLoop && wlLoop.rows.length) {
        cifLambda = num(getter(wlLoop)(wlLoop.rows[0], ["_diffrn_radiation_wavelength"]));
      }
    }

    var typeLoop = findLoop(parsed, "_atom_type_scat_dispersion_real");
    var fromCif = {};

    if (
      typeLoop &&
      isFinite(cifLambda) &&
      Math.abs(cifLambda - target) / target < 0.01
    ) {
      var get = getter(typeLoop);

      typeLoop.rows.forEach(function (row) {
        var el = CIFLord.ScatteringData.normalizeElement(get(row, ["_atom_type_symbol"]));
        var fp = num(get(row, ["_atom_type_scat_dispersion_real"]));
        var fpp = num(get(row, ["_atom_type_scat_dispersion_imag"]));

        if (el && isFinite(fp) && isFinite(fpp)) {
          fromCif[el] = { fp: fp, fpp: fpp };
        }
      });
    }

    var cifEls = [];
    var tableEls = [];

    elements.forEach(function (el) {
      if (fromCif[el]) {
        result.fp[el] = fromCif[el].fp;
        result.fpp[el] = fromCif[el].fpp;
        cifEls.push(el);
      } else {
        result.fpp[el] = CIFLord.ScatteringData.fppTable(el, anode);
        tableEls.push(el);
      }
    });

    var parts = [];

    if (cifEls.length) {
      parts.push("f′, f″ from the CIF (λ = " + cifLambda + " Å) for " + cifEls.join(", "));
    }

    if (tableEls.length) {
      parts.push(
        "f″ from International Tables Vol. C, Table 4.2.6.8, with f′ = 0 for " +
        tableEls.join(", ") +
        (isFinite(cifLambda) && !cifEls.length
          ? " (CIF wavelength " + cifLambda + " Å does not match " + RADIATION[anode].label + ")"
          : "")
      );
    }

    result.source = parts.join("; ") + ".";

    return result;
  }

  /* ---------- structure factors ---------- */

  /*
    Computes the Friedel-averaged |F|^2 for all reflections with
    d* <= dstarMax, merged into powder lines.
    Returns { lines: [{ dstar, d, mult, f2, hkl, hklList }], reflectionCount }.
  */
  function computeReflections(model, dispersion, dstarMax) {
    var G = model.metric.Gstar;
    var SD = CIFLord.ScatteringData;

    // |h| <= d*max * a  (real-space cell lengths from the reciprocal metric)
    var V = model.metric.volume;
    var lengths = realLengthsFromGstar(G);
    var hmax = Math.ceil(dstarMax * lengths[0]);
    var kmax = Math.ceil(dstarMax * lengths[1]);
    var lmax = Math.ceil(dstarMax * lengths[2]);
    var dstar2Max = dstarMax * dstarMax * (1 + 1e-12);

    var elements = [];

    model.atoms.forEach(function (atom) {
      if (elements.indexOf(atom.element) === -1) {
        elements.push(atom.element);
      }
    });

    var refl = [];

    for (var h = 0; h <= hmax; h++) {
      for (var k = (h === 0 ? 0 : -kmax); k <= kmax; k++) {
        for (var l = (h === 0 && k === 0 ? 1 : -lmax); l <= lmax; l++) {
          var dstar2 =
            G[0][0] * h * h + G[1][1] * k * k + G[2][2] * l * l +
            2 * (G[0][1] * h * k + G[0][2] * h * l + G[1][2] * k * l);

          if (dstar2 > dstar2Max) {
            continue;
          }

          refl.push([h, k, l, dstar2]);
        }
      }
    }

    var out = [];

    for (var n = 0; n < refl.length; n++) {
      var hh = refl[n][0];
      var kk = refl[n][1];
      var ll = refl[n][2];
      var d2 = refl[n][3];
      var s = Math.sqrt(d2) / 2;
      var s2 = s * s;

      var f1 = {};
      var f2 = {};

      for (var e = 0; e < elements.length; e++) {
        var el = elements[e];

        f1[el] = SD.f0(el, s) + dispersion.fp[el];
        f2[el] = dispersion.fpp[el];
      }

      var A1 = 0, B1 = 0, A2 = 0, B2 = 0;

      for (var a = 0; a < model.atoms.length; a++) {
        var atom = model.atoms[a];
        var fa = f1[atom.element];
        var fb = f2[atom.element];
        var isoT = atom.beta ? 0 : Math.exp(-8 * Math.PI * Math.PI * atom.uiso * s2);

        for (var j = 0; j < atom.sites.length; j++) {
          var site = atom.sites[j];
          var r = site.r;
          var phi = TWO_PI * (hh * r[0] + kk * r[1] + ll * r[2]);
          var T;

          if (atom.beta) {
            // h' = R^T h
            var R = site.R;
            var hp = hh * R[0][0] + kk * R[1][0] + ll * R[2][0];
            var kp = hh * R[0][1] + kk * R[1][1] + ll * R[2][1];
            var lp = hh * R[0][2] + kk * R[1][2] + ll * R[2][2];
            var B = atom.beta;

            T = Math.exp(-(
              B[0][0] * hp * hp + B[1][1] * kp * kp + B[2][2] * lp * lp +
              2 * (B[0][1] * hp * kp + B[0][2] * hp * lp + B[1][2] * kp * lp)
            ));
          } else {
            T = isoT;
          }

          var w = atom.occ * T;
          var c = Math.cos(phi) * w;
          var sn = Math.sin(phi) * w;

          A1 += fa * c;
          B1 += fa * sn;
          A2 += fb * c;
          B2 += fb * sn;
        }
      }

      out.push({
        h: hh,
        k: kk,
        l: ll,
        dstar2: d2,
        f2: A1 * A1 + B1 * B1 + A2 * A2 + B2 * B2
      });
    }

    return {
      lines: mergeLines(out),
      reflectionCount: out.length * 2,
      volume: V
    };
  }

  function realLengthsFromGstar(Gstar) {
    // Real metric is the inverse of the reciprocal metric.
    var g = Gstar;
    var det =
      g[0][0] * (g[1][1] * g[2][2] - g[1][2] * g[2][1]) -
      g[0][1] * (g[1][0] * g[2][2] - g[1][2] * g[2][0]) +
      g[0][2] * (g[1][0] * g[2][1] - g[1][1] * g[2][0]);

    return [
      Math.sqrt((g[1][1] * g[2][2] - g[1][2] * g[2][1]) / det),
      Math.sqrt((g[0][0] * g[2][2] - g[0][2] * g[2][0]) / det),
      Math.sqrt((g[0][0] * g[1][1] - g[0][1] * g[1][0]) / det)
    ];
  }

  // Preferred representative of {h, -h}: most non-negative indices first.
  function hklScore(h, k, l) {
    var nonNeg = (h >= 0 ? 1 : 0) + (k >= 0 ? 1 : 0) + (l >= 0 ? 1 : 0);

    return nonNeg * 1e9 + h * 1e6 + k * 1e3 + l;
  }

  function mergeLines(refl) {
    if (!refl.length) {
      return [];
    }

    var maxF2 = 0;

    refl.forEach(function (r) {
      if (r.f2 > maxF2) {
        maxF2 = r.f2;
      }
    });

    // Drop systematic absences (F = 0 up to rounding).
    var present = refl.filter(function (r) {
      return r.f2 > maxF2 * 1e-9;
    });

    present.sort(function (a, b) {
      return a.dstar2 - b.dstar2 || a.f2 - b.f2;
    });

    var lines = [];
    var i = 0;

    while (i < present.length) {
      // Same d-spacing ...
      var j = i + 1;

      while (
        j < present.length &&
        Math.abs(present[j].dstar2 - present[i].dstar2) <= present[i].dstar2 * 1e-7
      ) {
        j++;
      }

      var bucket = present.slice(i, j).sort(function (a, b) {
        return a.f2 - b.f2;
      });

      // ... and same intensity: symmetry-equivalent reflections.
      var g = 0;

      while (g < bucket.length) {
        var gEnd = g + 1;

        while (
          gEnd < bucket.length &&
          Math.abs(bucket[gEnd].f2 - bucket[g].f2) <= Math.max(bucket[g].f2 * 1e-5, maxF2 * 1e-9)
        ) {
          gEnd++;
        }

        var members = bucket.slice(g, gEnd);
        var best = null;
        var bestScore = -Infinity;
        var f2Sum = 0;
        var d2Sum = 0;

        members.forEach(function (m) {
          f2Sum += m.f2;
          d2Sum += m.dstar2;

          [[m.h, m.k, m.l], [-m.h, -m.k, -m.l]].forEach(function (c) {
            var score = hklScore(c[0], c[1], c[2]);

            if (score > bestScore) {
              bestScore = score;
              best = c;
            }
          });
        });

        var dstar = Math.sqrt(d2Sum / members.length);

        lines.push({
          dstar: dstar,
          d: 1 / dstar,
          mult: members.length * 2,
          f2: f2Sum / members.length,
          hkl: best
        });

        g = gEnd;
      }

      i = j;
    }

    return lines;
  }

  /* ---------- pattern ---------- */

  function lpFactor(theta) {
    var c2 = Math.cos(2 * theta);
    var s = Math.sin(theta);

    return (1 + c2 * c2) / (s * s * Math.cos(theta));
  }

  /*
    options: { anode, kaMode, tthMin, tthMax, step, fwhm, eta }
    Returns { x, y, peaks, lines } with y scaled to a maximum of 100.
  */
  function buildPattern(reflections, options) {
    var emis = emissionLines(options.anode, options.kaMode);
    var tthMin = options.tthMin;
    var tthMax = options.tthMax;
    var step = options.step;
    var fwhm = options.fwhm;
    var eta = Math.min(1, Math.max(0, options.eta));
    var d2r = Math.PI / 180;

    var peaks = [];

    reflections.lines.forEach(function (line, index) {
      emis.forEach(function (em, emIndex) {
        var sinT = em.lambda * line.dstar / 2;

        if (sinT >= 1) {
          return;
        }

        var theta = Math.asin(sinT);
        var tth = 2 * theta / d2r;

        if (tth < tthMin - 10 * fwhm || tth > tthMax + 10 * fwhm) {
          return;
        }

        peaks.push({
          lineIndex: index,
          emission: em.name,
          primary: emIndex === 0,
          tth: tth,
          intensity: em.weight * line.mult * line.f2 * lpFactor(theta)
        });
      });
    });

    var n = Math.max(2, Math.floor((tthMax - tthMin) / step + 1e-9) + 1);
    var x = new Float64Array(n);
    var y = new Float64Array(n);

    for (var i = 0; i < n; i++) {
      x[i] = tthMin + i * step;
    }

    var gNorm = (2 / fwhm) * Math.sqrt(Math.LN2 / Math.PI);
    var lNorm = 2 / (Math.PI * fwhm);
    var gK = 4 * Math.LN2 / (fwhm * fwhm);
    var lK = 4 / (fwhm * fwhm);
    var reach = (eta > 0 ? 25 : 4) * fwhm;

    peaks.forEach(function (p) {
      var i0 = Math.max(0, Math.ceil((p.tth - reach - tthMin) / step));
      var i1 = Math.min(n - 1, Math.floor((p.tth + reach - tthMin) / step));

      for (var i = i0; i <= i1; i++) {
        var dx = x[i] - p.tth;
        var dx2 = dx * dx;
        var prof =
          (1 - eta) * gNorm * Math.exp(-gK * dx2) +
          eta * lNorm / (1 + lK * dx2);

        y[i] += p.intensity * prof;
      }
    });

    var yMax = 0;

    for (var k = 0; k < n; k++) {
      if (y[k] > yMax) {
        yMax = y[k];
      }
    }

    var yScale = yMax > 0 ? 100 / yMax : 1;

    for (var m = 0; m < n; m++) {
      y[m] *= yScale;
    }

    // Reflection list for the primary emission line, relative intensities
    // (integrated, m |F|^2 LP) scaled to 100 for the strongest line in range.
    var listed = peaks.filter(function (p) {
      return p.primary && p.tth >= tthMin && p.tth <= tthMax;
    });

    var iMax = 0;

    listed.forEach(function (p) {
      if (p.intensity > iMax) {
        iMax = p.intensity;
      }
    });

    var table = listed.map(function (p) {
      var line = reflections.lines[p.lineIndex];

      return {
        tth: p.tth,
        d: line.d,
        hkl: line.hkl,
        mult: line.mult,
        F: Math.sqrt(line.f2),
        iRel: iMax > 0 ? 100 * p.intensity / iMax : 0
      };
    });

    return {
      x: x,
      y: y,
      peaks: peaks,
      table: table,
      emission: emis
    };
  }

  function dstarLimit(anode, kaMode, tthMax) {
    var emis = emissionLines(anode, kaMode);
    var lambdaMin = Math.min.apply(null, emis.map(function (e) {
      return e.lambda;
    }));
    var theta = Math.min(89.9, (tthMax + 1) / 2) * Math.PI / 180;

    return 2 * Math.sin(theta) / lambdaMin;
  }

  CIFLord.PowderPattern = {
    RADIATION: RADIATION,
    KA2_RATIO: KA2_RATIO,
    emissionLines: emissionLines,
    parseSymop: parseSymop,
    buildModel: buildModel,
    dispersionFor: dispersionFor,
    computeReflections: computeReflections,
    buildPattern: buildPattern,
    dstarLimit: dstarLimit,
    lpFactor: lpFactor
  };
})();
