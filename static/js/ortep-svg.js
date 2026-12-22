(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Experimental static ORTEP SVG prototype.

    Design goals:
    - independent from the main CIFLord app
    - only requires parser.js
    - uses CIF geometry bonds
    - handles symmetry-generated bond partners
    - draws displacement ellipsoids as SVG wireframe rings

    Important:
    ADP handling should be validated against known ORTEP/Mercury/Olex2 output.
  */

  function unquote(value) {
    value = String(value || "").trim();

    if (
      (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'") ||
      (value.charAt(0) === "\"" && value.charAt(value.length - 1) === "\"")
    ) {
      return value.slice(1, -1);
    }

    return value;
  }

  function normalizeMissing(value) {
    value = String(value || "").trim();
    return value === "." || value === "?" ? "" : value;
  }

  function parseNumber(value) {
    value = unquote(String(value || "").trim());
  
    if (!value || value === "." || value === "?") {
      return NaN;
    }
  
    /*
      Remove crystallographic e.s.d. notation:
        13.1383(12) -> 13.1383
    */
    value = value.replace(/\([^)]*\)$/g, "");
  
    return parseFloat(value);
  }

  function headerIndex(loop, candidates) {
    if (!loop || !loop.headers) {
      return -1;
    }

    for (var i = 0; i < candidates.length; i++) {
      var idx = loop.headers.indexOf(candidates[i]);

      if (idx !== -1) {
        return idx;
      }
    }

    return -1;
  }

  function rowValue(loop, row, candidates) {
    var idx = headerIndex(loop, candidates);

    if (idx === -1) {
      return "";
    }

    return normalizeMissing(row[idx]);
  }

  function elementFromLabel(label) {
    var m = String(label || "").match(/^([A-Z][a-z]?)/);
    return m ? m[1] : "";
  }

  function normalizeElement(el) {
    if (CIFLord.Elements && CIFLord.Elements.normalizeElement) {
      return CIFLord.Elements.normalizeElement(el);
    }

    el = String(el || "").replace(/[^A-Za-z]/g, "");

    if (!el) {
      return "";
    }

    if (el.length === 1) {
      return el.toUpperCase();
    }

    return el.charAt(0).toUpperCase() + el.charAt(1).toLowerCase();
  }

  function escapeXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function findLoop(parsed, header) {
    return CIFLord.Parser.findLoopContaining(parsed, header);
  }

  /*
    Cell / coordinate transformation
  */

  function orthMatrix(cell) {
    var a = Number(cell.a);
    var b = Number(cell.b);
    var c = Number(cell.c);

    var al = Number(cell.alpha) * Math.PI / 180;
    var be = Number(cell.beta) * Math.PI / 180;
    var ga = Number(cell.gamma) * Math.PI / 180;

    var cosA = Math.cos(al);
    var cosB = Math.cos(be);
    var cosG = Math.cos(ga);
    var sinG = Math.sin(ga);

    var V = Math.sqrt(
      1 -
      cosA * cosA -
      cosB * cosB -
      cosG * cosG +
      2 * cosA * cosB * cosG
    );

    return [
      [a, b * cosG, c * cosB],
      [0, b * sinG, c * (cosA - cosB * cosG) / sinG],
      [0, 0, c * V / sinG]
    ];
  }

  function reciprocalLengths(cell) {
    var a = Number(cell.a);
    var b = Number(cell.b);
    var c = Number(cell.c);

    var al = Number(cell.alpha) * Math.PI / 180;
    var be = Number(cell.beta) * Math.PI / 180;
    var ga = Number(cell.gamma) * Math.PI / 180;

    var cosA = Math.cos(al);
    var cosB = Math.cos(be);
    var cosG = Math.cos(ga);
    var sinA = Math.sin(al);
    var sinB = Math.sin(be);
    var sinG = Math.sin(ga);

    var V = Math.sqrt(
      1 -
      cosA * cosA -
      cosB * cosB -
      cosG * cosG +
      2 * cosA * cosB * cosG
    );

    /*
      a* = sin(alpha) / (a * V), etc.
      (V here is the reduced/dimensionless cell volume factor used in
      orthMatrix, i.e. Vcell = a*b*c*V)
    */
    return {
      astar: sinA / (a * V),
      bstar: sinB / (b * V),
      cstar: sinG / (c * V)
    };
  }

  function fracToCart(M, f) {
    return [
      M[0][0] * f[0] + M[0][1] * f[1] + M[0][2] * f[2],
      M[1][0] * f[0] + M[1][1] * f[1] + M[1][2] * f[2],
      M[2][0] * f[0] + M[2][1] * f[1] + M[2][2] * f[2]
    ];
  }

  function unitCellBasis(M) {
    var a = normalize3([M[0][0], M[1][0], M[2][0]]);
    var b = normalize3([M[0][1], M[1][1], M[2][1]]);
    var c = normalize3([M[0][2], M[1][2], M[2][2]]);

    return [
      [a[0], b[0], c[0]],
      [a[1], b[1], c[1]],
      [a[2], b[2], c[2]]
    ];
  }

  /*
    CIF extraction
  */

  function extractCell(parsed) {
    function get(name) {
      return parsed.items[name] || "";
    }

    return {
      a: parseNumber(get("_cell_length_a")),
      b: parseNumber(get("_cell_length_b")),
      c: parseNumber(get("_cell_length_c")),
      alpha: parseNumber(get("_cell_angle_alpha")),
      beta: parseNumber(get("_cell_angle_beta")),
      gamma: parseNumber(get("_cell_angle_gamma"))
    };
  }

  function extractSymmetryOps(parsed) {
    var loop =
      findLoop(parsed, "_space_group_symop_operation_xyz") ||
      findLoop(parsed, "_symmetry_equiv_pos_as_xyz");

    if (!loop) {
      return [
        {
          id: "1",
          operation: "x,y,z"
        }
      ];
    }

    var opIdx = headerIndex(loop, [
      "_space_group_symop_operation_xyz",
      "_symmetry_equiv_pos_as_xyz"
    ]);

    var idIdx = headerIndex(loop, [
      "_space_group_symop_id",
      "_symmetry_equiv_pos_site_id"
    ]);

    return loop.rows.map(function (row, i) {
      return {
        id: idIdx !== -1 ? String(row[idIdx]) : String(i + 1),
        operation: unquote(row[opIdx] || "x,y,z")
      };
    });
  }

  function extractAnisotropicAdps(parsed) {
    var loop = findLoop(parsed, "_atom_site_aniso_label");

    if (!loop) {
      return {};
    }

    var out = {};

    loop.rows.forEach(function (row) {
      var label = rowValue(loop, row, ["_atom_site_aniso_label"]);

      if (!label) {
        return;
      }

      var u11 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_11"]));
      var u22 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_22"]));
      var u33 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_33"]));
      var u12 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_12"]));
      var u13 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_13"]));
      var u23 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_U_23"]));

      /*
        Optional B tensor support.
        B = 8*pi^2*U  => U = B/(8*pi^2)
      */
      if (!isFinite(u11)) {
        var b11 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_11"]));
        var b22 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_22"]));
        var b33 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_33"]));
        var b12 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_12"]));
        var b13 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_13"]));
        var b23 = parseNumber(rowValue(loop, row, ["_atom_site_aniso_B_23"]));

        var fac = 8 * Math.PI * Math.PI;

        u11 = b11 / fac;
        u22 = b22 / fac;
        u33 = b33 / fac;
        u12 = b12 / fac;
        u13 = b13 / fac;
        u23 = b23 / fac;
      }

      if (
        !isFinite(u11) ||
        !isFinite(u22) ||
        !isFinite(u33) ||
        !isFinite(u12) ||
        !isFinite(u13) ||
        !isFinite(u23)
      ) {
        return;
      }

      out[label] = {
        u11: u11,
        u22: u22,
        u33: u33,
        u12: u12,
        u13: u13,
        u23: u23
      };
    });

    return out;
  }

  function extractAtoms(parsed, cell, M, adps) {
    var loop = findLoop(parsed, "_atom_site_label");
  
    if (!loop) {
      return [];
    }
  
    return loop.rows.map(function (row, rowIndex) {
      var label = rowValue(loop, row, ["_atom_site_label"]);
      var element = rowValue(loop, row, ["_atom_site_type_symbol"]);

      if (!element) {
        element = elementFromLabel(label);
      }

      var f = [
        parseNumber(rowValue(loop, row, ["_atom_site_fract_x"])),
        parseNumber(rowValue(loop, row, ["_atom_site_fract_y"])),
        parseNumber(rowValue(loop, row, ["_atom_site_fract_z"]))
      ];

      if (!label || !f.every(isFinite)) {
        return null;
      }

      var cart = fracToCart(M, f);

      return {
        sourceId: label + "#" + rowIndex,
        sourceIndex: rowIndex,
      
        label: label,
        element: normalizeElement(element),
        fract: f,
        cart: cart,
        adp: adps[label] || null,
        uiso: parseNumber(rowValue(loop, row, ["_atom_site_U_iso_or_equiv"])),
        adpType: rowValue(loop, row, ["_atom_site_adp_type"]),
        occupancy: rowValue(loop, row, ["_atom_site_occupancy"]),
        disorderAssembly: rowValue(loop, row, ["_atom_site_disorder_assembly"]),
        disorderGroup: rowValue(loop, row, ["_atom_site_disorder_group"])
      };
    }).filter(Boolean);
  }

  function stripSymIdentity(sym) {
    sym = normalizeMissing(sym);

    if (!sym || sym === "555" || sym === "1_555") {
      return "";
    }

    return sym;
  }

  function extractBonds(parsed) {
    var loop = findLoop(parsed, "_geom_bond_atom_site_label_1");

    if (!loop) {
      return [];
    }

    return loop.rows.map(function (row, i) {
      var a1 = rowValue(loop, row, ["_geom_bond_atom_site_label_1"]);
      var a2 = rowValue(loop, row, ["_geom_bond_atom_site_label_2"]);
      var dist = rowValue(loop, row, ["_geom_bond_distance"]);

      if (!a1 || !a2) {
        return null;
      }

      return {
        id: "b" + (i + 1),
        atom1Label: a1,
        atom2Label: a2,
        sym1Code: stripSymIdentity(rowValue(loop, row, [
          "_geom_bond_site_symmetry_1",
          "_geom_bond_atom_site_symmetry_1"
        ])),
        sym2Code: stripSymIdentity(rowValue(loop, row, [
          "_geom_bond_site_symmetry_2",
          "_geom_bond_atom_site_symmetry_2"
        ])),
        value: dist,
        distance: parseNumber(dist)
      };
    }).filter(Boolean);
  }

  /*
    Adds bonds that are missing from _geom_bond but implied by the angle loop
    (symmetry-generated partners) or by close _geom_contact entries such as
    eta6 arene contacts. See connectivity.js.
  */
  function addImpliedBonds(parsed, bonds) {
    if (!CIFLord.Connectivity) {
      return bonds;
    }

    CIFLord.Connectivity.analyze(parsed).extraBonds.forEach(function (extra, i) {
      bonds.push({
        id: "b-implied-" + (i + 1),
        atom1Label: extra.atom1Label,
        atom2Label: extra.atom2Label,
        sym1Code: extra.sym1Code,
        sym2Code: extra.sym2Code,
        value: extra.value,
        distance: extra.distance,
        implied: extra.origin
      });
    });

    return bonds;
  }

  function extractHydrogenBonds(parsed) {
    var loop = findLoop(parsed, "_geom_hbond_atom_site_label_H");

    if (!loop) {
      return [];
    }

    return loop.rows.map(function (row, i) {
      var donor = rowValue(loop, row, [
        "_geom_hbond_atom_site_label_D"
      ]);

      var hydrogen = rowValue(loop, row, [
        "_geom_hbond_atom_site_label_H"
      ]);

      var acceptor = rowValue(loop, row, [
        "_geom_hbond_atom_site_label_A"
      ]);

      if (!hydrogen || !acceptor) {
        return null;
      }

      var distanceDH = rowValue(loop, row, [
        "_geom_hbond_distance_DH"
      ]);

      var distanceHA = rowValue(loop, row, [
        "_geom_hbond_distance_HA"
      ]);

      var distanceDA = rowValue(loop, row, [
        "_geom_hbond_distance_DA"
      ]);

      var angleDHA = rowValue(loop, row, [
        "_geom_hbond_angle_DHA"
      ]);

      var symD = stripSymIdentity(rowValue(loop, row, [
        "_geom_hbond_site_symmetry_D",
        "_geom_hbond_atom_site_symmetry_D"
      ]));

      var symH = stripSymIdentity(rowValue(loop, row, [
        "_geom_hbond_site_symmetry_H",
        "_geom_hbond_atom_site_symmetry_H"
      ]));

      var symA = stripSymIdentity(rowValue(loop, row, [
        "_geom_hbond_site_symmetry_A",
        "_geom_hbond_atom_site_symmetry_A"
      ]));

      return {
        id: "hb_cif_" + (i + 1),

        donorLabel: donor,
        hydrogenLabel: hydrogen,
        acceptorLabel: acceptor,

        donorSymCode: symD,
        hydrogenSymCode: symH,
        acceptorSymCode: symA,

        distanceDH: distanceDH,
        distanceHA: distanceHA,
        distanceDA: distanceDA,
        angleDHA: angleDHA,

        numericalDistanceDH: parseNumber(distanceDH),
        numericalDistanceHA: parseNumber(distanceHA),
        numericalDistanceDA: parseNumber(distanceDA),
        numericalAngleDHA: parseNumber(angleDHA),

        source: "cif"
      };
    }).filter(Boolean);
  }

  function hydrogenParentMaxDistance(parentElement) {
    if (CIFLord.Elements && CIFLord.Elements.hydrogenParentMaxDistance) {
      return CIFLord.Elements.hydrogenParentMaxDistance(parentElement);
    }

    return 1.25;
  }
  
  function disorderCompatibleForHydrogen(parent, hydrogen) {
    /*
      Avoid attaching H atoms across explicit disorder groups.
      If CIF disorder information is absent, allow the match.
    */
    if (
      parent.disorderAssembly &&
      hydrogen.disorderAssembly &&
      parent.disorderAssembly !== hydrogen.disorderAssembly
    ) {
      return false;
    }

    if (
      parent.disorderGroup &&
      hydrogen.disorderGroup &&
      parent.disorderGroup !== hydrogen.disorderGroup
    ) {
      return false;
    }

    return true;
  }

  function inferAttachedHydrogens(atoms) {
    var attached = {};
    var hydrogens = atoms.filter(function (atom) {
      return atom.element === "H";
    });

    var parents = atoms.filter(function (atom) {
      return atom.element !== "H";
    });

    hydrogens.forEach(function (hydrogen) {
      var bestParent = null;
      var bestDistance = Infinity;

      parents.forEach(function (parent) {
        if (!disorderCompatibleForHydrogen(parent, hydrogen)) {
          return;
        }

        var d = distance3(parent.cart, hydrogen.cart);
        var maxDistance = hydrogenParentMaxDistance(parent.element);

        /*
          Ignore unreasonably short or long contacts.
        */
        if (d < 0.4 || d > maxDistance) {
          return;
        }

        if (d < bestDistance) {
          bestDistance = d;
          bestParent = parent;
        }
      });

      if (!bestParent) {
        return;
      }

      var parentId = bestParent.sourceId || bestParent.label;
      var hydrogenId = hydrogen.sourceId || hydrogen.label;
      
      attached[parentId] = attached[parentId] || [];
      attached[parentId].push(hydrogenId);
    });

    return attached;
  }

  function parseCif(parsed) {
    var cell = extractCell(parsed);

    if (
      !isFinite(cell.a) ||
      !isFinite(cell.b) ||
      !isFinite(cell.c) ||
      !isFinite(cell.alpha) ||
      !isFinite(cell.beta) ||
      !isFinite(cell.gamma)
    ) {
      throw new Error("Unit-cell parameters are incomplete.");
    }

    var M = orthMatrix(cell);
    var adps = extractAnisotropicAdps(parsed);
    var atoms = extractAtoms(parsed, cell, M, adps);
    var symops = extractSymmetryOps(parsed);
    var bonds = addImpliedBonds(parsed, extractBonds(parsed));
    var hbonds = extractHydrogenBonds(parsed);

    var atomByLabel = {};
    var atomsByLabel = {};
    var atomBySourceId = {};
    
    atoms.forEach(function (atom) {
      atomBySourceId[atom.sourceId] = atom;
    
      atomsByLabel[atom.label] = atomsByLabel[atom.label] || [];
      atomsByLabel[atom.label].push(atom);
    
      /*
        Keep the first occurrence for legacy label-based lookup.
        Duplicate labels are non-ideal CIF input, but this prevents later
        duplicates from silently overwriting earlier ones.
      */
      if (!atomByLabel[atom.label]) {
        atomByLabel[atom.label] = atom;
      }
    });

    var attachedHydrogensByParent = inferAttachedHydrogens(atoms);

    return {
      dataName: parsed.dataName || "untitled",
      cell: cell,
      M: M,
      basisUnit: unitCellBasis(M),
      recip: reciprocalLengths(cell),
      atoms: atoms,
      atomByLabel: atomByLabel,
      atomsByLabel: atomsByLabel,
      atomBySourceId: atomBySourceId,
      symops: symops,
      bonds: bonds,
      hbonds: hbonds,
      attachedHydrogensByParent: attachedHydrogensByParent,
      adpCount: atoms.filter(function (atom) {
        return !!atom.adp;
      }).length
    };
  }

  /*
    Symmetry
  */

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
  
  function symmetrySymbolText(symbol) {
    if (!symbol) {
      return "";
    }
  
    if (symbol === "'" || symbol === "''" || symbol === "'''") {
      return symbol;
    }
  
    return "(" + symbol + ")";
  }
  
  function symmetrySymbolSvg(symbol) {
    if (!symbol) {
      return "";
    }
  
    if (symbol === "'" || symbol === "''" || symbol === "'''") {
      return escapeXml(symbol);
    }
  
    return "<tspan baseline-shift=\"super\" font-size=\"70%\">" +
      escapeXml(symbol) +
      "</tspan>";
  }
  
  function atomLabelSvg(atom) {
    if (!atom.symmetrySymbol) {
      return escapeXml(atom.label);
    }

    return escapeXml(atom.label) + symmetrySymbolSvg(atom.symmetrySymbol);
  }

  function nearlyInteger(value) {
    return Math.abs(value - Math.round(value)) < 1e-8;
  }

  function normalizeFractionalOffset(value) {
    /*
      Keep integer translations meaningful, but avoid -0.
    */
    if (Math.abs(value) < 1e-10) {
      return 0;
    }
  
    if (nearlyInteger(value)) {
      return Math.round(value);
    }
  
    return value;
  }
  
  function fractionToString(value) {
    value = normalizeFractionalOffset(value);
  
    var sign = value < 0 ? "-" : "";
    value = Math.abs(value);
  
    if (Math.abs(value) < 1e-10) {
      return "";
    }
  
    var candidates = [1, 2, 3, 4, 6, 8, 12];
  
    for (var i = 0; i < candidates.length; i++) {
      var den = candidates[i];
      var num = Math.round(value * den);
  
      if (Math.abs(value - num / den) < 1e-8) {
        if (num === 0) {
          return "";
        }
  
        if (den === 1) {
          return sign + String(num);
        }
  
        return sign + num + "/" + den;
      }
    }
  
    return sign + String(Number(value.toFixed(6)));
  }

  function affineIsIdentity(T) {
    if (!T || !T.R || !T.t) {
      return true;
    }
  
    var I = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ];
  
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        if (Math.abs(T.R[i][j] - I[i][j]) > 1e-8) {
          return false;
        }
      }
  
      if (Math.abs(T.t[i]) > 1e-8) {
        return false;
      }
    }
  
    return true;
  }
  
  function affineSignature(T) {
    if (!T || !T.R || !T.t) {
      return "identity";
    }
  
    return [
      T.R[0][0], T.R[0][1], T.R[0][2], normalizeFractionalOffset(T.t[0]),
      T.R[1][0], T.R[1][1], T.R[1][2], normalizeFractionalOffset(T.t[1]),
      T.R[2][0], T.R[2][1], T.R[2][2], normalizeFractionalOffset(T.t[2])
    ].map(function (value) {
      return Number(value).toFixed(6);
    }).join(",");
  }

  function formatAffineComponent(row, offset) {
    var vars = ["x", "y", "z"];
    var parts = [];
  
    row.forEach(function (coef, i) {
      if (Math.abs(coef) < 1e-10) {
        return;
      }
  
      if (Math.abs(coef - 1) < 1e-10) {
        parts.push(vars[i]);
      } else if (Math.abs(coef + 1) < 1e-10) {
        parts.push("-" + vars[i]);
      } else {
        parts.push(Number(coef.toFixed(6)) + "*" + vars[i]);
      }
    });
  
    var constant = fractionToString(offset);
  
    var text = parts.join("+").replace(/\+\-/g, "-");
  
    if (!text) {
      return constant || "0";
    }
  
    if (!constant) {
      return text;
    }
  
    if (constant.charAt(0) === "-") {
      return text + constant;
    }
  
    return text + "+" + constant;
  }
  
  function formatAffineOperation(T) {
    if (!T || !T.R || !T.t) {
      return "x, y, z";
    }
  
    return [
      formatAffineComponent(T.R[0], T.t[0]),
      formatAffineComponent(T.R[1], T.t[1]),
      formatAffineComponent(T.R[2], T.t[2])
    ].join(", ");
  }

  function parseFraction(term) {
    term = String(term || "").trim();

    if (!term) {
      return 0;
    }

    if (term.indexOf("/") !== -1) {
      var p = term.split("/");
      var a = parseFloat(p[0]);
      var b = parseFloat(p[1]);

      if (!b) {
        return 0;
      }

      return a / b;
    }

    return parseFloat(term) || 0;
  }

  function parseSymComponent(component) {
    component = String(component || "").replace(/\s+/g, "").toLowerCase();

    var result = {
      x: 0,
      y: 0,
      z: 0,
      c: 0
    };

    var normalized = component.replace(/-/g, "+-");

    if (normalized.charAt(0) === "+") {
      normalized = normalized.slice(1);
    }

    normalized.split("+").forEach(function (part) {
      if (!part) {
        return;
      }

      var sign = 1;

      if (part.charAt(0) === "-") {
        sign = -1;
        part = part.slice(1);
      }

      if (part.indexOf("x") !== -1) {
        result.x += sign;
      } else if (part.indexOf("y") !== -1) {
        result.y += sign;
      } else if (part.indexOf("z") !== -1) {
        result.z += sign;
      } else {
        result.c += sign * parseFraction(part);
      }
    });

    return result;
  }

  function parseSymOperation(operation) {
    operation = unquote(operation || "x,y,z");

    var parts = operation.split(",");

    if (parts.length !== 3) {
      parts = ["x", "y", "z"];
    }

    return [
      parseSymComponent(parts[0]),
      parseSymComponent(parts[1]),
      parseSymComponent(parts[2])
    ];
  }

  function symParsedToMatrix(symParsed) {
    return [
      [symParsed[0].x, symParsed[0].y, symParsed[0].z],
      [symParsed[1].x, symParsed[1].y, symParsed[1].z],
      [symParsed[2].x, symParsed[2].y, symParsed[2].z]
    ];
  }

  function isIdentitySymCode(code) {
    code = String(code || "").trim();

    return (
      !code ||
      code === "." ||
      code === "?" ||
      code === "555" ||
      code === "1_555"
    );
  }

  function parseSymCode(code) {
    code = String(code || "").trim();

    if (isIdentitySymCode(code)) {
      return {
        opId: "1",
        translation: "555"
      };
    }

    var parts = code.split("_");

    if (parts.length === 2) {
      return {
        opId: parts[0],
        translation: parts[1] || "555"
      };
    }

    if (/^\d{3}$/.test(code)) {
      return {
        opId: "1",
        translation: code
      };
    }

    return {
      opId: parts[0] || "1",
      translation: "555"
    };
  }

  function getSymOperation(model, opId) {
    var op = model.symops.find(function (entry) {
      return String(entry.id) === String(opId);
    });

    return op ? op.operation : "x,y,z";
  }

  function applySymToFractional(fract, symParsed, translation) {
    translation = String(translation || "555");

    var offsets = [
      parseInt(translation.charAt(0) || "5", 10) - 5,
      parseInt(translation.charAt(1) || "5", 10) - 5,
      parseInt(translation.charAt(2) || "5", 10) - 5
    ];

    function apply(comp, offset) {
      return (
        comp.x * fract[0] +
        comp.y * fract[1] +
        comp.z * fract[2] +
        comp.c +
        offset
      );
    }

    return [
      apply(symParsed[0], offsets[0]),
      apply(symParsed[1], offsets[1]),
      apply(symParsed[2], offsets[2])
    ];
  }

  /*
    Affine transformations in fractional coordinates

    f' = R*f + t
  */

  function identityTransform() {
    return {
      R: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
      ],
      t: [0, 0, 0],
      code: ""
    };
  }

  function translationOffsetsFromCode(translation) {
    translation = String(translation || "555");

    return [
      parseInt(translation.charAt(0) || "5", 10) - 5,
      parseInt(translation.charAt(1) || "5", 10) - 5,
      parseInt(translation.charAt(2) || "5", 10) - 5
    ];
  }

  function affineFromSymCode(model, symCode) {
    if (isIdentitySymCode(symCode)) {
      return identityTransform();
    }

    var parsedCode = parseSymCode(symCode);
    var operation = getSymOperation(model, parsedCode.opId);
    var symParsed = parseSymOperation(operation);
    var R = symParsedToMatrix(symParsed);
    var offsets = translationOffsetsFromCode(parsedCode.translation);

    var t = [
      symParsed[0].c + offsets[0],
      symParsed[1].c + offsets[1],
      symParsed[2].c + offsets[2]
    ];

    return {
      R: R,
      t: t,
      code: symCode || ""
    };
  }

  function applyAffine(T, f) {
    return [
      T.R[0][0] * f[0] + T.R[0][1] * f[1] + T.R[0][2] * f[2] + T.t[0],
      T.R[1][0] * f[0] + T.R[1][1] * f[1] + T.R[1][2] * f[2] + T.t[1],
      T.R[2][0] * f[0] + T.R[2][1] * f[1] + T.R[2][2] * f[2] + T.t[2]
    ];
  }

  function composeAffine(A, B) {
    /*
      A ∘ B:
      first B, then A

      f' = A.R * (B.R*f + B.t) + A.t
         = (A.R*B.R)f + A.R*B.t + A.t
    */

    return {
      R: matMul3(A.R, B.R),
      t: add3(matVec3(A.R, B.t), A.t),
      code: ""
    };
  }

  function determinant3(A) {
    return (
      A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
      A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    );
  }

  function inverseMatrix3(A) {
    var det = determinant3(A);

    if (Math.abs(det) < 1e-12) {
      return [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
      ];
    }

    var invDet = 1 / det;

    return [
      [
        (A[1][1] * A[2][2] - A[1][2] * A[2][1]) * invDet,
        (A[0][2] * A[2][1] - A[0][1] * A[2][2]) * invDet,
        (A[0][1] * A[1][2] - A[0][2] * A[1][1]) * invDet
      ],
      [
        (A[1][2] * A[2][0] - A[1][0] * A[2][2]) * invDet,
        (A[0][0] * A[2][2] - A[0][2] * A[2][0]) * invDet,
        (A[0][2] * A[1][0] - A[0][0] * A[1][2]) * invDet
      ],
      [
        (A[1][0] * A[2][1] - A[1][1] * A[2][0]) * invDet,
        (A[0][1] * A[2][0] - A[0][0] * A[2][1]) * invDet,
        (A[0][0] * A[1][1] - A[0][1] * A[1][0]) * invDet
      ]
    ];
  }

  function inverseAffine(T) {
    var Rinv = inverseMatrix3(T.R);

    return {
      R: Rinv,
      t: scale3(matVec3(Rinv, T.t), -1),
      code: ""
    };
  }

  function positionKey(label, fract) {
    return [
      label,
      fract[0].toFixed(5),
      fract[1].toFixed(5),
      fract[2].toFixed(5)
    ].join("|");
  }

  function makeAtomInstance(model, label, symCode) {
    var source = model.atomByLabel[label];

    if (!source) {
      return null;
    }

    var fract = source.fract.slice();
    var symMatrix = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ];

    if (!isIdentitySymCode(symCode)) {
      var parsedCode = parseSymCode(symCode);
      var operation = getSymOperation(model, parsedCode.opId);
      var symParsed = parseSymOperation(operation);

      fract = applySymToFractional(source.fract, symParsed, parsedCode.translation);
      symMatrix = symParsedToMatrix(symParsed);
    }

    var cart = fracToCart(model.M, fract);

    return {
      key: [
        label,
        symCode || "",
        fract[0].toFixed(5),
        fract[1].toFixed(5),
        fract[2].toFixed(5)
      ].join("|"),
      label: source.label,
      element: source.element,
      sourceLabel: source.label,
      sourceId: source.sourceId,
      sourceIndex: source.sourceIndex,
      symCode: symCode || "",
      fract: fract,
      cart: cart,
      adp: source.adp,
      uiso: source.uiso,
      adpType: source.adpType,
      occupancy: source.occupancy,
      disorderAssembly: source.disorderAssembly,
      disorderGroup: source.disorderGroup,
      symMatrix: symMatrix
    };
  }

  function makeAtomInstanceFromSourceTransform(model, source, transform, displayCode) {
    if (!source) {
      return null;
    }
  
    var fract = applyAffine(transform, source.fract);
    var cart = fracToCart(model.M, fract);
  
    return {
      key: positionKey(source.sourceId || source.label, fract),
  
      label: source.label,
      element: source.element,
      sourceLabel: source.label,
      sourceId: source.sourceId,
      sourceIndex: source.sourceIndex,
  
      symCode: displayCode || transform.code || "",
  
      fract: fract,
      cart: cart,
  
      adp: source.adp,
      uiso: source.uiso,
      adpType: source.adpType,
      occupancy: source.occupancy,
      disorderAssembly: source.disorderAssembly,
      disorderGroup: source.disorderGroup,
  
      transform: transform,
      symMatrix: transform.R
    };
  }

  function makeAtomInstanceFromTransform(model, label, transform, displayCode) {
    var source = model.atomByLabel[label];
  
    return makeAtomInstanceFromSourceTransform(
      model,
      source,
      transform,
      displayCode
    );
  }

  function assignDisplayLabelsAndSymmetryNotes(fragment) {
    var symbolBySignature = {};
    var notes = [];
    var symbolCount = 0;
  
    (fragment.atoms || []).forEach(function (atom) {
      var T = atom.transform || identityTransform();
  
      atom.displayLabel = atom.label;
  
      if (affineIsIdentity(T)) {
        atom.symmetrySymbol = "";
        return;
      }
  
      var signature = affineSignature(T);
  
      if (!symbolBySignature[signature]) {
        symbolCount++;
  
        var symbol = roman(symbolCount);
        symbolBySignature[signature] = symbol;
  
        notes.push({
          symbol: symbol,
          textSymbol: symmetrySymbolText(symbol),
          signature: signature,
          operation: formatAffineOperation(T),
          code: atom.symCode || ""
        });
      }
  
      atom.symmetrySymbol = symbolBySignature[signature];
      atom.displayLabel = atom.label + symmetrySymbolText(atom.symmetrySymbol);
    });
  
    fragment.symmetryNotes = notes;
  
    return fragment;
  }

  function distance3(a, b) {
    var dx = a[0] - b[0];
    var dy = a[1] - b[1];
    var dz = a[2] - b[2];

    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function makeFragmentForCenter(model, centerLabel, options) {
    options = options || {};

    var showHydrogen = options.showHydrogen !== false;
    var center = makeAtomInstance(model, centerLabel, "");

    if (!center) {
      throw new Error("Center atom not found: " + centerLabel);
    }

    var ligands = [];
    var bonds = [];
    var seenLigands = {};

    model.bonds.forEach(function (bond) {
      var ligandLabel = "";
      var ligandSym = "";
      var centerSym = "";

      if (bond.atom1Label === centerLabel) {
        ligandLabel = bond.atom2Label;
        ligandSym = bond.sym2Code || "";
        centerSym = bond.sym1Code || "";
      } else if (bond.atom2Label === centerLabel) {
        ligandLabel = bond.atom1Label;
        ligandSym = bond.sym1Code || "";
        centerSym = bond.sym2Code || "";
      } else {
        return;
      }

      /*
        Prototype rule:
        center is displayed as the ASU atom.
        If a bond refers to a symmetry-generated image of the center,
        skip it for now.
      */
      if (!isIdentitySymCode(centerSym)) {
        return;
      }

      var ligand = makeAtomInstance(model, ligandLabel, ligandSym);

      if (!ligand) {
        return;
      }

      if (!showHydrogen && ligand.element === "H") {
        return;
      }

      var distance = isFinite(bond.distance)
        ? bond.distance
        : distance3(center.cart, ligand.cart);

      ligand.distance = distance;
      ligand.cifValue = bond.value || "";
      ligand.bondId = bond.id || "";

      if (!seenLigands[ligand.key]) {
        seenLigands[ligand.key] = true;
        ligands.push(ligand);
      }

      bonds.push({
        atom1Key: center.key,
        atom2Key: ligand.key,
        distance: distance,
        cifValue: bond.value || ""
      });
    });

    ligands.sort(function (a, b) {
      return distance3(center.cart, a.cart) - distance3(center.cart, b.cart);
    });

    return assignDisplayLabelsAndSymmetryNotes({
      center: center,
      ligands: ligands,
      atoms: [center].concat(ligands),
      bonds: bonds,
      _model: model
    });
  }

  function bondEndpointAffine(model, bond, which) {
    var affine = which === 1 ? bond.sym1Affine : bond.sym2Affine;

    if (affine && affine.R && affine.t) {
      return affine;
    }

    return affineFromSymCode(model, which === 1 ? bond.sym1Code : bond.sym2Code);
  }

  /* "x, y, z"-style operation (with translation) -> affine transformation */
  function affineFromOperation(operation) {
    var parsed = parseSymOperation(operation);

    return {
      R: symParsedToMatrix(parsed),
      t: [parsed[0].c, parsed[1].c, parsed[2].c],
      code: ""
    };
  }

  function makeBondedComponentForAtom(model, startLabel, options) {
    options = options || {};

    var showHydrogen = options.showHydrogen !== false;
    var addMissingHydrogenAtoms = options.addMissingHydrogenAtoms === true;
    var maxAtoms = options.maxAtoms || 200;
    var maxDepth = options.maxDepth || 12;
    var maxRadius = options.maxRadius || 20;

    var startTransform = options.startTransform && options.startTransform.R
      ? options.startTransform
      : identityTransform();
    var start = makeAtomInstanceFromTransform(model, startLabel, startTransform, startTransform.code || "");

    if (!start) {
      throw new Error("Start atom not found: " + startLabel);
    }

    var atoms = [];
    var bonds = [];
    var atomMap = {};
    var bondMap = {};
    var queue = [];
    var truncated = false;
    var messages = [];
    
    function findEquivalentExistingAtom(instance) {
      var tolerance = 0.01;

      for (var i = 0; i < atoms.length; i++) {
        var existing = atoms[i];

        /*
          Only merge images of the same crystallographic atom.
          This prevents unrelated atoms at similar positions from being merged.
        */
        var existingSourceId = existing.sourceId || existing.sourceLabel;
        var instanceSourceId = instance.sourceId || instance.sourceLabel;
        
        if (existingSourceId !== instanceSourceId) {
          continue;
        }

        /*
          ORTEP drawing uses the actual generated Cartesian positions.

          Do not reduce by whole-cell translations here:
          two instances that differ by one unit-cell translation may be
          crystallographically equivalent, but they are not the same drawn
          atom in the local fragment. Merging them can create very long,
          wrong bonds.
        */
        if (distance3(existing.cart, instance.cart) < tolerance) {
          return existing;
        }
      }

      return null;
    }

    function addAtom(instance, depth) {
      if (!instance) {
        return false;
      }
    
      if (!showHydrogen && instance.element === "H") {
        return false;
      }
    
      /*
        Do not add a new atom if an equivalent image of the same atom label
        already exists at the same physical position.
        This handles atoms on special positions.
      */
      if (findEquivalentExistingAtom(instance)) {
        return false;
      }
    
      var dFromStart = distance3(start.cart, instance.cart);
    
      if (dFromStart > maxRadius) {
        truncated = true;
        return false;
      }
    
      if (!atomMap[instance.key]) {
        if (atoms.length >= maxAtoms) {
          truncated = true;
          return false;
        }

        atomMap[instance.key] = instance;
        atoms.push(instance);

        /*
          Attach coordinate H atoms that are present in the CIF but absent
          from the CIF geometry bond expansion.
        */
        addAttachedHydrogens(instance, depth);

        if (depth < maxDepth) {
          queue.push({
            atom: instance,
            depth: depth
          });
        } else {
          truncated = true;
        }

        return true;
      }

      return false;
    }

    function addBond(a, b, sourceBond) {
      if (!a || !b) {
        return;
      }

      var key = [a.key, b.key].sort().join("::");

      if (bondMap[key]) {
        return;
      }

      bondMap[key] = true;

      bonds.push({
        atom1Key: a.key,
        atom2Key: b.key,
        distance: isFinite(sourceBond.distance)
          ? sourceBond.distance
          : distance3(a.cart, b.cart),
        cifValue: sourceBond.value || "",
        sourceBondId: sourceBond.id || ""
      });
    }

    function addAttachedHydrogens(parentInstance, depth) {
      if (!addMissingHydrogenAtoms) {
        return;
      }

      if (!parentInstance || parentInstance.element === "H") {
        return;
      }

      var attached = model.attachedHydrogensByParent || {};
      var parentId = parentInstance.sourceId || parentInstance.sourceLabel;
      var hydrogenIds = attached[parentId] || [];
      
      hydrogenIds.forEach(function (hydrogenId) {
        var transform = parentInstance.transform || identityTransform();
      
        var hydrogenSource = model.atomBySourceId
          ? model.atomBySourceId[hydrogenId]
          : null;
      
        /*
          Backwards fallback for older data structures.
        */
        if (!hydrogenSource && model.atomByLabel) {
          hydrogenSource = model.atomByLabel[hydrogenId];
        }
      
        var hydrogen = makeAtomInstanceFromSourceTransform(
          model,
          hydrogenSource,
          transform,
          parentInstance.symCode || ""
        );

        if (!hydrogen) {
          return;
        }
        
        hydrogen.attachedToAtomKey = parentInstance.key;

        if (!showHydrogen && hydrogen.element === "H") {
          return;
        }

        var known = atomMap[hydrogen.key];

        if (known) {
          addBond(parentInstance, known, {
            id: "inferred-h",
            value: "",
            distance: distance3(parentInstance.cart, known.cart)
          });

          return;
        }

        var equivalent = findEquivalentExistingAtom(hydrogen);

        if (equivalent) {
          addBond(parentInstance, equivalent, {
            id: "inferred-h",
            value: "",
            distance: distance3(parentInstance.cart, equivalent.cart)
          });

          return;
        }

        if (addAtom(hydrogen, depth + 1)) {
          addBond(parentInstance, hydrogen, {
            id: "inferred-h",
            value: "",
            distance: distance3(parentInstance.cart, hydrogen.cart)
          });
        }
      });
    }

    addAtom(start, 0);

    while (queue.length) {
      var item = queue.shift();
      var current = item.atom;
      var depth = item.depth;

      model.bonds.forEach(function (bond) {
        var currentEndpointSym;
        var otherEndpointSym;
        var otherLabel;

        if (bond.atom1Label === current.sourceLabel) {
          currentEndpointSym = bond.sym1Code || "";
          otherEndpointSym = bond.sym2Code || "";
          otherLabel = bond.atom2Label;
        } else if (bond.atom2Label === current.sourceLabel) {
          currentEndpointSym = bond.sym2Code || "";
          otherEndpointSym = bond.sym1Code || "";
          otherLabel = bond.atom1Label;
        } else {
          return;
        }

        /*
          Bonds added by the user (added distances drawn as bonds) carry
          the affine transformation of their second atom directly.
        */
        var curIsFirst = bond.atom1Label === current.sourceLabel;
        var Scur = bondEndpointAffine(model, bond, curIsFirst ? 1 : 2);
        var Sother = bondEndpointAffine(model, bond, curIsFirst ? 2 : 1);

        /*
          The CIF bond is Scur(currentLabel) — Sother(otherLabel)
          in a local reference frame.

          Current instance is G(currentLabel).

          We need K such that:
            K ∘ Scur = G

          Therefore:
            K = G ∘ inverse(Scur)

          Other instance:
            K ∘ Sother(otherLabel)
        */

        var G = current.transform || identityTransform();
        var K = composeAffine(G, inverseAffine(Scur));
        var otherTransform = composeAffine(K, Sother);

        var other = makeAtomInstanceFromTransform(
          model,
          otherLabel,
          otherTransform,
          otherEndpointSym
        );

        if (!other) {
          return;
        }

        if (!showHydrogen && other.element === "H") {
          return;
        }

        var known = atomMap[other.key];
        
        if (known) {
          addBond(current, known, bond);
          return;
        }
        
        var equivalent = findEquivalentExistingAtom(other);
        
        if (equivalent) {
          addBond(current, equivalent, bond);
          return;
        }
        
        if (addAtom(other, depth + 1)) {
          addBond(current, other, bond);
        }
      });
    }

    if (truncated) {
      messages.push(
        "The bonded component reached one of the expansion limits. " +
        "This may indicate an extended or periodic bonded network."
      );
    }

    return assignDisplayLabelsAndSymmetryNotes({
      start: start,
      center: start,
      atoms: atoms,
      ligands: atoms.filter(function (atom) {
        return atom.key !== start.key;
      }),
      bonds: bonds,
      truncated: truncated,
      messages: messages,
      _model: model
    });
  }

  /*
    Linear algebra
  */

  function dot3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function norm3(a) {
    return Math.sqrt(dot3(a, a));
  }

  function normalize3(a) {
    var n = norm3(a);

    if (n < 1e-14) {
      return [0, 0, 0];
    }

    return [
      a[0] / n,
      a[1] / n,
      a[2] / n
    ];
  }

  function add3(a, b) {
    return [
      a[0] + b[0],
      a[1] + b[1],
      a[2] + b[2]
    ];
  }

  function sub3(a, b) {
    return [
      a[0] - b[0],
      a[1] - b[1],
      a[2] - b[2]
    ];
  }

  function scale3(a, s) {
    return [
      a[0] * s,
      a[1] * s,
      a[2] * s
    ];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function rotateVectorAroundAxis(v, axis, angle) {
    axis = normalize3(axis);

    var c = Math.cos(angle);
    var s = Math.sin(angle);

    var term1 = scale3(v, c);
    var term2 = scale3(cross3(axis, v), s);
    var term3 = scale3(axis, dot3(axis, v) * (1 - c));

    return add3(add3(term1, term2), term3);
  }

  function orthonormalizeView(view) {
    var z = normalize3(view.z);
    var x = normalize3(view.x);

    /*
      Remove any x component along z.
    */
    x = normalize3(sub3(x, scale3(z, dot3(x, z))));

    if (norm3(x) < 1e-10) {
      x = Math.abs(z[2]) > 0.95
        ? normalize3(cross3([0, 1, 0], z))
        : normalize3(cross3([0, 0, 1], z));
    }

    var y = normalize3(cross3(z, x));

    return {
      x: x,
      y: y,
      z: z
    };
  }

  function rotateView(view, dx, dy, sensitivity) {
    sensitivity = sensitivity || 0.008;

    /*
      screenPoint() mirrors the x-axis (handedness fix), so the same
      yaw rotation now appears reversed on screen. Negate dx here to
      keep dragging right feel like it turns the model "right" again.
      Vertical drag (pitch) is unaffected since screen y was not flipped.
    */
    var ax = -dx * sensitivity;
    var ay = dy * sensitivity;

    var x = view.x.slice();
    var y = view.y.slice();
    var z = view.z.slice();

    /*
      Horizontal mouse movement:
      yaw around current view Y axis.

      Vertical mouse movement:
      pitch around current view X axis.
    */
    x = rotateVectorAroundAxis(x, y, ax);
    z = rotateVectorAroundAxis(z, y, ax);

    y = rotateVectorAroundAxis(y, x, ay);
    z = rotateVectorAroundAxis(z, x, ay);

    return orthonormalizeView({
      x: x,
      y: y,
      z: z
    });
  }

  function matMul3(A, B) {
    var C = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0]
    ];

    for (var i = 0; i < 3; i++) {
      for (var k = 0; k < 3; k++) {
        for (var j = 0; j < 3; j++) {
          C[i][j] += A[i][k] * B[k][j];
        }
      }
    }

    return C;
  }

  function transpose3(A) {
    return [
      [A[0][0], A[1][0], A[2][0]],
      [A[0][1], A[1][1], A[2][1]],
      [A[0][2], A[1][2], A[2][2]]
    ];
  }

  function matVec3(A, v) {
    return [
      A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
      A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
      A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]
    ];
  }

  function eigenSym3(A) {
    var a = [
      [A[0][0], A[0][1], A[0][2]],
      [A[1][0], A[1][1], A[1][2]],
      [A[2][0], A[2][1], A[2][2]]
    ];

    var V = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ];

    for (var iter = 0; iter < 80; iter++) {
      var p = 0;
      var q = 1;
      var max = Math.abs(a[0][1]);

      var a02 = Math.abs(a[0][2]);
      if (a02 > max) {
        max = a02;
        p = 0;
        q = 2;
      }

      var a12 = Math.abs(a[1][2]);
      if (a12 > max) {
        max = a12;
        p = 1;
        q = 2;
      }

      if (max < 1e-14) {
        break;
      }

      var app = a[p][p];
      var aqq = a[q][q];
      var apq = a[p][q];

      var tau = (aqq - app) / (2 * apq);
      var t = Math.sign(tau || 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
      var c = 1 / Math.sqrt(1 + t * t);
      var s = t * c;

      for (var k = 0; k < 3; k++) {
        if (k !== p && k !== q) {
          var akp = a[k][p];
          var akq = a[k][q];

          a[k][p] = c * akp - s * akq;
          a[p][k] = a[k][p];

          a[k][q] = s * akp + c * akq;
          a[q][k] = a[k][q];
        }
      }

      var newApp = c * c * app - 2 * s * c * apq + s * s * aqq;
      var newAqq = s * s * app + 2 * s * c * apq + c * c * aqq;

      a[p][p] = newApp;
      a[q][q] = newAqq;
      a[p][q] = 0;
      a[q][p] = 0;

      for (k = 0; k < 3; k++) {
        var vkp = V[k][p];
        var vkq = V[k][q];

        V[k][p] = c * vkp - s * vkq;
        V[k][q] = s * vkp + c * vkq;
      }
    }

    return {
      vals: [a[0][0], a[1][1], a[2][2]],
      vecs: V
    };
  }

  /*
    ADP / ellipsoid
  */

  var probabilityChiSquare3 = {
    30: 1.42365,
    50: 2.36597,
    70: 3.66487,
    90: 6.25139
  };

  /*
    Shared (non-closure) version of the isotropic-sphere-radius helper.
    Used by makeViewState() and collectDrawingPoints(), which run outside
    makeSvg()'s scope and so need probability/ellipsoidScale passed in
    explicitly rather than picked up from a shared closure variable.
  */
  function isotropicSphereRadiusAngstrom(atom, probability, ellipsoidScale) {
    if (!atom || atom.element === "H") {
      return null;
    }

    var uiso = atom.uiso;

    if (!isFinite(uiso) || uiso <= 0) {
      return null;
    }

    var s = Math.sqrt(probabilityChiSquare3[probability] || probabilityChiSquare3[50]);
    s *= ellipsoidScale || 1;

    return s * Math.sqrt(uiso);
  }

  function adpToMatrix(adp) {
    return [
      [adp.u11, adp.u12, adp.u13],
      [adp.u12, adp.u22, adp.u23],
      [adp.u13, adp.u23, adp.u33]
    ];
  }

  function transformAdpToCartesian(model, atomInstance) {
    if (!atomInstance.adp) {
      return null;
    }

    /*
      U_cif (as stored in the CIF file) is referenced to the direct
      crystallographic axes a, b, c, but is NOT simply a tensor in a
      rotated-but-otherwise-Cartesian frame. To convert it to a true
      Cartesian tensor we must:

        1. Scale to the dimensionless fractional-coordinate tensor U*
           via U* = D U_cif D, with D = diag(a*, b*, c*) (reciprocal
           cell lengths). This step is what was missing before, and is
           the reason non-orthogonal (triclinic/monoclinic) cells
           produced visibly sheared ellipsoids.
        2. Apply any symmetry rotation in fractional space (valid,
           since U* is exactly the covariance of the fractional
           displacement vector).
        3. Convert to Cartesian using the full orthogonalization
           matrix M (the same matrix used for atomic positions):
           U_cart = M U* M^T.
    */

    var U = adpToMatrix(atomInstance.adp);

    var D = model.recip;
    var Ustar = [
      [U[0][0] * D.astar * D.astar, U[0][1] * D.astar * D.bstar, U[0][2] * D.astar * D.cstar],
      [U[1][0] * D.bstar * D.astar, U[1][1] * D.bstar * D.bstar, U[1][2] * D.bstar * D.cstar],
      [U[2][0] * D.cstar * D.astar, U[2][1] * D.cstar * D.bstar, U[2][2] * D.cstar * D.cstar]
    ];

    if (atomInstance.symMatrix) {
      Ustar = matMul3(
        matMul3(atomInstance.symMatrix, Ustar),
        transpose3(atomInstance.symMatrix)
      );
    }

    var M = model.M;

    return matMul3(
      matMul3(M, Ustar),
      transpose3(M)
    );
  }

  function ellipsoidAxes(model, atomInstance, probability, visualScale) {
    var Ucart = transformAdpToCartesian(model, atomInstance);

    if (!Ucart) {
      return null;
    }

    var eig = eigenSym3(Ucart);
    var order = [0, 1, 2].sort(function (a, b) {
      return eig.vals[b] - eig.vals[a];
    });

    var scale = Math.sqrt(probabilityChiSquare3[probability] || probabilityChiSquare3[50]);
    scale *= visualScale || 1;

    var axes = [];

    order.forEach(function (idx) {
      var value = eig.vals[idx];

      if (!isFinite(value) || value <= 0) {
        return;
      }

      var length = scale * Math.sqrt(value);
      var vec = [
        eig.vecs[0][idx],
        eig.vecs[1][idx],
        eig.vecs[2][idx]
      ];

      axes.push(scale3(normalize3(vec), length));
    });

    if (axes.length !== 3) {
      return null;
    }

    return axes;
  }

  /*
    Projection / view optimisation
  */

  function centroid(points) {
    var c = [0, 0, 0];

    points.forEach(function (p) {
      c[0] += p[0];
      c[1] += p[1];
      c[2] += p[2];
    });

    c[0] /= points.length || 1;
    c[1] /= points.length || 1;
    c[2] /= points.length || 1;

    return c;
  }

  function makeViewFromAngles(theta, phi, roll) {
    var st = Math.sin(theta);
    var ct = Math.cos(theta);
    var sp = Math.sin(phi);
    var cp = Math.cos(phi);

    var viewZ = normalize3([
      st * cp,
      st * sp,
      ct
    ]);

    var up = Math.abs(viewZ[2]) > 0.95
      ? [0, 1, 0]
      : [0, 0, 1];

    var viewX = normalize3(cross3(up, viewZ));
    var viewY = normalize3(cross3(viewZ, viewX));

    var cr = Math.cos(roll);
    var sr = Math.sin(roll);

    var rx = add3(scale3(viewX, cr), scale3(viewY, sr));
    var ry = add3(scale3(viewX, -sr), scale3(viewY, cr));

    return {
      x: normalize3(rx),
      y: normalize3(ry),
      z: viewZ
    };
  }

  function projectPoint(p, view, center) {
    var q = sub3(p, center);

    return {
      x: dot3(q, view.x),
      y: dot3(q, view.y),
      z: dot3(q, view.z)
    };
  }

  function projectedBBox(projected) {
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;

    projected.forEach(function (p) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    });

    return {
      minX: minX,
      maxX: maxX,
      minY: minY,
      maxY: maxY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  function estimateOverlap(projected, radii) {
    var penalty = 0;

    for (var i = 0; i < projected.length; i++) {
      for (var j = i + 1; j < projected.length; j++) {
        var dx = projected[i].x - projected[j].x;
        var dy = projected[i].y - projected[j].y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var required = (radii[i] || 0.15) + (radii[j] || 0.15);

        if (d < required) {
          var overlap = (required - d) / required;
          penalty += overlap * overlap;
        }
      }
    }

    return penalty;
  }

  function chooseBestView(atoms, radii) {
    var points = atoms.map(function (atom) {
      return atom.cart;
    });

    var c = centroid(points);
    var best = null;
    var targetAspect = 1.35;

    for (var thetaDeg = 20; thetaDeg <= 160; thetaDeg += 20) {
      for (var phiDeg = 0; phiDeg < 360; phiDeg += 20) {
        for (var rollDeg = 0; rollDeg < 180; rollDeg += 30) {
          var view = makeViewFromAngles(
            thetaDeg * Math.PI / 180,
            phiDeg * Math.PI / 180,
            rollDeg * Math.PI / 180
          );

          var projected = points.map(function (p) {
            return projectPoint(p, view, c);
          });

          var bbox = projectedBBox(projected);

          if (bbox.width < 1e-8 || bbox.height < 1e-8) {
            continue;
          }

          var aspect = bbox.width / bbox.height;
          var aspectPenalty = Math.abs(Math.log(aspect / targetAspect));
          var overlapPenalty = estimateOverlap(projected, radii);

          var score =
            Math.sqrt(bbox.width * bbox.height) +
            0.8 * Math.min(bbox.width, bbox.height) -
            2.0 * aspectPenalty -
            5.0 * overlapPenalty;

          if (!best || score > best.score) {
            best = {
              score: score,
              view: view,
              center: c
            };
          }
        }
      }
    }

    if (!best) {
      best = {
        score: 0,
        view: makeViewFromAngles(Math.PI / 3, Math.PI / 4, 0),
        center: c
      };
    }

    return best;
  }

  function makeViewState(fragment, options) {
    options = options || {};

    var atoms = fragment.atoms || [];

    if (!atoms.length) {
      return {
        view: makeViewFromAngles(Math.PI / 3, Math.PI / 4, 0),
        center: [0, 0, 0]
      };
    }

    var probability = options.probability || 50;
    var ellipsoidScale = options.ellipsoidScale || 1;
    var model = fragment._model || options.model;

    var radii = atoms.map(function (atom) {
      if (!model) {
        return atom.element === "H" ? 0.08 : 0.14;
      }

      var axes = ellipsoidAxes(model, atom, probability, ellipsoidScale);

      if (!axes) {
        var isoR = isotropicSphereRadiusAngstrom(atom, probability, ellipsoidScale);

        if (isoR != null) {
          return isoR;
        }

        return atom.element === "H" ? 0.08 : 0.14;
      }

      return Math.max(
        norm3(axes[0]),
        norm3(axes[1]),
        norm3(axes[2])
      );
    });

    var best = chooseBestView(atoms, radii);

    return {
      view: best.view,
      center: best.center
    };
  }

  /*
    SVG rendering
  */

  /*
    Element styles are provided by static/js/element-library.js.

    This wrapper keeps ortep-svg.js usable in isolation if the element library
    was not loaded, but normally CIFLord.Elements should exist.
  */

  /*
    Plot background for the SVG currently being built (set by makeSvg).
    On a dark plot every element style is adapted (lighter lines/labels,
    dark-tinted fills).
  */
  var currentDarkPaper = null;

  function styleForElement(element) {
    if (CIFLord.Elements && CIFLord.Elements.styleForElement) {
      var elementStyle = CIFLord.Elements.styleForElement(element);

      if (currentDarkPaper && CIFLord.Elements.adaptStyleForDark) {
        return CIFLord.Elements.adaptStyleForDark(elementStyle, currentDarkPaper);
      }

      return elementStyle;
    }

    return {
      stroke: "#333333",
      fill: "#f5f5f5",
      ellipsoidWidth: 1.45,
      fallbackRadius: 0.15,
      fallbackStrokeWidth: 1.35,
      labelColor: "#111111",
      showRings: true
    };
  }

  function makeRingPoints(center, axisA, axisB, steps) {
    var points = [];

    for (var i = 0; i <= steps; i++) {
      var t = 2 * Math.PI * i / steps;

      points.push(
        add3(
          center,
          add3(
            scale3(axisA, Math.cos(t)),
            scale3(axisB, Math.sin(t))
          )
        )
      );
    }

    return points;
  }

  function makeEllipsoidSurfacePoints(center, axes, latSteps, lonSteps) {
    var points = [];

    latSteps = latSteps || 12;
    lonSteps = lonSteps || 36;

    for (var i = 0; i <= latSteps; i++) {
      var theta = Math.PI * i / latSteps;
      var st = Math.sin(theta);
      var ct = Math.cos(theta);

      for (var j = 0; j < lonSteps; j++) {
        var phi = 2 * Math.PI * j / lonSteps;
        var cp = Math.cos(phi);
        var sp = Math.sin(phi);

        points.push(
          add3(
            center,
            add3(
              add3(
                scale3(axes[0], st * cp),
                scale3(axes[1], st * sp)
              ),
              scale3(axes[2], ct)
            )
          )
        );
      }
    }

    return points;
  }

  function convexHull2D(points) {
    var pts = points.filter(function (p) {
      return isFinite(p.x) && isFinite(p.y);
    }).slice();

    pts.sort(function (a, b) {
      if (a.x !== b.x) {
        return a.x - b.x;
      }

      return a.y - b.y;
    });

    var unique = [];

    pts.forEach(function (p) {
      var last = unique[unique.length - 1];

      if (
        !last ||
        Math.abs(last.x - p.x) > 1e-7 ||
        Math.abs(last.y - p.y) > 1e-7
      ) {
        unique.push(p);
      }
    });

    if (unique.length <= 2) {
      return unique;
    }

    function cross(o, a, b) {
      return (
        (a.x - o.x) * (b.y - o.y) -
        (a.y - o.y) * (b.x - o.x)
      );
    }

    var lower = [];

    unique.forEach(function (p) {
      while (
        lower.length >= 2 &&
        cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
      ) {
        lower.pop();
      }

      lower.push(p);
    });

    var upper = [];

    for (var i = unique.length - 1; i >= 0; i--) {
      var p = unique[i];

      while (
        upper.length >= 2 &&
        cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
      ) {
        upper.pop();
      }

      upper.push(p);
    }

    lower.pop();
    upper.pop();

    return lower.concat(upper);
  }

  /*
    Smooth shading profiles for the 3D shaded mode.

    The earlier gradients had only four stops joined linearly; the kinks
    between them showed as visible rings (Mach bands), most strongly on
    very saturated colors such as pure green. These profiles sample a
    smooth curve at many stops instead:
    - reflectance: white specular highlight, a Gaussian around the light
      point (0 = matte, 1 = default, 1.5 = glossy)
    - shading: darkening toward the far side, a smoothstep (0 = flat)
  */
  function mixHexColor(a, b, t) {
    if (CIFLord.Elements && CIFLord.Elements.mixHex) {
      return CIFLord.Elements.mixHex(a, b, t);
    }

    return a;
  }

  function smoothStep(e0, e1, x) {
    var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));

    return t * t * (3 - 2 * t);
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  /*
    Surface model shared by spheres and bond cylinders.

    highlightSize: width of the white specular highlight relative to the
      default (1 = broad, soft satin look; ~0.3 = small, sharp spot as in
      Diamond's presentation style). Smaller spots get a stronger peak.
    diffuse: how the lit color darkens away from the light
      "even"    nearly linear from the light point (t^1.2): no flat center,
                so no disk/ring on bright saturated colors (yellow, green);
      "lambert" classic diffuse (cosine) falloff: broad evenly lit center,
                darkening mainly toward the rim (Diamond-like).
  */
  function highlightProfile(highlightSize, baseWidth, baseAmp) {
    var size = Number(highlightSize);

    if (!isFinite(size) || size <= 0) {
      size = 1;
    }

    return {
      width: Math.max(0.035, baseWidth * size),
      amp: size < 1 ? Math.min(1, baseAmp + (1 - baseAmp) * (1 - size)) : baseAmp
    };
  }

  /* x: 0 at the light, 1 at the dark edge */
  function diffuseDarkness(x, diffuse) {
    x = Math.max(0, x);

    if (diffuse === "lambert") {
      var u = Math.min(1, x);
      return 1 - Math.sqrt(1 - u * u);
    }

    return Math.pow(x, 1.2);
  }

  function hexRgb(hex) {
    var h = String(hex || "").replace("#", "");

    if (h.length === 3) {
      h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    }

    var n = parseInt(h, 16);

    if (!isFinite(n) || h.length !== 6) {
      return [128, 128, 128];
    }

    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbHex(c) {
    return "#" + c.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length < 2 ? "0" + s : s;
    }).join("");
  }

  /*
    "lambert" surface color, modeled on Diamond (measured on Diamond 3
    presentation pictures):
    - diffuse light multiplies the base color and clips per channel, so a
      saturated color stays saturated (#ff0000 stays pure red over most of
      the ball, mid-grey rises to ~1.27 x) and black stays black;
    - the white specular highlight is weaker on dark surfaces: a black
      bond shows at most a faint dark-grey line (~0.18 of a grey bond's).
  */
  function lambertSurfaceColor(base, lift, light, dark) {
    var c = hexRgb(base);
    var k = 1 + Math.max(0, lift);
    var value = Math.max(c[0], c[1], c[2]) / 255;
    var spec = clamp01(light) * (0.18 + 0.82 * Math.min(1, value / 0.5));
    var keep = 1 - clamp01(dark);

    /* clip after the whole diffuse term, then add the highlight on top */
    return rgbHex(c.map(function (v) {
      var lit = Math.min(255, v * k * keep);

      return lit + (255 - lit) * spec;
    }));
  }

  /* Stops for a sphere's radial gradient (offset 0 = light point, 1 = far rim). */
  function sphereGradientStops(base, shading, reflectance, highlightSize, diffuse) {
    var stops = [];
    var n = 64;
    var hl = highlightProfile(highlightSize, 0.35, 0.65);

    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var light = clamp01(hl.amp * reflectance * Math.exp(-(t / hl.width) * (t / hl.width)));
      /*
        "even": darkening starts at the light point with a nearly linear
        slope, so there is no flat base for the highlight to sit on (a flat
        base plus a narrow peak is read as a disk with a ring).
        "lambert": cosine falloff; t = 0.8 is about the rim for a frontal
        light (the gradient radius is 1.4 ball radii).
      */
      var dark = diffuse === "lambert"
        ? clamp01(0.45 * shading * diffuseDarkness(t / 0.8, "lambert"))
        : clamp01(0.44 * shading * diffuseDarkness(t, "even"));
      /*
        Lambert also lifts the lit side above the base color (diffuse light,
        cosine falloff), as Diamond does: about 1.27 x base at the light
        point for a mid-grey.
      */
      var lift = diffuse === "lambert"
        ? 0.27 * shading * (1 - diffuseDarkness(t / 0.8, "lambert"))
        : 0;
      var color = diffuse === "lambert"
        ? lambertSurfaceColor(base, lift, light, dark)
        : mixHexColor(mixHexColor(base, "#ffffff", clamp01(light + lift)), "#000000", dark);

      stops.push({ offset: t, color: color });
    }

    return stops;
  }

  /*
    Stops across a bond cylinder (offset 0 = lit edge, 1 = far edge).
    highlightAt: position of the highlight; litDark/farDark: edge darkness.
  */
  function cylinderGradientStops(base, highlightAt, litDark, farDark, shading, reflectance, highlightSize, diffuse) {
    var stops = [];
    var n = 48;
    var hl = highlightProfile(highlightSize, 0.25, 0.55);

    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var d = (t - highlightAt) / hl.width;
      var light = clamp01(hl.amp * reflectance * Math.exp(-d * d));
      /* darkening from the highlight line toward both edges */
      var edge = t < highlightAt
        ? litDark * diffuseDarkness((highlightAt - t) / Math.max(highlightAt, 1e-6), diffuse)
        : farDark * diffuseDarkness((t - highlightAt) / Math.max(1 - highlightAt, 1e-6), diffuse);
      var dark = clamp01(edge * shading * (diffuse === "lambert" ? 1.3 : 1));
      var lift = 0;

      if (diffuse === "lambert") {
        var across = t < highlightAt
          ? (highlightAt - t) / Math.max(highlightAt, 1e-6)
          : (t - highlightAt) / Math.max(1 - highlightAt, 1e-6);
        lift = 0.27 * shading * (1 - diffuseDarkness(across, "lambert"));
      }

      var color = diffuse === "lambert"
        ? lambertSurfaceColor(base, lift, light, dark)
        : mixHexColor(mixHexColor(base, "#ffffff", clamp01(light + lift)), "#000000", dark);

      stops.push({ offset: t, color: color });
    }

    return stops;
  }

  function gradientStopsSvg(stops) {
    return stops.map(function (s) {
      return "<stop offset=\"" + s.offset.toFixed(3) + "\" stop-color=\"" + s.color + "\"/>";
    }).join("");
  }

  /*
    Ball & stick: an isotropic sphere with the element's ball radius (Å),
    expressed as three equal axes so every ellipsoid code path (silhouette,
    bond clipping, label clearance, fill modes) works unchanged.
  */
  function ballAxesForAtom(atom, ballScale) {
    var r = (CIFLord.Elements && CIFLord.Elements.ballRadiusForElement
      ? CIFLord.Elements.ballRadiusForElement(atom.element)
      : 0.35) * (ballScale > 0 ? ballScale : 1);

    return [
      [r, 0, 0],
      [0, r, 0],
      [0, 0, r]
    ];
  }

  function collectDrawingPoints(model, fragment, options) {
    var probability = options.probability || 50;
    var visualScale = options.ellipsoidScale || 1;
    var points = [];

    fragment.atoms.forEach(function (atom) {
      points.push(atom.cart);

      var asBall = options.ballMode ||
        (options.carbonAsBalls && (atom.element === "C" || atom.element === "H"));
      var axes = asBall
        ? ballAxesForAtom(atom, options.ballScale)
        : ellipsoidAxes(model, atom, probability, visualScale);

      if (!axes) {
        var isoR = isotropicSphereRadiusAngstrom(atom, probability, visualScale);

        if (isoR != null) {
          axes = [
            [isoR, 0, 0],
            [0, isoR, 0],
            [0, 0, isoR]
          ];
        }
      }

      if (axes) {
        /*
          Include sampled ellipsoid surface for correct bounding box of
          the filled projected silhouette.
        */
        makeEllipsoidSurfacePoints(atom.cart, axes, 12, 36).forEach(function (p) {
          points.push(p);
        });

        [
          [axes[0], axes[1]],
          [axes[0], axes[2]],
          [axes[1], axes[2]]
        ].forEach(function (pair) {
          makeRingPoints(atom.cart, pair[0], pair[1], 48).forEach(function (p) {
            points.push(p);
          });
        });
      }
    });

    return points;
  }

  function makeSvg(fragment, options) {
    options = options || {};

    var model = options.model || fragment.model;

    /*
      If called through public API, attach model to fragment externally.
    */
    if (!model && fragment._model) {
      model = fragment._model;
    }

    if (!model) {
      model = fragment.model;
    }

    if (!model) {
      throw new Error("Internal error: model missing for SVG generation.");
    }

    var width = options.width || 1100;
    var height = options.height || 800;
    var margin = options.margin || 55;
    var probability = options.probability || 50;
    var ellipsoidScale = options.ellipsoidScale || 1;
    var showLabels = options.showLabels !== false;
    var optimizeLabels = options.optimizeLabels !== false;
    var labelFontSize = options.labelFontSize || 14;
    var labelPadding = options.labelPadding == null ? 2.5 : options.labelPadding;
    var labelGap = options.labelGap == null ? 4 : options.labelGap;
    
    /*
      Negative value lets labels come closer to the ellipsoid outline.
      More negative = closer.
      Try -4, -6, -8.
    */
    var labelAtomClearance = options.labelAtomClearance == null ? -6 : options.labelAtomClearance;
    var labelHaloWidth = options.labelHaloWidth || 3.5;
    var labelLeaderLines = options.labelLeaderLines === true;

    /*
      If false, only front-facing ORTEP ring segments are drawn.
      Projection convention in this renderer:
      smaller z = closer to viewer.
    */
    var showBackfaces = options.showBackfaces === true;

    /*
      ORTEP/Mercury-like display parameters.
      You may tune these later from UI if desired.
    */
    /*
      Heavier ORTEP-like display parameters.
    */
    /*
      Plot background ("paper"): white, or dark when options.plotBackground
      is "dark". Default ink colors follow the paper.
    */
    /* Atom model: "ellipsoids" (ORTEP, default) or "balls" (ball & stick). */
    var ballMode = options.atomModel === "balls";

    /*
      Ellipsoid mode only: draw C and H as plain balls (scheme radius) and
      keep ellipsoids for all other atoms, as in Diamond "sd-standard".
    */
    var carbonAsBalls = !ballMode && options.carbonAsBalls === true;

    /*
      Ball mode only: draw the three principal circles on the balls
      (Diamond style 2 "ball with lines"); C and H stay plain balls
      (Diamond style 1) unless "Inner lines on C atoms" is set for C.
    */
    var ballLines = ballMode && options.ballLines === true;

    function ballHasLines(atom) {
      return ballLines &&
        atom.element !== "H" &&
        (atom.element !== "C" || options.innerLinesOnCarbon === true);
    }

    function drawsAsBall(atom) {
      return ballMode || (carbonAsBalls && (atom.element === "C" || atom.element === "H"));
    }
    var ballScale = Number(options.ballScale);

    if (!isFinite(ballScale) || ballScale <= 0) {
      ballScale = 1;
    }

    var darkPlot = options.plotBackground === "dark";
    var paper = darkPlot ? "#161b26" : "#ffffff";

    currentDarkPaper = darkPlot ? paper : null;

    var bondColor = options.bondColor || (darkPlot ? "#e5e7eb" : "#111111");

    /*
      Atom fill mode:
      - "light":  classic ORTEP, pale tint of the element color (original look)
      - "solid":  full element color
      - "shaded": 3D look, radial gradient with highlight (light from top left)
    */
    var fillMode = ["solid", "shaded", "toon", "toonLight"].indexOf(options.fillMode) >= 0
      ? options.fillMode
      : "light";
    var toonInk = darkPlot ? "#e8eaed" : "#1a1a1a";

    /*
      Bond colors:
      - options.bondColorCustom: color of one-color bonds (empty = auto,
        black on white / light grey on dark)
      - options.metalBondMode: "same" (default) | "color" | "dashed";
        bonds to a metal atom get options.metalBondColor and, with "dashed",
        a dashed line. A manual per-bond style override still wins.
    */
    function isHexColor(value) {
      return /^#[0-9a-fA-F]{6}$/.test(String(value || ""));
    }

    function hexLuminance(hex) {
      var n = parseInt(String(hex).slice(1), 16);

      return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    }

    var customMonoBondColor = isHexColor(options.bondColorCustom) ? options.bondColorCustom : null;
    var metalBondMode = ["color", "dashed"].indexOf(options.metalBondMode) >= 0 ? options.metalBondMode : "same";
    var metalBondColor = isHexColor(options.metalBondColor) ? options.metalBondColor : "#000000";

    /* Keep very dark metal-bond colors visible on a dark plot. */
    if (darkPlot && hexLuminance(metalBondColor) < 0.25) {
      metalBondColor = "#e5e7eb";
    }

    /*
      Cartoon modes:
      - "toon":      full element color, black ink outline
      - "toonLight": the colors of the light (classic ORTEP) mode - pale
                     fill, outlines in the element color - drawn in the
                     cartoon shape (hard shadow band, highlight, thick outline)
    */
    var isToon = fillMode === "toon" || fillMode === "toonLight";

    /*
      Light for the 3D shaded and cartoon modes.
      options.lightX / options.lightY: where the light sits on a unit disk
      seen from the viewer (screen space, y grows downward). (0, 0) is light
      from the front; the rim (|l| = 1) is grazing light from the side.
      Default (-0.51, -0.66): from the upper left, in front of the plane.
      options.shadingStrength: 0 (flat) … 1 (default) … 1.5 (strong).
    */
    var lightX = Number(options.lightX);
    var lightY = Number(options.lightY);

    if (!isFinite(lightX) || !isFinite(lightY)) {
      lightX = -0.51;
      lightY = -0.66;
    }

    var lightLength = Math.sqrt(lightX * lightX + lightY * lightY);

    if (lightLength > 1) {
      lightX /= lightLength;
      lightY /= lightLength;
      lightLength = 1;
    }
    var shadingStrength = Number(options.shadingStrength);

    if (!isFinite(shadingStrength) || shadingStrength < 0) {
      shadingStrength = 1;
    }

    /* Strength of the white highlight (specular), independent of shading. */
    var reflectance = Number(options.reflectance);

    if (!isFinite(reflectance) || reflectance < 0) {
      reflectance = 1;
    }

    /* Separate highlight strength for bond cylinders. */
    var bondReflectance = Number(options.bondReflectance);

    if (!isFinite(bondReflectance) || bondReflectance < 0) {
      bondReflectance = reflectance;
    }

    /* Highlight size (1 = default broad highlight) and diffuse falloff. */
    var highlightSize = Number(options.highlightSize);

    if (!isFinite(highlightSize) || highlightSize <= 0) {
      highlightSize = 1;
    }

    var diffuseMode = options.diffuseMode === "lambert" ? "lambert" : "even";

    function shade(t) {
      return Math.max(0, Math.min(1, t * shadingStrength));
    }

    function f3(v) {
      return v.toFixed(3);
    }
    var toonCount = 0;
    /*
      Ellipsoid style (inner lines):
      - "principal": principal ellipses, front halves (original look)
      - "octant":    principal ellipses + shaded cut-away front octant (classic ORTEP)
      - "axes":      principal axes as lines through the ellipsoid
      - "outline":   boundary only, no inner lines
    */
    var ellipsoidStyle = ["principal", "octant", "axes", "outline"].indexOf(options.ellipsoidStyle) >= 0
      ? options.ellipsoidStyle
      : "principal";
    var innerLinesOnCarbon = options.innerLinesOnCarbon === true;
    var gradientPrefix = "og" + Math.random().toString(36).slice(2, 8) + "-";
    var gradientDefs = {};

    function mixColor(a, b, t) {
      if (CIFLord.Elements && CIFLord.Elements.mixHex) {
        return CIFLord.Elements.mixHex(a, b, t);
      }

      return a;
    }

    function atomBaseColor(style) {
      return style.baseColor || style.stroke || "#808080";
    }

    /*
      Line and label color: "element" (default, derived from the element
      color) or "ink" (black on white, light grey on a dark plot).
    */
    var inkColor = darkPlot ? "#e5e7eb" : "#000000";
    var lineInk = options.lineColorMode === "ink";
    var labelInk = options.labelColorMode === "ink";

    function atomOutlineColor(style) {
      if (fillMode === "toon") {
        return toonInk;
      }

      if (lineInk) {
        return inkColor;
      }

      if (fillMode === "toonLight") {
        return style.stroke || "#333333";
      }

      if (fillMode === "light") {
        return style.stroke || "#333333";
      }

      return mixColor(atomBaseColor(style), "#000000", 0.55);
    }

    function atomFillColor(style, isotropic) {
      if (fillMode === "solid") {
        return atomBaseColor(style);
      }

      if (fillMode === "shaded") {
        var base = atomBaseColor(style);
        /* per-atom reflectance (manual override) gets its own gradient */
        var atomRefl = typeof style.reflectanceOverride === "number" ? style.reflectanceOverride : reflectance;
        var id = gradientPrefix + base.replace("#", "") +
          (atomRefl !== reflectance ? "r" + Math.round(atomRefl * 100) : "");

        if (!gradientDefs[id]) {
          gradientDefs[id] =
            "<radialGradient id=\"" + id + "\"" +
              " cx=\"" + f3(0.5 + 0.2 * lightX) + "\" cy=\"" + f3(0.5 + 0.2 * lightY) + "\" r=\"0.7\"" +
              " fx=\"" + f3(0.5 + 0.35 * lightX) + "\" fy=\"" + f3(0.5 + 0.35 * lightY) + "\">" +
              gradientStopsSvg(sphereGradientStops(base, shadingStrength, atomRefl, highlightSize, diffuseMode)) +
            "</radialGradient>";
        }

        return "url(#" + id + ")";
      }

      if (isotropic) {
        return style.isoFill || paper;
      }

      return style.fill || "#f5f5f5";
    }
    var bondHaloColor = options.bondHaloColor || paper;
    var twoColoredBonds = options.twoColoredBonds === true;

    /*
      Bond shadows are enabled by default.
      Dashed bonds still suppress shadows separately below.
    */
    var bondShadows = options.bondShadows !== false;

    /*
      Zero bond gap removes the white bond halo and clips the bond core
      exactly at the atom/ellipsoid boundary.
    */
    var zeroBondGap = options.zeroBondGap === true;

    /*
      Main bond thickness.
      Increase this for very bold ORTEP bonds.
    */
    var bondWidth = options.bondWidth || 3.4;

    /*
      White outline around bonds.
      This creates the hidden-line / foreground-cutout effect.
    */
    var bondHaloWidth = options.bondHaloWidth || 9.0;

    /*
      Bonds should stop at the visible atom/ellipsoid boundary.
      Positive value creates a tiny clean gap so antialiasing does not bleed
      into the filled ellipsoid.
    */
    var bondAtomGap = options.bondAtomGap == null ? 1.2 : options.bondAtomGap;

    /*
      Subtle grey offset underlay.
      Gives bonds a slightly shaded, printed-ORTEP look.
    */
    //var bondShadowColor = options.bondShadowColor || "#9ca3af";
    var bondShadowColor = options.bondShadowColor || (darkPlot ? "#05070b" : "#d1d5db");
    var bondShadowWidth = options.bondShadowWidth || 4.4;
    var bondShadowDx = options.bondShadowDx || 0.75;
    var bondShadowDy = options.bondShadowDy || 0.75;

    /*
    Global fallback values. Element-specific values below override these.
    */
    var ellipsoidLineWidth = options.ellipsoidLineWidth || 1.35;
    var hydrogenEllipsoidLineWidth = options.hydrogenEllipsoidLineWidth || 0.7;
    var atomFallbackLineWidth = options.atomFallbackLineWidth || 1.25;

    /*
      Display options.

      These options are renderer-side on purpose, so the ORTEP engine can
      later be reused inside CIFLord Web with a different UI.

      displayOptions = {
        showHydrogen: true,

        labelCarbon: false,
        labelHydrogen: false,

        atomOverrides: {
          atomKey: {
            show: null | true | false,
            label: null | true | false
          }
        },

        bondOverrides: {
          bondKey: {
            show: null | true | false
          }
        }
      }
    */
    var displayOptions = options.displayOptions || {};
    var atomOverrides = displayOptions.atomOverrides || {};
    var bondOverrides = displayOptions.bondOverrides || {};

    var hydrogenBonds = options.hydrogenBonds || [];

    var allAtoms = fragment.atoms || [];
    var allBonds = fragment.bonds || [];

    var atomElementByKey = {};

    allAtoms.forEach(function (a) {
      atomElementByKey[a.key] = a.element;
    });

    var hydrogenBondedToCarbon = {};

    allBonds.forEach(function (bond) {
      var el1 = atomElementByKey[bond.atom1Key];
      var el2 = atomElementByKey[bond.atom2Key];

      if (el1 === "H" && el2 === "C") {
        hydrogenBondedToCarbon[bond.atom1Key] = true;
      }

      if (el2 === "H" && el1 === "C") {
        hydrogenBondedToCarbon[bond.atom2Key] = true;
      }
    });

    function isHeteroatomHydrogen(atom) {
      return atom.element === "H" && !hydrogenBondedToCarbon[atom.key];
    }

    function atomOverrideFor(atom) {
      return atomOverrides[atom.key] || {};
    }

    function bondKey(bond) {
      return [bond.atom1Key, bond.atom2Key].sort().join("::");
    }

    function bondOverrideFor(bond) {
      return bondOverrides[bondKey(bond)] || {};
    }

    /*
      Per-atom / per-bond color and opacity (manual overrides) and the
      opacity per element (element editor). An atom without its own opacity
      uses its element's; a bond without its own opacity takes the lower
      element opacity when both of its atoms have one (C-C fades with C,
      C-N only if N has an element opacity too). An individual
      atom opacity does not change its bonds ("+ bonds" selects them too).
      Labels follow their atom.
    */
    var elementOpacities = options.elementOpacity && typeof options.elementOpacity === "object"
      ? options.elementOpacity
      : {};

    function elementOpacity(element) {
      var v = Number(elementOpacities[element]);

      return isFinite(v) && v > 0 ? Math.max(0.05, Math.min(1, v)) : 1;
    }

    function validColor(value) {
      return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : "";
    }

    function validOpacity(value) {
      var v = Number(value);

      return value !== undefined && value !== null && value !== "" && isFinite(v)
        ? Math.max(0.05, Math.min(1, v))
        : null;
    }

    function validReflectance(value) {
      var v = Number(value);

      return value !== undefined && value !== null && value !== "" && isFinite(v)
        ? Math.max(0, Math.min(1.5, v))
        : null;
    }

    function styleForAtom(atom) {
      var ov = atomOverrideFor(atom);
      var color = validColor(ov.color);
      var refl = validReflectance(ov.reflectance);
      var style;

      if (color && CIFLord.Elements && CIFLord.Elements.styleForElementColor) {
        style = CIFLord.Elements.styleForElementColor(atom.element, color);

        if (currentDarkPaper && CIFLord.Elements.adaptStyleForDark) {
          style = CIFLord.Elements.adaptStyleForDark(style, currentDarkPaper);
        }
      } else {
        style = styleForElement(atom.element);
      }

      /* copy: element styles can be shared objects */
      return refl === null ? style : Object.assign({}, style, { reflectanceOverride: refl });
    }

    function atomOpacity(atom) {
      var own = validOpacity(atomOverrideFor(atom).opacity);

      return own === null ? elementOpacity(atom.element) : own;
    }

    function bondOpacity(bond, a, b) {
      var own = validOpacity(bondOverrideFor(bond).opacity);

      if (own !== null) {
        return own;
      }

      /* only when both elements have an element opacity (C-C, not C-N) */
      var oa = a ? elementOpacity(a.element) : 1;
      var ob = b ? elementOpacity(b.element) : 1;

      return oa < 1 && ob < 1 ? Math.min(oa, ob) : 1;
    }

    function withOpacity(svgText, opacity) {
      return opacity < 0.999 && svgText
        ? "<g opacity=\"" + opacity.toFixed(3) + "\">" + svgText + "</g>"
        : svgText;
    }

    function isMetalElement(element) {
      if (CIFLord.Elements && CIFLord.Elements.isMetal) {
        return CIFLord.Elements.isMetal(element);
      }
    
      return false;
    }

    function atomVisible(atom) {
      var override = atomOverrideFor(atom);

      /*
        Individual atom visibility overrides global hydrogen visibility.
      */
      if (override.show === true) {
        return true;
      }

      if (override.show === false) {
        return false;
      }

      if (atom.element === "H" && displayOptions.showHydrogen === false) {
        if (displayOptions.showHeteroatomHydrogen && isHeteroatomHydrogen(atom)) {
          return true;
        }

        return false;
      }

      return true;
    }

    function atomLabelVisible(atom) {
      var override = atomOverrideFor(atom);

      if (!atomVisible(atom)) {
        return false;
      }

      /*
        Individual label override wins over global label settings.
      */
      if (override.label === true) {
        return true;
      }

      if (override.label === false) {
        return false;
      }

      /*
        Global label policy:
        - metals are labelled
        - hetero atoms are labelled
        - carbon labels are optional
        - hydrogen labels are optional
      */
      if (isMetalElement(atom.element)) {
        return true;
      }

      if (atom.element === "C") {
        return !!displayOptions.labelCarbon;
      }

      if (atom.element === "H") {
        return !!displayOptions.labelHydrogen;
      }

      return true;
    }

    var atoms = allAtoms.filter(atomVisible);

    var visibleAtomKeys = {};

    atoms.forEach(function (atom) {
      visibleAtomKeys[atom.key] = true;
    });

    var visibleBonds = allBonds.filter(function (bond) {
      var aVisible = !!visibleAtomKeys[bond.atom1Key];
      var bVisible = !!visibleAtomKeys[bond.atom2Key];

      /*
        If one atom is hidden, the bond must disappear too.
      */
      if (!aVisible || !bVisible) {
        return false;
      }

      var override = bondOverrideFor(bond);

      if (override.show === false) {
        return false;
      }

      if (override.show === true) {
        return true;
      }

      return true;
    });

    /*
      Hapto coordination drawn via the ring centroid.

      options.haptoRings: [{ cg: n, labels: [ring atom labels] }] for planar
      rings without metal (from the Cg / pi calculation). A metal bonded to
      >= 3 atoms of one ring copy in this fragment gets a single M-Cg bond
      to a small centroid dot instead of the individual M-C bonds.
    */
    var haptoGroups = [];

    if (options.haptoMode !== "individual" && (options.haptoRings || []).length) {
      var fragNeighbors = {};
      var fragAtomByKey = {};

      atoms.forEach(function (atom) {
        fragAtomByKey[atom.key] = atom;
        fragNeighbors[atom.key] = [];
      });

      visibleBonds.forEach(function (bond) {
        if (fragNeighbors[bond.atom1Key] && fragNeighbors[bond.atom2Key]) {
          fragNeighbors[bond.atom1Key].push(bond.atom2Key);
          fragNeighbors[bond.atom2Key].push(bond.atom1Key);
        }
      });

      var haptoHidden = {};

      atoms.forEach(function (metal) {
        if (!isMetalElement(metal.element)) {
          return;
        }

        options.haptoRings.forEach(function (ring) {
          var inRing = {};

          ring.labels.forEach(function (l) {
            inRing[l] = true;
          });

          var bondedToMetal = fragNeighbors[metal.key].filter(function (k) {
            var a = fragAtomByKey[k];
            return a && inRing[a.label] && !isMetalElement(a.element);
          });

          if (bondedToMetal.length < 3) {
            return;
          }

          /* split into ring copies: connected atoms with ring labels */
          var assigned = {};

          bondedToMetal.forEach(function (startKey) {
            if (assigned[startKey]) {
              return;
            }

            var component = [];
            var queue = [startKey];
            assigned[startKey] = true;

            while (queue.length) {
              var k = queue.shift();
              component.push(k);

              fragNeighbors[k].forEach(function (n) {
                var a = fragAtomByKey[n];

                if (!assigned[n] && a && inRing[a.label] && !isMetalElement(a.element)) {
                  assigned[n] = true;
                  queue.push(n);
                }
              });
            }

            var bondedInCopy = bondedToMetal.filter(function (k2) {
              return component.indexOf(k2) >= 0;
            });

            /*
              Hapto coordination binds neighboring ring atoms (eta-3 ... eta-6).
              Keep only the largest run of metal-bonded atoms that are bonded
              to each other; a macrocycle binding the metal through separate
              donor atoms (e.g. N, N, C, C of a planar tetradentate ligand)
              is not a hapto ring.
            */
            var isBondedHere = {};
            var seenRun = {};
            var bondedHere = [];

            bondedInCopy.forEach(function (k2) {
              isBondedHere[k2] = true;
            });

            bondedInCopy.forEach(function (startKey2) {
              if (seenRun[startKey2]) {
                return;
              }

              var run = [];
              var runQueue = [startKey2];
              seenRun[startKey2] = true;

              while (runQueue.length) {
                var rk = runQueue.shift();
                run.push(rk);

                fragNeighbors[rk].forEach(function (n2) {
                  if (isBondedHere[n2] && !seenRun[n2]) {
                    seenRun[n2] = true;
                    runQueue.push(n2);
                  }
                });
              }

              if (run.length > bondedHere.length) {
                bondedHere = run;
              }
            });

            if (bondedHere.length < 3) {
              return;
            }

            var c = [0, 0, 0];

            component.forEach(function (k2) {
              var p = fragAtomByKey[k2].cart;
              c[0] += p[0] / component.length;
              c[1] += p[1] / component.length;
              c[2] += p[2] / component.length;
            });

            haptoGroups.push({
              metal: metal,
              ringAtom: fragAtomByKey[component[0]],
              cg: ring.cg,
              cart: c
            });

            bondedHere.forEach(function (k2) {
              haptoHidden[metal.key + "|" + k2] = true;
              haptoHidden[k2 + "|" + metal.key] = true;
            });
          });
        });
      });

      if (haptoGroups.length) {
        visibleBonds = visibleBonds.filter(function (bond) {
          return !haptoHidden[bond.atom1Key + "|" + bond.atom2Key];
        });
      }
    }

    var renderFragment = {
      atoms: atoms,
      bonds: visibleBonds,
      _model: fragment._model || model
    };

    var viewState = options.viewState || makeViewState(renderFragment, {
      probability: probability,
      ellipsoidScale: ellipsoidScale,
      model: model
    });

    var bestView = {
      view: viewState.view,
      center: viewState.center
    };

    var drawingPoints = collectDrawingPoints(model, renderFragment, {
      probability: probability,
      ellipsoidScale: ellipsoidScale,
      ballMode: ballMode,
      carbonAsBalls: carbonAsBalls,
      ballScale: ballScale
    });

    if (!drawingPoints.length) {
      drawingPoints = [[0, 0, 0]];
    }

    var projectedDrawing = drawingPoints.map(function (p) {
      return projectPoint(p, bestView.view, bestView.center);
    });

    var bbox = projectedBBox(projectedDrawing);

    if (bbox.width < 1e-8) {
      bbox.width = 1;
      bbox.maxX = bbox.minX + 1;
    }

    if (bbox.height < 1e-8) {
      bbox.height = 1;
      bbox.maxY = bbox.minY + 1;
    }

    var fitScale = Math.min(
      (width - 2 * margin) / bbox.width,
      (height - 2 * margin) / bbox.height
    );

    /*
      Projection scale:
      - default: auto-fit molecule into the fixed SVG canvas
      - fixedDrawingScale: use user-defined px/Å scale while keeping
        the SVG canvas size unchanged.

      In fixed mode, smaller moieties naturally get more white space and
      larger moieties may approach or exceed the canvas boundary. This is
      intentional for comparable figures.
    */
    var scale = fitScale;

    if (options.fixedDrawingScale === true) {
      var requestedScale = Number(options.projectionScale);

      if (isFinite(requestedScale) && requestedScale > 0) {
        scale = requestedScale;
      }
    }

    /*
      Automatic style scaling.

      The molecular coordinates are fitted to the SVG by `scale`.
      Small fragments get a large projection scale; large fragments get a
      smaller projection scale.

      The automatic factor keeps visual stroke widths useful across different
      molecular sizes. User controls are now separated into:
      - bondWidth for bonds, halos, and shadows
      - ortepLineScale for ellipsoid and fallback atom outline lines
    */
    var referenceProjectionScale = options.referenceProjectionScale || 90;

    /*
      Size-adaptive styling.

      Bonds have a physical thickness in Ångström (options.bondWidthAngstrom),
      so they keep the same proportion to the ellipsoids for small and large
      structures alike: pixel width = Å thickness × projection scale (px/Å).

      Line work (ellipsoid rings, outlines) scales with the same factor
      relative to the reference scale, with a floor so lines do not vanish
      on very large structures. Halo and shadow margins follow as well.
    */
    var relativeScale = Math.max(scale, 1e-6) / referenceProjectionScale;

    var bondWidthAngstrom = Number(options.bondWidthAngstrom);
    var userBondWidth;

    if (isFinite(bondWidthAngstrom) && bondWidthAngstrom > 0) {
      userBondWidth = bondWidthAngstrom * scale;
    } else {
      /* Legacy pixel value (options.bondWidth) at the reference scale. */
      var legacyBondWidth = Number(options.bondWidth);

      if (!isFinite(legacyBondWidth) || legacyBondWidth <= 0) {
        legacyBondWidth = 3.4;
      }

      userBondWidth = legacyBondWidth * relativeScale;
    }

    var baseBondWidth = 3.4;
    var baseHaloExtra = Math.max(0, bondHaloWidth - baseBondWidth);
    var baseShadowExtra = Math.max(0, bondShadowWidth - baseBondWidth);

    bondWidth = Math.max(0.8, userBondWidth);

    /*
      The halo margin around the bond scales with the drawing, but keeps a
      minimum so foreground bonds still visibly cut through background ones.
    */
    bondHaloWidth =
      bondWidth +
      Math.max(2.0, baseHaloExtra * relativeScale);

    bondShadowWidth =
      bondWidth +
      Math.max(0.5, baseShadowExtra * relativeScale);

    var shadowOffsetScale = Math.max(0.6, Math.min(3, relativeScale));

    bondShadowDx *= shadowOffsetScale;
    bondShadowDy *= shadowOffsetScale;

    /*
      Halo and shadow sizes in Å (sliders), like the bond width:
      halo = margin on each side of the bond, shadow = offset in x and y
      (the shadow is wider than the bond by 4/3 of the offset, as before).
      Small floors keep them visible on very large structures.
    */
    var haloAngstrom = Number(options.haloAngstrom);
    var shadowAngstrom = Number(options.shadowAngstrom);

    if (isFinite(haloAngstrom) && haloAngstrom > 0) {
      bondHaloWidth = bondWidth + Math.max(1.0, 2 * haloAngstrom * scale);
    }

    if (isFinite(shadowAngstrom) && shadowAngstrom > 0) {
      var shadowOffset = Math.max(0.3, shadowAngstrom * scale);

      bondShadowDx = shadowOffset;
      bondShadowDy = shadowOffset;
      bondShadowWidth = bondWidth + Math.max(0.4, shadowOffset * 4 / 3);
    }

    /*
      bondAtomGap is a screen-space clipping parameter, not a general style
      scale parameter.

      Zero bond gap:
      - disables the white bond halo
      - clips the bond core exactly at the atom/ellipsoid boundary

      Otherwise:
      - with bond shadows enabled, keep only a tiny positive gap
      - with bond shadows disabled, pull the bond slightly under the filled
        ellipsoid to avoid visible white gaps
    */
    if (zeroBondGap) {
      bondAtomGap = 0;
      bondHaloWidth = 0;
    } else {
      bondAtomGap = -Math.max(0.6, bondWidth * 0.35);
    }

    /*
      ORTEP line scale controls ellipsoid ring lines and fallback atom
      outline widths. Element-specific width differences are preserved.
    */
    var userOrtepLineScale = Number(options.ortepLineScale);

    /* 0 = no outline lines at all (Diamond-like presentation pictures) */
    if (!isFinite(userOrtepLineScale) || userOrtepLineScale < 0) {
      userOrtepLineScale = 1;
    }

    /* Floor of ~0.4× keeps outlines at roughly half a pixel or more. */
    var finalOrtepLineScale = Math.max(0.38, relativeScale) * userOrtepLineScale;

    /*
      Cartoon mode draws a black ink line under each bond that is wider
      than the bond core. Widen the white halo and the grey shadow by the
      same amount so they keep their visible margin around the outline.
    */
    var toonBondInkExtra = isToon ? 5.2 * finalOrtepLineScale : 0;

    if (bondHaloWidth > 0) {
      bondHaloWidth += toonBondInkExtra;
    }

    bondShadowWidth += toonBondInkExtra;

    /*
      Labels are controlled independently by labelFontSize.
      Bond width and ORTEP line scale should not change label size.
    */
    /*
      Label size in Å (options.labelSizeAngstrom), like bonds and balls:
      labels keep their size relative to the molecule. A 6 px floor keeps
      them readable on very large structures.
    */
    var labelSizeAngstrom = Number(options.labelSizeAngstrom);

    if (isFinite(labelSizeAngstrom) && labelSizeAngstrom > 0) {
      labelFontSize = labelSizeAngstrom * scale;
    }

    labelFontSize = Math.round(Math.max(6, labelFontSize) * 10) / 10;

    var labelSizeScale = labelFontSize / 14;

    labelHaloWidth = Math.max(1.5, labelHaloWidth * labelSizeScale);
    labelPadding = Math.max(1.0, labelPadding * labelSizeScale);
    labelGap *= labelSizeScale;

    ellipsoidLineWidth *= finalOrtepLineScale;
    hydrogenEllipsoidLineWidth *= finalOrtepLineScale;
    atomFallbackLineWidth *= finalOrtepLineScale;
    
    var bboxCenterX = (bbox.minX + bbox.maxX) / 2;
    var bboxCenterY = (bbox.minY + bbox.maxY) / 2;
    
    var screenCenterX = width / 2;
    var screenCenterY = height / 2;
    
    function screenPoint(p3) {
      var p = projectPoint(p3, bestView.view, bestView.center);
    
      return {
        /*
          Handedness fix:
          (viewX, viewY, viewZ) is a right-handed basis, and the depth
          convention below defines "toward the viewer" as -viewZ. Combined
          with the necessary y-flip (SVG y grows downward), an unflipped x
          would make screen-right x screen-up = +viewZ instead of the
          required -viewZ, i.e. an odd number of reflections overall.
          That silently mirrored every chiral structure (bond lengths/
          angles/ellipsoids stayed correct, only the handedness flipped).
          Flipping x here restores screen-right x screen-up = -viewZ.
        */
        x: screenCenterX - (p.x - bboxCenterX) * scale,
        y: screenCenterY - (p.y - bboxCenterY) * scale,
    
        /*
          Important:
          In this projection convention, smaller z is closer to the viewer.
          The draw-sort below uses this convention.
        */
        z: p.z
      };
    }

    function polyline(points, stroke, strokeWidth) {
      var s = points.map(function (p) {
        var q = screenPoint(p);
        return q.x.toFixed(2) + "," + q.y.toFixed(2);
      }).join(" ");

      return "<polyline points=\"" + s +
        "\" fill=\"none\" stroke=\"" + stroke +
        "\" stroke-width=\"" + strokeWidth +
        "\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>";
    }
    
    function polylineFromScreenPoints(points, stroke, strokeWidth) {
      if (!points || points.length < 2) {
        return "";
      }

      var s = points.map(function (p) {
        return p.x.toFixed(2) + "," + p.y.toFixed(2);
      }).join(" ");

      return "<polyline points=\"" + s +
        "\" fill=\"none\" stroke=\"" + stroke +
        "\" stroke-width=\"" + strokeWidth +
        "\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>";
    }

    function ringPolylineSvg(points, stroke, strokeWidth, ringGeometry, renderBackfaces) {
      if (renderBackfaces) {
        return polyline(points, stroke, strokeWidth);
      }

      /*
        Hide the back-facing half of each ORTEP principal-section ring.

        Previously this compared each ring point's projected depth to the
        atom center's projected depth (point.z <= atomCenter.z). That test
        only coincides with true front/back visibility for a sphere. For a
        genuinely anisotropic ellipsoid, the occluding contour (where the
        ring passes from the near surface to the far surface) is where the
        ellipsoid's own surface normal is perpendicular to the view
        direction -- not where the ring crosses the atom center's depth
        plane. Large / elongated ellipsoids viewed off-axis show a visible
        gap between the two, so some inner ring arcs were dropped/kept
        incorrectly (large ellipsoids rendering with broken rings in
        default, non-backface mode).

        Fix: test visibility using the local surface normal instead of
        depth. A ring is built as:
          P(t) = center + axisA * cos(t) + axisB * sin(t)
        Because axisA and axisB are orthogonal ellipsoid principal axes,
        the outward surface normal at P(t) is proportional to:
          cos(t) / |axisA|^2 * axisA + sin(t) / |axisB|^2 * axisB
        which can be recovered from any ring point P directly, without
        needing t, since axisA _|_ axisB:
          dA = dot(P - center, axisA)
          dB = dot(P - center, axisB)
          normal ~ (dA / |axisA|^4) * axisA + (dB / |axisB|^4) * axisB
        The point is front-facing (visible) when this normal points
        toward the viewer, i.e. dot(normal, viewDir) < 0 (matches the
        "toward viewer = -viewZ" convention used in screenPoint()).
      */

      var center = ringGeometry.center;
      var axisA = ringGeometry.axisA;
      var axisB = ringGeometry.axisB;
      var viewDir = ringGeometry.viewDir;

      var aA4 = Math.pow(dot3(axisA, axisA), 2);
      var aB4 = Math.pow(dot3(axisB, axisB), 2);

      function visibility(p3) {
        var rel = sub3(p3, center);
        var dA = dot3(rel, axisA);
        var dB = dot3(rel, axisB);

        var normal = add3(
          scale3(axisA, dA / aA4),
          scale3(axisB, dB / aB4)
        );

        // Positive = front-facing / visible.
        return -dot3(normal, viewDir);
      }

      var projected = points.map(function (p) {
        var s = screenPoint(p);
        s.vis = visibility(p);
        return s;
      });

      var out = "";
      var segment = [];

      function isFront(p) {
        return p.vis >= -1e-9;
      }

      function addPoint(seg, p) {
        var last = seg[seg.length - 1];

        if (
          !last ||
          Math.abs(last.x - p.x) > 1e-6 ||
          Math.abs(last.y - p.y) > 1e-6
        ) {
          seg.push(p);
        }
      }

      function flush() {
        if (segment.length >= 2) {
          out += polylineFromScreenPoints(segment, stroke, strokeWidth);
        }

        segment = [];
      }

      for (var i = 0; i < projected.length - 1; i++) {
        var a = projected[i];
        var b = projected[i + 1];

        var af = isFront(a);
        var bf = isFront(b);

        if (af) {
          addPoint(segment, a);
        }

        /*
          If segment crosses the front/back visibility boundary,
          add an interpolated point exactly at the zero crossing
          of the visibility metric.
        */
        if (af !== bf && Math.abs(b.vis - a.vis) > 1e-12) {
          var t = a.vis / (a.vis - b.vis);

          if (t >= 0 && t <= 1) {
            var mid = {
              x: a.x + (b.x - a.x) * t,
              y: a.y + (b.y - a.y) * t
            };

            addPoint(segment, mid);
          }

          if (af && !bf) {
            flush();
          } else if (!af && bf) {
            segment = [];

            if (t >= 0 && t <= 1) {
              addPoint(segment, {
                x: a.x + (b.x - a.x) * t,
                y: a.y + (b.y - a.y) * t
              });
            }
          }
        }

        if (bf) {
          addPoint(segment, b);
        }
      }

      flush();

      return out;
    }

    function makeLineSvg(x1, y1, x2, y2, stroke, strokeWidth, lineCap, dashArray) {
      lineCap = lineCap || "round";

      var dash = dashArray
        ? " stroke-dasharray=\"" + dashArray + "\""
        : "";
    
      return "<line x1=\"" + x1 +
        "\" y1=\"" + y1 +
        "\" x2=\"" + x2 +
        "\" y2=\"" + y2 +
        "\" stroke=\"" + stroke +
        "\" stroke-width=\"" + strokeWidth +
        "\" stroke-linecap=\"" + lineCap + "\"" +
        dash +
        "/>";
    }
    
    function makeBondHitSvg(bond, x1, y1, x2, y2) {
      return "<line " +
        "data-bond-key=\"" + escapeXml(bondKey(bond)) + "\" " +
        "x1=\"" + x1 + "\" " +
        "y1=\"" + y1 + "\" " +
        "x2=\"" + x2 + "\" " +
        "y2=\"" + y2 + "\" " +
        "stroke=\"transparent\" " +
        "stroke-width=\"16\" " +
        "stroke-linecap=\"round\" " +
        "pointer-events=\"stroke\"/>";
    }
    
    function makeHydrogenBondHitSvg(hbond, x1, y1, x2, y2) {
      return "<line " +
        "data-hbond-key=\"" + escapeXml(hbond.id || "") + "\" " +
        "x1=\"" + x1 + "\" " +
        "y1=\"" + y1 + "\" " +
        "x2=\"" + x2 + "\" " +
        "y2=\"" + y2 + "\" " +
        "stroke=\"transparent\" " +
        "stroke-width=\"14\" " +
        "stroke-linecap=\"round\" " +
        "pointer-events=\"stroke\"/>";
    }
    
    function makeAtomHitSvg(atom, centerProjected) {
      var style = styleForElement(atom.element);
      var r = Math.max(12, fallbackAtomRadiusAngstrom(atom, style) * scale * 1.4);
    
      return "<circle " +
        "data-atom-key=\"" + escapeXml(atom.key) + "\" " +
        "cx=\"" + centerProjected.x.toFixed(2) + "\" " +
        "cy=\"" + centerProjected.y.toFixed(2) + "\" " +
        "r=\"" + r.toFixed(2) + "\" " +
        "fill=\"transparent\" " +
        "pointer-events=\"all\"/>";
    }

    function polygonSvg(points, fill, stroke, strokeWidth) {
      if (!points || points.length < 3) {
        return "";
      }

      var s = points.map(function (p) {
        return p.x.toFixed(2) + "," + p.y.toFixed(2);
      }).join(" ");

      return "<polygon points=\"" + s +
        "\" fill=\"" + fill +
        "\" fill-opacity=\"1\" stroke=\"" + stroke +
        "\" stroke-width=\"" + strokeWidth +
        "\" stroke-linejoin=\"round\"/>";
    }

    /*
      Cartoon (cel-shaded) atom: flat base color, one hard-edged shadow
      band toward the bottom right, a white highlight spot, thick ink outline.
    */
    function toonShapeSvg(hull, style) {
      if (!hull || hull.length < 3) {
        return "";
      }

      var toonRefl = style && typeof style.reflectanceOverride === "number" ? style.reflectanceOverride : reflectance;

      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

      hull.forEach(function (p) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      });

      var w = maxX - minX;
      var h = maxY - minY;
      var cx = (minX + maxX) / 2;
      var cy = (minY + maxY) / 2;
      var light = fillMode === "toonLight";
      var base = light ? (style.fill || "#ffffff") : atomBaseColor(style);
      var shadow = light && !darkPlot
        ? mixColor(base, style.stroke || "#333333", shade(0.3))
        : mixColor(base, "#000000", shade(0.38));
      var ink = light ? (style.stroke || "#333333") : toonInk;
      var id = gradientPrefix + "t" + (toonCount++);
      var pts = hull.map(function (p) {
        return p.x.toFixed(2) + "," + p.y.toFixed(2);
      }).join(" ");
      /* Outline thickness follows the "Line width" slider. */
      var inkWidth = 3.4 * finalOrtepLineScale;
      var r = Math.min(w, h);

      gradientDefs[id] = "<clipPath id=\"" + id + "\"><polygon points=\"" + pts + "\"/></clipPath>";

      /*
        One hard shadow band: the hull is filled dark, then the base color
        is drawn as the same hull shifted toward the light (top left),
        clipped to the atom, leaving a crescent bottom right.
      */
      var shifted = hull.map(function (p) {
        return (p.x + w * 0.27 * lightX).toFixed(2) + "," + (p.y + h * 0.27 * lightY).toFixed(2);
      }).join(" ");
      /* Highlight spot toward the light, elongated across the light direction;
         its size follows the "Highlight size" slider (1 = default). */
      var hlX = cx + w * 0.38 * lightX;
      var hlY = cy + h * 0.38 * lightY;
      var hlRot = lightLength > 0.05
        ? Math.atan2(lightY, lightX) * 180 / Math.PI + 100
        : -35;
      var bandSvg =
        "<polygon points=\"" + pts + "\" fill=\"" + shadow + "\"/>" +
        "<polygon points=\"" + shifted + "\" fill=\"" + base + "\"/>";

      return "<g clip-path=\"url(#" + id + ")\">" +
          bandSvg +
          (toonRefl > 0
            ? "<ellipse cx=\"" + hlX.toFixed(2) + "\" cy=\"" + hlY.toFixed(2) +
              "\" rx=\"" + (r * 0.16 * highlightSize).toFixed(2) + "\" ry=\"" + (r * 0.1 * highlightSize).toFixed(2) +
              "\" transform=\"rotate(" + hlRot.toFixed(1) + " " + hlX.toFixed(2) + " " + hlY.toFixed(2) + ")\"" +
              " fill=\"#ffffff\" fill-opacity=\"" + (0.9 * Math.min(1, toonRefl)).toFixed(2) + "\"/>"
            : "") +
        "</g>" +
        "<polygon points=\"" + pts + "\" fill=\"none\" stroke=\"" + ink + "\" stroke-width=\"" + inkWidth.toFixed(2) + "\" stroke-linejoin=\"round\"/>";
    }

    function filledEllipsoidSvg(atom, axes, style) {
      var hull = projectedEllipsoidHull(atom, axes);

      if (isToon) {
        return toonShapeSvg(hull, style);
      }

      return polygonSvg(
        hull,
        atomFillColor(style, false),
        atomOutlineColor(style),
        Math.max(
          0.8 * finalOrtepLineScale,
          (style.ellipsoidWidth || 1.2) * 0.75 * finalOrtepLineScale
        )
      );
    }

    /*
      Caches for projected ellipsoid silhouettes.
      They are used both for filled ellipsoid rendering and for bond clipping.
    */
    var axesCache = {};
    var projectedHullCache = {};

    /*
      For atoms without an anisotropic tensor (no _atom_site_aniso_* rows)
      that were nevertheless refined isotropically, _atom_site_U_iso_or_equiv
      already gives a proper thermal-displacement magnitude. Rather than
      drawing every such atom with the same fixed fallbackRadius, derive an
      isotropic "sphere radius" from U_iso using the same probability-level
      scaling as the anisotropic ellipsoid axes (radius = scale * sqrt(U)).
      Hydrogen atoms are excluded and keep the old fixed-radius behavior.
    */
    function isoDisplayRadiusAngstrom(atom) {
      return isotropicSphereRadiusAngstrom(atom, probability, ellipsoidScale);
    }

    function fallbackAtomRadiusAngstrom(atom, style) {
      if (drawsAsBall(atom)) {
        return ballAxesForAtom(atom, ballScale)[0][0];
      }

      var isoR = isoDisplayRadiusAngstrom(atom);

      if (isoR != null) {
        return isoR;
      }

      return style.fallbackRadius || 0.14;
    }

    function getAxesForAtom(atom) {
      if (!Object.prototype.hasOwnProperty.call(axesCache, atom.key)) {
        var axes = drawsAsBall(atom)
          ? ballAxesForAtom(atom, ballScale)
          : ellipsoidAxes(model, atom, probability, ellipsoidScale);

        if (!axes) {
          /*
            No anisotropic tensor, but a proper U_iso is available for a
            non-hydrogen atom: treat it as a perfectly round "ellipsoid"
            (all three axes equal) so it gets the same filled-sphere +
            octant ring-line rendering as a genuine ADP, rather than a
            flat 2D fallback circle. Any orthonormal basis gives the same
            projected silhouette for a sphere, so the world axes work.
          */
          var isoR = isoDisplayRadiusAngstrom(atom);

          if (isoR != null) {
            axes = [
              [isoR, 0, 0],
              [0, isoR, 0],
              [0, 0, isoR]
            ];
          }
        }

        axesCache[atom.key] = axes || null;
      }

      return axesCache[atom.key];
    }

    function projectedEllipsoidHull(atom, axes) {
      if (!axes) {
        return null;
      }

      if (!projectedHullCache[atom.key]) {
        var surface = makeEllipsoidSurfacePoints(atom.cart, axes, 14, 42);

        var projected = surface.map(function (p) {
          return screenPoint(p);
        });

        projectedHullCache[atom.key] = convexHull2D(projected);
      }

      return projectedHullCache[atom.key];
    }

    function segmentIntersectionParameter(p, q, a, b) {
      /*
        Returns t for:
          p + t * (q - p)
        if the segment p-q intersects segment a-b.
      */

      var rx = q.x - p.x;
      var ry = q.y - p.y;
      var sx = b.x - a.x;
      var sy = b.y - a.y;

      var denom = rx * sy - ry * sx;

      if (Math.abs(denom) < 1e-9) {
        return null;
      }

      var axp = a.x - p.x;
      var ayp = a.y - p.y;

      var t = (axp * sy - ayp * sx) / denom;
      var u = (axp * ry - ayp * rx) / denom;

      if (
        t >= -1e-7 &&
        t <= 1 + 1e-7 &&
        u >= -1e-7 &&
        u <= 1 + 1e-7
      ) {
        return t;
      }

      return null;
    }

    function clipPointToPolygonBoundary(center, other, polygon, gapPx) {
      if (!polygon || polygon.length < 3) {
        return center;
      }

      var bestT = Infinity;

      for (var i = 0; i < polygon.length; i++) {
        var a = polygon[i];
        var b = polygon[(i + 1) % polygon.length];

        var t = segmentIntersectionParameter(center, other, a, b);

        /*
          We start inside the convex hull and move toward the other atom.
          The first positive intersection is the visible boundary.
        */
        if (t !== null && t > 1e-6 && t < bestT) {
          bestT = t;
        }
      }

      if (!isFinite(bestT)) {
        return center;
      }

      var dx = other.x - center.x;
      var dy = other.y - center.y;
      var d = Math.sqrt(dx * dx + dy * dy);

      if (d < 1e-6) {
        return center;
      }

      /*
        Move a tiny bit outside the atom shape.
        This avoids antialiasing artefacts where the bond appears to enter
        the filled ellipsoid by half a pixel.
      */
      var tWithGap = bestT + (gapPx || 0) / d;

      if (tWithGap > 1) {
        tWithGap = bestT;
      }

      return {
        x: center.x + dx * tWithGap,
        y: center.y + dy * tWithGap,
        z: center.z
      };
    }

    function clipBondEndpointToAtomWithGap(atom, centerPoint, otherPoint, gapPx) {
      var axes = getAxesForAtom(atom);

      /*
        Anisotropic atom: clip against projected filled ellipsoid hull.
      */
      if (axes) {
        return clipPointToPolygonBoundary(
          centerPoint,
          otherPoint,
          projectedEllipsoidHull(atom, axes),
          gapPx
        );
      }

      /*
        Fallback isotropic/no-ADP atom: clip against projected circle.
      */
      var style = styleForElement(atom.element);
      var r = fallbackAtomRadiusAngstrom(atom, style) * scale;
      var dx = otherPoint.x - centerPoint.x;
      var dy = otherPoint.y - centerPoint.y;
      var d = Math.sqrt(dx * dx + dy * dy);

      if (d < 1e-6) {
        return centerPoint;
      }

      var t = (r + gapPx) / d;

      if (t > 0.45) {
        t = 0.45;
      }

      return {
        x: centerPoint.x + dx * t,
        y: centerPoint.y + dy * t,
        z: centerPoint.z
      };
    }

    var atomByKey = {};
    atoms.forEach(function (atom) {
      atomByKey[atom.key] = atom;
    });

    function estimateTextWidth(text, fontSize) {
      /*
        Rough but stable SVG text-width estimate.
        Good enough for chemical labels.
      */
      return String(text || "").length * fontSize * 0.62;
    }

    function bboxOfPoints(points, inflate) {
      var minX = Infinity;
      var maxX = -Infinity;
      var minY = Infinity;
      var maxY = -Infinity;

      points.forEach(function (p) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      });

      inflate = inflate || 0;

      return {
        minX: minX - inflate,
        maxX: maxX + inflate,
        minY: minY - inflate,
        maxY: maxY + inflate
      };
    }

    function bboxOverlapArea(a, b) {
      var x = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX));
      var y = Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));

      return x * y;
    }

    function bboxOutOfCanvasPenalty(b) {
      var penalty = 0;

      if (b.minX < 0) penalty += (0 - b.minX) * 20;
      if (b.minY < 0) penalty += (0 - b.minY) * 20;
      if (b.maxX > width) penalty += (b.maxX - width) * 20;
      if (b.maxY > height) penalty += (b.maxY - height) * 20;

      return penalty;
    }

    function labelBBox(x, y, text, fontSize, padding) {
      var w = estimateTextWidth(text, fontSize);
      var h = fontSize;

      /*
        x/y is SVG text baseline origin.
      */
      return {
        minX: x - padding,
        maxX: x + w + padding,
        minY: y - h - padding,
        maxY: y + fontSize * 0.25 + padding,
        width: w + 2 * padding,
        height: h + fontSize * 0.25 + 2 * padding
      };
    }

    function atomVisualBBox(atom) {
      var center = screenPoint(atom.cart);
      var axes = getAxesForAtom(atom);

      if (axes) {
        var hull = projectedEllipsoidHull(atom, axes);

        if (hull && hull.length) {
          return bboxOfPoints(hull, labelAtomClearance);
        }
      }

      var style = styleForElement(atom.element);
      var r = fallbackAtomRadiusAngstrom(atom, style) * scale;

      var rr = Math.max(1, r + labelAtomClearance);
      
      return {
        minX: center.x - rr,
        maxX: center.x + rr,
        minY: center.y - rr,
        maxY: center.y + rr
      };
    }

    /*
      Precise bond geometry for label collision checks.

      An axis-aligned bounding box of the bond's endpoints (the earlier
      approach) is a good approximation of the rendered stroke
      for roughly horizontal/vertical bonds (the bbox is a thin strip), but
      for diagonal bonds (NE/SE/SW/NW) it balloons into a large square that
      covers most of the space between the two atoms - far more than the
      actual thin line. That false-positive area caused label candidates
      near a diagonally-coordinated atom (e.g. square planar with bonds at
      45 degrees) to all look "blocked", even directions that never
      actually cross the bond. The optimizer then picked whatever scored
      least-bad, which still visibly crossed a bond.

      The functions below test the actual line segment against a label box,
      so only directions that truly cross (or pass very close to) the
      rendered bond are penalized.
    */
    function bondSegment(bond) {
      var a = atomByKey[bond.atom1Key];
      var b = atomByKey[bond.atom2Key];

      if (!a || !b) {
        return null;
      }

      return {
        p1: screenPoint(a.cart),
        p2: screenPoint(b.cart),
        halfWidth: Math.max(4, bondHaloWidth * 0.55)
      };
    }

    function pointInBBox(p, box) {
      return p.x >= box.minX && p.x <= box.maxX &&
        p.y >= box.minY && p.y <= box.maxY;
    }

    function segmentsIntersect(p1, p2, p3, p4) {
      function cross(ax, ay, bx, by) {
        return ax * by - ay * bx;
      }

      var d1x = p2.x - p1.x, d1y = p2.y - p1.y;
      var d2x = p4.x - p3.x, d2y = p4.y - p3.y;

      var denom = cross(d1x, d1y, d2x, d2y);

      if (denom === 0) {
        return false;
      }

      var t = cross(p3.x - p1.x, p3.y - p1.y, d2x, d2y) / denom;
      var u = cross(p3.x - p1.x, p3.y - p1.y, d1x, d1y) / denom;

      return t >= 0 && t <= 1 && u >= 0 && u <= 1;
    }

    function pointToSegmentDistance(p, a, b) {
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var lenSq = dx * dx + dy * dy;

      var t = lenSq > 0
        ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
        : 0;

      t = Math.max(0, Math.min(1, t));

      var px = a.x + t * dx;
      var py = a.y + t * dy;

      var ex = p.x - px;
      var ey = p.y - py;

      return Math.sqrt(ex * ex + ey * ey);
    }

    /*
      Returns the minimum distance between a (thin, centerline) bond
      segment and a label bbox. Returns 0 if the segment actually crosses
      into the box.
    */
    function segmentToBBoxDistance(p1, p2, box) {
      if (pointInBBox(p1, box) || pointInBBox(p2, box)) {
        return 0;
      }

      var corners = [
        { x: box.minX, y: box.minY },
        { x: box.maxX, y: box.minY },
        { x: box.maxX, y: box.maxY },
        { x: box.minX, y: box.maxY }
      ];

      var i;

      for (i = 0; i < 4; i++) {
        var c1 = corners[i];
        var c2 = corners[(i + 1) % 4];

        if (segmentsIntersect(p1, p2, c1, c2)) {
          return 0;
        }
      }

      var best = Infinity;

      for (i = 0; i < 4; i++) {
        best = Math.min(best, pointToSegmentDistance(corners[i], p1, p2));
      }

      best = Math.min(best, pointToSegmentDistance(p1, corners[0], corners[2]));
      best = Math.min(best, pointToSegmentDistance(p2, corners[0], corners[2]));

      return best;
    }

    /*
      Label placement (automatic).

      1. Free side: for every atom the directions of its drawn bonds (also
         metal-Cg lines and H-bond contacts) are collected; the middle of
         the largest angular gap between them is the preferred direction.
         Candidates are tried every 15 degrees around the atom, touching
         the atom's projected outline (plus a second, farther ring).
      2. Clear ownership: a label is penalized when another atom is closer
         to it than its own atom, so it cannot be read as the neighbor's.
      3. Refinement: after the greedy first pass (front atoms first), every
         label is taken out and placed again with all other labels known,
         until nothing changes (at most 3 rounds).
    */
    /*
      options.fastLabels (while the view is being rotated): 8 directions,
      one ring, no refinement passes; the full placement follows when the
      mouse is released.
    */
    var fastLabels = options.fastLabels === true;
    var LABEL_DIRECTIONS = fastLabels ? 8 : 24;

    function angleDifference(a, b) {
      var d = Math.abs(a - b) % (2 * Math.PI);

      return d > Math.PI ? 2 * Math.PI - d : d;
    }

    /* screen angle: 0 = right, PI/2 = up (screen y grows downward) */
    function screenAngle(from, to) {
      return Math.atan2(from.y - to.y, to.x - from.x);
    }

    function preferredLabelAngle(neighborAngles) {
      /* no bonds: upper right, as before */
      if (!neighborAngles.length) {
        return Math.PI / 4;
      }

      var sorted = neighborAngles.map(function (t) {
        var v = t % (2 * Math.PI);
        return v < 0 ? v + 2 * Math.PI : v;
      }).sort(function (x, y) {
        return x - y;
      });

      if (sorted.length === 1) {
        return sorted[0] + Math.PI;
      }

      var bestGap = -1;
      var bestMid = Math.PI / 4;

      for (var i = 0; i < sorted.length; i++) {
        var start = sorted[i];
        var end = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 2 * Math.PI;
        var gap = end - start;

        /* nearly equal gaps: keep the one closer to the upper right */
        if (gap > bestGap + 1e-3 ||
            (Math.abs(gap - bestGap) <= 1e-3 &&
             angleDifference(start + gap / 2, Math.PI / 4) < angleDifference(bestMid, Math.PI / 4))) {
          bestGap = gap;
          bestMid = start + gap / 2;
        }
      }

      return bestMid;
    }

    function atomOutlinePoints(atom) {
      var axes = getAxesForAtom(atom);

      if (axes) {
        var hull = projectedEllipsoidHull(atom, axes);

        if (hull && hull.length) {
          return hull;
        }
      }

      var c = screenPoint(atom.cart);
      var r = Math.max(1, fallbackAtomRadiusAngstrom(atom, styleForElement(atom.element)) * scale);

      return [
        { x: c.x - r, y: c.y }, { x: c.x + r, y: c.y },
        { x: c.x, y: c.y - r }, { x: c.x, y: c.y + r }
      ];
    }

    function makeLabelCandidates(atom, text, fontSize, preferred) {
      var c = screenPoint(atom.cart);
      var outline = atomOutlinePoints(atom);
      var w = estimateTextWidth(text, fontSize);
      /*
        Placement uses the visible glyphs (cap height ~0.72 em, labels have
        no descenders), so the gap to the atom looks the same in every
        direction; collisions still use the padded label box.
      */
      var capH = fontSize * 0.72;
      var gap = Math.max(1.5, labelGap * 0.75) + Math.max(0, labelAtomClearance + 6);
      var candidates = [];

      for (var ring = 0; ring < (fastLabels ? 1 : 2); ring++) {
        for (var k = 0; k < LABEL_DIRECTIONS; k++) {
          var t = 2 * Math.PI * k / LABEL_DIRECTIONS;
          var ux = Math.cos(t);
          var uy = -Math.sin(t);

          /* how far the atom reaches in this direction */
          var reach = 0;

          outline.forEach(function (p) {
            reach = Math.max(reach, (p.x - c.x) * ux + (p.y - c.y) * uy);
          });

          /* half extent of the label box along the direction */
          var half = w / 2 * Math.abs(ux) + capH / 2 * Math.abs(uy);
          var dist = reach + gap + half + ring * fontSize * 0.6;
          var bx = c.x + ux * dist;
          var by = c.y + uy * dist;

          candidates.push({
            name: (ring ? "far" : "") + Math.round(t * 180 / Math.PI),
            /* text origin: left edge, baseline (glyphs: baseline - capH .. baseline) */
            x: bx - w / 2,
            y: by + capH / 2,
            angle: t,
            ring: ring,
            /*
              Preference: closeness to the free side, a slight bias to the
              upper right (classic ORTEP habit), the outer ring last.
            */
            preference:
              angleDifference(t, preferred) / Math.PI * 40 +
              (1 - Math.cos(t - Math.PI / 4)) * 2 +
              ring * 25
          });
        }
      }

      return candidates;
    }

    function pointToBBoxDistance(p, box) {
      var dx = Math.max(box.minX - p.x, 0, p.x - box.maxX);
      var dy = Math.max(box.minY - p.y, 0, p.y - box.maxY);

      return Math.sqrt(dx * dx + dy * dy);
    }

    function makeOptimizedLabelLayout() {
      var layout = {};

      if (!showLabels) {
        return layout;
      }

      /*
        Static obstacles: atoms (outline boxes) and every drawn line.
      */
      var atomObstacles = atoms.map(function (atom) {
        return {
          key: atom.key,
          bbox: atomVisualBBox(atom),
          center: screenPoint(atom.cart),
          radius: (function () {
            var b = atomVisualBBox(atom);
            return Math.max(1, Math.min(b.maxX - b.minX, b.maxY - b.minY) / 2);
          })()
        };
      });

      var bondObstacles = [];
      var lineHalfWidth = Math.max(4, bondHaloWidth * 0.55);

      function addLine(key1, key2, p1, p2) {
        bondObstacles.push({
          key1: key1,
          key2: key2,
          p1: p1,
          p2: p2,
          halfWidth: lineHalfWidth
        });
      }

      visibleBonds.forEach(function (bond) {
        var seg = bondSegment(bond);

        if (seg) {
          addLine(bond.atom1Key, bond.atom2Key, seg.p1, seg.p2);
        }
      });

      /*
        Lines that are not in visibleBonds but are drawn as well: metal-Cg
        bonds of hapto rings (centroid mode) and user H-bond contacts.
      */
      haptoGroups.forEach(function (group) {
        addLine(group.metal.key, "", screenPoint(group.metal.cart), screenPoint(group.cart));
      });

      hydrogenBonds.forEach(function (hbond) {
        var hydrogen = atomByKey[hbond.hydrogenAtomKey];
        var acceptor = atomByKey[hbond.acceptorAtomKey];

        if (hydrogen && acceptor) {
          addLine(hydrogen.key, acceptor.key, screenPoint(hydrogen.cart), screenPoint(acceptor.cart));
        }
      });

      contactLines.forEach(function (cl) {
        addLine(cl.a.key, cl.b.key, screenPoint(cl.a.cart), screenPoint(cl.b.cart));
      });

      /* directions of the lines leaving each atom */
      var neighborAngles = {};

      bondObstacles.forEach(function (obs) {
        if (obs.key1) {
          (neighborAngles[obs.key1] = neighborAngles[obs.key1] || []).push(screenAngle(obs.p1, obs.p2));
        }

        if (obs.key2) {
          (neighborAngles[obs.key2] = neighborAngles[obs.key2] || []).push(screenAngle(obs.p2, obs.p1));
        }
      });

      /*
        Front atoms first in the greedy pass: the visually important labels
        get the best positions. Convention: smaller z = closer.
      */
      var labelAtoms = atoms.filter(function (atom) {
        return atomLabelVisible(atom);
      }).sort(function (a, b) {
        return screenPoint(a.cart).z - screenPoint(b.cart).z;
      });

      /*
        Labels moved by hand (atom override labelOffset = { x, y } in Å,
        screen right / up, center of the label glyphs relative to the atom
        center) keep their place; the automatic labels avoid them.
      */
      var fixedPlacements = measureItems.map(function (m) {
        return { bbox: m.bbox };
      });

      labelAtoms = labelAtoms.filter(function (atom) {
        var off = atomOverrideFor(atom).labelOffset;

        if (!off || !isFinite(Number(off.x)) || !isFinite(Number(off.y))) {
          return true;
        }

        var text = atom.displayLabel || atom.label;
        var c = screenPoint(atom.cart);
        var w = estimateTextWidth(text, labelFontSize);
        var ax = c.x + Number(off.x) * scale;
        var ay = c.y - Number(off.y) * scale;
        var x = ax - w / 2;
        var y = ay + labelFontSize * 0.36;

        var placement = {
          score: 0,
          x: x,
          y: y,
          bbox: labelBBox(x, y, text, labelFontSize, labelPadding),
          style: styleForAtom(atom),
          candidate: "manual"
        };

        layout[atom.key] = placement;
        fixedPlacements.push(placement);
        return false;
      });

      var jobs = labelAtoms.map(function (atom) {
        var text = atom.displayLabel || atom.label;

        return {
          atom: atom,
          style: styleForAtom(atom),
          center: screenPoint(atom.cart),
          candidates: makeLabelCandidates(
            atom,
            text,
            labelFontSize,
            preferredLabelAngle(neighborAngles[atom.key] || [])
          ).map(function (cand) {
            cand.bbox = labelBBox(cand.x, cand.y, text, labelFontSize, labelPadding);
            return cand;
          })
        };
      });

      /*
        Speed (large fragments, e.g. networks with 250 labels): a uniform
        grid finds the atoms and lines near a candidate, and everything that
        does not depend on the other labels (preference, plot edge, atoms,
        lines, ownership) is scored once per candidate. The passes then
        only add the label-label overlaps.
      */
      var cellSize = Math.max(40, labelFontSize * 3);
      var atomGrid = {};
      var bondGrid = {};

      function cellRange(minX, minY, maxX, maxY, fn) {
        var x0 = Math.floor(minX / cellSize);
        var x1 = Math.floor(maxX / cellSize);
        var y0 = Math.floor(minY / cellSize);
        var y1 = Math.floor(maxY / cellSize);

        for (var gx = x0; gx <= x1; gx++) {
          for (var gy = y0; gy <= y1; gy++) {
            fn(gx + "," + gy);
          }
        }
      }

      function gridInsert(grid, index, minX, minY, maxX, maxY) {
        cellRange(minX, minY, maxX, maxY, function (k) {
          (grid[k] = grid[k] || []).push(index);
        });
      }

      var queryStamp = 0;
      var atomSeen = new Int32Array(atomObstacles.length);
      var bondSeen = new Int32Array(bondObstacles.length);

      function gridQuery(grid, seen, minX, minY, maxX, maxY) {
        var out = [];

        queryStamp++;
        cellRange(minX, minY, maxX, maxY, function (k) {
          var list = grid[k];

          if (!list) {
            return;
          }

          for (var n = 0; n < list.length; n++) {
            if (seen[list[n]] !== queryStamp) {
              seen[list[n]] = queryStamp;
              out.push(list[n]);
            }
          }
        });

        return out;
      }

      var atomIndexByKey = {};

      atomObstacles.forEach(function (obs, i) {
        atomIndexByKey[obs.key] = i;
        gridInsert(atomGrid, i, obs.bbox.minX, obs.bbox.minY, obs.bbox.maxX, obs.bbox.maxY);
      });

      bondObstacles.forEach(function (obs, i) {
        var pad = obs.halfWidth + 2;

        gridInsert(bondGrid, i,
          Math.min(obs.p1.x, obs.p2.x) - pad, Math.min(obs.p1.y, obs.p2.y) - pad,
          Math.max(obs.p1.x, obs.p2.x) + pad, Math.max(obs.p1.y, obs.p2.y) + pad);
      });

      var ownershipMargin = labelFontSize * 0.3;

      function staticScore(job, cand) {
        var atom = job.atom;
        var box = cand.bbox;
        var score = cand.preference + bboxOutOfCanvasPenalty(box);

        /* other atoms (the own atom is kept clear by construction) */
        gridQuery(atomGrid, atomSeen, box.minX, box.minY, box.maxX, box.maxY).forEach(function (i) {
          var obs = atomObstacles[i];

          if (obs.key !== atom.key) {
            var area = bboxOverlapArea(box, obs.bbox);

            if (area > 0) {
              score += area * 45;
            }
          }
        });

        /*
          Lines: actual centerline against the label box. Crossing is
          penalized hardest; near misses taper off.
        */
        gridQuery(bondGrid, bondSeen, box.minX, box.minY, box.maxX, box.maxY).forEach(function (i) {
          var obs = bondObstacles[i];
          var dist = segmentToBBoxDistance(obs.p1, obs.p2, box);
          var clearance = obs.halfWidth + 2;

          if (dist < clearance) {
            score += (clearance - dist) * 60 + (dist === 0 ? 400 : 0);
          }
        });

        /*
          Ownership: no other atom may look closer to the label than its
          own (edge distances: label box to atom outline).
        */
        var ownObs = atomObstacles[atomIndexByKey[atom.key]];
        var ownDist = ownObs
          ? Math.max(0, pointToBBoxDistance(ownObs.center, box) - ownObs.radius)
          : 0;
        var reach = ownDist + ownershipMargin;

        gridQuery(atomGrid, atomSeen, box.minX - reach, box.minY - reach, box.maxX + reach, box.maxY + reach).forEach(function (i) {
          var obs = atomObstacles[i];

          if (obs.key === atom.key) {
            return;
          }

          var d = Math.max(0, pointToBBoxDistance(obs.center, box) - obs.radius);

          if (d < reach) {
            score += (reach - d) * 6;
          }
        });

        return score;
      }

      jobs.forEach(function (job) {
        job.candidates.forEach(function (cand) {
          cand.staticScore = staticScore(job, cand);
        });
      });

      /* other labels: very strongly (cheap box test first) */
      function scoreCandidate(job, cand, others) {
        var box = cand.bbox;
        var score = cand.staticScore;

        for (var n = 0; n < others.length; n++) {
          var o = others[n].bbox;

          if (o.maxX > box.minX && o.minX < box.maxX && o.maxY > box.minY && o.minY < box.maxY) {
            score += bboxOverlapArea(box, o) * 130;
          }
        }

        return score;
      }

      function bestFor(job, others) {
        var best = null;

        job.candidates.forEach(function (cand) {
          var score = scoreCandidate(job, cand, others);

          if (!best || score < best.score) {
            best = { score: score, cand: cand };
          }
        });

        return best;
      }

      var chosen = [];

      /* pass 1: greedy */
      jobs.forEach(function (job, i) {
        chosen[i] = bestFor(job, fixedPlacements.concat(chosen.slice(0, i))).cand;
      });

      /* passes 2-4: re-place every label knowing all the others */
      for (var round = 0; round < (fastLabels ? 0 : 3); round++) {
        var changed = false;

        jobs.forEach(function (job, i) {
          var others = fixedPlacements.concat(chosen.filter(function (c, j) {
            return j !== i;
          }));
          var best = bestFor(job, others);

          if (best && best.cand !== chosen[i]) {
            var current = scoreCandidate(job, chosen[i], others);

            if (best.score < current - 1e-6) {
              chosen[i] = best.cand;
              changed = true;
            }
          }
        });

        if (!changed) {
          break;
        }
      }

      jobs.forEach(function (job, i) {
        var cand = chosen[i];

        layout[job.atom.key] = {
          score: 0,
          x: cand.x,
          y: cand.y,
          bbox: cand.bbox,
          style: job.style,
          candidate: cand.name
        };
      });

      return layout;
    }

    function labelSvg(atom, placement) {
      if (!placement) {
        return "";
      }

      var style = placement.style || styleForAtom(atom);
      var c = screenPoint(atom.cart);

      /*
        Hit area for dragging the label (topmost in the hit layer). Data:
        the label's glyph center and the atom center in SVG units.
      */
      var labelText = atom.displayLabel || atom.label;
      var labelW = estimateTextWidth(labelText, labelFontSize);
      var anchorX = placement.x + labelW / 2;
      var anchorY = placement.y - labelFontSize * 0.36;

      labelHitItems.push(
        "<rect data-label-key=\"" + escapeXml(atom.key) + "\"" +
          " data-anchor-x=\"" + anchorX.toFixed(2) + "\" data-anchor-y=\"" + anchorY.toFixed(2) + "\"" +
          " data-atom-x=\"" + c.x.toFixed(2) + "\" data-atom-y=\"" + c.y.toFixed(2) + "\"" +
          " x=\"" + (placement.x - 2).toFixed(2) + "\" y=\"" + (placement.y - labelFontSize * 0.85).toFixed(2) + "\"" +
          " width=\"" + (labelW + 4).toFixed(2) + "\" height=\"" + (labelFontSize * 1.05).toFixed(2) + "\"" +
          " fill=\"transparent\" pointer-events=\"all\" style=\"cursor: move\"/>"
      );

      var leader = "";

      if (labelLeaderLines) {
        var bx = Math.max(
          placement.bbox.minX,
          Math.min(c.x, placement.bbox.maxX)
        );

        var by = Math.max(
          placement.bbox.minY,
          Math.min(c.y, placement.bbox.maxY)
        );

        leader =
          "<line x1=\"" + c.x.toFixed(2) +
          "\" y1=\"" + c.y.toFixed(2) +
          "\" x2=\"" + bx.toFixed(2) +
          "\" y2=\"" + by.toFixed(2) +
          "\" stroke=\"#999\" stroke-width=\"0.8\" stroke-linecap=\"round\"/>";
      }

      /*
        paint-order gives the text a white halo.
        This keeps labels readable even near bonds/ellipsoids.
      */
      return leader +
        "<text data-label-for=\"" + escapeXml(atom.key) + "\" x=\"" + placement.x.toFixed(2) +
        "\" y=\"" + placement.y.toFixed(2) +
        "\" font-family=\"Arial, sans-serif\" font-size=\"" + labelFontSize +
        "\" fill=\"" + (labelInk ? inkColor : (style.labelColor || "#111111")) +
        "\" stroke=\"" + paper + "\" stroke-width=\"" + labelHaloWidth +
        "\" paint-order=\"stroke fill\" stroke-linejoin=\"round\">" +
       atomLabelSvg(atom) +
       "</text>";
    }

    /*
      Contacts and measurements in the plot.

      options.contacts: [{ id, atomA, atomB, T, line, valueText }] -- added
        distances shown in the plot: atom B at T relative to atom A; every
        drawn pair is found (also with A and B swapped); line = dashed line
        (contacts; bonds are drawn as bonds), valueText = value at the line.
      options.measurements: [{ id, type: "bond" | "angle", keys, text }]
      options.measureOffsets: { key: { x, y } } -- text moved by hand (Å,
        screen right / up, text center relative to the line middle or the
        angle vertex).
    */
    var contactsOption = Array.isArray(options.contacts) ? options.contacts : [];
    var measurementsOption = Array.isArray(options.measurements) ? options.measurements : [];
    var measureOffsets = options.measureOffsets && typeof options.measureOffsets === "object"
      ? options.measureOffsets
      : {};
    var measureFontSize = Math.max(6, labelFontSize * 0.85);
    var contactLines = [];
    var measureItems = [];

    (function collectContactsAndMeasurements() {
      var visibleByKey = {};

      atoms.forEach(function (atom) {
        visibleByKey[atom.key] = atom;
      });

      function sourceFract(label) {
        var src = model && model.atomByLabel ? model.atomByLabel[label] : null;
        return src ? src.fract : null;
      }

      function findVisible(label, fract) {
        for (var i = 0; i < atoms.length; i++) {
          var a = atoms[i];

          if (a.sourceLabel === label && a.fract &&
              Math.abs(a.fract[0] - fract[0]) < 2e-3 &&
              Math.abs(a.fract[1] - fract[1]) < 2e-3 &&
              Math.abs(a.fract[2] - fract[2]) < 2e-3) {
            return a;
          }
        }

        return null;
      }

      /* atom outlines (slightly shrunk) for placing value texts */
      var atomBoxesForMeasures = (contactsOption.length || measurementsOption.length)
        ? atoms.map(function (atom) {
            var bb = atomVisualBBox(atom);
            return { minX: bb.minX + 1, minY: bb.minY + 1, maxX: bb.maxX - 1, maxY: bb.maxY - 1 };
          })
        : [];

      function rotatedBox(cx, cy, w, h, deg) {
        var r = deg * Math.PI / 180;
        var c = Math.abs(Math.cos(r));
        var sn = Math.abs(Math.sin(r));
        var hw = (w * c + h * sn) / 2;
        var hh = (w * sn + h * c) / 2;

        return { minX: cx - hw, maxX: cx + hw, minY: cy - hh, maxY: cy + hh };
      }

      function addDistanceText(key, text, A, B) {
        var p1 = screenPoint(A.cart);
        var p2 = screenPoint(B.cart);
        var mx = (p1.x + p2.x) / 2;
        var my = (p1.y + p2.y) / 2;
        var dx = p2.x - p1.x;
        var dy = p2.y - p1.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = dy / len;
        var ny = -dx / len;

        /* the normal pointing up (or left for vertical lines) */
        if (ny > 1e-9 || (Math.abs(ny) <= 1e-9 && nx > 0)) {
          nx = -nx;
          ny = -ny;
        }

        var deg = Math.atan2(dy, dx) * 180 / Math.PI;

        if (deg > 90) {
          deg -= 180;
        } else if (deg < -90) {
          deg += 180;
        }

        var w = estimateTextWidth(text, measureFontSize);
        var h = measureFontSize * 1.1;
        var gap = h * 0.5 + bondWidth * 0.5 + 2;

        /*
          Short lines (e.g. M...H): the middle may lie inside an atom. Try
          both sides and growing distances, take the first spot where the
          text touches no atom; otherwise the plain spot above the line.
        */
        function hitsAtom(box) {
          for (var i = 0; i < atomBoxesForMeasures.length; i++) {
            var ab = atomBoxesForMeasures[i];

            if (box.maxX > ab.minX && box.minX < ab.maxX && box.maxY > ab.minY && box.minY < ab.maxY) {
              return true;
            }
          }

          return false;
        }

        var cx = mx + nx * gap;
        var cy = my + ny * gap;
        var found = false;

        for (var step = 0; step < 6 && !found; step++) {
          for (var side = 1; side >= -1 && !found; side -= 2) {
            var g = gap + step * h * 0.6;
            var tx = mx + nx * g * side;
            var ty = my + ny * g * side;

            if (!hitsAtom(rotatedBox(tx, ty, w + 4, h, deg))) {
              cx = tx;
              cy = ty;
              found = true;
            }
          }
        }

        var off = measureOffsets[key];

        if (off && isFinite(Number(off.x)) && isFinite(Number(off.y))) {
          cx = mx + Number(off.x) * scale;
          cy = my - Number(off.y) * scale;
        }

        measureItems.push({
          key: key,
          text: text,
          cx: cx,
          cy: cy,
          w: w,
          h: h,
          rotate: deg,
          refX: mx,
          refY: my,
          bbox: rotatedBox(cx, cy, w + 4, h, deg),
          z: (p1.z + p2.z) / 2
        });
      }

      function addAngleText(key, text, A, V, C) {
        var pv = screenPoint(V.cart);
        var pa = screenPoint(A.cart);
        var pc = screenPoint(C.cart);
        var u1 = { x: pa.x - pv.x, y: pa.y - pv.y };
        var u2 = { x: pc.x - pv.x, y: pc.y - pv.y };
        var l1 = Math.sqrt(u1.x * u1.x + u1.y * u1.y) || 1;
        var l2 = Math.sqrt(u2.x * u2.x + u2.y * u2.y) || 1;

        u1 = { x: u1.x / l1, y: u1.y / l1 };
        u2 = { x: u2.x / l2, y: u2.y / l2 };

        var bx = u1.x + u2.x;
        var by = u1.y + u2.y;
        var bl = Math.sqrt(bx * bx + by * by);

        if (bl < 1e-6) {
          bx = -u1.y;
          by = u1.x;
          bl = 1;
        }

        bx /= bl;
        by /= bl;

        var style = styleForAtom(V);
        var r = Math.max(
          fallbackAtomRadiusAngstrom(V, style) * scale + 5,
          0.3 * scale,
          10
        );

        r = Math.min(r, Math.min(l1, l2) * 0.6);

        var w = estimateTextWidth(text, measureFontSize);
        var h = measureFontSize * 1.1;
        var reach = r + 3 + (w / 2) * Math.abs(bx) + (h / 2) * Math.abs(by);
        var cx = pv.x + bx * reach;
        var cy = pv.y + by * reach;
        var off = measureOffsets[key];

        if (off && isFinite(Number(off.x)) && isFinite(Number(off.y))) {
          cx = pv.x + Number(off.x) * scale;
          cy = pv.y - Number(off.y) * scale;
        }

        var cross = u1.x * u2.y - u1.y * u2.x;

        measureItems.push({
          key: key,
          text: text,
          cx: cx,
          cy: cy,
          w: w,
          h: h,
          rotate: 0,
          refX: pv.x,
          refY: pv.y,
          bbox: rotatedBox(cx, cy, w + 4, h, 0),
          z: pv.z,
          arc: {
            x1: pv.x + u1.x * r,
            y1: pv.y + u1.y * r,
            x2: pv.x + u2.x * r,
            y2: pv.y + u2.y * r,
            r: r,
            sweep: cross > 0 ? 1 : 0
          }
        });
      }

      contactsOption.forEach(function (contact) {
        if (!contact || !contact.T || !contact.T.R) {
          return;
        }

        var fA = sourceFract(contact.atomA);
        var fB = sourceFract(contact.atomB);

        if (!fA || !fB) {
          return;
        }

        var Tinv = inverseAffine(contact.T);
        var seenPairs = {};

        atoms.forEach(function (a) {
          var partner = null;

          if (a.sourceLabel === contact.atomA) {
            partner = findVisible(contact.atomB, applyAffine(composeAffine(a.transform || identityTransform(), contact.T), fB));
          }

          if (!partner && a.sourceLabel === contact.atomB) {
            partner = findVisible(contact.atomA, applyAffine(composeAffine(a.transform || identityTransform(), Tinv), fA));
          }

          if (!partner || partner.key === a.key) {
            return;
          }

          var pairKey = [a.key, partner.key].sort().join("::");

          if (seenPairs[pairKey]) {
            return;
          }

          seenPairs[pairKey] = true;

          if (contact.line) {
            contactLines.push({ id: contact.id, a: a, b: partner });
          }

          if (contact.valueText) {
            addDistanceText("c|" + contact.id + "|" + pairKey, contact.valueText, a, partner);
          }
        });
      });

      measurementsOption.forEach(function (m) {
        if (!m || !Array.isArray(m.keys) || !m.text) {
          return;
        }

        var list = m.keys.map(function (k) {
          return visibleByKey[k];
        });

        if (list.some(function (a) { return !a; })) {
          return;
        }

        if (m.type === "bond" && list.length === 2) {
          addDistanceText("m|" + m.id, m.text, list[0], list[1]);
        } else if (m.type === "angle" && list.length === 3) {
          addAngleText("m|" + m.id, m.text, list[0], list[1], list[2]);
        }
      });
    })();

    var labelLayout = optimizeLabels
      ? makeOptimizedLabelLayout()
      : {};

    var drawItems = [];
    var hitItems = [];
    var labelHitItems = [];

    /*
      Layer convention:
      10 = molecular geometry, depth-sorted
      30 = labels, always drawn last

      Within one layer:
      larger z is farther back,
      smaller z is closer to viewer.

      Therefore we sort b.z - a.z:
      far objects first, near objects later.
    */

    /*
      Bonds with white halo.

      This is the "outlined bond" / "haloed bond" effect:
      - draw a thick white line
      - draw a thinner black line on top
      - because near bonds are drawn later, their white halo cuts through
        bonds and ellipsoid lines behind them.
    */

    function bondCoreColorForAtom(atom) {
      if (!atom) {
        return bondColor;
      }

      /*
        Two-colored bonds use the element color for every element
        (including C and H).
      */
      var style = styleForAtom(atom);

      if (fillMode === "shaded" || fillMode === "toon") {
        return atomBaseColor(style);
      }

      return style.stroke || bondColor;
    }

    /*
      3D shaded mode: bonds become cylinders. A linear gradient runs
      across the bond (perpendicular to it) in user space, lit from the
      top left like the shaded ellipsoids.
    */
    var cylinderCount = 0;

    function bondStroke(color, ax, ay, bx, by, width, reflOverride) {
      if (fillMode !== "shaded") {
        return color;
      }

      var thisBondReflectance = typeof reflOverride === "number" ? reflOverride : bondReflectance;

      var dx = bx - ax;
      var dy = by - ay;
      var len = Math.sqrt(dx * dx + dy * dy);

      if (len < 1e-6) {
        return color;
      }

      var nx = -dy / len;
      var ny = dx / len;

      /* Let the start of the gradient face the light. */
      if (nx * lightX + ny * lightY < 0) {
        nx = -nx;
        ny = -ny;
      }

      /*
        How much the light falls across the bond: 0 = along the bond or
        from the front (highlight centred, both edges equally dark),
        1 = fully from the side (highlight near the lit edge).
      */
      var across = Math.min(1, (nx * lightX + ny * lightY) / 0.834);
      var litEdgeDark = 0.35 - 0.15 * across;
      var farEdgeDark = 0.35 + 0.15 * across;
      var highlightAt = 0.5 - 0.22 * across;

      var mx = (ax + bx) / 2;
      var my = (ay + by) / 2;
      var h = width / 2;
      var id = gradientPrefix + "b" + (cylinderCount++);

      gradientDefs[id] =
        "<linearGradient id=\"" + id + "\" gradientUnits=\"userSpaceOnUse\"" +
          " x1=\"" + (mx + nx * h).toFixed(2) + "\" y1=\"" + (my + ny * h).toFixed(2) + "\"" +
          " x2=\"" + (mx - nx * h).toFixed(2) + "\" y2=\"" + (my - ny * h).toFixed(2) + "\">" +
          gradientStopsSvg(cylinderGradientStops(color, highlightAt, litEdgeDark, farEdgeDark, shadingStrength, thisBondReflectance, highlightSize, diffuseMode)) +
        "</linearGradient>";

      return "url(#" + id + ")";
    }

    visibleBonds.forEach(function (bond) {
      var a = atomByKey[bond.atom1Key];
      var b = atomByKey[bond.atom2Key];

      if (!a || !b) {
        return;
      }

      var override = bondOverrideFor(bond);
      var isMetalBond = metalBondMode !== "same" &&
        (isMetalElement(a.element) || isMetalElement(b.element));
      var bondDashed = override.style === "dashed" ||
        (override.style !== "solid" && isMetalBond && metalBondMode === "dashed");
//      var bondDashArray = bondDashed
//        ? (bondWidth * 3.5).toFixed(2) + " " + (bondWidth * 3.0).toFixed(2)
//        : "";
      var bondDashArray = "";
      var bondLineCap = bondDashed ? "butt" : "round";

      var paCenter = screenPoint(a.cart);
      var pbCenter = screenPoint(b.cart);

      /*
        Bond clipping is now separated for the different visual layers.

        Core:
          may run up to / slightly under the filled ellipsoid.

        Halo:
          stops earlier, so it remains mainly to the left/right of the bond
          and does not form a white cap inside the ellipsoid.

        Shadow:
          see below (runs under atoms in front, starts with the core at
          atoms behind); suppressed for dashed bonds and when bond shadows
          are disabled.
      */
      var coreGap = bondAtomGap;
      var haloGap = bondHaloWidth > 0
        ? Math.max(0, bondHaloWidth * 0.15)
        : coreGap;
      if (zeroBondGap) {
        coreGap = 0;
        haloGap = 0;
      }

      /*
        Without a gap, an atom in front of the bond (drawn after it) must
        hide the bond end completely. A straight cut on the axis at the
        (curved) outline left two small background wedges at the bond's
        edges; run the bond in until its edges reach the outline too.
      */
      function coreEndpoint(atom, center, other) {
        var edge = clipBondEndpointToAtomWithGap(atom, center, other, coreGap);

        /* only for balls: always filled, so the bond end stays hidden */
        if (coreGap > 0 || !drawsAsBall(atom) || center.z >= (paCenter.z + pbCenter.z) / 2) {
          return edge;
        }

        var ex = edge.x - center.x;
        var ey = edge.y - center.y;
        var radius = Math.sqrt(ex * ex + ey * ey);
        var halfWidth = bondWidth / 2;

        if (radius < 1e-6) {
          return edge;
        }

        var inward = halfWidth >= radius
          ? radius * 0.9
          : radius - Math.sqrt(radius * radius - halfWidth * halfWidth);

        inward = Math.min(radius * 0.95, inward + 0.5);

        return clipBondEndpointToAtomWithGap(atom, center, other, -inward);
      }

      var paCore = coreEndpoint(a, paCenter, pbCenter);
      var pbCore = coreEndpoint(b, pbCenter, paCenter);

      /*
        Ball & stick: a stick in front of its ball leaves the sphere where
        its axis pierces the surface. Seen from the front that point lies
        inside the ball's disk (the more the stick points toward the
        viewer, the further inside), and the cylinder's cross-section shows
        there as an ellipse. Ending the stick at the 2D outline with a
        straight cut put a flat rectangular edge across the ball.

        For a ball behind the stick (drawn first): end the stick at the
        projected exit point and add an elliptical cap (semi-axis across =
        half the width, along = half the width x |tilt|). A ball in front
        of the stick covers its end, so nothing changes there.
      */
      var stickBondZ = (paCenter.z + pbCenter.z) / 2;
      var stickCapsAllowed = fillMode !== "toon" && fillMode !== "toonLight" &&
        override.style !== "dashed" &&
        !(isMetalBond && metalBondMode === "dashed");

      function ballExitEnd(atom, center, other) {
        if (!stickCapsAllowed || !drawsAsBall(atom) || center.z < stickBondZ) {
          return null;
        }

        var ux = (other.x - center.x) / scale;
        var uy = (other.y - center.y) / scale;
        var uz = other.z - center.z;
        var len = Math.sqrt(ux * ux + uy * uy + uz * uz);
        var radiusA = ballAxesForAtom(atom, ballScale)[0][0];

        if (len < 1e-6 || radiusA >= len * 0.5) {
          return null;
        }

        ux /= len;
        uy /= len;
        uz /= len;

        return {
          x: center.x + ux * radiusA * scale,
          y: center.y + uy * radiusA * scale,
          z: center.z,
          tilt: Math.abs(uz)
        };
      }

      var paExit = ballExitEnd(a, paCenter, pbCenter);
      var pbExit = ballExitEnd(b, pbCenter, paCenter);

      if (paExit) {
        paCore = paExit;
      }

      if (pbExit) {
        pbCore = pbExit;
      }

      function stickCapSvg(exit, towardX, towardY, paint) {
        if (!exit) {
          return "";
        }

        var ddx = towardX - exit.x;
        var ddy = towardY - exit.y;

        if (ddx * ddx + ddy * ddy < 1e-6) {
          return "";
        }

        /*
          At least as deep as the bond normally reaches under the outline,
          so an almost in-plane stick still covers the ball's contour line.
        */
        var along = Math.max((bondWidth / 2) * exit.tilt, zeroBondGap ? 0 : -bondAtomGap);
        var angle = Math.atan2(ddy, ddx) * 180 / Math.PI;
        var dl = Math.sqrt(ddx * ddx + ddy * ddy);
        var px = -ddy / dl * (bondWidth / 2);
        var py = ddx / dl * (bondWidth / 2);
        var rx = along.toFixed(2);
        var ry = (bondWidth / 2).toFixed(2);
        var p1 = (exit.x + px).toFixed(2) + " " + (exit.y + py).toFixed(2);
        var p2 = (exit.x - px).toFixed(2) + " " + (exit.y - py).toFixed(2);

        /*
          Drawn as a path with rotated arcs, not as a rotated <ellipse>: a
          transform would also rotate the userSpaceOnUse cylinder gradient,
          and the cap would get its own, twisted shading.
        */
        return "<path d=\"M " + p1 +
          " A " + rx + " " + ry + " " + angle.toFixed(2) + " 1 0 " + p2 +
          " A " + rx + " " + ry + " " + angle.toFixed(2) + " 1 0 " + p1 + " Z\"" +
          " fill=\"" + paint + "\"/>";
      }

      /*
        Halo end at an atom.

        The halo is wider than the bond core and ends with a straight cut.
        Stopping it just outside the (curved) atom outline left two small
        wedges at its corners where the background showed through.

        - Atom in front of the bond (drawn after it, smaller z): run the
          halo into the atom until its corners reach the outline; the
          opaque atom covers the rest, so the halo meets the atom without
          a gap.
        - Atom behind the bond (drawn before it): keep the halo outside,
          otherwise it would cut a white patch into that atom.
      */
      var bondZ = (paCenter.z + pbCenter.z) / 2;

      function haloEndpoint(atom, center, other) {
        if (zeroBondGap || center.z >= bondZ) {
          return clipBondEndpointToAtomWithGap(atom, center, other, haloGap);
        }

        var edge = clipBondEndpointToAtomWithGap(atom, center, other, 0);
        var ex = edge.x - center.x;
        var ey = edge.y - center.y;
        var radius = Math.sqrt(ex * ex + ey * ey);
        var halfWidth = bondHaloWidth / 2;

        if (radius < 1e-6) {
          return edge;
        }

        var inward = halfWidth >= radius
          ? radius * 0.9
          : radius - Math.sqrt(radius * radius - halfWidth * halfWidth);

        inward = Math.min(radius * 0.95, inward + 0.6);

        return clipBondEndpointToAtomWithGap(atom, center, other, -inward);
      }

      var paHalo = bondHaloWidth > 0
        ? haloEndpoint(a, paCenter, pbCenter)
        : paCore;
      var pbHalo = bondHaloWidth > 0
        ? haloEndpoint(b, pbCenter, paCenter)
        : pbCore;

      /*
        Shadow end at an atom. Clipping it at the outline (with the halo
        gap) and then shifting it right/down left a visible gap between
        atom and shadow wherever a bond leaves toward the lower right.
        - Atom in front of the bond (drawn after it): run the shadow to the
          atom center; the atom covers its start, so it emerges right at
          the outline.
        - Atom behind the bond: start where the bond starts; the short
          piece that falls on the atom is the bond's shadow on that atom.
      */
      var paShadow = paCenter.z < bondZ ? paCenter : paCore;
      var pbShadow = pbCenter.z < bondZ ? pbCenter : pbCore;

      var clippedDx = pbCore.x - paCore.x;
      var clippedDy = pbCore.y - paCore.y;

      /*
        If two atoms overlap heavily, avoid drawing tiny artefact bonds.
      */
      if (Math.sqrt(clippedDx * clippedDx + clippedDy * clippedDy) < 1.0) {
        return;
      }

      if (bondDashed) {
        var dashUnit = bondWidth * 3.5;
        var gapUnit = bondWidth * 3.0;
        var segmentLen = dashUnit + gapUnit;
        var coreLen = Math.sqrt(clippedDx * clippedDx + clippedDy * clippedDy);
        var dashRepeats = Math.max(4, Math.round(coreLen / segmentLen));
        var dashScale = (coreLen / dashRepeats) / segmentLen;
      
        bondDashArray =
          (dashUnit * dashScale).toFixed(2) +
          " " +
          (gapUnit * dashScale).toFixed(2);
      }

      var x1 = paCore.x.toFixed(2);
      var y1 = paCore.y.toFixed(2);
      var x2 = pbCore.x.toFixed(2);
      var y2 = pbCore.y.toFixed(2);

      hitItems.push(
        makeBondHitSvg(bond, x1, y1, x2, y2)
      );

      /* Metal bonds with their own color are never two-colored. */
      var overrideBondColor = validColor(override.color);
      var thisBondReflRaw = validReflectance(override.reflectance);
      var thisBondRefl = thisBondReflRaw === null ? undefined : thisBondReflRaw;
      /* per-bond two-colored override: true / false, otherwise the global rule */
      var bondTwoColored = override.twoColored === true
        ? true
        : (override.twoColored === false ? false : twoColoredBonds && !isMetalBond && !overrideBondColor);
      var thisBondColor = overrideBondColor || (isMetalBond
        ? metalBondColor
        : (customMonoBondColor || bondColor));
      var ownBondColor = isMetalBond || !!customMonoBondColor || !!overrideBondColor;

      var coreBondSvg = "";

      if (bondTwoColored) {
        var midX = ((paCore.x + pbCore.x) / 2).toFixed(2);
        var midY = ((paCore.y + pbCore.y) / 2).toFixed(2);

        var colorA = bondCoreColorForAtom(a);
        var colorB = bondCoreColorForAtom(b);
        var paintA = bondStroke(colorA, paCore.x, paCore.y, pbCore.x, pbCore.y, bondWidth, thisBondRefl);
        var paintB = bondStroke(colorB, paCore.x, paCore.y, pbCore.x, pbCore.y, bondWidth, thisBondRefl);

        /*
          Use butt caps for the two colored halves so the join in the middle
          stays clean and does not form a round blob.
        */
        coreBondSvg =
          makeLineSvg(
            x1,
            y1,
            midX,
            midY,
            paintA,
            bondWidth,
            "butt",
            bondDashArray
          ) +

          makeLineSvg(
            midX,
            midY,
            x2,
            y2,
            paintB,
            bondWidth,
            "butt",
            bondDashArray
          ) +

          stickCapSvg(paExit, paCenter.x, paCenter.y, paintA) +
          stickCapSvg(pbExit, pbCenter.x, pbCenter.y, paintB);
      } else {
        var monoPaint = fillMode === "shaded"
          ? bondStroke(
              ownBondColor ? thisBondColor : mixColor(thisBondColor, "#ffffff", 0.4),
              paCore.x, paCore.y, pbCore.x, pbCore.y, bondWidth, thisBondRefl
            )
          : thisBondColor;

        coreBondSvg =
          makeLineSvg(
            x1,
            y1,
            x2,
            y2,
            monoPaint,
            bondWidth,
            /* a capped end must be straight, the ellipse rounds it */
            (paExit || pbExit) ? "butt" : bondLineCap,
            bondDashArray
          ) +
          stickCapSvg(paExit, paCenter.x, paCenter.y, monoPaint) +
          stickCapSvg(pbExit, pbCenter.x, pbCenter.y, monoPaint);
      }

      if (fillMode === "toon") {
        if (!bondTwoColored) {
          coreBondSvg = makeLineSvg(x1, y1, x2, y2, ownBondColor ? thisBondColor : (darkPlot ? "#7b8390" : "#d9d9d9"), bondWidth, "butt", bondDashArray);
        }

        coreBondSvg =
          makeLineSvg(x1, y1, x2, y2, toonInk, bondWidth + toonBondInkExtra, "round", bondDashArray) +
          coreBondSvg;
      }

      if (fillMode === "toonLight") {
        /* Pale bond core, outlined in the element color (light-mode colors). */
        var inkWidthBond = bondWidth + toonBondInkExtra;

        if (bondTwoColored) {
          var midLX = ((paCore.x + pbCore.x) / 2).toFixed(2);
          var midLY = ((paCore.y + pbCore.y) / 2).toFixed(2);
          var inkA = bondCoreColorForAtom(a);
          var inkB = bondCoreColorForAtom(b);

          coreBondSvg =
            makeLineSvg(x1, y1, midLX, midLY, inkA, inkWidthBond, "butt", bondDashArray) +
            makeLineSvg(midLX, midLY, x2, y2, inkB, inkWidthBond, "butt", bondDashArray) +
            makeLineSvg(x1, y1, midLX, midLY, mixColor(inkA, paper, 0.6), bondWidth, "butt", bondDashArray) +
            makeLineSvg(midLX, midLY, x2, y2, mixColor(inkB, paper, 0.6), bondWidth, "butt", bondDashArray);
        } else {
          coreBondSvg =
            makeLineSvg(x1, y1, x2, y2, thisBondColor, inkWidthBond, "round", bondDashArray) +
            makeLineSvg(x1, y1, x2, y2, mixColor(thisBondColor, paper, 0.78), bondWidth, "butt", bondDashArray);
        }
      }

      var haloBondSvg = "";

      if (bondHaloWidth > 0) {
        var haloDx = pbHalo.x - paHalo.x;
        var haloDy = pbHalo.y - paHalo.y;

        if (Math.sqrt(haloDx * haloDx + haloDy * haloDy) >= 1.0) {
          haloBondSvg =
            makeLineSvg(
              paHalo.x.toFixed(2),
              paHalo.y.toFixed(2),
              pbHalo.x.toFixed(2),
              pbHalo.y.toFixed(2),
              bondHaloColor,
              bondHaloWidth,
              "butt",
              bondDashArray
            );
        }
      }

      /*
        Bond drawing order:
        1. white halo, wide, clipped shorter than the core bond
        2. grey slightly offset shadow for solid bonds only
        3. black/two-colored core bond

        Dashed bonds intentionally skip the grey shadow because the offset
        shadow can fall into the dash gaps and make the bond look irregular.
      */
      var bondShadowSvg = (!bondShadows || bondDashed)
        ? ""
        : makeLineSvg(
            (paShadow.x + bondShadowDx).toFixed(2),
            (paShadow.y + bondShadowDy).toFixed(2),
            (pbShadow.x + bondShadowDx).toFixed(2),
            (pbShadow.y + bondShadowDy).toFixed(2),
            bondShadowColor,
            bondShadowWidth,
            "butt",
            ""
          );

      drawItems.push({
        layer: 10,
        z: (paCenter.z + pbCenter.z) / 2,
        svg: withOpacity(
          haloBondSvg +

          bondShadowSvg +

          coreBondSvg,
          bondOpacity(bond, a, b)
        )
      });
    });

    /*
      Metal-Cg bonds and centroid dots (hapto coordination, see above).
      Styled like the other bonds; metal-ligand settings (own color,
      dashed) apply, two-colored bonds use metal and ring colors.
    */
    haptoGroups.forEach(function (group) {
      var metal = group.metal;
      var pM = screenPoint(metal.cart);
      var pC = screenPoint(group.cart);
      var start = clipBondEndpointToAtomWithGap(metal, pM, pC, zeroBondGap ? 0 : bondAtomGap);
      var dx = pC.x - start.x;
      var dy = pC.y - start.y;

      if (Math.sqrt(dx * dx + dy * dy) < 1.0) {
        return;
      }

      var dashed = metalBondMode === "dashed";
      var dashArray = "";

      if (dashed) {
        var len = Math.sqrt(dx * dx + dy * dy);
        var unit = bondWidth * 6.5;
        var reps = Math.max(3, Math.round(len / unit));
        var scaleDash = (len / reps) / unit;
        dashArray = (bondWidth * 3.5 * scaleDash).toFixed(2) + " " + (bondWidth * 3.0 * scaleDash).toFixed(2);
      }

      var x1 = start.x.toFixed(2);
      var y1 = start.y.toFixed(2);
      var x2 = pC.x.toFixed(2);
      var y2 = pC.y.toFixed(2);
      var core = "";

      if (metalBondMode !== "same") {
        core = makeLineSvg(x1, y1, x2, y2,
          fillMode === "shaded" ? bondStroke(metalBondColor, start.x, start.y, pC.x, pC.y, bondWidth) : metalBondColor,
          bondWidth, "butt", dashArray);
      } else if (twoColoredBonds) {
        var mx = ((start.x + pC.x) / 2).toFixed(2);
        var my = ((start.y + pC.y) / 2).toFixed(2);
        var cA = bondCoreColorForAtom(metal);
        var cB = bondCoreColorForAtom(group.ringAtom);

        core =
          makeLineSvg(x1, y1, mx, my, bondStroke(cA, start.x, start.y, pC.x, pC.y, bondWidth), bondWidth, "butt", dashArray) +
          makeLineSvg(mx, my, x2, y2, bondStroke(cB, start.x, start.y, pC.x, pC.y, bondWidth), bondWidth, "butt", dashArray);
      } else {
        var mono = customMonoBondColor || bondColor;

        core = makeLineSvg(x1, y1, x2, y2,
          fillMode === "shaded" ? bondStroke(mono, start.x, start.y, pC.x, pC.y, bondWidth) : mono,
          bondWidth, "butt", dashArray);
      }

      var halo = bondHaloWidth > 0 && !zeroBondGap
        ? makeLineSvg(x1, y1, x2, y2, bondHaloColor, bondHaloWidth, "butt", dashArray)
        : "";

      drawItems.push({
        layer: 10,
        z: (pM.z + pC.z) / 2,
        svg: halo + core
      });

      /* centroid: a small dot in the line color, drawn above the ring bonds */
      var dotR = Math.max(1.6, bondWidth * 0.85);
      var dotColor = darkPlot ? "#e5e7eb" : "#222222";

      drawItems.push({
        layer: 10,
        z: pC.z - 0.001,
        svg: "<circle cx=\"" + x2 + "\" cy=\"" + y2 + "\" r=\"" + dotR.toFixed(2) +
          "\" fill=\"" + dotColor + "\"" +
          (bondHaloWidth > 0 && !zeroBondGap ? " stroke=\"" + bondHaloColor + "\" stroke-width=\"" + (dotR * 0.6).toFixed(2) + "\"" : "") +
          "/>"
      });
    });

    /*
      User-selected hydrogen-bond annotations.

      These are not part of the normal CIF geometry bond table.
      They are drawn as dashed H···A contacts and are supplied by the UI
      through options.hydrogenBonds.
    */
    hydrogenBonds.forEach(function (hbond) {
      var hydrogen = atomByKey[hbond.hydrogenAtomKey];
      var acceptor = atomByKey[hbond.acceptorAtomKey];

      if (!hydrogen || !acceptor) {
        return;
      }

      var phCenter = screenPoint(hydrogen.cart);
      var paCenter = screenPoint(acceptor.cart);

      var hbondGap = 1.0;

      var ph = clipBondEndpointToAtomWithGap(
        hydrogen,
        phCenter,
        paCenter,
        hbondGap
      );

      var pa = clipBondEndpointToAtomWithGap(
        acceptor,
        paCenter,
        phCenter,
        hbondGap
      );

      var dx = pa.x - ph.x;
      var dy = pa.y - ph.y;

      if (Math.sqrt(dx * dx + dy * dy) < 1.0) {
        return;
      }

      var x1 = ph.x.toFixed(2);
      var y1 = ph.y.toFixed(2);
      var x2 = pa.x.toFixed(2);
      var y2 = pa.y.toFixed(2);

      var hbondWidth = Math.max(1.2, bondWidth * 0.70);
      var hbondDashArray =
        (hbondWidth * 3.0).toFixed(2) +
        " " +
        (hbondWidth * 2.4).toFixed(2);

      hitItems.push(
        makeHydrogenBondHitSvg(hbond, x1, y1, x2, y2)
      );

      drawItems.push({
        layer: 12,
        z: (phCenter.z + paCenter.z) / 2,
        svg:
          makeLineSvg(
            x1,
            y1,
            x2,
            y2,
            hbond.color || (darkPlot ? "#60a5fa" : "#2563eb"),
            hbondWidth,
            "round",
            hbondDashArray
          )
      });
    });

    /*
      Contacts: dashed lines (added distances shown as contacts).
    */
    contactLines.forEach(function (cl) {
      var pc1 = screenPoint(cl.a.cart);
      var pc2 = screenPoint(cl.b.cart);
      var q1 = clipBondEndpointToAtomWithGap(cl.a, pc1, pc2, 1.0);
      var q2 = clipBondEndpointToAtomWithGap(cl.b, pc2, pc1, 1.0);
      var cdx = q2.x - q1.x;
      var cdy = q2.y - q1.y;

      if (Math.sqrt(cdx * cdx + cdy * cdy) < 1.0) {
        return;
      }

      var cw = Math.max(1.2, bondWidth * 0.85);
      var cdash = (cw * 3.0).toFixed(2) + " " + (cw * 2.4).toFixed(2);

      hitItems.push(
        "<line data-contact-key=\"" + escapeXml(cl.id) + "\" x1=\"" + q1.x.toFixed(2) + "\" y1=\"" + q1.y.toFixed(2) +
        "\" x2=\"" + q2.x.toFixed(2) + "\" y2=\"" + q2.y.toFixed(2) +
        "\" stroke=\"transparent\" stroke-width=\"14\" stroke-linecap=\"round\" pointer-events=\"stroke\"/>"
      );

      drawItems.push({
        layer: 12,
        z: (pc1.z + pc2.z) / 2,
        svg: makeLineSvg(
          q1.x.toFixed(2), q1.y.toFixed(2), q2.x.toFixed(2), q2.y.toFixed(2),
          lineInk ? inkColor : bondColor,
          cw,
          "round",
          cdash
        )
      });
    });

    /*
      Measurement texts (distances at the line middle, parallel to it;
      angles with an arc at the vertex), drawn above the labels; moved by
      dragging like labels.
    */
    measureItems.forEach(function (m) {
      var svgParts = "";
      var ink = labelInk || lineInk ? inkColor : (darkPlot ? "#e5e7eb" : "#111111");

      if (m.arc) {
        svgParts +=
          "<path d=\"M " + m.arc.x1.toFixed(2) + " " + m.arc.y1.toFixed(2) +
          " A " + m.arc.r.toFixed(2) + " " + m.arc.r.toFixed(2) + " 0 0 " + m.arc.sweep + " " +
          m.arc.x2.toFixed(2) + " " + m.arc.y2.toFixed(2) +
          "\" fill=\"none\" stroke=\"" + ink + "\" stroke-width=\"" + Math.max(0.8, bondWidth * 0.3).toFixed(2) + "\"/>";
      }

      var rot = m.rotate ? " transform=\"rotate(" + m.rotate.toFixed(2) + " " + m.cx.toFixed(2) + " " + m.cy.toFixed(2) + ")\"" : "";

      svgParts +=
        "<text data-measure-for=\"" + escapeXml(m.key) + "\" x=\"" + m.cx.toFixed(2) + "\" y=\"" + m.cy.toFixed(2) +
        "\" dy=\"0.35em\" text-anchor=\"middle\" font-family=\"Arial, sans-serif\" font-size=\"" + measureFontSize.toFixed(2) +
        "\" fill=\"" + ink + "\" stroke=\"" + paper + "\" stroke-width=\"" + labelHaloWidth +
        "\" paint-order=\"stroke fill\" stroke-linejoin=\"round\"" + rot + ">" + escapeXml(m.text) + "</text>";

      drawItems.push({ layer: 31, z: 0, svg: svgParts });

      labelHitItems.push(
        "<rect data-measure-key=\"" + escapeXml(m.key) + "\"" +
        " data-anchor-x=\"" + m.cx.toFixed(2) + "\" data-anchor-y=\"" + m.cy.toFixed(2) + "\"" +
        " data-atom-x=\"" + m.refX.toFixed(2) + "\" data-atom-y=\"" + m.refY.toFixed(2) + "\"" +
        " x=\"" + (m.cx - m.w / 2 - 2).toFixed(2) + "\" y=\"" + (m.cy - m.h / 2).toFixed(2) + "\"" +
        " width=\"" + (m.w + 4).toFixed(2) + "\" height=\"" + m.h.toFixed(2) + "\"" + rot +
        " fill=\"transparent\" pointer-events=\"all\" style=\"cursor: move\"/>"
      );
    });

    /*
      Atoms / ellipsoids.
    */
    atoms.forEach(function (atom) {
      var style = styleForAtom(atom);
      var color = atomOutlineColor(style);
      var axes = getAxesForAtom(atom);
      var centerProjected = screenPoint(atom.cart);
      var thisAtomOpacity = atomOpacity(atom);
      var firstAtomItem = drawItems.length;
      
      hitItems.push(
        makeAtomHitSvg(atom, centerProjected)
      );      

      if (axes) {
        var rings = [
          [axes[0], axes[1]],
          [axes[0], axes[2]],
          [axes[1], axes[2]]
        ].map(function (pair) {
          return makeRingPoints(atom.cart, pair[0], pair[1], 64);
        });

        /*
          Filled ORTEP ellipsoid.

          Drawing order inside the atom item:
          1. opaque filled projected ellipsoid silhouette
          2. ellipsoid ring lines on top

          Because the whole item is depth-sorted, nearer filled ellipsoids
          hide bonds and ellipsoids behind them.
        */
        var ringSvg = "";
        var innerLineWidth = atom.element === "H"
          ? hydrogenEllipsoidLineWidth
          : (style.ellipsoidWidth
              ? style.ellipsoidWidth * finalOrtepLineScale
              : ellipsoidLineWidth);
        var wantsInnerLines =
          style.showRings !== false ||
          (innerLinesOnCarbon && atom.element === "C");
        var effectiveStyle = ellipsoidStyle;

        if (atom.element === "H" && effectiveStyle !== "principal") {
          effectiveStyle = "outline";
        }

        if (ballHasLines(atom)) {
          effectiveStyle = "principal";
        } else if (drawsAsBall(atom) || !wantsInnerLines || effectiveStyle === "outline") {
          effectiveStyle = "none";
        }

        /* Axis directions pointing toward the viewer (toward viewer = -viewZ). */
        var frontAxes = axes.map(function (axis) {
          return dot3(axis, bestView.view.z) > 0 ? scale3(axis, -1) : axis;
        });

        if (effectiveStyle === "octant") {
          var octantFill = fillMode === "light"
            ? mixColor(color, paper, 0.35)
            : mixColor(atomBaseColor(style), "#000000", 0.4);

          ringSvg += [[0, 1], [0, 2], [1, 2]].map(function (pair) {
            var a = frontAxes[pair[0]];
            var b = frontAxes[pair[1]];
            var pts = [centerProjected];

            for (var k = 0; k <= 16; k++) {
              var t = (Math.PI / 2) * k / 16;
              pts.push(screenPoint(add3(atom.cart, add3(scale3(a, Math.cos(t)), scale3(b, Math.sin(t))))));
            }

            return polygonSvg(pts, octantFill, color, innerLineWidth * 0.75);
          }).join("");
        }

        if (effectiveStyle === "axes") {
          ringSvg += frontAxes.map(function (axis) {
            var p1 = screenPoint(add3(atom.cart, axis));
            var p2 = screenPoint(sub3(atom.cart, axis));

            return "<line x1=\"" + p1.x.toFixed(2) + "\" y1=\"" + p1.y.toFixed(2) +
              "\" x2=\"" + p2.x.toFixed(2) + "\" y2=\"" + p2.y.toFixed(2) +
              "\" stroke=\"" + color + "\" stroke-width=\"" + (innerLineWidth * 0.8).toFixed(2) +
              "\" stroke-linecap=\"round\"/>";
          }).join("");
        }

        if (effectiveStyle === "principal" || effectiveStyle === "octant") {
          var ringAxisPairs = [
            [axes[0], axes[1]],
            [axes[0], axes[2]],
            [axes[1], axes[2]]
          ];

          ringSvg += rings.map(function (ring, ringIndex) {
            return ringPolylineSvg(
              ring,
              color,
              innerLineWidth,
              {
                center: atom.cart,
                axisA: ringAxisPairs[ringIndex][0],
                axisB: ringAxisPairs[ringIndex][1],
                viewDir: bestView.view.z
              },
              showBackfaces
            );
          }).join("");
        }

        drawItems.push({
          layer: 10,
          z: centerProjected.z,
          svg:
            filledEllipsoidSvg(atom, axes, style) +
            ringSvg
        });
      } else {
        var r = fallbackAtomRadiusAngstrom(atom, style) * scale;

        if (isToon) {
          var circle = [];

          for (var ci = 0; ci < 48; ci++) {
            circle.push({
              x: centerProjected.x + r * Math.cos(2 * Math.PI * ci / 48),
              y: centerProjected.y + r * Math.sin(2 * Math.PI * ci / 48)
            });
          }

          drawItems.push({ layer: 10, z: centerProjected.z, svg: toonShapeSvg(circle, style) });
        } else
        drawItems.push({
          layer: 10,
          z: centerProjected.z,
          svg:
            "<circle cx=\"" + centerProjected.x.toFixed(2) +
            "\" cy=\"" + centerProjected.y.toFixed(2) +
            "\" r=\"" + r.toFixed(2) +
            "\" fill=\"" + atomFillColor(style, true) + "\" stroke=\"" + color +
            "\" stroke-width=\"" + (
              style.fallbackStrokeWidth
                ? style.fallbackStrokeWidth * finalOrtepLineScale
                : atomFallbackLineWidth
            ) +
            "\"/>"
        });
      }

      /*
        Labels always above geometry.
        Position is optimized once in labelLayout.
      */
      if (showLabels && atomLabelVisible(atom)) {
        var placement = optimizeLabels
          ? labelLayout[atom.key]
          : {
              x: centerProjected.x + 5,
              y: centerProjected.y - 5,
              bbox: labelBBox(
                centerProjected.x + 5,
                centerProjected.y - 5,
                atom.displayLabel || atom.label,
                labelFontSize,
                labelPadding
              ),
              style: style
            };

        drawItems.push({
          layer: 30,
          z: centerProjected.z,
          svg: labelSvg(atom, placement)
        });
      }

      /* atom opacity: every item drawn for this atom (shape, rings, label) */
      if (thisAtomOpacity < 0.999) {
        for (var oi = firstAtomItem; oi < drawItems.length; oi++) {
          drawItems[oi].svg = withOpacity(drawItems[oi].svg, thisAtomOpacity);
        }
      }
    });

    /*
      Correct depth sorting for this codebase.

      Earlier version was:
        return a.z - b.z;

      That was reversed for your rendered view.

      Now:
      - larger z = farther away = drawn first
      - smaller z = closer = drawn later
      - foreground halos cut through background bonds
    */
    drawItems.sort(function (a, b) {
      var la = a.layer || 10;
      var lb = b.layer || 10;

      if (la !== lb) {
        return la - lb;
      }

      return b.z - a.z;
    });

    var svg =
      "<svg xmlns=\"http://www.w3.org/2000/svg\" " +
      "width=\"" + width + "\" height=\"" + height + "\" " +
      "viewBox=\"0 0 " + width + " " + height + "\" " +
      "data-fit-scale=\"" + fitScale.toFixed(4) + "\" " +
      "data-projection-scale=\"" + scale.toFixed(4) + "\">" +
        (Object.keys(gradientDefs).length
          ? "<defs>" + Object.keys(gradientDefs).map(function (id) {
              return gradientDefs[id];
            }).join("") + "</defs>"
          : "") +
        "<rect x=\"0\" y=\"0\" width=\"100%\" height=\"100%\" fill=\"" + paper + "\"/>" +
        "<g>" +
          drawItems.map(function (item) {
            return item.svg;
          }).join("") +
        "</g>" +
        "<g class=\"ortep-hit-layer\">" +
          hitItems.join("") +
          labelHitItems.join("") +
        "</g>" +
      "</svg>";

    currentDarkPaper = null;

    return svg;
  }
  function makeSvgPublic(fragment, options) {
    options = options || {};
    fragment._model = fragment._model || options.model;

    return makeSvg(fragment, options);
  }

  function makeFragmentForCenterPublic(model, centerLabel, options) {
    var fragment = makeFragmentForCenter(model, centerLabel, options);
    fragment._model = model;
    return fragment;
  }

  function makeBondedComponentForAtomPublic(model, startLabel, options) {
    var fragment = makeBondedComponentForAtom(model, startLabel, options);
    fragment._model = model;
    return fragment;
  }

CIFLord.OrtepSvg = {
  parseCif: parseCif,

  makeFragmentForCenter: makeFragmentForCenterPublic,
  makeBondedComponentForAtom: makeBondedComponentForAtomPublic,

  makeViewState: makeViewState,
  rotateView: rotateView,

  makeSvg: makeSvgPublic,

  sphereGradientStops: sphereGradientStops,

  affineFromOperation: affineFromOperation,
  composeAffine: composeAffine,
  inverseAffine: inverseAffine,
  applyAffine: applyAffine,
  identityTransform: identityTransform,

  _internal: {
    eigenSym3: eigenSym3,
    ellipsoidAxes: ellipsoidAxes,
    transformAdpToCartesian: transformAdpToCartesian,
    affineFromSymCode: affineFromSymCode,
    composeAffine: composeAffine,
    inverseAffine: inverseAffine
  }
};
})();