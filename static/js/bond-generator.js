(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Bond and angle generation for CIFs without a _geom_bond loop.

    Database exports (e.g. CSD ConQuest "CSD_CIF_..." files) contain only
    cell, symmetry and atom coordinates. The rest of the app takes its
    connectivity from _geom_bond / _geom_angle, so for such files the two
    loops are calculated here and appended to the parsed data, exactly as
    if the CIF had contained them:

    - bonded when d <= r_cov(A) + r_cov(B) + TOLERANCE (Cordero radii, the
      same criterion as Mercury's default), and d >= MIN_DISTANCE;
    - no H-H bonds and no bonds between two atoms of the same halogen
      (avoids "bonds" between disordered positions of e.g. PF6 fluorines);
    - all symmetry operations and neighboring cells are searched, so bonds
      to symmetry-generated atoms get proper codes (n_klm);
    - every bond is listed once, from the atom that comes first in the atom
      list; angles are listed for every atom with two or more neighbors.

    Values have no standard uncertainties (there are none in the input).
  */

  var TOLERANCE = 0.4;
  var MIN_DISTANCE = 0.5;
  var NO_SELF_BONDS = { H: true, D: true, F: true, Cl: true, Br: true, I: true };

  function unquote(value) {
    value = String(value === undefined || value === null ? "" : value).trim();

    if (
      value.length > 1 &&
      ((value.charAt(0) === "'" && value.charAt(value.length - 1) === "'") ||
        (value.charAt(0) === "\"" && value.charAt(value.length - 1) === "\""))
    ) {
      value = value.slice(1, -1).trim();
    }

    return value;
  }

  function num(value) {
    var m = String(value || "").match(/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  function findLoop(parsed, header) {
    return CIFLord.Parser.findLoopContaining(parsed, header);
  }

  function column(loop, names) {
    for (var i = 0; i < names.length; i++) {
      var idx = loop.headers.indexOf(names[i]);

      if (idx !== -1) {
        return idx;
      }
    }

    return -1;
  }

  function normalizeElement(symbol) {
    if (CIFLord.Elements && CIFLord.Elements.normalizeElement) {
      return CIFLord.Elements.normalizeElement(symbol);
    }

    var m = String(symbol || "").match(/^[A-Za-z]{1,2}/);
    return m ? m[0].charAt(0).toUpperCase() + m[0].slice(1).toLowerCase() : "";
  }

  function elementOf(type, label) {
    var source = unquote(type) || unquote(label);
    var m = source.match(/^([A-Z][a-z]?)/) || source.match(/^([a-zA-Z]{1,2})/);
    var el = m ? normalizeElement(m[1]) : "";

    if (el && CIFLord.Elements && CIFLord.Elements.covalentRadius &&
        !CIFLord.Elements.covalentRadius(el) && el.length === 2) {
      el = normalizeElement(el.charAt(0));
    }

    return el === "D" ? "H" : el;
  }

  function radius(el) {
    var r = CIFLord.Elements && CIFLord.Elements.covalentRadius
      ? CIFLord.Elements.covalentRadius(el)
      : 0;

    return r > 0 ? r : 1.5;
  }

  function parseOpComponent(text) {
    var comp = { x: 0, y: 0, z: 0, c: 0 };
    var s = String(text || "").replace(/\s+/g, "").toLowerCase();
    var terms = s.match(/[+-]?[^+-]+/g) || [];

    terms.forEach(function (term) {
      var sign = 1;

      if (term.charAt(0) === "-") {
        sign = -1;
        term = term.slice(1);
      } else if (term.charAt(0) === "+") {
        term = term.slice(1);
      }

      var v = term.match(/^([\d.\/]*)\*?([xyz])$/) || term.match(/^([xyz])\*?([\d.\/]*)$/);

      if (v) {
        var axis = /[xyz]/.test(v[1]) ? v[1] : v[2];
        var factorText = /[xyz]/.test(v[1]) ? v[2] : v[1];
        var factor = factorText ? fraction(factorText) : 1;
        comp[axis] += sign * (isFinite(factor) ? factor : 1);
      } else {
        comp.c += sign * fraction(term);
      }
    });

    return comp;
  }

  function fraction(text) {
    if (String(text).indexOf("/") !== -1) {
      var p = String(text).split("/");
      return parseFloat(p[0]) / parseFloat(p[1]);
    }

    return parseFloat(text);
  }

  function readSymmetry(parsed) {
    var loop =
      findLoop(parsed, "_space_group_symop_operation_xyz") ||
      findLoop(parsed, "_symmetry_equiv_pos_as_xyz");

    if (!loop) {
      return [{ id: "1", m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] }];
    }

    var opIdx = column(loop, ["_space_group_symop_operation_xyz", "_symmetry_equiv_pos_as_xyz"]);
    var idIdx = column(loop, ["_space_group_symop_id", "_symmetry_equiv_pos_site_id"]);
    var ops = [];

    loop.rows.forEach(function (row, i) {
      var parts = unquote(row[opIdx]).split(",");

      if (parts.length !== 3) {
        return;
      }

      var comps = parts.map(parseOpComponent);

      ops.push({
        id: idIdx !== -1 ? unquote(row[idIdx]) : String(i + 1),
        m: comps.map(function (c) { return [c.x, c.y, c.z]; }),
        t: comps.map(function (c) { return c.c; })
      });
    });

    return ops.length ? ops : [{ id: "1", m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] }];
  }

  function cellMatrix(parsed) {
    var a = num(parsed.items._cell_length_a);
    var b = num(parsed.items._cell_length_b);
    var c = num(parsed.items._cell_length_c);
    var al = num(parsed.items._cell_angle_alpha) * Math.PI / 180;
    var be = num(parsed.items._cell_angle_beta) * Math.PI / 180;
    var ga = num(parsed.items._cell_angle_gamma) * Math.PI / 180;

    if (![a, b, c, al, be, ga].every(isFinite)) {
      return null;
    }

    var v = Math.sqrt(
      1 - Math.cos(al) * Math.cos(al) - Math.cos(be) * Math.cos(be) - Math.cos(ga) * Math.cos(ga) +
      2 * Math.cos(al) * Math.cos(be) * Math.cos(ga)
    );

    return [
      [a, b * Math.cos(ga), c * Math.cos(be)],
      [0, b * Math.sin(ga), c * (Math.cos(al) - Math.cos(be) * Math.cos(ga)) / Math.sin(ga)],
      [0, 0, c * v / Math.sin(ga)]
    ];
  }

  function toCart(M, f) {
    return [
      M[0][0] * f[0] + M[0][1] * f[1] + M[0][2] * f[2],
      M[1][0] * f[0] + M[1][1] * f[1] + M[1][2] * f[2],
      M[2][0] * f[0] + M[2][1] * f[1] + M[2][2] * f[2]
    ];
  }

  function applyOp(op, f) {
    return [0, 1, 2].map(function (i) {
      return op.m[i][0] * f[0] + op.m[i][1] * f[1] + op.m[i][2] * f[2] + op.t[i];
    });
  }

  function readAtoms(parsed) {
    var loop = findLoop(parsed, "_atom_site_label");

    if (!loop) {
      return [];
    }

    var li = column(loop, ["_atom_site_label"]);
    var ti = column(loop, ["_atom_site_type_symbol"]);
    var xi = column(loop, ["_atom_site_fract_x"]);
    var yi = column(loop, ["_atom_site_fract_y"]);
    var zi = column(loop, ["_atom_site_fract_z"]);
    var gi = column(loop, ["_atom_site_disorder_group"]);
    var atoms = [];

    if (li === -1 || xi === -1 || yi === -1 || zi === -1) {
      return atoms;
    }

    loop.rows.forEach(function (row) {
      var f = [num(row[xi]), num(row[yi]), num(row[zi])];

      if (!f.every(isFinite)) {
        return;
      }

      var label = unquote(row[li]);
      var el = elementOf(ti !== -1 ? row[ti] : "", label);

      var group = gi !== -1 ? unquote(row[gi]) : "";

      atoms.push({
        label: label,
        element: el,
        f: f,
        r: radius(el),
        part: /^[+-]?\d+$/.test(group) ? parseInt(group, 10) : 0
      });
    });

    return atoms;
  }

  function code(op, shift) {
    return op.id + "_" + (5 + shift[0]) + (5 + shift[1]) + (5 + shift[2]);
  }

  function isIdentity(op) {
    return op.m[0][0] === 1 && op.m[1][1] === 1 && op.m[2][2] === 1 &&
      op.m[0][1] === 0 && op.m[0][2] === 0 && op.m[1][0] === 0 &&
      op.m[1][2] === 0 && op.m[2][0] === 0 && op.m[2][1] === 0 &&
      Math.abs(op.t[0]) < 1e-6 && Math.abs(op.t[1]) < 1e-6 && Math.abs(op.t[2]) < 1e-6;
  }

  function bondable(a, b) {
    if (a.element === b.element && NO_SELF_BONDS[a.element]) {
      return false;
    }

    /* disorder (SHELX PART rules): no bonds between different parts */
    if (a.part && b.part && a.part !== b.part) {
      return false;
    }

    return true;
  }

  /* All neighbors of atom i (at 555), with their symmetry codes. */
  function neighborsOf(i, atoms, ops, M, noHydrogen) {
    var center = atoms[i];
    var cc = toCart(M, center.f);
    var list = [];
    var seen = {};

    atoms.forEach(function (other, j) {
      if (!bondable(center, other) || (noHydrogen && (center.element === "H" || other.element === "H"))) {
        return;
      }

      var maxD = center.r + other.r + TOLERANCE;

      ops.forEach(function (op) {
        var g = applyOp(op, other.f);
        var base = [
          Math.round(center.f[0] - g[0]),
          Math.round(center.f[1] - g[1]),
          Math.round(center.f[2] - g[2])
        ];

        for (var dx = -1; dx <= 1; dx++) {
          for (var dy = -1; dy <= 1; dy++) {
            for (var dz = -1; dz <= 1; dz++) {
              var shift = [base[0] + dx, base[1] + dy, base[2] + dz];

              if (Math.abs(shift[0]) > 4 || Math.abs(shift[1]) > 4 || Math.abs(shift[2]) > 4) {
                continue;
              }

              var p = toCart(M, [g[0] + shift[0], g[1] + shift[1], g[2] + shift[2]]);
              var d = Math.sqrt(
                (p[0] - cc[0]) * (p[0] - cc[0]) +
                (p[1] - cc[1]) * (p[1] - cc[1]) +
                (p[2] - cc[2]) * (p[2] - cc[2])
              );

              if (d < MIN_DISTANCE || d > maxD) {
                continue;
              }

              /* special positions: several operations give the same image */
              var key = j + "|" + p.map(function (v) { return v.toFixed(2); }).join(",");

              if (seen[key]) {
                continue;
              }

              seen[key] = true;

              var identity = isIdentity(op) && shift[0] === 0 && shift[1] === 0 && shift[2] === 0;

              /* negative part (disorder about a special position): no bonds to its own symmetry images */
              if (!identity && center.part < 0 && other.part === center.part) {
                continue;
              }

              list.push({
                index: j,
                sym: identity ? "." : code(op, shift),
                pos: p,
                distance: d
              });
            }
          }
        }
      });
    });

    return { center: cc, list: list };
  }

  function angleAt(c, p, q) {
    var u = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    var v = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
    var dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    var nu = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
    var nv = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);

    return Math.acos(Math.max(-1, Math.min(1, dot / (nu * nv)))) * 180 / Math.PI;
  }

  function addLoop(parsed, headers, rows) {
    var loop = { headers: headers, rows: rows };

    parsed.loops.push(loop);

    if (parsed.loopByHeader) {
      headers.forEach(function (h) {
        parsed.loopByHeader[h] = loop;
      });
    }

    return loop;
  }

  /*
    Adds calculated _geom_bond (and, if missing, _geom_angle) loops when the
    CIF has atoms but no _geom_bond loop. Returns true if bonds were added.
  */
  function ensureGeometry(parsed) {
    if (!parsed || !parsed.loops || findLoop(parsed, "_geom_bond_atom_site_label_1")) {
      return false;
    }

    var M = cellMatrix(parsed);
    var atoms = readAtoms(parsed);

    if (!M || atoms.length < 2) {
      return false;
    }

    var ops = readSymmetry(parsed);
    var bondRows = [];
    var angleRows = [];
    var selfBondSeen = {};
    var hasAngles = !!findLoop(parsed, "_geom_angle_atom_site_label_1");

    /*
      SHELX .res input: like a SHELXL CIF (ACTA without BOND $H), no bonds
      and angles to H atoms; the plot adds X-H bonds itself.
    */
    var fromShelx = parsed.items && String(parsed.items._ciflord_source_format || "").toLowerCase() === "shelx";

    atoms.forEach(function (atom, i) {
      var nb = neighborsOf(i, atoms, ops, M, fromShelx);

      nb.list.sort(function (a, b) {
        return a.index - b.index || a.distance - b.distance;
      });

      nb.list.forEach(function (n) {
        if (n.index < i) {
          return; /* listed from the other atom */
        }

        if (n.index === i) {
          /* bond to a symmetry image of itself: A-A' and A'-A are the same */
          var k = i + "|" + n.distance.toFixed(4);

          if (selfBondSeen[k]) {
            return;
          }

          selfBondSeen[k] = true;
        }

        bondRows.push([atom.label, atoms[n.index].label, n.distance.toFixed(3), ".", n.sym]);
      });

      if (hasAngles) {
        return;
      }

      for (var p = 0; p < nb.list.length; p++) {
        for (var q = p + 1; q < nb.list.length; q++) {
          var a = nb.list[p];
          var b = nb.list[q];

          angleRows.push([
            atoms[a.index].label,
            atom.label,
            atoms[b.index].label,
            angleAt(nb.center, a.pos, b.pos).toFixed(1),
            a.sym,
            ".",
            b.sym
          ]);
        }
      }
    });

    if (!bondRows.length) {
      return false;
    }

    addLoop(parsed, [
      "_geom_bond_atom_site_label_1",
      "_geom_bond_atom_site_label_2",
      "_geom_bond_distance",
      "_geom_bond_site_symmetry_1",
      "_geom_bond_site_symmetry_2"
    ], bondRows);

    if (angleRows.length) {
      addLoop(parsed, [
        "_geom_angle_atom_site_label_1",
        "_geom_angle_atom_site_label_2",
        "_geom_angle_atom_site_label_3",
        "_geom_angle",
        "_geom_angle_site_symmetry_1",
        "_geom_angle_site_symmetry_2",
        "_geom_angle_site_symmetry_3"
      ], angleRows);
    }

    parsed.generatedGeometry = true;
    parsed.warnings = parsed.warnings || [];
    parsed.warnings.push(
      (fromShelx ? "No bond list in a SHELX .res file: " : "No _geom_bond loop in this CIF (e.g. a database export): ") +
      bondRows.length + " bonds" +
      (angleRows.length ? " and " + angleRows.length + " angles" : "") +
      " were calculated from covalent radii (d \u2264 r1 + r2 + " + TOLERANCE.toFixed(1) +
      " \u00c5), without standard uncertainties."
    );

    return true;
  }

  CIFLord.BondGenerator = {
    ensureGeometry: ensureGeometry,
    TOLERANCE: TOLERANCE
  };
})();
