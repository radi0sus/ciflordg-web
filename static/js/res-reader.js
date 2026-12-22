(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Reader for SHELX instruction/result files (*.res, *.ins).

    Like the Diamond reader, the file is turned into CIF text, so the rest
    of the app works exactly as for a CIF:

    - CELL/ZERR: wavelength, cell with esds, Z; LATT/SYMM: all operations
      (inversion and centering expanded), space group from the operations;
    - SFAC/UNIT: sum formula, formula weight, density and F(000);
    - TEMP, SIZE;
    - atoms with free-variable coded coordinates and occupancies decoded
      (10m+p, FVAR), occupancies divided by the site symmetry as in a
      SHELXL CIF, riding U (-1.2/-1.5 x Ueq of the pivot atom), PART as
      disorder group, disorder assemblies from PART blocks, shared free
      variables and SUMP;
    - the REM lines SHELXL writes after HKLF (R1, wR2, GooF, reflections,
      parameters, restraints, residual density);
    - the file itself as _shelx_res_file, so the disorder helper sees the
      restraints and constraints.

    A .res file has no esds for the atoms and no bond/angle lists; bonds
    and angles are calculated by the app (without esds), and the missing
    report rows are marked. Q peaks are not part of the structure.
  */

  /* SHELXL instructions (first four characters) */
  var COMMANDS = (
    "TITL CELL ZERR LATT SYMM SFAC DISP UNIT LAUE REM MORE TIME END HKLF OMIT SHEL BASF TWIN " +
    "EXTI SWAT HOPE MERG SPEC RESI MOVE ANIS AFIX HFIX FRAG FEND EXYZ EADP EQIV CONN PART BIND " +
    "FREE DFIX DANG BUMP SAME SADI CHIV FLAT DELU SIMU DEFS ISOR NCSY SUMP L.S. CGLS BLOC DAMP " +
    "STIR WGHT FVAR BOND CONF MPLA RTAB HTAB LIST ACTA SIZE TEMP WPDB FMAP GRID PLAN MOLE ABIN " +
    "ANSC ANSR NEUT XNPD RIGU PRIG WIGL TWST BEDE LONE SHFT STEP ZSCO BEST SPIN MAXT"
  ).split(" ").reduce(function (set, c) {
    set[c] = true;
    return set;
  }, {});

  var SYMBOLS = [
    "", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar",
    "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr",
    "Rb", "Sr", "Y", "Zr", "Nb", "Mo", "Tc", "Ru", "Rh", "Pd", "Ag", "Cd", "In", "Sn", "Sb", "Te", "I", "Xe",
    "Cs", "Ba", "La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu",
    "Hf", "Ta", "W", "Re", "Os", "Ir", "Pt", "Au", "Hg", "Tl", "Pb", "Bi", "Po", "At", "Rn",
    "Fr", "Ra", "Ac", "Th", "Pa", "U", "Np", "Pu", "Am", "Cm", "Bk", "Cf"
  ];

  /* standard atomic weights (IUPAC, as used by gemmi/SHELXL to 4 decimals) */
  var WEIGHTS = {
    H: 1.0079, He: 4.0026, Li: 6.941, Be: 9.0122, B: 10.811, C: 12.0107, N: 14.0067, O: 15.9994,
    F: 18.9984, Ne: 20.1797, Na: 22.9898, Mg: 24.305, Al: 26.9815, Si: 28.0855, P: 30.9738, S: 32.065,
    Cl: 35.453, Ar: 39.948, K: 39.0983, Ca: 40.078, Sc: 44.9559, Ti: 47.867, V: 50.9415, Cr: 51.9961,
    Mn: 54.938, Fe: 55.845, Co: 58.9332, Ni: 58.6934, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.64,
    As: 74.9216, Se: 78.96, Br: 79.904, Kr: 83.798, Rb: 85.4678, Sr: 87.62, Y: 88.9059, Zr: 91.224,
    Nb: 92.9064, Mo: 95.95, Tc: 98, Ru: 101.07, Rh: 102.9055, Pd: 106.42, Ag: 107.8682, Cd: 112.411,
    In: 114.818, Sn: 118.71, Sb: 121.76, Te: 127.6, I: 126.9045, Xe: 131.293, Cs: 132.905, Ba: 137.327,
    La: 138.905, Ce: 140.116, Pr: 140.908, Nd: 144.24, Pm: 145, Sm: 150.36, Eu: 151.964, Gd: 157.25,
    Tb: 158.925, Dy: 162.5, Ho: 164.93, Er: 167.259, Tm: 168.934, Yb: 173.05, Lu: 174.967, Hf: 178.49,
    Ta: 180.948, W: 183.84, Re: 186.207, Os: 190.23, Ir: 192.217, Pt: 195.084, Au: 196.967, Hg: 200.59,
    Tl: 204.383, Pb: 207.2, Bi: 208.98, Po: 209, At: 210, Rn: 222, Fr: 223, Ra: 226, Ac: 227,
    Th: 232.038, Pa: 231.036, U: 238.029, Np: 237, Pu: 244, Am: 243, Cm: 247, Bk: 247, Cf: 251, D: 2.0141
  };

  /* LATT |n|: centering vectors */
  var CENTERING = {
    1: [[0, 0, 0]],
    2: [[0, 0, 0], [0.5, 0.5, 0.5]],
    3: [[0, 0, 0], [2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 2 / 3]],
    4: [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]],
    5: [[0, 0, 0], [0, 0.5, 0.5]],
    6: [[0, 0, 0], [0.5, 0, 0.5]],
    7: [[0, 0, 0], [0.5, 0.5, 0]]
  };

  var RIDING_AFIX = { 1: true, 2: true, 3: true, 4: true, 8: true, 9: true, 12: true, 13: true, 14: true, 15: true, 16: true };

  /* ---------- detection ---------- */

  function instructionLines(text) {
    return String(text || "").replace(/\r\n?/g, "\n").split("\n");
  }

  function isShelxFile(text) {
    var head = String(text || "").slice(0, 20000);

    if (/^\s*data_/im.test(head) || /^\s*loop_/im.test(head)) {
      return false;
    }

    return /^CELL\s/im.test(head) && /^SFAC\s/im.test(head) &&
      (/^TITL/im.test(head) || /^LATT\s/im.test(head) || /^UNIT\s/im.test(head));
  }

  /* ---------- numbers ---------- */

  function num(text) {
    var v = parseFloat(String(text).replace(/\(.*$/, ""));
    return isFinite(v) ? v : NaN;
  }

  function isNumber(text) {
    return /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(String(text));
  }

  function trimNumber(text) {
    return text.indexOf(".") >= 0 ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
  }

  function withEsd(value, esd, plainDecimals) {
    if (isFinite(esd) && esd > 0) {
      for (var d = 0; d <= 8; d++) {
        if (esd * Math.pow(10, d) >= 1.95) {
          return value.toFixed(d) + "(" + Math.round(esd * Math.pow(10, d)) + ")";
        }
      }
    }

    return trimNumber(value.toFixed(plainDecimals)) || "0";
  }

  function cifQuote(text) {
    text = String(text == null ? "" : text);

    if (!text) {
      return "?";
    }

    if (/^[^\s'"_#$;\[\]]\S*$/.test(text) && !/^(data_|loop_|save_|global_|stop_)/i.test(text)) {
      return text;
    }

    return text.indexOf("'") < 0 ? "'" + text + "'" : "\"" + text.replace(/"/g, "'") + "\"";
  }

  /* ---------- symmetry ---------- */

  function parseSymm(text) {
    var rows = String(text).replace(/\s+/g, "").toLowerCase().split(",");

    if (rows.length !== 3) {
      return null;
    }

    var m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    var t = [0, 0, 0];

    for (var i = 0; i < 3; i++) {
      var terms = rows[i].match(/[+-]?[^+-]+/g) || [];

      for (var k = 0; k < terms.length; k++) {
        var term = terms[k];
        var sign = 1;

        if (term.charAt(0) === "-") {
          sign = -1;
          term = term.slice(1);
        } else if (term.charAt(0) === "+") {
          term = term.slice(1);
        }

        var axis = term.match(/[xyz]/);

        if (axis) {
          var factorText = term.replace(/[xyz*]/g, "");
          var factor = factorText ? fraction(factorText) : 1;
          m[i]["xyz".indexOf(axis[0])] += sign * factor;
        } else {
          t[i] += sign * fraction(term);
        }
      }
    }

    return { m: m, t: t };
  }

  function fraction(text) {
    var parts = String(text).split("/");

    return parts.length === 2 ? num(parts[0]) / num(parts[1]) : num(text);
  }

  function formatFraction(v) {
    var x = Math.round(v * 12);

    if (Math.abs(v * 12 - x) > 1e-3) {
      return trimNumber(v.toFixed(4));
    }

    var gcd = function (a, b) { return b ? gcd(b, a % b) : Math.abs(a); };
    var c = gcd(x, 12);

    return 12 / c === 1 ? String(x / c) : (x / c) + "/" + (12 / c);
  }

  function symopXyz(op) {
    var names = ["x", "y", "z"];

    return op.m.map(function (row, i) {
      var parts = "";

      row.forEach(function (v, j) {
        if (Math.abs(v) < 1e-6) {
          return;
        }

        parts += (v < 0 ? "-" : (parts ? "+" : "")) +
          (Math.abs(Math.abs(v) - 1) < 1e-6 ? "" : formatFraction(Math.abs(v)) + "*") + names[j];
      });

      var t = op.t[i] - Math.floor(op.t[i] + 1e-6);

      if (Math.abs(t) > 1e-6) {
        parts += "+" + formatFraction(t);
      }

      return parts || "0";
    }).join(",");
  }

  /* all operations: SYMM list (with x,y,z), inversion, centering */
  function expandOperations(symms, latt) {
    var base = [{ m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] }].concat(symms);
    var ops = base.slice();

    if (latt > 0) {
      base.forEach(function (op) {
        ops.push({
          m: op.m.map(function (row) { return row.map(function (v) { return -v; }); }),
          t: op.t.map(function (v) { return -v; })
        });
      });
    }

    var centers = CENTERING[Math.abs(latt)] || CENTERING[1];
    var all = [];

    centers.forEach(function (c) {
      ops.forEach(function (op) {
        all.push({
          m: op.m,
          t: op.t.map(function (v, i) {
            var s = v + c[i];
            return s - Math.floor(s + 1e-6);
          })
        });
      });
    });

    return all;
  }

  /* ---------- cell ---------- */

  function cellVolume(cell) {
    var r = Math.PI / 180;
    var ca = Math.cos(cell.alpha * r);
    var cb = Math.cos(cell.beta * r);
    var cg = Math.cos(cell.gamma * r);

    return cell.a * cell.b * cell.c * Math.sqrt(Math.max(0, 1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg));
  }

  function cellVolumeEsd(cell) {
    var sum = 0;

    ["a", "b", "c", "alpha", "beta", "gamma"].forEach(function (key) {
      var esd = cell[key + "Esd"];

      if (!(esd > 0)) {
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

    return sum > 0 ? Math.sqrt(sum) : NaN;
  }

  /* metric quantities for Ueq: direct and reciprocal lengths, cosines */
  function metric(cell) {
    var r = Math.PI / 180;
    var ca = Math.cos(cell.alpha * r);
    var cb = Math.cos(cell.beta * r);
    var cg = Math.cos(cell.gamma * r);
    var sa = Math.sin(cell.alpha * r);
    var sb = Math.sin(cell.beta * r);
    var sg = Math.sin(cell.gamma * r);
    var V = cellVolume(cell);

    return {
      a: [cell.a, cell.b, cell.c],
      rec: [cell.b * cell.c * sa / V, cell.a * cell.c * sb / V, cell.a * cell.b * sg / V],
      cos: { "01": cg, "02": cb, "12": ca }
    };
  }

  /* Ueq = 1/3 sum_ij Uij a*_i a*_j a_i.a_j (Fischer & Tillmanns) */
  function ueq(U, g) {
    var u = [[U[0], U[5], U[4]], [U[5], U[1], U[3]], [U[4], U[3], U[2]]];
    var sum = 0;

    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        var dot = i === j ? g.a[i] * g.a[i] : g.a[i] * g.a[j] * g.cos[Math.min(i, j) + "" + Math.max(i, j)];
        sum += u[i][j] * g.rec[i] * g.rec[j] * dot;
      }
    }

    return sum / 3;
  }

  /* number of operations that map the position onto itself (site symmetry order) */
  function siteSymmetry(f, ops) {
    var count = 0;

    ops.forEach(function (op) {
      var ok = true;

      for (var i = 0; i < 3 && ok; i++) {
        var v = op.m[i][0] * f[0] + op.m[i][1] * f[1] + op.m[i][2] * f[2] + op.t[i] - f[i];
        ok = Math.abs(v - Math.round(v)) < 2e-4;
      }

      if (ok) {
        count++;
      }
    });

    return Math.max(1, count);
  }

  /* ---------- labels and elements ---------- */

  function elementSymbol(text) {
    var s = String(text || "").replace(/[^A-Za-z]/g, "");

    if (!s) {
      return "";
    }

    var two = s.charAt(0).toUpperCase() + s.slice(1, 2).toLowerCase();
    var one = s.charAt(0).toUpperCase();

    if (s.length >= 2 && (WEIGHTS[two] || SYMBOLS.indexOf(two) > 0)) {
      return two;
    }

    return one;
  }

  /* FE1 -> Fe1 (as in a SHELXL CIF); other labels unchanged */
  function cifLabel(name, element) {
    /* SHELX labels are case-insensitive; a SHELXL CIF writes them upper case */
    name = name.toUpperCase();

    if (element.length === 2 && name.slice(0, 2).toUpperCase() === element.toUpperCase()) {
      return element + name.slice(2);
    }

    return name;
  }

  /* ---------- the parser ---------- */

  /* lines joined at "=" continuations, comments removed, as [tokens, raw] */
  function logicalLines(text) {
    var raw = instructionLines(text);
    var out = [];

    for (var i = 0; i < raw.length; i++) {
      var line = raw[i];

      if (/^\s*REM/i.test(line) || /^\s*TITL/i.test(line)) {
        out.push({ text: line, raw: line });
        continue;
      }

      line = line.replace(/!.*$/, "");

      while (/\s=\s*$/.test(line) && i + 1 < raw.length) {
        line = line.replace(/=\s*$/, " ") + raw[++i].replace(/!.*$/, "");
      }

      out.push({ text: line, raw: raw[i] });
    }

    return out;
  }

  function parse(text) {
    var res = {
      title: "",
      cell: null,
      zerr: null,
      latt: 1,
      symms: [],
      sfac: [],
      unit: [],
      fvar: [],
      temp: NaN,
      size: null,
      hklf: "",
      twin: false,
      basf: false,
      atoms: [],
      sump: [],
      rem: {}
    };

    var afix = 0;
    var part = 0;
    var region = 0;
    var inRegion = false;
    var resi = 0;
    var afterHklf = false;
    var lastPivotUeq = NaN;

    logicalLines(text).forEach(function (entry) {
      var line = entry.text;
      var trimmed = line.trim();

      if (!trimmed) {
        return;
      }

      var tokens = trimmed.split(/\s+/);
      var cmd = tokens[0].toUpperCase().slice(0, 4);

      if (cmd === "REM") {
        readRem(trimmed, res.rem);
        return;
      }

      if (afterHklf) {
        return; /* Q peaks, WGHT suggestion, END */
      }

      if (COMMANDS[cmd]) {
        var args = tokens.slice(1);

        switch (cmd) {
          case "TITL":
            res.title = trimmed.replace(/^TITL\s*/i, "");
            break;
          case "CELL":
            if (args.length >= 7) {
              res.wavelength = num(args[0]);
              res.cell = {
                a: num(args[1]), b: num(args[2]), c: num(args[3]),
                alpha: num(args[4]), beta: num(args[5]), gamma: num(args[6])
              };
            }
            break;
          case "ZERR":
            if (args.length >= 7) {
              res.zerr = args.slice(0, 7).map(num);
            }
            break;
          case "LATT":
            res.latt = parseInt(args[0], 10) || 1;
            break;
          case "SYMM":
            var op = parseSymm(trimmed.replace(/^SYMM\s*/i, ""));
            if (op) {
              res.symms.push(op);
            }
            break;
          case "SFAC":
            /* long form: SFAC El a1 b1 ... (one element with numbers) */
            if (args.length > 1 && isNumber(args[1])) {
              res.sfac.push(elementSymbol(args[0]));
            } else {
              args.forEach(function (a) {
                res.sfac.push(elementSymbol(a));
              });
            }
            break;
          case "UNIT":
            args.forEach(function (a) {
              res.unit.push(num(a));
            });
            break;
          case "FVAR":
            args.forEach(function (a) {
              res.fvar.push(num(a));
            });
            break;
          case "TEMP":
            res.temp = num(args[0]);
            break;
          case "SIZE":
            res.size = args.slice(0, 3).map(num).filter(isFinite);
            break;
          case "AFIX":
            afix = parseInt(args[0], 10) || 0;
            break;
          case "PART":
            var p = parseInt(args[0], 10) || 0;
            if (p !== 0 && !inRegion) {
              region++;
              inRegion = true;
            } else if (p === 0) {
              inRegion = false;
            }
            part = p;
            break;
          case "RESI":
            resi = 0;
            args.forEach(function (a) {
              if (/^-?\d+$/.test(a) && !resi) {
                resi = parseInt(a, 10);
              }
            });
            break;
          case "SUMP":
            /* SUMP c sigma c1 m1 c2 m2 ...: the free variables are linked */
            var fvs = [];
            for (var k = 3; k < args.length; k += 2) {
              fvs.push(Math.abs(parseInt(args[k], 10)));
            }
            res.sump.push(fvs);
            break;
          case "HKLF":
            res.hklf = args[0] || "";
            afterHklf = true;
            break;
          case "TWIN":
            res.twin = true;
            break;
          case "BASF":
            res.basf = true;
            break;
          case "END":
            afterHklf = true;
            break;
          default:
            break;
        }

        return;
      }

      /* atom: label sfac x y z [sof [U | U11 U22 U33 U23 U13 U12]] */
      if (tokens.length < 5 || !/^\d+$/.test(tokens[1]) || !tokens.slice(2, 5).every(isNumber)) {
        return;
      }

      if (/^Q\d+/i.test(tokens[0])) {
        return;
      }

      var values = tokens.slice(2).map(num);
      var sfacIndex = parseInt(tokens[1], 10);
      var element = res.sfac[sfacIndex - 1] || elementSymbol(tokens[0]);

      var atom = {
        name: tokens[0],
        element: element,
        raw: values.slice(0, 3),
        sofRaw: values.length > 3 ? values[3] : 11,
        U: values.length >= 10 ? values.slice(4, 10) : null,
        uisoRaw: values.length >= 10 ? NaN : (values.length > 4 ? values[4] : 0.05),
        part: part,
        region: part !== 0 ? region : 0,
        afix: afix,
        resi: resi
      };

      res.atoms.push(atom);
    });

    return res;
  }

  /* SHELXL's summary lines after HKLF */
  function readRem(line, rem) {
    var m;

    if ((m = line.match(/wR2\s*=\s*([\d.]+)/i))) rem.wR2 = m[1];
    if ((m = line.match(/GooF\s*=\s*S\s*=\s*([\d.]+)/i))) rem.goof = m[1];
    if ((m = line.match(/Restrained GooF\s*=\s*([\d.]+)/i))) rem.rgoof = m[1];
    if ((m = line.match(/R1\s*=\s*([\d.]+)\s+for\s+(\d+)\s+Fo\s*>\s*4sig\(Fo\)\s+and\s+([\d.]+)\s+for\s+all\s+(\d+)\s+data/i))) {
      rem.r1 = m[1];
      rem.nGt = m[2];
      rem.r1All = m[3];
      rem.nAll = m[4];
    }
    if ((m = line.match(/(\d+)\s+parameters refined using\s+(\d+)\s+restraints/i))) {
      rem.params = m[1];
      rem.restraints = m[2];
    }
    if ((m = line.match(/Highest difference peak\s+([-\d.]+),\s*deepest hole\s+([-\d.]+)(?:,\s*1-sigma level\s+([-\d.]+))?/i))) {
      rem.peak = m[1];
      rem.hole = m[2];
      rem.rms = m[3];
    }
  }

  /* 10m + p coding with free variables */
  function decode(value, fvar) {
    if (!isFinite(value) || Math.abs(value) <= 5) {
      return { value: value, fv: 0 };
    }

    var m = value > 0 ? Math.floor((value + 5) / 10) : -Math.floor((-value + 5) / 10);
    var p = value - 10 * m;

    if (Math.abs(m) === 1) {
      return { value: p, fv: 0 };
    }

    var fv = fvar[Math.abs(m) - 1];

    if (!isFinite(fv)) {
      return { value: p, fv: Math.abs(m) };
    }

    return { value: m > 0 ? p * fv : p * (fv - 1), fv: Math.abs(m) };
  }

  /* orthogonalization matrix (a along x, b in the xy plane) */
  function cartesianMatrix(cell) {
    var r = Math.PI / 180;
    var ca = Math.cos(cell.alpha * r);
    var cb = Math.cos(cell.beta * r);
    var cg = Math.cos(cell.gamma * r);
    var sg = Math.sin(cell.gamma * r);
    var V = cellVolume(cell);

    return [
      [cell.a, cell.b * cg, cell.c * cb],
      [0, cell.b * sg, cell.c * (ca - cb * cg) / sg],
      [0, 0, V / (cell.a * cell.b * sg)]
    ];
  }

  function covalentRadius(el) {
    var r = CIFLord.Elements && CIFLord.Elements.covalentRadius ? CIFLord.Elements.covalentRadius(el) : 0;
    return r > 0 ? r : 1.5;
  }

  /*
    Connected fragments (non-H atoms, symmetry images included, no bonds
    between different parts): SHELXL gives all disorder parts of one
    fragment the same assembly letter.
  */
  function fragments(atoms, ops, cell) {
    var M = cartesianMatrix(cell);
    var heavy = atoms.filter(function (atom) {
      return atom.element !== "H" && atom.element !== "D";
    });
    var parent = heavy.map(function (a, i) { return i; });

    function find(x) {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }

      return x;
    }

    function cart(f) {
      return [
        M[0][0] * f[0] + M[0][1] * f[1] + M[0][2] * f[2],
        M[1][1] * f[1] + M[1][2] * f[2],
        M[2][2] * f[2]
      ];
    }

    var images = heavy.map(function (atom) {
      return ops.map(function (op) {
        return [0, 1, 2].map(function (i) {
          return op.m[i][0] * atom.f[0] + op.m[i][1] * atom.f[1] + op.m[i][2] * atom.f[2] + op.t[i];
        });
      });
    });

    for (var i = 0; i < heavy.length; i++) {
      for (var j = i + 1; j < heavy.length; j++) {
        var a = heavy[i];
        var b = heavy[j];

        if (a.part && b.part && a.part !== b.part) {
          continue;
        }

        if (find(i) === find(j)) {
          continue;
        }

        var maxD = covalentRadius(a.element) + covalentRadius(b.element) + 0.4;
        var bonded = false;

        for (var k = 0; k < images[j].length && !bonded; k++) {
          var d = [0, 1, 2].map(function (c) {
            var v = images[j][k][c] - a.f[c];
            return v - Math.round(v);
          });
          var x = cart(d);

          bonded = x[0] * x[0] + x[1] * x[1] + x[2] * x[2] <= maxD * maxD;
        }

        if (bonded) {
          parent[find(i)] = find(j);
        }
      }
    }

    heavy.forEach(function (atom, idx) {
      atom.fragment = find(idx);
    });
  }

  /* disorder assemblies: PART blocks of one region, shared free variables, SUMP, fragments */
  function assemblies(atoms, sump) {
    var parent = {};

    function find(x) {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }

      return x;
    }

    function union(a, b) {
      parent[find(a)] = find(b);
    }

    function node(name) {
      if (!(name in parent)) {
        parent[name] = name;
      }

      return name;
    }

    atoms.forEach(function (atom) {
      if (!atom.part) {
        return;
      }

      var n = node("r" + atom.region);

      if (atom.sofFv) {
        union(n, node("fv" + atom.sofFv));
      }

      if (atom.fragment !== undefined) {
        union(n, node("frag" + atom.fragment));
      }
    });

    sump.forEach(function (fvs) {
      for (var i = 1; i < fvs.length; i++) {
        union(node("fv" + fvs[0]), node("fv" + fvs[i]));
      }
    });

    var letters = {};
    var next = 0;

    atoms.forEach(function (atom) {
      if (!atom.part) {
        atom.assembly = ".";
        return;
      }

      var root = find("r" + atom.region);

      if (!(root in letters)) {
        letters[root] = next < 26 ? String.fromCharCode(65 + next) : "A" + next;
        next++;
      }

      atom.assembly = letters[root];
    });
  }

  function formatCount(v) {
    if (Math.abs(v - Math.round(v)) < 1e-3) {
      return String(Math.round(v));
    }

    return trimNumber(v.toFixed(2));
  }

  function hillFormula(counts) {
    var els = Object.keys(counts).filter(function (el) {
      return counts[el] > 1e-6;
    });

    els.sort(function (a, b) {
      var rank = function (el) {
        return counts.C ? (el === "C" ? 0 : el === "H" ? 1 : 2) : 2;
      };

      return rank(a) - rank(b) || a.localeCompare(b);
    });

    return els.map(function (el) {
      var c = formatCount(counts[el]);
      return el + (c === "1" ? "" : c);
    }).join(" ");
  }

  /* ---------- CIF ---------- */

  function toCif(text, fileName) {
    var res = parse(text);
    var warnings = [];

    if (!res.cell) {
      throw new Error("No CELL instruction found.");
    }

    var cell = Object.assign({}, res.cell);
    var z = res.zerr ? res.zerr[0] : NaN;

    if (res.zerr) {
      cell.aEsd = res.zerr[1];
      cell.bEsd = res.zerr[2];
      cell.cEsd = res.zerr[3];
      cell.alphaEsd = res.zerr[4];
      cell.betaEsd = res.zerr[5];
      cell.gammaEsd = res.zerr[6];
    }

    var ops = expandOperations(res.symms, res.latt);
    var sg = CIFLord.SpaceGroups ? CIFLord.SpaceGroups.identify(ops) : null;
    var g = metric(cell);
    var V = cellVolume(cell);

    /* atoms: decode, U of riding atoms, site symmetry */
    var lastUeq = NaN;
    var labelCount = {};

    res.atoms.forEach(function (atom) {
      atom.f = atom.raw.map(function (v) {
        return decode(v, res.fvar).value;
      });

      var sof = decode(atom.sofRaw, res.fvar);

      atom.sofFv = sof.fv;
      atom.sofVariable = sof.fv > 0;

      var k = siteSymmetry(atom.f, ops);

      atom.occupancy = sof.value * k;

      if (atom.U) {
        atom.U = atom.U.map(function (v) {
          return decode(v, res.fvar).value;
        });
        atom.ueq = ueq(atom.U, g);
        lastUeq = atom.ueq;
      } else if (atom.uisoRaw < -0.5 && atom.uisoRaw > -5) {
        atom.ueq = -atom.uisoRaw * lastUeq;
        atom.riding = true;
      } else {
        atom.ueq = decode(atom.uisoRaw, res.fvar).value;
        lastUeq = atom.ueq;
      }

      atom.calc = atom.element === "H" && RIDING_AFIX[Math.floor(Math.abs(atom.afix) / 10)] === true;

      var key = atom.name.toUpperCase();
      labelCount[key] = (labelCount[key] || 0) + 1;
    });

    res.atoms.forEach(function (atom) {
      var label = cifLabel(atom.name, atom.element);

      if (labelCount[atom.name.toUpperCase()] > 1 && atom.resi) {
        label += "_" + atom.resi;
      }

      atom.label = label;
    });

    fragments(res.atoms, ops, cell);
    assemblies(res.atoms, res.sump);

    /* formula from SFAC/UNIT (per formula unit) */
    var counts = {};
    var mass = 0;
    var electrons = 0;
    var formulaOk = res.unit.length === res.sfac.length && res.sfac.length > 0 && z > 0;

    if (formulaOk) {
      res.sfac.forEach(function (el, i) {
        var n = res.unit[i] / z;
        var zNum = SYMBOLS.indexOf(el === "D" ? "H" : el);

        counts[el] = (counts[el] || 0) + n;
        mass += n * (WEIGHTS[el] || 0);
        electrons += res.unit[i] * Math.max(0, zNum);
      });
    }

    var base = String(fileName || "shelx").replace(/\.(res|ins)$/i, "");
    var dataName = base.replace(/[^A-Za-z0-9_.\-]+/g, "_") || "shelx";
    var kind = /\.ins$/i.test(fileName || "") ? "ins" : "res";
    var lines = [];

    lines.push("data_" + dataName);
    lines.push("");
    lines.push("# Converted by CIFLord Web from the SHELX file " + (fileName || "") + ".");
    lines.push("# Atom coordinates and ADPs have no standard uncertainties in a ." + kind + " file.");
    lines.push("_audit_creation_method            " + cifQuote("CIFLord Web, read from SHELX file " + (fileName || "")));
    lines.push("_ciflord_source_format            shelx");

    if (formulaOk) {
      lines.push("_chemical_formula_sum             " + cifQuote(hillFormula(counts)));
      lines.push("_chemical_formula_weight          " + mass.toFixed(2));
    }

    if (sg) {
      lines.push("_space_group_crystal_system       " + CIFLord.SpaceGroups.crystalSystem(sg.number));
      lines.push("_space_group_IT_number            " + sg.number);
      lines.push("_space_group_name_H-M_alt         " + cifQuote(sg.name));
    } else {
      warnings.push("The space group could not be identified from the symmetry operations (unusual setting or origin); its symbol is not shown.");
    }

    lines.push("_cell_length_a                    " + withEsd(cell.a, cell.aEsd, 4));
    lines.push("_cell_length_b                    " + withEsd(cell.b, cell.bEsd, 4));
    lines.push("_cell_length_c                    " + withEsd(cell.c, cell.cEsd, 4));
    lines.push("_cell_angle_alpha                 " + withEsd(cell.alpha, cell.alphaEsd, 3));
    lines.push("_cell_angle_beta                  " + withEsd(cell.beta, cell.betaEsd, 3));
    lines.push("_cell_angle_gamma                 " + withEsd(cell.gamma, cell.gammaEsd, 3));
    lines.push("_cell_volume                      " + withEsd(V, cellVolumeEsd(cell), 1));

    if (z > 0) {
      lines.push("_cell_formula_units_Z             " + formatCount(z));
    }

    if (isFinite(res.temp)) {
      var kelvin = Math.round(res.temp + 273.15);

      lines.push("_cell_measurement_temperature     " + kelvin);
      lines.push("_diffrn_ambient_temperature       " + kelvin);
    }

    if (formulaOk) {
      lines.push("_exptl_crystal_density_diffrn     " + (z * mass * 1.66053907 / V).toFixed(3));
      lines.push("_exptl_crystal_F_000              " + Math.round(electrons));
    }

    if (res.size && res.size.length === 3) {
      var size = res.size.slice().sort(function (a, b) { return b - a; });

      lines.push("_exptl_crystal_size_max           " + size[0].toFixed(3));
      lines.push("_exptl_crystal_size_mid           " + size[1].toFixed(3));
      lines.push("_exptl_crystal_size_min           " + size[2].toFixed(3));
    }

    if (isFinite(res.wavelength)) {
      lines.push("_diffrn_radiation_wavelength      " + trimNumber(res.wavelength.toFixed(5)));
    }

    var rem = res.rem;

    if (rem.nAll) {
      lines.push("_reflns_number_total              " + rem.nAll);
      lines.push("_reflns_number_gt                 " + rem.nGt);
      lines.push("_refine_ls_number_reflns          " + rem.nAll);
    }

    if (rem.params) {
      lines.push("_refine_ls_number_parameters      " + rem.params);
      lines.push("_refine_ls_number_restraints      " + rem.restraints);
    }

    if (rem.r1) {
      lines.push("_refine_ls_R_factor_all           " + rem.r1All);
      lines.push("_refine_ls_R_factor_gt            " + rem.r1);
    }

    if (rem.wR2) {
      lines.push("_refine_ls_wR_factor_ref          " + rem.wR2);
    }

    if (rem.goof) {
      lines.push("_refine_ls_goodness_of_fit_ref    " + rem.goof);
    }

    if (rem.rgoof) {
      lines.push("_refine_ls_restrained_S_all       " + rem.rgoof);
    }

    if (rem.peak) {
      lines.push("_refine_diff_density_max          " + rem.peak);
      lines.push("_refine_diff_density_min          " + rem.hole);

      if (rem.rms) {
        lines.push("_refine_diff_density_rms          " + rem.rms);
      }
    }

    lines.push("");
    lines.push("loop_");
    lines.push(" _space_group_symop_id");
    lines.push(" _space_group_symop_operation_xyz");

    ops.forEach(function (op, i) {
      lines.push(" " + (i + 1) + " " + cifQuote(symopXyz(op)));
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
    lines.push(" _atom_site_calc_flag");
    lines.push(" _atom_site_disorder_assembly");
    lines.push(" _atom_site_disorder_group");

    res.atoms.forEach(function (atom) {
      var occ = atom.sofVariable
        ? trimNumber(atom.occupancy.toFixed(3))
        : trimNumber(atom.occupancy.toFixed(4));

      lines.push([
        atom.label,
        atom.element,
        atom.f[0].toFixed(6),
        atom.f[1].toFixed(6),
        atom.f[2].toFixed(6),
        isFinite(atom.ueq) ? atom.ueq.toFixed(atom.riding ? 3 : 5) : "?",
        atom.U ? "Uani" : "Uiso",
        occ || "0",
        atom.calc ? "calc" : "d",
        atom.part ? atom.assembly : ".",
        atom.part ? String(atom.part) : "."
      ].join(" "));
    });

    var aniso = res.atoms.filter(function (atom) {
      return atom.U;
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
        lines.push([atom.label].concat(atom.U.map(function (v) {
          return v.toFixed(5);
        })).join(" "));
      });
    }

    /* the file itself, for the disorder helper (restraints, constraints) */
    var embedded = instructionLines(text).map(function (line) {
      return line.charAt(0) === ";" ? " " + line : line;
    }).join("\n").replace(/\s+$/, "");

    lines.push("");
    lines.push("_shelx_res_file");
    lines.push(";");
    lines.push(embedded);
    lines.push(";");
    lines.push("");

    if (!res.atoms.length) {
      warnings.push("No atoms found in the SHELX file.");
    }

    return {
      cif: lines.join("\n"),
      kind: kind,
      atomCount: res.atoms.length,
      spaceGroup: sg,
      hasResults: !!(rem.r1 || rem.wR2),
      warnings: warnings
    };
  }

  CIFLord.ResReader = {
    isShelxFile: isShelxFile,
    read: toCif,
    parse: parse
  };
})();
