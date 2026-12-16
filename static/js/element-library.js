(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    Element definition library for CIFLord ORTEP.

    Plain JavaScript object instead of fetch()/JSON so the app continues
    to work from file:// URLs.

    Centralizes:
    - atomic numbers
    - element drawing styles
    - metal detection
    - H-parent distance heuristics
  */

  var atomicNumbers = {
    H: 1, He: 2,
    Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9, Ne: 10,
    Na: 11, Mg: 12, Al: 13, Si: 14, P: 15, S: 16, Cl: 17, Ar: 18,
    K: 19, Ca: 20, Sc: 21, Ti: 22, V: 23, Cr: 24, Mn: 25, Fe: 26,
    Co: 27, Ni: 28, Cu: 29, Zn: 30, Ga: 31, Ge: 32, As: 33, Se: 34,
    Br: 35, Kr: 36, Rb: 37, Sr: 38, Y: 39, Zr: 40, Nb: 41, Mo: 42,
    Tc: 43, Ru: 44, Rh: 45, Pd: 46, Ag: 47, Cd: 48, In: 49, Sn: 50,
    Sb: 51, Te: 52, I: 53, Xe: 54, Cs: 55, Ba: 56,
    La: 57, Ce: 58, Pr: 59, Nd: 60, Pm: 61, Sm: 62, Eu: 63,
    Gd: 64, Tb: 65, Dy: 66, Ho: 67, Er: 68, Tm: 69, Yb: 70, Lu: 71,
    Hf: 72, Ta: 73, W: 74, Re: 75, Os: 76, Ir: 77, Pt: 78,
    Au: 79, Hg: 80, Tl: 81, Pb: 82, Bi: 83, Po: 84, At: 85, Rn: 86,
    Fr: 87, Ra: 88, Ac: 89, Th: 90, Pa: 91, U: 92
  };

  var alkaliMetalElements = {
    Li: true,
    Na: true,
    K: true,
    Rb: true,
    Cs: true,
    Fr: true
  };

  var alkalineEarthMetalElements = {
    Be: true,
    Mg: true,
    Ca: true,
    Sr: true,
    Ba: true,
    Ra: true
  };

  var redMetalElements = {
    Sc: true,
    Ti: true,
    V: true,
    Cr: true,
    Mn: true,
    Fe: true,
    Co: true,
    Ni: true,
    Cu: true,
    Zn: true,

    Y: true,
    Zr: true,
    Nb: true,
    Mo: true,
    Tc: true,
    Ru: true,
    Rh: true,
    Pd: true,
    Ag: true,
    Cd: true,

    Hf: true,
    Ta: true,
    W: true,
    Re: true,
    Os: true,
    Ir: true,
    Pt: true,
    Au: true,
    Hg: true,

    Al: true,
    Ga: true,
    In: true,
    Sn: true,
    Tl: true,
    Pb: true,
    Bi: true,

    La: true,
    Ce: true,
    Pr: true,
    Nd: true,
    Pm: true,
    Sm: true,
    Eu: true,
    Gd: true,
    Tb: true,
    Dy: true,
    Ho: true,
    Er: true,
    Tm: true,
    Yb: true,
    Lu: true,

    Ac: true,
    Th: true,
    Pa: true,
    U: true
  };

  var defaultStyle = {
    stroke: "#333333",
    fill: "#f5f5f5",
    ellipsoidWidth: 1.45,
    fallbackRadius: 0.15,
    fallbackStrokeWidth: 1.35,
    labelColor: "#111111",
    showRings: true
  };

  var alkaliMetalStyle = {
    stroke: "#f97316",
    fill: "#ffedd5",
    ellipsoidWidth: 2.0,
    fallbackRadius: 0.20,
    fallbackStrokeWidth: 1.75,
    labelColor: "#c2410c",
    showRings: true
  };

  var alkalineEarthMetalStyle = {
    stroke: "#ea580c",
    fill: "#fed7aa",
    ellipsoidWidth: 2.0,
    fallbackRadius: 0.20,
    fallbackStrokeWidth: 1.75,
    labelColor: "#9a3412",
    showRings: true
  };

  var redMetalStyle = {
    stroke: "#b91c1c",
    fill: "#fee2e2",
    ellipsoidWidth: 2.1,
    fallbackRadius: 0.20,
    fallbackStrokeWidth: 1.8,
    labelColor: "#991b1b",
    showRings: true
  };

  var elementStyles = {
    H: {
      stroke: "#777777",
      fill: "#ffffff",
      ellipsoidWidth: 0.75,
      fallbackRadius: 0.075,
      fallbackStrokeWidth: 1.1,
      labelColor: "#555555",
      showRings: true
    },

    C: {
      stroke: "#111111",
      fill: "#ffffff",
      ellipsoidWidth: 1.75,
      fallbackRadius: 0.14,
      fallbackStrokeWidth: 1.75,
      labelColor: "#111111",
      showRings: false
    },

    B: {
      stroke: "#669999",
      fill: "#e0f2f2",
      ellipsoidWidth: 1.55,
      fallbackRadius: 0.145,
      fallbackStrokeWidth: 1.4,
      labelColor: "#4f7777",
      showRings: true
    },

    N: {
      stroke: "#1d4ed8",
      fill: "#dbeafe",
      ellipsoidWidth: 1.7,
      fallbackRadius: 0.145,
      fallbackStrokeWidth: 1.45,
      labelColor: "#1d4ed8",
      showRings: true
    },

    O: {
      stroke: "#0f766e",
      fill: "#ccfbf1",
      ellipsoidWidth: 1.7,
      fallbackRadius: 0.145,
      fallbackStrokeWidth: 1.45,
      labelColor: "#115e59",
      showRings: true
    },

    F: {
      stroke: "#22c55e",
      fill: "#ecfdf5",
      ellipsoidWidth: 1.65,
      fallbackRadius: 0.135,
      fallbackStrokeWidth: 1.4,
      labelColor: "#15803d",
      showRings: true
    },

    Si: {
      stroke: "#d97706",
      fill: "#fef3c7",
      ellipsoidWidth: 1.65,
      fallbackRadius: 0.17,
      fallbackStrokeWidth: 1.5,
      labelColor: "#b45309",
      showRings: true
    },

    Ge: {
      stroke: "#d97706",
      fill: "#fef3c7",
      ellipsoidWidth: 1.7,
      fallbackRadius: 0.175,
      fallbackStrokeWidth: 1.55,
      labelColor: "#b45309",
      showRings: true
    },

    P: {
      stroke: "#ea580c",
      fill: "#ffedd5",
      ellipsoidWidth: 1.7,
      fallbackRadius: 0.16,
      fallbackStrokeWidth: 1.5,
      labelColor: "#c2410c",
      showRings: true
    },

    S: {
      stroke: "#ca8a04",
      fill: "#fef3c7",
      ellipsoidWidth: 1.75,
      fallbackRadius: 0.165,
      fallbackStrokeWidth: 1.5,
      labelColor: "#a16207",
      showRings: true
    },

    Cl: {
      stroke: "#65a30d",
      fill: "#ecfccb",
      ellipsoidWidth: 1.75,
      fallbackRadius: 0.17,
      fallbackStrokeWidth: 1.55,
      labelColor: "#4d7c0f",
      showRings: true
    },

    Br: {
      stroke: "#92400e",
      fill: "#ffedd5",
      ellipsoidWidth: 1.85,
      fallbackRadius: 0.18,
      fallbackStrokeWidth: 1.6,
      labelColor: "#92400e",
      showRings: true
    },

    I: {
      stroke: "#7e22ce",
      fill: "#f3e8ff",
      ellipsoidWidth: 1.9,
      fallbackRadius: 0.19,
      fallbackStrokeWidth: 1.65,
      labelColor: "#7e22ce",
      showRings: true
    },

    Se: {
      stroke: "#b45309",
      fill: "#ffedd5",
      ellipsoidWidth: 1.8,
      fallbackRadius: 0.175,
      fallbackStrokeWidth: 1.55,
      labelColor: "#92400e",
      showRings: true
    },

    Te: {
      stroke: "#9333ea",
      fill: "#f3e8ff",
      ellipsoidWidth: 1.9,
      fallbackRadius: 0.19,
      fallbackStrokeWidth: 1.65,
      labelColor: "#7e22ce",
      showRings: true
    },

    As: {
      stroke: "#a855f7",
      fill: "#f3e8ff",
      ellipsoidWidth: 1.8,
      fallbackRadius: 0.18,
      fallbackStrokeWidth: 1.6,
      labelColor: "#7e22ce",
      showRings: true
    },

    Sb: {
      stroke: "#7c3aed",
      fill: "#ede9fe",
      ellipsoidWidth: 1.9,
      fallbackRadius: 0.19,
      fallbackStrokeWidth: 1.65,
      labelColor: "#6d28d9",
      showRings: true
    },

    At: {
      stroke: "#4c1d95",
      fill: "#ede9fe",
      ellipsoidWidth: 1.95,
      fallbackRadius: 0.20,
      fallbackStrokeWidth: 1.7,
      labelColor: "#4c1d95",
      showRings: true
    }
  };

  function normalizeElement(element) {
    element = String(element || "").replace(/[^A-Za-z]/g, "");

    if (!element) {
      return "";
    }

    if (element.length === 1) {
      return element.toUpperCase();
    }

    return element.charAt(0).toUpperCase() + element.charAt(1).toLowerCase();
  }

  function cloneObject(obj) {
    var out = {};

    Object.keys(obj || {}).forEach(function (key) {
      out[key] = obj[key];
    });

    return out;
  }

  function atomicNumber(element) {
    element = normalizeElement(element);
    return atomicNumbers[element] || 0;
  }

  function isAlkaliMetal(element) {
    element = normalizeElement(element);
    return !!alkaliMetalElements[element];
  }

  function isAlkalineEarthMetal(element) {
    element = normalizeElement(element);
    return !!alkalineEarthMetalElements[element];
  }

  function isRedMetal(element) {
    element = normalizeElement(element);
    return !!redMetalElements[element];
  }

  function isMetal(element) {
    element = normalizeElement(element);

    return (
      !!alkaliMetalElements[element] ||
      !!alkalineEarthMetalElements[element] ||
      !!redMetalElements[element]
    );
  }

  function baseStyleForElement(element) {
    /*
      Explicit element styles win.
      This is important for B, Si, Ge, As, Sb, etc.
    */
    if (elementStyles[element]) {
      return cloneObject(elementStyles[element]);
    }

    if (alkaliMetalElements[element]) {
      return cloneObject(alkaliMetalStyle);
    }

    if (alkalineEarthMetalElements[element]) {
      return cloneObject(alkalineEarthMetalStyle);
    }

    if (redMetalElements[element]) {
      return cloneObject(redMetalStyle);
    }

    return cloneObject(defaultStyle);
  }

  /* -------------------------------------------------
     Element colour schemes (ORTEP)

     The ciflordg scheme is the original look above. The other schemes
     (taken from XtalContacts) give one colour per element; stroke, fill
     and label colours are derived from it. Per-element overrides are
     applied on top of any scheme.
     ------------------------------------------------- */

  var XTALCONTACTS_COLORS = {
    H: "#e8e8e8", C: "#5a5f66", N: "#3b6fe0", O: "#e0362c", S: "#e6c22b", P: "#ef8a1f", F: "#8fdc5a", Cl: "#2fb54a", Br: "#9b3b23", I: "#7b3fa0",
    B: "#f0a58f", Si: "#c9a87a", Se: "#e88f1a", Fe: "#e2681f", Co: "#d27aa0", Ni: "#4fb35a", Cu: "#c8803a", Zn: "#7d80b0", Mn: "#9c7ac7", Cr: "#8a99c7",
    Ru: "#2a8f8f", Rh: "#2a7c9a", Pd: "#0f6f84", Pt: "#c9c9d9", Au: "#f2c230", Ag: "#bfbfbf", Hg: "#b8b8d0", Li: "#cc80ff", Na: "#ab5cf2", K: "#8f40d4",
    Mg: "#8aff00", Ca: "#3dff00", Al: "#bfa6a6", Ti: "#bfc2c7", V: "#a6a6ab", Ga: "#c28f8f", Ge: "#668f8f", As: "#bd80e3", Sn: "#668080", Sb: "#9e63b5", Te: "#d47a00"
  };

  var JMOL_COLORS = {
    H: "#ffffff", He: "#d9ffff", Li: "#cc80ff", Be: "#c2ff00", B: "#ffb5b5", C: "#909090", N: "#3050f8", O: "#ff0d0d", F: "#90e050", Ne: "#b3e3f5",
    Na: "#ab5cf2", Mg: "#8aff00", Al: "#bfa6a6", Si: "#f0c8a0", P: "#ff8000", S: "#ffff30", Cl: "#1ff01f", Ar: "#80d1e3", K: "#8f40d4", Ca: "#3dff00",
    Sc: "#e6e6e6", Ti: "#bfc2c7", V: "#a6a6ab", Cr: "#8a99c7", Mn: "#9c7ac7", Fe: "#e06633", Co: "#f090a0", Ni: "#50d050", Cu: "#c88033", Zn: "#7d80b0",
    Ga: "#c28f8f", Ge: "#668f8f", As: "#bd80e3", Se: "#ffa100", Br: "#a62929", Kr: "#5cb8d1", Rb: "#702eb0", Sr: "#00ff00", Y: "#94ffff", Zr: "#94e0e0",
    Nb: "#73c2c9", Mo: "#54b5b5", Ru: "#248f8f", Rh: "#0a7d8c", Pd: "#006985", Ag: "#c0c0c0", Cd: "#ffd98f", In: "#a67573", Sn: "#668080", Sb: "#9e63b5",
    Te: "#d47a00", I: "#940094", Xe: "#429eb0", Cs: "#57178f", Ba: "#00c900", La: "#70d4ff", W: "#2194d6", Re: "#267dab", Os: "#266696", Ir: "#175487",
    Pt: "#d0d0e0", Au: "#ffd123", Hg: "#b8b8d0", Tl: "#a6544d", Pb: "#575961", Bi: "#9e4fb5", U: "#008fff"
  };

  var GRAY_COLORS = {
    H: "#f2f2f2", C: "#3c3c3c", N: "#6e6e6e", O: "#c4c4c4", S: "#a3a3a3", P: "#8c8c8c", F: "#d6d6d6", Cl: "#9a9a9a", Br: "#7a7a7a", I: "#5e5e5e",
    B: "#b0b0b0", Si: "#9a9a9a", Se: "#8a8a8a"
  };

  var colorSchemes = {
    ciflordg: {
      name: "ciflordg (default)",
      color: function () { return null; }
    },
    xtalcontacts: {
      name: "XtalContacts",
      color: function (el) { return XTALCONTACTS_COLORS[el] || JMOL_COLORS[el] || null; }
    },
    jmol: {
      name: "Jmol (CPK)",
      color: function (el) { return JMOL_COLORS[el] || null; }
    },
    gray: {
      name: "Grayscale (publication)",
      strokeLuminance: 0.03,
      labelLuminance: 0.02,
      color: function (el) { return GRAY_COLORS[el] || (isMetal(el) ? "#555555" : "#808080"); }
    }
  };

  var activeScheme = "ciflordg";
  var activeOverrides = {};

  function hexToRgb(hex) {
    hex = String(hex || "").replace("#", "");

    if (hex.length === 3) {
      hex = hex.split("").map(function (c) { return c + c; }).join("");
    }

    var n = parseInt(hex, 16);

    if (!isFinite(n)) {
      return [128, 128, 128];
    }

    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(c) {
    return "#" + c.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length < 2 ? "0" + s : s;
    }).join("");
  }

  function mixHex(a, b, t) {
    var ca = hexToRgb(a);
    var cb = hexToRgb(b);

    return rgbToHex([
      ca[0] + (cb[0] - ca[0]) * t,
      ca[1] + (cb[1] - ca[1]) * t,
      ca[2] + (cb[2] - ca[2]) * t
    ]);
  }

  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  /* Darken a colour until lines drawn with it stay visible on white. */
  function contrastColor(hex, maxLuminance) {
    var out = hex;
    var guard = 0;

    while (luminance(out) > maxLuminance && guard < 30) {
      out = mixHex(out, "#000000", 0.08);
      guard++;
    }

    return out;
  }

  /* Lighten a colour until lines/labels drawn with it stay visible on a dark plot. */
  function lightColor(hex, minLuminance) {
    var out = hex;
    var guard = 0;

    while (luminance(out) < minLuminance && guard < 30) {
      out = mixHex(out, "#ffffff", 0.08);
      guard++;
    }

    return out;
  }

  /*
    Adapt an element style for a dark plot background: outlines and labels
    are lightened, the pale "light mode" fill becomes a dark tint of the
    element colour. The bright base colour stays as it is.
  */
  function adaptStyleForDark(style, paper) {
    var out = cloneObject(style);
    var base = out.baseColor || mixHex(out.stroke, out.fill, 0.4);

    out.baseColor = base;
    out.stroke = lightColor(out.stroke || "#cccccc", 0.4);
    out.labelColor = lightColor(out.labelColor || out.stroke, 0.42);
    out.fill = mixHex(base, paper, 0.72);
    out.isoFill = out.fill;

    return out;
  }

  function isValidHex(value) {
    return /^#[0-9a-fA-F]{6}$/.test(String(value || ""));
  }

  function setColorScheme(scheme, overrides) {
    activeScheme = colorSchemes[scheme] ? scheme : "ciflordg";
    activeOverrides = {};

    Object.keys(overrides || {}).forEach(function (el) {
      if (isValidHex(overrides[el])) {
        activeOverrides[normalizeElement(el)] = overrides[el].toLowerCase();
      }
    });
  }

  function getColorScheme() {
    return {
      scheme: activeScheme,
      overrides: cloneObject(activeOverrides)
    };
  }

  /* The single "element colour" shown in the colour editor. */
  function baseColorForElement(element, schemeKey) {
    element = normalizeElement(element);
    schemeKey = schemeKey || activeScheme;

    var scheme = colorSchemes[schemeKey] || colorSchemes.ciflordg;
    var color = scheme.color(element);

    if (color) {
      return color.toLowerCase();
    }

    var style = baseStyleForElement(element);

    return mixHex(style.stroke, style.fill, 0.4);
  }

  function styleForElement(element) {
    element = normalizeElement(element);

    var style = baseStyleForElement(element);
    var scheme = colorSchemes[activeScheme] || colorSchemes.ciflordg;
    var color = activeOverrides[element] || scheme.color(element);

    if (!color) {
      /* Original ciflordg look. */
      style.baseColor = mixHex(style.stroke, style.fill, 0.4);
      style.isoFill = "#ffffff";
      return style;
    }

    var override = !!activeOverrides[element];
    var stroke = contrastColor(color, !override && scheme.strokeLuminance || 0.32);

    style.baseColor = color;
    style.stroke = stroke;
    style.fill = mixHex(color, "#ffffff", 0.78);
    style.isoFill = style.fill;
    style.labelColor = contrastColor(mixHex(stroke, "#000000", 0.15), !override && scheme.labelLuminance || 0.18);

    return style;
  }

  function colorForElement(element) {
    return styleForElement(element).stroke;
  }

  function hydrogenParentMaxDistance(parentElement) {
    /*
      Conservative generic limits for coordinate H attachment.
      This does not generate H atoms; it only assigns existing coordinate H
      atoms to plausible parent atoms.
    */

    parentElement = normalizeElement(parentElement);

    if (parentElement === "B") {
      return 1.35;
    }

    if (parentElement === "C") {
      return 1.25;
    }

    if (parentElement === "N") {
      return 1.20;
    }

    if (parentElement === "O") {
      return 1.15;
    }

    if (parentElement === "S" || parentElement === "P") {
      return 1.45;
    }

    if (parentElement === "Si" || parentElement === "Ge") {
      return 1.65;
    }

    return 1.25;
  }

  CIFLord.Elements = {
    atomicNumbers: atomicNumbers,

    elementStyles: elementStyles,
    defaultStyle: defaultStyle,

    alkaliMetalElements: alkaliMetalElements,
    alkalineEarthMetalElements: alkalineEarthMetalElements,
    redMetalElements: redMetalElements,

    alkaliMetalStyle: alkaliMetalStyle,
    alkalineEarthMetalStyle: alkalineEarthMetalStyle,
    redMetalStyle: redMetalStyle,

    normalizeElement: normalizeElement,
    atomicNumber: atomicNumber,

    isAlkaliMetal: isAlkaliMetal,
    isAlkalineEarthMetal: isAlkalineEarthMetal,
    isRedMetal: isRedMetal,
    isMetal: isMetal,

    styleForElement: styleForElement,
    colorForElement: colorForElement,

    colorSchemes: colorSchemes,
    setColorScheme: setColorScheme,
    getColorScheme: getColorScheme,
    baseColorForElement: baseColorForElement,
    mixHex: mixHex,
    adaptStyleForDark: adaptStyleForDark,
    isValidHex: isValidHex,
    hydrogenParentMaxDistance: hydrogenParentMaxDistance
  };
})();
