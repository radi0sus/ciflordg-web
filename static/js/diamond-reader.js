(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Reader for Diamond 3 documents (*.diamdoc, Crystal Impact).

    The binary format is not documented; the layout used here was worked out
    from example files and checked against their CIFs (see the project doc
    claude/diamond-diamdoc-format.md). A document is turned into CIF text,
    so the rest of the app works exactly as for a CIF. Only the structure
    data that a CIF would carry is taken over; refinement and data
    collection details are not stored by Diamond and stay missing.

    From the pictures only what the app can show is used: the drawing style
    (recognized as sd-standard or fm-presentation), the orientation and the
    molecule shown.

    File layout: "Diamond 3 Document" header, then from offset 0x1C a flat
    list of blocks: uint32 tag, uint32 length, content (little-endian).
    Picture blocks follow a 0x2F1 block until the next 0x2F1.
  */

  var MAGIC = "Diamond 3 Document";
  var MISSING = -999;

  var SYMBOLS = [
    "", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar",
    "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr",
    "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn", "Sb", "Te", "I", "Xe",
    "Cs", "Ba", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu",
    "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg", "Tl", "Pb", "Bi", "Po", "At", "Rn",
    "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf", "Es", "Fm", "Md", "No", "Lr"
  ];

  /* standard Hermann-Mauguin symbols (setting 0 = standard setting in Diamond) */
  var SPACE_GROUPS = {
    1: "P 1", 2: "P -1", 3: "P 2", 4: "P 21", 5: "C 2", 6: "P m", 7: "P c", 8: "C m", 9: "C c",
    10: "P 2/m", 11: "P 21/m", 12: "C 2/m", 13: "P 2/c", 14: "P 21/c", 15: "C 2/c",
    16: "P 2 2 2", 17: "P 2 2 21", 18: "P 21 21 2", 19: "P 21 21 21", 20: "C 2 2 21", 21: "C 2 2 2",
    22: "F 2 2 2", 23: "I 2 2 2", 24: "I 21 21 21", 25: "P m m 2", 26: "P m c 21", 27: "P c c 2",
    28: "P m a 2", 29: "P c a 21", 30: "P n c 2", 31: "P m n 21", 32: "P b a 2", 33: "P n a 21",
    34: "P n n 2", 35: "C m m 2", 36: "C m c 21", 37: "C c c 2", 38: "A m m 2", 39: "A e m 2",
    40: "A m a 2", 41: "A e a 2", 42: "F m m 2", 43: "F d d 2", 44: "I m m 2", 45: "I b a 2",
    46: "I m a 2", 47: "P m m m", 48: "P n n n", 49: "P c c m", 50: "P b a n", 51: "P m m a",
    52: "P n n a", 53: "P m n a", 54: "P c c a", 55: "P b a m", 56: "P c c n", 57: "P b c m",
    58: "P n n m", 59: "P m m n", 60: "P b c n", 61: "P b c a", 62: "P n m a", 63: "C m c m",
    64: "C m c e", 65: "C m m m", 66: "C c c m", 67: "C m m e", 68: "C c c e", 69: "F m m m",
    70: "F d d d", 71: "I m m m", 72: "I b a m", 73: "I b c a", 74: "I m m a",
    75: "P 4", 76: "P 41", 77: "P 42", 78: "P 43", 79: "I 4", 80: "I 41", 81: "P -4", 82: "I -4",
    83: "P 4/m", 84: "P 42/m", 85: "P 4/n", 86: "P 42/n", 87: "I 4/m", 88: "I 41/a",
    92: "P 41 21 2", 96: "P 43 21 2", 114: "P -4 21 c", 122: "I -4 2 d", 130: "P 4/n c c",
    136: "P 42/m n m", 141: "I 41/a m d", 142: "I 41/a c d",
    143: "P 3", 144: "P 31", 145: "P 32", 146: "R 3", 147: "P -3", 148: "R -3",
    152: "P 31 2 1", 154: "P 32 2 1", 155: "R 3 2", 161: "R 3 c", 163: "P -3 1 c", 165: "P -3 c 1",
    166: "R -3 m", 167: "R -3 c", 169: "P 61", 170: "P 65", 173: "P 63", 176: "P 63/m",
    182: "P 63 2 2", 185: "P 63 c m", 186: "P 63 m c", 191: "P 6/m m m", 194: "P 63/m m c",
    195: "P 2 3", 198: "P 21 3", 199: "I 21 3", 200: "P m -3", 201: "P n -3", 202: "F m -3",
    203: "F d -3", 204: "I m -3", 205: "P a -3", 206: "I a -3", 212: "P 43 3 2", 213: "P 41 3 2",
    216: "F -4 3 m", 217: "I -4 3 m", 218: "P -4 3 n", 220: "I -4 3 d", 221: "P m -3 m",
    223: "P m -3 n", 225: "F m -3 m", 227: "F d -3 m", 229: "I m -3 m", 230: "I a -3 d"
  };

  /* non-standard settings seen in Diamond documents: IT number * 100 + setting */
  var SPACE_GROUP_SETTINGS = {
    1401: "P 21/n",
    1402: "P 21/a"
  };

  function crystalSystem(it) {
    if (it < 1) return "";
    if (it <= 2) return "triclinic";
    if (it <= 15) return "monoclinic";
    if (it <= 74) return "orthorhombic";
    if (it <= 142) return "tetragonal";
    if (it <= 167) return "trigonal";
    if (it <= 194) return "hexagonal";
    if (it <= 230) return "cubic";
    return "";
  }

  /* ---------- binary helpers ---------- */

  function isDiamondDocument(buffer) {
    if (!buffer || buffer.byteLength < 0x1C) {
      return false;
    }

    var bytes = new Uint8Array(buffer, 0, MAGIC.length);
    var s = "";

    for (var i = 0; i < bytes.length; i++) {
      s += String.fromCharCode(bytes[i]);
    }

    return s === MAGIC;
  }

  function cString(view, offset, maxLength) {
    var s = "";

    for (var i = 0; i < maxLength && offset + i < view.byteLength; i++) {
      var c = view.getUint8(offset + i);

      if (c === 0) {
        break;
      }

      s += String.fromCharCode(c);
    }

    return s;
  }

  function readBlocks(buffer) {
    var view = new DataView(buffer);
    var off = 0x1C;
    var global = {};
    var pictures = [];
    var current = null;

    while (off + 8 <= view.byteLength) {
      var tag = view.getUint32(off, true);
      var len = view.getUint32(off + 4, true);
      var start = off + 8;

      if (start + len > view.byteLength) {
        throw new Error("Damaged Diamond document (block 0x" + tag.toString(16) + " runs past the end).");
      }

      var block = new DataView(buffer, start, len);

      if (tag === 0x2F1) {
        current = { name: cString(block, 16, len - 16), blocks: {} };
        pictures.push(current);
      } else {
        var target = current ? current.blocks : global;

        (target[tag] = target[tag] || []).push(block);
      }

      off = start + len;
    }

    return { global: global, pictures: pictures };
  }

  function first(blocks, tag) {
    return blocks[tag] && blocks[tag][0] ? blocks[tag][0] : null;
  }

  function f32(v, o) {
    return v.getFloat32(o, true);
  }

  function i32(v, o) {
    return v.getInt32(o, true);
  }

  function isSet(x) {
    return isFinite(x) && x !== MISSING && Math.abs(x - MISSING) > 1e-3;
  }

  /* string block: uint32 length (incl. the terminating zero), text */
  function stringBlock(blocks, tag) {
    var b = first(blocks, tag);

    if (!b || b.byteLength < 5) {
      return "";
    }

    return cString(b, 4, b.byteLength - 4).trim();
  }

  /* ---------- structure ---------- */

  function readCell(g) {
    var b = first(g, 0x100);

    if (!b || b.byteLength < 52) {
      throw new Error("No unit cell in the Diamond document.");
    }

    var v = [];

    for (var i = 0; i < 12; i++) {
      v.push(f32(b, 4 + 4 * i));
    }

    return {
      a: v[0], b: v[1], c: v[2], alpha: v[3], beta: v[4], gamma: v[5],
      aEsd: v[6], bEsd: v[7], cEsd: v[8], alphaEsd: v[9], betaEsd: v[10], gammaEsd: v[11]
    };
  }

  function readSymmetry(g) {
    var b = first(g, 0x114);
    var ops = [];

    if (b) {
      var n = i32(b, 0);

      for (var k = 0; k < n && 4 + 48 * (k + 1) <= b.byteLength; k++) {
        var m = [];

        for (var j = 0; j < 12; j++) {
          m.push(f32(b, 4 + 48 * k + 4 * j));
        }

        ops.push({ r: [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)], t: m.slice(9, 12) });
      }
    }

    if (!ops.length) {
      ops.push({ r: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] });
    }

    /* lattice centering vectors (C2/c: (0,0,0) and (1/2,1/2,0)) */
    var c = first(g, 0x115);
    var centers = [[0, 0, 0]];

    if (c && c.byteLength >= 16) {
      var nc = i32(c, 0);
      var list = [];

      for (var q = 0; q < nc && 4 + 12 * (q + 1) <= c.byteLength; q++) {
        list.push([f32(c, 4 + 12 * q), f32(c, 8 + 12 * q), f32(c, 12 + 12 * q)]);
      }

      if (list.length) {
        centers = list;
      }
    }

    return { ops: ops, centers: centers };
  }

  function readAtoms(g) {
    var b = first(g, 0x120);

    if (!b) {
      throw new Error("No atoms in the Diamond document.");
    }

    var n = i32(b, 4);
    var atoms = [];

    for (var k = 0; k < n && 8 + 66 * (k + 1) <= b.byteLength; k++) {
      var o = 8 + 66 * k;

      atoms.push({
        index: k,
        z: b.getUint16(o, true),
        label: cString(b, o + 2, 8),
        x: f32(b, o + 14), y: f32(b, o + 18), zf: f32(b, o + 22),
        xEsd: f32(b, o + 26), yEsd: f32(b, o + 30), zEsd: f32(b, o + 34),
        occ: f32(b, o + 38), occEsd: f32(b, o + 42),
        ueq: f32(b, o + 50), ueqEsd: f32(b, o + 54),
        aniso: null,
        assembly: "",
        group: ""
      });
    }

    /* anisotropic displacement: U11 U22 U33 U12 U13 U23 + esds */
    var a = first(g, 0x121);

    if (a) {
      var na = i32(a, 4);
      var size = na > 0 ? Math.floor((a.byteLength - 8) / na) : 52;

      for (var q = 0; q < na; q++) {
        var p = 8 + size * q;
        var idx = i32(a, p);
        var u = [];

        for (var j = 0; j < 12; j++) {
          u.push(f32(a, p + 4 + 4 * j));
        }

        if (atoms[idx]) {
          atoms[idx].aniso = u;
        }
      }
    }

    /* disorder: int atom, char[4] assembly, int ?, char[8] group */
    var d = first(g, 0x128);

    if (d && d.byteLength >= 8) {
      var nd = i32(d, 4);

      for (var r = 0; r < nd && 8 + 20 * (r + 1) <= d.byteLength; r++) {
        var s = 8 + 20 * r;
        var atom = atoms[i32(d, s)];

        if (atom) {
          atom.assembly = cString(d, s + 4, 4).trim();
          atom.group = cString(d, s + 12, 8).trim();
        }
      }
    }

    return atoms;
  }

  function readGeometry(g, tag, nAtoms) {
    var b = first(g, tag);
    var out = [];

    if (!b || b.byteLength < 8) {
      return out;
    }

    var n = i32(b, 4);

    if (n <= 0) {
      return out;
    }

    var size = Math.floor((b.byteLength - 8) / n);
    var count = tag === 0x160 ? 2 : 3;

    /*
      Bonds: block 0x124 lists exactly the CIF's own bonds (atom, symmetry
      code, atom, symmetry code). Distances measured in Diamond are also in
      0x160, and their origin byte is not always 2 (sjg2_24: an Fe2...Fe2
      distance of 11.95 Å carries a 1), so 0x124 decides when present.
    */
    var cifBondKeys = null;
    var topology = tag === 0x160 ? first(g, 0x124) : null;

    if (topology && topology.byteLength >= 8) {
      var nt = i32(topology, 4);
      var tsize = nt > 0 ? Math.floor((topology.byteLength - 8) / nt) : 24;

      if (nt > 0 && tsize >= 16) {
        cifBondKeys = {};

        for (var t = 0; t < nt; t++) {
          var to = 8 + tsize * t;
          var e1 = i32(topology, to) + ":" + i32(topology, to + 4);
          var e2 = i32(topology, to + 8) + ":" + i32(topology, to + 12);

          cifBondKeys[e1 + "|" + e2] = true;
          cifBondKeys[e2 + "|" + e1] = true;
        }
      }
    }

    for (var k = 0; k < n; k++) {
      var o = 8 + size * k;
      var ref = [];

      for (var j = 0; j < count; j++) {
        ref.push({ atom: i32(b, o + 8 * j), sym: i32(b, o + 8 * j + 4) });
      }

      var ok = ref.every(function (r) {
        return r.atom >= 0 && r.atom < nAtoms;
      });

      /*
        Bonds: the last byte is 1 for the CIF's bonds and 2 for distances
        measured in Diamond (e.g. long metal...metal distances); only the
        CIF's own bonds are taken over.
      */
      if (tag === 0x160 && cifBondKeys) {
        if (!cifBondKeys[ref[0].atom + ":" + ref[0].sym + "|" + ref[1].atom + ":" + ref[1].sym]) {
          ok = false;
        }
      } else if (tag === 0x160 && size >= 26 && b.getUint8(o + 25) !== 1) {
        ok = false;
      }

      if (ok) {
        out.push({ refs: ref, value: f32(b, o + 8 * count), esd: f32(b, o + 8 * count + 4) });
      }
    }

    return out;
  }

  /* ---------- CIF text ---------- */

  function trimNumber(text) {
    return text.indexOf(".") >= 0 ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
  }

  /* value(esd) as written by SHELXL: esd with 1-2 digits, at most 19 */
  function withEsd(value, esd, plainDecimals) {
    if (!isSet(value)) {
      return "?";
    }

    if (isSet(esd) && esd > 0) {
      for (var d = 0; d <= 8; d++) {
        if (esd * Math.pow(10, d) >= 1.95) {
          var n = Math.round(esd * Math.pow(10, d));

          return value.toFixed(d) + "(" + n + ")";
        }
      }
    }

    /* without esd: drop trailing zeros, keep at least one decimal */
    var plain = value.toFixed(plainDecimals);

    return plain.indexOf(".") >= 0 ? plain.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ".0") : plain;
  }

  function fraction(v) {
    var x = Math.round(v * 12);

    if (Math.abs(v * 12 - x) > 1e-3) {
      return trimNumber(v.toFixed(4));
    }

    var den = 12;
    var num = x;
    var gcd = function (a, b) { return b ? gcd(b, a % b) : Math.abs(a); };
    var c = gcd(num, den);

    num /= c;
    den /= c;

    return den === 1 ? String(num) : num + "/" + den;
  }

  function symopXyz(op, center) {
    var names = ["x", "y", "z"];

    return op.r.map(function (row, i) {
      var parts = "";

      row.forEach(function (v, j) {
        if (Math.abs(v) < 1e-6) {
          return;
        }

        var sign = v < 0 ? "-" : (parts ? "+" : "");
        var mag = Math.abs(Math.abs(v) - 1) < 1e-6 ? "" : fraction(Math.abs(v)) + "*";

        parts += sign + mag + names[j];
      });

      var t = op.t[i] + (center ? center[i] : 0);

      t = t - Math.floor(t + 1e-6);

      if (Math.abs(t) > 1e-6) {
        parts += "+" + fraction(t);
      }

      return parts || "0";
    }).join(",");
  }

  function cifQuote(text) {
    text = String(text == null ? "" : text);

    if (!text) {
      return "?";
    }

    if (/^[^\s'"_#$;\[\]]\S*$/.test(text) && !/^(data_|loop_|save_|global_|stop_)/i.test(text)) {
      return text;
    }

    if (text.indexOf("'") < 0) {
      return "'" + text + "'";
    }

    return "\"" + text.replace(/"/g, "'") + "\"";
  }

  /* Diamond symmetry code: bytes tx ty tz (signed) and the operator index */
  function symmetryCode(code, nOps) {
    if (!code) {
      return ".";
    }

    var tx = (code << 24) >> 24;
    var ty = (code << 16) >> 24;
    var tz = (code << 8) >> 24;
    var op = (code >>> 24) & 0xff;

    if (op >= nOps) {
      return null;
    }

    if (!tx && !ty && !tz && op === 0) {
      return ".";
    }

    if (Math.abs(tx) > 4 || Math.abs(ty) > 4 || Math.abs(tz) > 4) {
      return null;
    }

    return (op + 1) + "_" + (5 + tx) + (5 + ty) + (5 + tz);
  }

  function cellVolume(cell) {
    var r = Math.PI / 180;
    var ca = Math.cos(cell.alpha * r);
    var cb = Math.cos(cell.beta * r);
    var cg = Math.cos(cell.gamma * r);

    return cell.a * cell.b * cell.c * Math.sqrt(Math.max(0, 1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg));
  }

  /* esd of V from the cell esds (error propagation, numerical derivatives) */
  function cellVolumeEsd(cell) {
    var keys = ["a", "b", "c", "alpha", "beta", "gamma"];
    var sum = 0;

    keys.forEach(function (key) {
      var esd = cell[key + "Esd"];

      if (!isSet(esd) || esd <= 0) {
        return;
      }

      var h = key.length === 1 ? 1e-5 : 1e-4;
      var up = Object.assign({}, cell);
      var down = Object.assign({}, cell);

      up[key] += h;
      down[key] -= h;

      var dv = (cellVolume(up) - cellVolume(down)) / (2 * h);

      sum += dv * dv * esd * esd;
    });

    return sum > 0 ? Math.sqrt(sum) : MISSING;
  }

  function toCif(doc, fileName) {
    var g = doc.global;
    var cell = readCell(g);
    var symmetry = readSymmetry(g);
    var atoms = readAtoms(g).filter(function (atom) {
      return atom.z > 0 && atom.label;
    });
    var atomByIndex = {};
    var nAll = readAtoms(g).length;

    atoms.forEach(function (atom) {
      atomByIndex[atom.index] = atom;
    });

    var sgCode = first(g, 0x110) ? i32(first(g, 0x110), 0) : 0;
    var it = Math.floor(sgCode / 100);
    var setting = sgCode % 100;
    var sgName = setting === 0 ? SPACE_GROUPS[it] : SPACE_GROUP_SETTINGS[sgCode];

    var title = stringBlock(g, 0x1FF) || String(fileName || "diamond").replace(/\.diamdoc$/i, "");
    var dataName = title.replace(/[^A-Za-z0-9_.\-]+/g, "_") || "diamond";
    var formula = stringBlock(g, 0x215);
    var program = stringBlock(g, 0x207);

    var b101 = first(g, 0x101);
    var density = b101 && b101.byteLength >= 8 ? f32(b101, 4) : MISSING;
    var weight = b101 && b101.byteLength >= 16 ? f32(b101, 12) : MISSING;
    var zUnits = b101 && b101.byteLength >= 28 ? i32(b101, 24) : 0;

    var nOps = symmetry.ops.length;
    var lines = [];

    lines.push("data_" + dataName);
    lines.push("");
    lines.push("# Converted by CIFLord Web from the Diamond 3 document " + (fileName || "") + ".");
    lines.push("# Refinement and data collection details are not stored in Diamond documents.");
    lines.push("_audit_creation_method            " + cifQuote("CIFLord Web, read from Diamond document " + (fileName || "")));
    lines.push("_ciflord_source_format            diamond");

    if (formula) {
      lines.push("_chemical_formula_sum             " + cifQuote(formula));
    }

    if (isSet(weight) && weight > 0) {
      lines.push("_chemical_formula_weight          " + trimNumber(weight.toFixed(2)));
    }

    if (program) {
      lines.push("_computing_structure_refinement   " + cifQuote(program));
    }

    if (crystalSystem(it)) {
      lines.push("_space_group_crystal_system       " + crystalSystem(it));
    }

    if (it > 0) {
      lines.push("_space_group_IT_number            " + it);
    }

    if (sgName) {
      lines.push("_space_group_name_H-M_alt         " + cifQuote(sgName));
    }

    lines.push("_cell_length_a                    " + withEsd(cell.a, cell.aEsd, 4));
    lines.push("_cell_length_b                    " + withEsd(cell.b, cell.bEsd, 4));
    lines.push("_cell_length_c                    " + withEsd(cell.c, cell.cEsd, 4));
    lines.push("_cell_angle_alpha                 " + withEsd(cell.alpha, cell.alphaEsd, 3).replace(/\.?0+$/, ""));
    lines.push("_cell_angle_beta                  " + withEsd(cell.beta, cell.betaEsd, 3).replace(/\.?0+$/, ""));
    lines.push("_cell_angle_gamma                 " + withEsd(cell.gamma, cell.gammaEsd, 3).replace(/\.?0+$/, ""));
    lines.push("_cell_volume                      " + withEsd(cellVolume(cell), cellVolumeEsd(cell), 1));

    if (zUnits > 0) {
      lines.push("_cell_formula_units_Z             " + zUnits);
    }

    if (isSet(density) && density > 0) {
      lines.push("_exptl_crystal_density_diffrn     " + density.toFixed(3));
    }

    lines.push("");
    lines.push("loop_");
    lines.push(" _space_group_symop_id");
    lines.push(" _space_group_symop_operation_xyz");

    var opId = 1;

    symmetry.centers.forEach(function (center) {
      symmetry.ops.forEach(function (op) {
        lines.push(" " + (opId++) + " " + cifQuote(symopXyz(op, center)));
      });
    });

    lines.push("");
    lines.push("loop_");
    lines.push(" _atom_site_label");
    lines.push(" _atom_site_type_symbol");
    lines.push(" _atom_site_fract_x");
    lines.push(" _atom_site_fract_y");
    lines.push(" _atom_site_fract_z");
    lines.push(" _atom_site_U_iso_or_equiv");
    lines.push(" _atom_site_adp_type");
    lines.push(" _atom_site_occupancy");
    lines.push(" _atom_site_disorder_assembly");
    lines.push(" _atom_site_disorder_group");

    atoms.forEach(function (atom) {
      var occ = isSet(atom.occ) ? atom.occ : 1;
      var occText = Math.abs(occ - 1) < 1e-6 && !(isSet(atom.occEsd) && atom.occEsd > 0)
        ? "1"
        : withEsd(occ, atom.occEsd, 4);

      lines.push([
        atom.label,
        SYMBOLS[atom.z] || "X",
        withEsd(atom.x, atom.xEsd, 5),
        withEsd(atom.y, atom.yEsd, 5),
        withEsd(atom.zf, atom.zEsd, 5),
        withEsd(atom.ueq, atom.ueqEsd, 5),
        atom.aniso ? "Uani" : "Uiso",
        occText,
        cifQuote(atom.assembly || "."),
        cifQuote(atom.group || ".")
      ].join(" "));
    });

    var aniso = atoms.filter(function (atom) {
      return atom.aniso;
    });

    if (aniso.length) {
      lines.push("");
      lines.push("loop_");
      lines.push(" _atom_site_aniso_label");
      lines.push(" _atom_site_aniso_U_11");
      lines.push(" _atom_site_aniso_U_22");
      lines.push(" _atom_site_aniso_U_33");
      lines.push(" _atom_site_aniso_U_23");
      lines.push(" _atom_site_aniso_U_13");
      lines.push(" _atom_site_aniso_U_12");

      aniso.forEach(function (atom) {
        var u = atom.aniso;

        /* Diamond: U11 U22 U33 U12 U13 U23; CIF: U11 U22 U33 U23 U13 U12 */
        lines.push([
          atom.label,
          withEsd(u[0], u[6], 5),
          withEsd(u[1], u[7], 5),
          withEsd(u[2], u[8], 5),
          withEsd(u[5], u[11], 5),
          withEsd(u[4], u[10], 5),
          withEsd(u[3], u[9], 5)
        ].join(" "));
      });
    }

    function geometryRows(list, decimals) {
      var rows = [];

      list.forEach(function (entry) {
        var labels = [];
        var codes = [];
        var ok = entry.refs.every(function (ref) {
          var atom = atomByIndex[ref.atom];
          var code = symmetryCode(ref.sym, nOps);

          if (!atom || code === null) {
            return false;
          }

          labels.push(atom.label);
          codes.push(code);
          return true;
        });

        if (ok && isSet(entry.value)) {
          rows.push({ labels: labels, codes: codes, value: withEsd(entry.value, entry.esd, decimals) });
        }
      });

      return rows;
    }

    var bonds = geometryRows(readGeometry(g, 0x160, nAll), 4);
    var angles = geometryRows(readGeometry(g, 0x161, nAll), 2);

    if (bonds.length) {
      lines.push("");
      lines.push("loop_");
      lines.push(" _geom_bond_atom_site_label_1");
      lines.push(" _geom_bond_atom_site_label_2");
      lines.push(" _geom_bond_distance");
      lines.push(" _geom_bond_site_symmetry_1");
      lines.push(" _geom_bond_site_symmetry_2");
      lines.push(" _geom_bond_publ_flag");

      bonds.forEach(function (row) {
        lines.push([row.labels[0], row.labels[1], row.value, row.codes[0], row.codes[1], "?"].join(" "));
      });
    }

    if (angles.length) {
      lines.push("");
      lines.push("loop_");
      lines.push(" _geom_angle_atom_site_label_1");
      lines.push(" _geom_angle_atom_site_label_2");
      lines.push(" _geom_angle_atom_site_label_3");
      lines.push(" _geom_angle");
      lines.push(" _geom_angle_site_symmetry_1");
      lines.push(" _geom_angle_site_symmetry_2");
      lines.push(" _geom_angle_site_symmetry_3");
      lines.push(" _geom_angle_publ_flag");

      angles.forEach(function (row) {
        lines.push([row.labels[0], row.labels[1], row.labels[2], row.value, row.codes[0], row.codes[1], row.codes[2], "?"].join(" "));
      });
    }

    lines.push("");

    return {
      text: lines.join("\n"),
      atoms: readAtoms(g),
      nOps: nOps
    };
  }

  /* ---------- pictures: style, orientation, molecule ---------- */

  function hexColor(block, offset) {
    var r = block.getUint8(offset);
    var g = block.getUint8(offset + 1);
    var b = block.getUint8(offset + 2);
    var a = block.getUint8(offset + 3);

    if (r === 255 && g === 255 && b === 255 && a === 255) {
      return null;
    }

    return "#" + [r, g, b].map(function (v) {
      return (v < 16 ? "0" : "") + v.toString(16);
    }).join("");
  }

  function pictureInfo(picture, allAtoms, nOps) {
    nOps = nOps || 1;

    var bl = picture.blocks;
    var pa = first(bl, 0x132);
    var de = first(bl, 0x140);
    var bo = first(bl, 0x133);
    var bd = first(bl, 0x141);
    var vw = first(bl, 0x150);

    if (!pa || !de) {
      return null;
    }

    var designs = [];
    var nd = i32(de, 4);

    for (var k = 0; k < nd && 8 + 80 * (k + 1) <= de.byteLength; k++) {
      var o = 8 + 80 * k;

      designs.push({
        radius: f32(de, o),
        color: hexColor(de, o + 8),
        style: de.getUint8(o + 28),
        /* +66: ellipsoid probability in %, +78: 2 ball, 3 space filling, 4 ADP ellipsoid */
        probability: de.byteLength >= o + 70 ? f32(de, o + 66) : MISSING,
        mode: de.getUint16(o + 78, true)
      });
    }

    var picAtoms = [];
    var np = i32(pa, 4);

    for (var q = 0; q < np && 8 + 20 * (q + 1) <= pa.byteLength; q++) {
      var p = 8 + 20 * q;
      var atomIndex = i32(pa, p);
      var atom = allAtoms[atomIndex];

      picAtoms.push({
        atom: atomIndex >= 0 && atom && atom.z > 0 ? atom : null,
        design: designs[i32(pa, p + 8)] || null
      });
    }

    /* elements: design per element (first one seen) */
    var byElement = {};

    picAtoms.forEach(function (entry) {
      if (entry.atom && entry.design && !byElement[entry.atom.z]) {
        byElement[entry.atom.z] = entry.design;
      }
    });

    /* most used bond color (cylinders between real atoms) */
    var bondColors = {};
    var bondRadius = {};
    var bondStyles = {};
    var dashedLines = [];

    if (bo && bd) {
      var bondDesigns = [];
      var nbd = i32(bd, 4);

      for (var r = 0; r < nbd && 8 + 50 * (r + 1) <= bd.byteLength; r++) {
        bondDesigns.push({
          radius: f32(bd, 8 + 50 * r),
          color: hexColor(bd, 12 + 50 * r),
          style: bd.getUint8(24 + 50 * r),
          /* +17 = 5: dashed (contacts, e.g. M...H, K...O) */
          dashed: bd.getUint8(25 + 50 * r) === 5
        });
      }

      var nb = i32(bo, 4);

      for (var s = 0; s < nb && 8 + 32 * (s + 1) <= bo.byteLength; s++) {
        var a1 = picAtoms[i32(bo, 8 + 32 * s)];
        var a2 = picAtoms[i32(bo, 12 + 32 * s)];
        var bdz = bondDesigns[i32(bo, 28 + 32 * s)];

        if (!a1 || !a2 || !a1.atom || !a2.atom || !bdz || !bdz.color) {
          continue;
        }

        /* dashed lines between real atoms: taken over as contacts */
        if (bdz.dashed) {
          var c1 = symmetryCode(pa ? i32(pa, 12 + 20 * i32(bo, 8 + 32 * s)) : 0, nOps);
          var c2 = symmetryCode(pa ? i32(pa, 12 + 20 * i32(bo, 12 + 32 * s)) : 0, nOps);

          if (c1 !== null && c2 !== null) {
            dashedLines.push({ atomA: a1.atom.label, codeA: c1, atomB: a2.atom.label, codeB: c2 });
          }

          continue;
        }

        bondColors[bdz.color] = (bondColors[bdz.color] || 0) + 1;
        bondRadius[bdz.color] = bdz.radius;
        bondStyles[bdz.style] = (bondStyles[bdz.style] || 0) + 1;
      }
    }

    var mainBondColor = Object.keys(bondColors).sort(function (x, y) {
      return bondColors[y] - bondColors[x];
    })[0] || null;

    var shown = picAtoms.filter(function (entry) {
      return entry.atom && entry.design && entry.design.style !== 0;
    });

    /* orientation: rotation matrix R (rows of 4 floats), p_screen = R^T (r - center) */
    var R = null;

    if (vw && vw.byteLength >= 52) {
      R = [0, 1, 2].map(function (row) {
        return [f32(vw, 4 + 16 * row), f32(vw, 8 + 16 * row), f32(vw, 12 + 16 * row)];
      });
    }

    /*
      Disorder: atoms of a disorder group that the picture leaves out
      (typically the minor part) are hidden in the plot as well.
    */
    var inPicture = {};

    picAtoms.forEach(function (entry) {
      if (entry.atom) {
        inPicture[entry.atom.label] = true;
      }
    });

    var hiddenLabels = allAtoms.filter(function (atom) {
      return atom.z > 0 && atom.group && atom.group !== "." && !inPicture[atom.label];
    }).map(function (atom) {
      return atom.label;
    });

    /*
      ADP ellipsoids: Diamond mode 4 on the non-H atoms shown; the
      probability (%) is stored in each ellipsoid design.
    */
    var heavyShown = shown.filter(function (entry) {
      return entry.atom.z > 1;
    });
    var ellipsoidShown = heavyShown.filter(function (entry) {
      return entry.design.mode === 4;
    });
    var ellipsoids = heavyShown.length > 0 && ellipsoidShown.length * 2 >= heavyShown.length;
    var probability = null;

    if (ellipsoids) {
      var p = Math.round(ellipsoidShown[0].design.probability);

      probability = isFinite(p) && p > 0 && p < 100 ? p : null;
    }

    /* bond design style: 2 cylinder, 4 line (wire-frame packing pictures) */
    var mainBondStyle = Number(Object.keys(bondStyles).sort(function (x, y) {
      return bondStyles[y] - bondStyles[x];
    })[0] || 0);

    return {
      name: picture.name,
      packing: !!first(bl, 0x134) || mainBondStyle === 4,
      ellipsoids: ellipsoids,
      probability: probability,
      hiddenLabels: hiddenLabels,
      dashedLines: dashedLines,
      byElement: byElement,
      mainBondColor: mainBondColor,
      mainBondRadius: mainBondColor ? bondRadius[mainBondColor] : null,
      shownAtoms: shown.map(function (entry) {
        return entry.atom;
      }),
      rotation: R
    };
  }

  /*
    Style recognition (from the example documents):
    sd-standard      N blue / O green, principal circles (style 2) on
                     heteroatoms, black thin bonds
    sd-ortep         as sd-standard, but ADP ellipsoids (mode 4) with
                     principal ellipses, C white
    fm-presentation  N green / O blue, C grey, plain balls, grey bonds
  */
  function recognizeStyle(info) {
    /* packing pictures (polyhedra, wire-frame bonds) are not taken over */
    if (!info || info.packing) {
      return null;
    }

    var e = info.byElement;
    var N = e[7];
    var O = e[8];
    var C = e[6];
    var hasCircles = Object.keys(e).some(function (z) {
      return Number(z) !== 6 && Number(z) !== 1 && e[z].style === 2;
    });
    var bond = info.mainBondColor;

    var sdColors = (N && N.color === "#0000ff") || (O && O.color === "#00ff00");
    var fmColors = (N && N.color === "#00ff00") || (O && O.color === "#0000ff");

    if (sdColors && !fmColors && bond === "#000000" && info.ellipsoids) {
      return "sdOrtep";
    }

    if (sdColors && !fmColors && bond === "#000000" && hasCircles) {
      return "sdStandard";
    }

    if (fmColors && !sdColors && C && C.color === "#808080" && bond === "#808080") {
      return "fmPresentation";
    }

    return null;
  }

  /*
    The app's view: screen right = -view.x, screen up = +view.y, toward the
    viewer = -view.z (see ortep-svg.js screenPoint). Diamond: screen axes are
    the columns of R (right, up, toward the viewer).
  */
  function viewFromRotation(R) {
    if (!R) {
      return null;
    }

    var col = function (j) {
      return [R[0][j], R[1][j], R[2][j]];
    };
    var ok = R.every(function (row) {
      return row.every(function (v) {
        return isFinite(v);
      });
    });

    if (!ok) {
      return null;
    }

    var x = col(0).map(function (v) { return -v; });
    var y = col(1);
    var z = col(2).map(function (v) { return -v; });

    return { x: x, y: y, z: z };
  }

  function chooseMoleculeAtom(atoms) {
    var best = null;

    atoms.forEach(function (atom) {
      if (atom.z === 1) {
        return;
      }

      if (!best || atom.z > best.z) {
        best = atom;
      }
    });

    return best ? best.label : "";
  }

  /* default picture: sd-ortep before fm-presentation before sd-standard */
  var STYLE_PRIORITY = ["sdOrtep", "fmPresentation", "sdStandard"];

  function pictureSummary(info, profileKey, index) {
    return {
      index: index,
      name: info.name,
      profileKey: profileKey,
      ellipsoids: !!info.ellipsoids,
      probability: info.probability,
      atomCount: info.shownAtoms.length,
      view: viewFromRotation(info.rotation),
      atomLabel: chooseMoleculeAtom(info.shownAtoms),
      hiddenLabels: info.hiddenLabels,
      dashedLines: info.dashedLines || []
    };
  }

  /*
    Returns { cif, pictureCount, pictures, picture }.
    pictures: the pictures in a recognized style (sd-ortep, fm-presentation,
    sd-standard), in document order; unrecognized pictures are left out.
    picture: the default one (by STYLE_PRIORITY, then document order), or,
    when no picture is recognized, the first picture without a profile
    (orientation and molecule only; the app falls back to ciflordg classic).
  */
  function read(buffer, fileName) {
    if (!isDiamondDocument(buffer)) {
      throw new Error("Not a Diamond 3 document.");
    }

    var doc = readBlocks(buffer);
    var cif = toCif(doc, fileName);
    var infos = doc.pictures.map(function (picture) {
      try {
        return pictureInfo(picture, cif.atoms, cif.nOps);
      } catch (e) {
        return null;
      }
    });

    var pictures = [];

    infos.forEach(function (info, i) {
      var key = recognizeStyle(info);

      if (key && info.shownAtoms.length) {
        pictures.push(pictureSummary(info, key, i));
      }
    });

    var chosen = null;

    STYLE_PRIORITY.some(function (key) {
      chosen = pictures.filter(function (p) {
        return p.profileKey === key;
      })[0] || null;

      return !!chosen;
    });

    if (!chosen) {
      var firstInfo = infos.filter(Boolean)[0] || null;

      chosen = firstInfo ? pictureSummary(firstInfo, null, infos.indexOf(firstInfo)) : null;
    }

    return {
      cif: cif.text,
      pictureCount: doc.pictures.length,
      pictures: pictures,
      picture: chosen
    };
  }

  CIFLord.DiamondReader = {
    isDiamondDocument: isDiamondDocument,
    read: read,
    recognizeStyle: recognizeStyle
  };
})();
