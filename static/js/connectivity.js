(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Connectivity completion from CIF data.

    Many CIFs list only the asymmetric-unit bonds in _geom_bond, while the
    coordination to symmetry-related atoms is found elsewhere:

    - in the _geom_angle loop: every angle A-B-C means that B is bonded to A
      and to C in the refinement program's connectivity table, with the
      symmetry codes of the angle (e.g. Cu on a special position bonded to
      four symmetry-equivalent N atoms);
    - in the _geom_contact loop: distances that the author did not list as
      bonds (e.g. K...C contacts of eta6-coordinated arenes).

    analyze(parsed) returns
      extraBonds        bonds to add for drawing/connectivity (angle-implied
                        bonds plus selected contacts), symmetry-unique and not
                        equivalent to a _geom_bond entry
      contactDistances  selected _geom_contact entries whose atom-label pair
                        does not occur in _geom_bond, for the distance tables

    A contact is selected when it is implied by an angle, or when it is not to
    hydrogen and is at most CONTACT_SLACK longer than the longest connectivity
    bond between the same atom and the same element (this completes hapto
    rings, e.g. the two C atoms of an eta6 arene that have no angle entry).
  */

  var CONTACT_SLACK = 0.25;
  var MAX_IMPLIED_DISTANCE = 4.5;

  function normalizeMissing(value) {
    value = String(value === undefined || value === null ? "" : value).trim();

    if (
      (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'") ||
      (value.charAt(0) === "\"" && value.charAt(value.length - 1) === "\"")
    ) {
      value = value.slice(1, -1).trim();
    }

    return value === "." || value === "?" ? "" : value;
  }

  function stripSymIdentity(sym) {
    sym = normalizeMissing(sym);
    return !sym || sym === "555" || sym === "1_555" || sym === "1" ? "" : sym;
  }

  function parseNumber(value) {
    var m = String(value || "").match(/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  function findLoop(parsed, header) {
    return CIFLord.Parser.findLoopContaining(parsed, header);
  }

  function rowValue(loop, row, candidates) {
    for (var i = 0; i < candidates.length; i++) {
      var idx = loop.headers.indexOf(candidates[i]);

      if (idx !== -1) {
        return normalizeMissing(row[idx]);
      }
    }

    return "";
  }

  function item(parsed, names) {
    for (var i = 0; i < names.length; i++) {
      var v = parsed.items[names[i]];

      if (v !== undefined && v !== null && v !== "") {
        return v;
      }
    }

    return "";
  }

  function elementOf(label, typeSymbol) {
    var src = typeSymbol || label;
    var m = String(src || "").match(/^([A-Za-z][a-z]?)/);

    if (!m) {
      return "";
    }

    return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  }

  /* ---------- cell metric ---------- */

  function metricTensor(parsed) {
    var a = parseNumber(item(parsed, ["_cell_length_a"]));
    var b = parseNumber(item(parsed, ["_cell_length_b"]));
    var c = parseNumber(item(parsed, ["_cell_length_c"]));
    var al = parseNumber(item(parsed, ["_cell_angle_alpha"])) * Math.PI / 180;
    var be = parseNumber(item(parsed, ["_cell_angle_beta"])) * Math.PI / 180;
    var ga = parseNumber(item(parsed, ["_cell_angle_gamma"])) * Math.PI / 180;

    if (![a, b, c, al, be, ga].every(isFinite)) {
      return null;
    }

    return [
      [a * a, a * b * Math.cos(ga), a * c * Math.cos(be)],
      [a * b * Math.cos(ga), b * b, b * c * Math.cos(al)],
      [a * c * Math.cos(be), b * c * Math.cos(al), c * c]
    ];
  }

  function fractDistance(G, p, q) {
    var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    var s = 0;

    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        s += d[i] * G[i][j] * d[j];
      }
    }

    return Math.sqrt(Math.max(0, s));
  }

  /* ---------- symmetry ---------- */

  function parseTermValue(token) {
    if (token.indexOf("/") !== -1) {
      var parts = token.split("/");
      return parseFloat(parts[0]) / parseFloat(parts[1]);
    }

    return parseFloat(token);
  }

  function parseOperation(text) {
    var comps = String(text || "x,y,z").toLowerCase().replace(/\s+/g, "").split(",");

    if (comps.length !== 3) {
      return null;
    }

    var R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var t = [0, 0, 0];

    for (var i = 0; i < 3; i++) {
      var re = /([+-]?)(\d*\.?\d+(?:\/\d*\.?\d+)?|[xyz])/g;
      var m;
      var consumed = 0;

      while ((m = re.exec(comps[i])) !== null) {
        if (m.index !== consumed) {
          return null;
        }

        consumed = re.lastIndex;

        var sign = m[1] === "-" ? -1 : 1;
        var tok = m[2];

        if (tok === "x" || tok === "y" || tok === "z") {
          R[i]["xyz".indexOf(tok)] += sign;
        } else {
          t[i] += sign * parseTermValue(tok);
        }
      }

      if (consumed !== comps[i].length) {
        return null;
      }
    }

    return { R: R, t: t };
  }

  function extractSymops(parsed) {
    var loop =
      findLoop(parsed, "_space_group_symop_operation_xyz") ||
      findLoop(parsed, "_symmetry_equiv_pos_as_xyz");
    var ops = {};

    if (!loop) {
      ops["1"] = parseOperation("x,y,z");
      return ops;
    }

    var idIdx = loop.headers.indexOf("_space_group_symop_id");

    if (idIdx === -1) {
      idIdx = loop.headers.indexOf("_symmetry_equiv_pos_site_id");
    }

    loop.rows.forEach(function (row, i) {
      var opText = rowValue(loop, row, [
        "_space_group_symop_operation_xyz",
        "_symmetry_equiv_pos_as_xyz"
      ]);
      var op = parseOperation(opText);
      var id = idIdx !== -1 ? normalizeMissing(row[idIdx]) : "";

      if (op) {
        ops[id || String(i + 1)] = op;
      }
    });

    if (!ops["1"]) {
      ops["1"] = parseOperation("x,y,z");
    }

    return ops;
  }

  function affineFromCode(symops, code) {
    code = stripSymIdentity(code);

    var opId = "1";
    var trans = "555";

    if (code) {
      var parts = code.split("_");

      if (parts.length === 2) {
        opId = parts[0];
        trans = parts[1];
      } else if (/^\d{3}$/.test(code)) {
        trans = code;
      } else {
        opId = parts[0];
      }
    }

    var op = symops[opId];

    if (!op || !/^\d{3}$/.test(trans)) {
      return null;
    }

    return {
      R: op.R,
      t: [
        op.t[0] + parseInt(trans.charAt(0), 10) - 5,
        op.t[1] + parseInt(trans.charAt(1), 10) - 5,
        op.t[2] + parseInt(trans.charAt(2), 10) - 5
      ]
    };
  }

  function applyAffine(A, p) {
    return [0, 1, 2].map(function (i) {
      return A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i];
    });
  }

  function invertAffine(A) {
    var m = A.R;
    var det =
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

    if (!det) {
      return null;
    }

    var inv = [
      [
        (m[1][1] * m[2][2] - m[1][2] * m[2][1]) / det,
        (m[0][2] * m[2][1] - m[0][1] * m[2][2]) / det,
        (m[0][1] * m[1][2] - m[0][2] * m[1][1]) / det
      ],
      [
        (m[1][2] * m[2][0] - m[1][0] * m[2][2]) / det,
        (m[0][0] * m[2][2] - m[0][2] * m[2][0]) / det,
        (m[0][2] * m[1][0] - m[0][0] * m[1][2]) / det
      ],
      [
        (m[1][0] * m[2][1] - m[1][1] * m[2][0]) / det,
        (m[0][1] * m[2][0] - m[0][0] * m[2][1]) / det,
        (m[0][0] * m[1][1] - m[0][1] * m[1][0]) / det
      ]
    ];

    var t = [0, 1, 2].map(function (i) {
      return -(inv[i][0] * A.t[0] + inv[i][1] * A.t[1] + inv[i][2] * A.t[2]);
    });

    return { R: inv, t: t };
  }

  /* ---------- main ---------- */

  function analyze(parsed) {
    var empty = { extraBonds: [], contactDistances: [] };

    if (!parsed || !CIFLord.Parser) {
      return empty;
    }

    var G = metricTensor(parsed);
    var atomLoop = findLoop(parsed, "_atom_site_label");

    if (!G || !atomLoop) {
      return empty;
    }

    var atoms = {};

    atomLoop.rows.forEach(function (row) {
      var label = rowValue(atomLoop, row, ["_atom_site_label"]);
      var f = [
        parseNumber(rowValue(atomLoop, row, ["_atom_site_fract_x"])),
        parseNumber(rowValue(atomLoop, row, ["_atom_site_fract_y"])),
        parseNumber(rowValue(atomLoop, row, ["_atom_site_fract_z"]))
      ];

      if (label && f.every(isFinite) && !atoms[label]) {
        atoms[label] = {
          f: f,
          element: elementOf(label, rowValue(atomLoop, row, ["_atom_site_type_symbol"]))
        };
      }
    });

    var symops = extractSymops(parsed);

    function position(label, code) {
      var atom = atoms[label];
      var A = affineFromCode(symops, code);
      return atom && A ? applyAffine(A, atom.f) : null;
    }

    function relativePosition(fromLabel, fromCode, toLabel, toCode) {
      var A = affineFromCode(symops, fromCode);
      var inv = A ? invertAffine(A) : null;
      var p = position(toLabel, toCode);
      return inv && p ? applyAffine(inv, p) : null;
    }

    /*
      Oriented key: partner position relative to the untransformed first
      atom. Two different partners of an atom on a special position can be
      related by the site symmetry, so only same-oriented keys are compared;
      a known bond is registered in both orientations (orientedKeys).
    */
    function orientedKey(l1, s1, l2, s2) {
      var q = relativePosition(l1, s1, l2, s2);

      if (!q) {
        return null;
      }

      return l1 + "|" + l2 + "|" + q.map(function (x) {
        var v = Math.round(x * 1000) / 1000;
        return (v === 0 ? 0 : v).toFixed(3);
      }).join(",");
    }

    function orientedKeys(l1, s1, l2, s2) {
      var k1 = orientedKey(l1, s1, l2, s2);
      var k2 = orientedKey(l2, s2, l1, s1);
      return k1 && k2 ? [k1, k2] : [];
    }

    function bondKey(l1, s1, l2, s2) {
      return orientedKey(l1, s1, l2, s2);
    }

    function isKnown(map, l1, s1, l2, s2) {
      var k = orientedKey(l1, s1, l2, s2);
      return !!(k && map[k]);
    }

    function register(map, l1, s1, l2, s2, value) {
      orientedKeys(l1, s1, l2, s2).forEach(function (k) {
        map[k] = value || true;
      });
    }

    function distanceOf(l1, s1, l2, s2) {
      var p = position(l1, s1);
      var q = position(l2, s2);
      return p && q ? fractDistance(G, p, q) : NaN;
    }

    function pairKey(l1, l2) {
      return [l1, l2].sort().join("|");
    }

    var bondKeys = {};
    var bondPairs = {};
    var connMax = {};

    function noteConnection(l1, l2, d) {
      if (!isFinite(d) || !atoms[l1] || !atoms[l2]) {
        return;
      }

      var k1 = l1 + "|" + atoms[l2].element;
      var k2 = l2 + "|" + atoms[l1].element;

      connMax[k1] = Math.max(connMax[k1] || 0, d);
      connMax[k2] = Math.max(connMax[k2] || 0, d);
    }

    var bondLoop = findLoop(parsed, "_geom_bond_atom_site_label_1");

    if (bondLoop) {
      bondLoop.rows.forEach(function (row) {
        var a1 = rowValue(bondLoop, row, ["_geom_bond_atom_site_label_1"]);
        var a2 = rowValue(bondLoop, row, ["_geom_bond_atom_site_label_2"]);
        var s1 = stripSymIdentity(rowValue(bondLoop, row, ["_geom_bond_site_symmetry_1", "_geom_bond_atom_site_symmetry_1"]));
        var s2 = stripSymIdentity(rowValue(bondLoop, row, ["_geom_bond_site_symmetry_2", "_geom_bond_atom_site_symmetry_2"]));

        if (!a1 || !a2) {
          return;
        }

        bondPairs[pairKey(a1, a2)] = true;

        register(bondKeys, a1, s1, a2, s2);

        noteConnection(a1, a2, distanceOf(a1, s1, a2, s2));
      });
    }

    /* contacts, indexed by symmetry-independent key */
    var contacts = [];
    var contactByKey = {};
    var contactLoop = findLoop(parsed, "_geom_contact_atom_site_label_1");

    if (contactLoop) {
      contactLoop.rows.forEach(function (row) {
        var a1 = rowValue(contactLoop, row, ["_geom_contact_atom_site_label_1"]);
        var a2 = rowValue(contactLoop, row, ["_geom_contact_atom_site_label_2"]);
        var s1 = stripSymIdentity(rowValue(contactLoop, row, ["_geom_contact_site_symmetry_1"]));
        var s2 = stripSymIdentity(rowValue(contactLoop, row, ["_geom_contact_site_symmetry_2"]));
        var value = rowValue(contactLoop, row, ["_geom_contact_distance"]);
        if (!a1 || !a2 || !atoms[a1] || !atoms[a2]) {
          return;
        }

        if (isKnown(bondKeys, a1, s1, a2, s2) || isKnown(contactByKey, a1, s1, a2, s2)) {
          return;
        }

        var c = {
          atom1Label: a1,
          atom2Label: a2,
          sym1Code: s1,
          sym2Code: s2,
          value: value,
          distance: parseNumber(value),
          origin: "contact"
        };

        contacts.push(c);
        register(contactByKey, a1, s1, a2, s2, c);
      });
    }

    /* angle-implied bonds */
    var implied = [];
    var impliedByKey = {};
    var angleLoop = findLoop(parsed, "_geom_angle_atom_site_label_1");

    function considerAngleArm(center, cs, other, os) {
      if (!center || !other || !atoms[center] || !atoms[other]) {
        return;
      }

      var key = bondKey(center, cs, other, os);

      if (!key || bondKeys[key] || impliedByKey[key]) {
        return;
      }

      var d = distanceOf(center, cs, other, os);

      if (!isFinite(d) || d < 0.1 || d > MAX_IMPLIED_DISTANCE) {
        return;
      }

      var contact = contactByKey[key];
      var b = {
        atom1Label: center,
        atom2Label: other,
        sym1Code: cs,
        sym2Code: os,
        value: contact ? contact.value : "",
        distance: contact && isFinite(contact.distance) ? contact.distance : d,
        origin: "angle"
      };

      implied.push(b);
      register(impliedByKey, center, cs, other, os, b);
      noteConnection(center, other, d);
    }

    if (angleLoop) {
      angleLoop.rows.forEach(function (row) {
        var a1 = rowValue(angleLoop, row, ["_geom_angle_atom_site_label_1"]);
        var a2 = rowValue(angleLoop, row, ["_geom_angle_atom_site_label_2"]);
        var a3 = rowValue(angleLoop, row, ["_geom_angle_atom_site_label_3"]);
        var s1 = stripSymIdentity(rowValue(angleLoop, row, ["_geom_angle_site_symmetry_1", "_geom_angle_atom_site_symmetry_1"]));
        var s2 = stripSymIdentity(rowValue(angleLoop, row, ["_geom_angle_site_symmetry_2", "_geom_angle_atom_site_symmetry_2"]));
        var s3 = stripSymIdentity(rowValue(angleLoop, row, ["_geom_angle_site_symmetry_3", "_geom_angle_atom_site_symmetry_3"]));

        considerAngleArm(a2, s2, a1, s1);
        considerAngleArm(a2, s2, a3, s3);
      });
    }

    /* select contacts */
    function impliedFor(c) {
      return isKnown(impliedByKey, c.atom1Label, c.sym1Code, c.atom2Label, c.sym2Code);
    }

    var selectedContacts = contacts.filter(function (c) {
      if (impliedFor(c)) {
        return true;
      }

      var e1 = atoms[c.atom1Label] ? atoms[c.atom1Label].element : "";
      var e2 = atoms[c.atom2Label] ? atoms[c.atom2Label].element : "";

      if (!e1 || !e2 || e1 === "H" || e2 === "H" || !isFinite(c.distance)) {
        return false;
      }

      var m1 = connMax[c.atom1Label + "|" + e2] || 0;
      var m2 = connMax[c.atom2Label + "|" + e1] || 0;

      return (m1 && c.distance <= m1 + CONTACT_SLACK) ||
        (m2 && c.distance <= m2 + CONTACT_SLACK);
    });

    var extraBonds = implied.slice();

    selectedContacts.forEach(function (c) {
      if (!impliedFor(c)) {
        extraBonds.push(c);
      }
    });

    var contactDistances = selectedContacts.filter(function (c) {
      return !bondPairs[pairKey(c.atom1Label, c.atom2Label)];
    });

    return {
      extraBonds: extraBonds,
      contactDistances: contactDistances
    };
  }

  CIFLord.Connectivity = {
    analyze: analyze,
    _internal: {
      parseOperation: parseOperation
    }
  };
})();
