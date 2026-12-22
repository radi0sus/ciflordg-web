(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setText(id, text, cls) {
    var el = $(id);

    if (!el) {
      return;
    }

    el.textContent = text;
    el.className = cls || "hint";
  }

  function symmetrySymbolHtml(symbol) {
    if (!symbol) {
      return "";
    }

    if (symbol === "'" || symbol === "''" || symbol === "'''") {
      return escapeHtml(symbol);
    }

    return "<sup>" + escapeHtml(symbol) + "</sup>";
  }

  function atomLabelHtml(atom) {
    if (!atom || !atom.symmetrySymbol) {
      return escapeHtml(atom ? atom.label : "");
    }

    return escapeHtml(atom.label) + symmetrySymbolHtml(atom.symmetrySymbol);
  }

  function ensureState(state) {
    state.ortep = state.ortep || {};

    var ortep = state.ortep;

    if (!ortep.options) {
      ortep.options = {};
    }

    if (!ortep.displayOptions) {
      ortep.displayOptions = {};
    }

    if (!ortep.displayOptions.atomOverrides) {
      ortep.displayOptions.atomOverrides = {};
    }

    if (!ortep.displayOptions.bondOverrides) {
      ortep.displayOptions.bondOverrides = {};
    }

    if (!ortep.components) {
      ortep.components = [];
    }

    if (!ortep.addedHydrogenBonds) {
      ortep.addedHydrogenBonds = [];
    }

    if (!ortep.addedHydrogenBondsByComponent) {
      ortep.addedHydrogenBondsByComponent = {};
    }

    if (typeof ortep.figureSvg !== "string") {
      ortep.figureSvg = "";
    }

    if (typeof ortep.initialized !== "boolean") {
      ortep.initialized = false;
    }

    if (typeof ortep.options.probability !== "number") {
      ortep.options.probability = 50;
    }

    if (typeof ortep.options.haloA !== "number") {
      ortep.options.haloA = 0.031;
    }

    if (typeof ortep.options.shadowA !== "number") {
      ortep.options.shadowA = 0.008;
    }

    if (typeof ortep.options.bondWidthA !== "number") {
      ortep.options.bondWidthA = 0.04;
    }

    if (typeof ortep.options.ortepLineScale !== "number") {
      ortep.options.ortepLineScale = 1;
    }

    if (typeof ortep.options.fixedDrawingScale !== "boolean") {
      ortep.options.fixedDrawingScale = false;
    }

    if (typeof ortep.options.projectionScale !== "number") {
      ortep.options.projectionScale = 80;
    }

    if (typeof ortep.options.labelSizeA !== "number") {
      ortep.options.labelSizeA = 0.16;
    }

    if (typeof ortep.options.maxAtoms !== "number") {
      ortep.options.maxAtoms = 250;
    }

    if (typeof ortep.options.maxRadius !== "number") {
      ortep.options.maxRadius = 20;
    }

    if (typeof ortep.options.maxDepth !== "number") {
      ortep.options.maxDepth = 17;
    }

    if (typeof ortep.options.showLabels !== "boolean") {
      ortep.options.showLabels = true;
    }

    if (typeof ortep.options.labelCarbon !== "boolean") {
      ortep.options.labelCarbon = false;
    }

    if (typeof ortep.options.labelHydrogen !== "boolean") {
      ortep.options.labelHydrogen = false;
    }

    if (typeof ortep.options.showBackfaces !== "boolean") {
      ortep.options.showBackfaces = false;
    }

    if (typeof ortep.options.twoColoredBonds !== "boolean") {
      ortep.options.twoColoredBonds = true;
    }

    if (typeof ortep.options.bondShadows !== "boolean") {
      ortep.options.bondShadows = true;
    }

    if (typeof ortep.options.zeroBondGap !== "boolean") {
      ortep.options.zeroBondGap = false;
    }

    if (typeof ortep.options.showHydrogen !== "boolean") {
      ortep.options.showHydrogen = false;
    }

    if (typeof ortep.options.showHeteroatomHydrogen !== "boolean") {
      ortep.options.showHeteroatomHydrogen = true;
    }

    if (typeof ortep.options.addMissingHydrogenAtoms !== "boolean") {
      ortep.options.addMissingHydrogenAtoms = true;
    }

    if (typeof ortep.options.colorScheme !== "string") {
      ortep.options.colorScheme = "ciflordg";
    }

    if (!ortep.options.colorOverrides || typeof ortep.options.colorOverrides !== "object") {
      ortep.options.colorOverrides = {};
    }

    if (typeof ortep.options.fillMode !== "string") {
      ortep.options.fillMode = "light";
    }

    if (typeof ortep.options.ellipsoidStyle !== "string") {
      ortep.options.ellipsoidStyle = "principal";
    }

    if (typeof ortep.options.innerLinesOnCarbon !== "boolean") {
      ortep.options.innerLinesOnCarbon = false;
    }

    if (PLOT_BACKGROUNDS.indexOf(ortep.options.plotBackground) < 0) {
      ortep.options.plotBackground = "auto";
    }

    if (ATOM_MODELS.indexOf(ortep.options.atomModel) < 0) {
      ortep.options.atomModel = "ellipsoids";
    }

    if (!ortep.options.opacityOverrides || typeof ortep.options.opacityOverrides !== "object") {
      ortep.options.opacityOverrides = {};
    }

    if (typeof ortep.options.ballScale !== "number") {
      ortep.options.ballScale = 1;
    }

    if (!ortep.options.radiusOverrides || typeof ortep.options.radiusOverrides !== "object") {
      ortep.options.radiusOverrides = {};
    }

    if ([1, 2, 3, 4].indexOf(ortep.options.pngScale) < 0) {
      ortep.options.pngScale = 3;
    }

    if (typeof ortep.options.lightX !== "number" || typeof ortep.options.lightY !== "number") {
      ortep.options.lightX = -0.51;
      ortep.options.lightY = -0.66;
    }

    if (typeof ortep.options.shadingStrength !== "number") {
      ortep.options.shadingStrength = 1;
    }

    if (typeof ortep.options.reflectance !== "number") {
      ortep.options.reflectance = 1;
    }

    if (typeof ortep.options.bondReflectance !== "number") {
      ortep.options.bondReflectance = 1;
    }

    if (typeof ortep.options.highlightSize !== "number") {
      ortep.options.highlightSize = 1;
    }

    if (ortep.options.diffuseMode !== "even" && ortep.options.diffuseMode !== "lambert") {
      ortep.options.diffuseMode = "even";
    }

    if (typeof ortep.options.carbonAsBalls !== "boolean") {
      ortep.options.carbonAsBalls = false;
    }

    if (typeof ortep.options.ballLines !== "boolean") {
      ortep.options.ballLines = false;
    }

    if (["element", "ink"].indexOf(ortep.options.lineColorMode) < 0) {
      ortep.options.lineColorMode = "element";
    }

    if (["element", "ink"].indexOf(ortep.options.labelColorMode) < 0) {
      ortep.options.labelColorMode = "element";
    }

    if (typeof ortep.options.bondColorCustom !== "string") {
      ortep.options.bondColorCustom = "";
    }

    if (["same", "color", "dashed"].indexOf(ortep.options.metalBondMode) < 0) {
      ortep.options.metalBondMode = "same";
    }

    if (["centroid", "individual"].indexOf(ortep.options.haptoMode) < 0) {
      ortep.options.haptoMode = "centroid";
    }

    if (typeof ortep.options.metalBondColor !== "string") {
      ortep.options.metalBondColor = "#000000";
    }

    return ortep;
  }

  /* -------------------------------------------------
     Persistent ORTEP settings (localStorage, JSON export/import)

     Covers Probability, Display and Options, plus element colors
     and atom fill. Fragment choice, expansion limits and manual
     overrides are structure-specific and not stored.
     ------------------------------------------------- */

  var SETTINGS_STORAGE_KEY = "ciflordg.ortep.settings.v1";
  var FILL_MODES = ["light", "solid", "shaded", "toon", "toonLight"];
  var ELLIPSOID_STYLES = ["principal", "octant", "axes", "outline"];
  var PLOT_BACKGROUNDS = ["auto", "white", "dark"];
  var ATOM_MODELS = ["ellipsoids", "balls"];
  var PROFILES_STORAGE_KEY = "ciflordg.ortep.profiles.v1";

  /* Built-in style profiles: partial settings applied on top of the defaults. */
  var BUILTIN_PROFILES = {
    classic: {
      name: "ciflordg classic",
      settings: {}
    },
    publication: {
      name: "Publication (grayscale, octant)",
      settings: {
        colorScheme: "gray",
        fillMode: "light",
        ellipsoidStyle: "octant",
        innerLinesOnCarbon: true,
        twoColoredBonds: false,
        bondShadows: false
      }
    },
    color3d: {
      name: "Color 3D (Jmol, shaded)",
      settings: {
        colorScheme: "jmol",
        fillMode: "shaded",
        ellipsoidStyle: "outline"
      }
    },
    colorOctant: {
      name: "Color octant (XtalContacts)",
      settings: {
        colorScheme: "xtalcontacts",
        fillMode: "solid",
        ellipsoidStyle: "octant",
        innerLinesOnCarbon: true
      }
    },
    sdStandard: {
      name: "sd-standard",
      settings: {
        atomModel: "balls",
        colorScheme: "sdstandard",
        fillMode: "solid",
        ballLines: true,
        lineColorMode: "ink",
        labelColorMode: "ink",
        ortepLineScale: 1.2,
        twoColoredBonds: false,
        bondWidthA: 0.09,
        bondShadows: false,
        labelSizeA: 0.35,
        showHydrogen: false,
        showHeteroatomHydrogen: true
      }
    },
    sdOrtep: {
      name: "sd-ortep",
      settings: {
        atomModel: "ellipsoids",
        probability: 30,
        colorScheme: "sdortep",
        fillMode: "solid",
        ellipsoidStyle: "principal",
        lineColorMode: "ink",
        labelColorMode: "ink",
        ortepLineScale: 1.2,
        twoColoredBonds: false,
        bondColorCustom: "#000000",
        bondWidthA: 0.07,
        bondShadows: false,
        labelSizeA: 0.35,
        showHydrogen: false,
        showHeteroatomHydrogen: true
      }
    },
    fmPresentation: {
      name: "fm-presentation",
      settings: {
        atomModel: "balls",
        colorScheme: "fmpresentation",
        fillMode: "shaded",
        highlightSize: 0.25,
        diffuseMode: "lambert",
        bondReflectance: 0.8,
        ortepLineScale: 0,
        lightX: 0,
        lightY: 0,
        bondWidthA: 0.1,
        ballScale: 0.95,
        twoColoredBonds: false,
        bondColorCustom: "#808080",
        metalBondMode: "color",
        metalBondColor: "#000000",
        bondShadows: false,
        zeroBondGap: true,
        showLabels: false,
        showHydrogen: false,
        showHeteroatomHydrogen: true
      }
    },
    ballStick: {
      name: "Ball & stick (3D)",
      settings: {
        atomModel: "balls",
        colorScheme: "jmol",
        fillMode: "shaded",
        bondWidthA: 0.12,
        bondShadows: false
      }
    },
    cartoon: {
      name: "Cartoon",
      settings: {
        colorScheme: "jmol",
        fillMode: "toon",
        ellipsoidStyle: "outline",
        bondWidthA: 0.055,
        bondShadows: false
      }
    },
    cartoonLight: {
      name: "Cartoon light",
      settings: {
        fillMode: "toonLight",
        ellipsoidStyle: "outline",
        bondWidthA: 0.055,
        bondShadows: false
      }
    },
    minimal: {
      name: "Minimal outline",
      settings: {
        fillMode: "light",
        ellipsoidStyle: "outline",
        bondShadows: false
      }
    }
  };

  var SETTINGS_SPEC = {
    probability: { type: "choice", values: [30, 50, 70, 90], fallback: 50 },

    bondWidthA: { type: "number", min: 0.01, max: 0.3, fallback: 0.04 },
    /* halo margin on each side of a bond, shadow offset (x and y), in Å */
    haloA: { type: "number", min: 0.005, max: 0.15, fallback: 0.031 },
    shadowA: { type: "number", min: 0.002, max: 0.06, fallback: 0.008 },
    ortepLineScale: { type: "number", min: 0, max: 3, fallback: 1 },
    labelSizeA: { type: "number", min: 0.05, max: 0.6, fallback: 0.16 },
    fixedDrawingScale: { type: "boolean", fallback: false },
    projectionScale: { type: "number", min: 10, max: 500, fallback: 80 },

    showLabels: { type: "boolean", fallback: true },
    labelCarbon: { type: "boolean", fallback: false },
    labelHydrogen: { type: "boolean", fallback: false },
    showBackfaces: { type: "boolean", fallback: false },
    twoColoredBonds: { type: "boolean", fallback: true },
    bondShadows: { type: "boolean", fallback: true },
    zeroBondGap: { type: "boolean", fallback: false },
    showHydrogen: { type: "boolean", fallback: false },
    showHeteroatomHydrogen: { type: "boolean", fallback: true },
    addMissingHydrogenAtoms: { type: "boolean", fallback: true },

    colorScheme: { type: "scheme", fallback: "ciflordg" },
    fillMode: { type: "choice", values: FILL_MODES, fallback: "light" },
    ellipsoidStyle: { type: "choice", values: ELLIPSOID_STYLES, fallback: "principal" },
    innerLinesOnCarbon: { type: "boolean", fallback: false },
    plotBackground: { type: "choice", values: PLOT_BACKGROUNDS, fallback: "auto" },
    atomModel: { type: "choice", values: ATOM_MODELS, fallback: "ellipsoids" },
    ballScale: { type: "number", min: 0.3, max: 2, fallback: 1 },

    radiusOverrides: { type: "radii", fallback: {} },
    opacityOverrides: { type: "opacities", fallback: {} },
    pngScale: { type: "choice", values: [1, 2, 3, 4], fallback: 3 },
    carbonAsBalls: { type: "boolean", fallback: false },
    ballLines: { type: "boolean", fallback: false },
    lineColorMode: { type: "choice", values: ["element", "ink"], fallback: "element" },
    labelColorMode: { type: "choice", values: ["element", "ink"], fallback: "element" },
    lightX: { type: "number", min: -1, max: 1, fallback: -0.51 },
    lightY: { type: "number", min: -1, max: 1, fallback: -0.66 },
    shadingStrength: { type: "number", min: 0, max: 1.5, fallback: 1 },
    reflectance: { type: "number", min: 0, max: 1.5, fallback: 1 },
    bondReflectance: { type: "number", min: 0, max: 1.5, fallback: 1 },
    highlightSize: { type: "number", min: 0.15, max: 1.5, fallback: 1 },
    diffuseMode: { type: "choice", values: ["even", "lambert"], fallback: "even" },
    bondColorCustom: { type: "hexOrEmpty", fallback: "" },
    metalBondMode: { type: "choice", values: ["same", "color", "dashed"], fallback: "same" },
    haptoMode: { type: "choice", values: ["centroid", "individual"], fallback: "centroid" },
    metalBondColor: { type: "hex", fallback: "#000000" },
    colorOverrides: { type: "colors", fallback: {} }
  };

  var saveSettingsTimer = null;

  function sanitizeSetting(spec, value) {
    if (spec.type === "number") {
      value = Number(value);

      if (!isFinite(value)) {
        return undefined;
      }

      return Math.min(spec.max, Math.max(spec.min, value));
    }

    if (spec.type === "boolean") {
      return typeof value === "boolean" ? value : undefined;
    }

    if (spec.type === "choice") {
      if (typeof spec.values[0] === "number") {
        value = Number(value);
      }

      return spec.values.indexOf(value) >= 0 ? value : undefined;
    }

    if (spec.type === "scheme") {
      var schemes = CIFLord.Elements && CIFLord.Elements.colorSchemes || {};

      return typeof value === "string" && schemes[value] ? value : undefined;
    }

    if (spec.type === "hex" || spec.type === "hexOrEmpty") {
      if (spec.type === "hexOrEmpty" && value === "") {
        return "";
      }

      return /^#[0-9a-fA-F]{6}$/.test(String(value)) ? String(value).toLowerCase() : undefined;
    }

    if (spec.type === "opacities") {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return undefined;
      }

      var opacities = {};

      Object.keys(value).forEach(function (el) {
        var name = String(el).replace(/[^A-Za-z]/g, "");
        var o = Number(value[el]);

        if (name && name.length <= 3 && isFinite(o) && o >= 0.05 && o < 1) {
          name = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
          opacities[name] = Math.round(o * 100) / 100;
        }
      });

      return opacities;
    }

    if (spec.type === "radii") {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return undefined;
      }

      var radii = {};

      Object.keys(value).forEach(function (el) {
        var name = String(el).replace(/[^A-Za-z]/g, "");
        var r = Number(value[el]);

        if (name && name.length <= 3 && isFinite(r) && r >= 0.05 && r <= 2) {
          name = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
          radii[name] = Math.round(r * 1000) / 1000;
        }
      });

      return radii;
    }

    if (spec.type === "colors") {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return undefined;
      }

      var out = {};

      Object.keys(value).forEach(function (el) {
        var name = String(el).replace(/[^A-Za-z]/g, "");

        if (name && name.length <= 3 && /^#[0-9a-fA-F]{6}$/.test(String(value[el]))) {
          name = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
          out[name] = String(value[el]).toLowerCase();
        }
      });

      return out;
    }

    return undefined;
  }

  function sanitizeSettings(raw) {
    var out = {};

    if (!raw || typeof raw !== "object") {
      return out;
    }

    /*
      Migration: "bondWidth" used to be a pixel width at the reference
      scale of 90 px/Å. It is now a physical thickness in Å (bondWidthA).
    */
    if (raw.bondWidthA === undefined && isFinite(Number(raw.bondWidth))) {
      raw = Object.assign({}, raw, { bondWidthA: Number(raw.bondWidth) / 90 });
    }

    /*
      Migration: the label size used to be a font size in px at the
      reference scale of 90 px/Å. It is now a size in Å (labelSizeA).
    */
    if (raw.labelSizeA === undefined && isFinite(Number(raw.labelFontSize))) {
      raw = Object.assign({}, raw, { labelSizeA: Math.round(Number(raw.labelFontSize) / 90 * 100) / 100 });
    }

    /* Migration: the light used to be an angle on the rim (lightAngle, degrees). */
    if (raw.lightX === undefined && isFinite(Number(raw.lightAngle))) {
      var oldAngle = Number(raw.lightAngle) * Math.PI / 180;

      raw = Object.assign({}, raw, {
        lightX: Math.round(0.834 * Math.cos(oldAngle) * 100) / 100,
        lightY: Math.round(-0.834 * Math.sin(oldAngle) * 100) / 100
      });
    }

    Object.keys(SETTINGS_SPEC).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) {
        return;
      }

      var value = sanitizeSetting(SETTINGS_SPEC[key], raw[key]);

      if (value !== undefined) {
        out[key] = value;
      }
    });

    return out;
  }

  function defaultSettings() {
    var out = {};

    Object.keys(SETTINGS_SPEC).forEach(function (key) {
      var fallback = SETTINGS_SPEC[key].fallback;

      out[key] = fallback && typeof fallback === "object"
        ? JSON.parse(JSON.stringify(fallback))
        : fallback;
    });

    return out;
  }

  function collectSettings(state) {
    var options = ensureState(state).options;
    var out = {};

    Object.keys(SETTINGS_SPEC).forEach(function (key) {
      var value = options[key];

      out[key] = value && typeof value === "object"
        ? JSON.parse(JSON.stringify(value))
        : value;
    });

    return out;
  }

  function applySettingsToOptions(options, settings) {
    Object.keys(settings || {}).forEach(function (key) {
      var value = settings[key];

      options[key] = value && typeof value === "object"
        ? JSON.parse(JSON.stringify(value))
        : value;
    });
  }

  function loadStoredSettings() {
    try {
      var text = window.localStorage.getItem(SETTINGS_STORAGE_KEY);

      return text ? sanitizeSettings(JSON.parse(text)) : {};
    } catch (e) {
      return {};
    }
  }

  /* -------------------------------------------------
     Sidebar helpers: segmented controls, remembered sections,
     applied-profile indicator
     ------------------------------------------------- */

  /*
    Segmented controls are generated from <select data-segmented>. The select
    stays the source of truth (all existing code reads and writes it); the
    buttons only mirror it and set it on click.
    */
  function buildSegmentedControls() {
    Array.prototype.forEach.call(document.querySelectorAll("select[data-segmented]"), function (select) {
      if (select._segmented) {
        return;
      }

      var group = document.createElement("div");

      group.className = "ortep-seg";
      group.setAttribute("role", "group");

      var label = select.getAttribute("aria-label") ||
        (select.parentElement && select.parentElement.querySelector("span") || {}).textContent || "";

      if (label) {
        group.setAttribute("aria-label", label);
      }

      Array.prototype.forEach.call(select.options, function (option) {
        var button = document.createElement("button");

        button.type = "button";
        button.dataset.value = option.value;
        button.textContent = option.dataset.short || option.textContent;

        button.addEventListener("click", function () {
          if (select.value === option.value) {
            return;
          }

          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          syncSegmentedControls();
        });

        group.appendChild(button);
      });

      select.insertAdjacentElement("afterend", group);
      select._segmented = group;
      select.addEventListener("change", syncSegmentedControls);
    });

    syncSegmentedControls();
  }

  function syncSegmentedControls() {
    Array.prototype.forEach.call(document.querySelectorAll("select[data-segmented]"), function (select) {
      var group = select._segmented;

      if (!group) {
        return;
      }

      Array.prototype.forEach.call(group.querySelectorAll("button"), function (button, i) {
        var option = select.options[i];

        button.setAttribute("aria-pressed", String(button.dataset.value === select.value));
        button.title = option ? (option.title || "") : "";
        button.disabled = select.disabled;
      });
    });
  }

  /* Open/closed state of the ORTEP sidebar sections, kept per browser. */
  var SECTIONS_STORAGE_KEY = "ciflordg.ortep.sections.v1";

  function sectionKey(details) {
    if (details.dataset.section) {
      return details.dataset.section;
    }

    var summary = details.querySelector("summary");

    return summary ? "s:" + summary.textContent.trim().toLowerCase() : "";
  }

  function bindRememberedSections() {
    var stored = {};

    try {
      stored = JSON.parse(window.localStorage.getItem(SECTIONS_STORAGE_KEY) || "{}") || {};
    } catch (e) {
      stored = {};
    }

    var all = document.querySelectorAll("#tab-ortep details.ortep-section, #tab-ortep details.ortep-subsection");

    Array.prototype.forEach.call(all, function (details) {
      var key = sectionKey(details);

      if (key && Object.prototype.hasOwnProperty.call(stored, key)) {
        details.open = !!stored[key];
      }

      details.addEventListener("toggle", function () {
        if (!key) {
          return;
        }

        stored[key] = details.open;

        try {
          window.localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(stored));
        } catch (e) {
          /* storage unavailable */
        }
      });
    });
  }

  /*
    Applied profile: remembered so the Style section can show which profile
    is active and whether the current settings differ from it. Export
    preferences (PNG size, background) and the automatic drawing scale do
    not count as a change.
  */
  var APPLIED_PROFILE_KEY = "ciflordg.ortep.appliedProfile.v1";
  var appliedProfile = null;

  try {
    appliedProfile = JSON.parse(window.localStorage.getItem(APPLIED_PROFILE_KEY) || "null");
  } catch (e) {
    appliedProfile = null;
  }

  function comparableSettings(settings) {
    var out = {};

    Object.keys(settings || {}).sort().forEach(function (key) {
      if (key === "pngScale" || key === "plotBackground") {
        return;
      }

      /*
        Without a fixed drawing scale, projectionScale just follows the
        automatic fit and changes with every rotation: not a style change.
      */
      if (key === "projectionScale" && !(settings || {}).fixedDrawingScale) {
        return;
      }

      out[key] = settings[key];
    });

    return JSON.stringify(out);
  }

  function setAppliedProfile(state, value, name) {
    appliedProfile = value
      ? { value: value, name: name, snapshot: comparableSettings(collectSettings(state)) }
      : null;

    try {
      if (appliedProfile) {
        window.localStorage.setItem(APPLIED_PROFILE_KEY, JSON.stringify(appliedProfile));
      } else {
        window.localStorage.removeItem(APPLIED_PROFILE_KEY);
      }
    } catch (e) {
      /* storage unavailable */
    }

    updateProfileIndicator(state);
  }

  function updateProfileIndicator(state) {
    var badge = $("ortep-profile-badge");
    var tag = $("ortep-profile-modified");
    var modified = !!appliedProfile &&
      comparableSettings(collectSettings(state)) !== appliedProfile.snapshot;

    if (badge) {
      badge.hidden = !appliedProfile;
      badge.textContent = appliedProfile
        ? "· " + appliedProfile.name + (modified ? " (modified)" : "")
        : "";
    }

    if (tag) {
      tag.hidden = !modified;
    }

    /*
      The profile list shows the applied profile (also when it was applied
      by a Diamond document, a project file, undo or reset).
    */
    var select = $("ortep-select-profile");

    if (select) {
      var wanted = appliedProfile ? appliedProfile.value : "";
      var exists = Array.prototype.some.call(select.options, function (o) {
        return o.value === wanted;
      });

      select.value = exists ? wanted : "";

      var deleteButton = $("ortep-btn-delete-profile");

      if (deleteButton) {
        deleteButton.disabled = select.value.indexOf("user:") !== 0;
      }
    }
  }

  function saveSettingsNow(state) {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(collectSettings(state)));
    } catch (e) {
      /* storage unavailable (private mode, blocked site data) */
    }
  }

  function scheduleSaveSettings(state) {
    clearTimeout(saveSettingsTimer);
    saveSettingsTimer = setTimeout(function () {
      saveSettingsNow(state);
      updateProfileIndicator(state);
    }, 250);
  }

  function loadUserProfiles() {
    try {
      var text = window.localStorage.getItem(PROFILES_STORAGE_KEY);
      return sanitizeProfiles(text ? JSON.parse(text) : {});
    } catch (e) {
      return {};
    }
  }

  function saveUserProfiles(profiles) {
    try {
      window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    } catch (e) {
      /* storage unavailable */
    }
  }

  function sanitizeProfiles(raw) {
    var out = {};

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return out;
    }

    Object.keys(raw).forEach(function (name) {
      var clean = String(name).trim().slice(0, 60);
      var settings = sanitizeSettings(raw[name]);

      if (clean && Object.keys(settings).length) {
        out[clean] = settings;
      }
    });

    return out;
  }

  function fillProfileSelect(selectedValue) {
    var select = $("ortep-select-profile");

    if (!select) {
      return;
    }

    var user = loadUserProfiles();
    var userNames = Object.keys(user).sort(function (a, b) {
      return a.toLowerCase() < b.toLowerCase() ? -1 : 1;
    });

    select.innerHTML =
      "<option value=\"\">— choose a profile —</option>" +
      "<optgroup label=\"Built-in\">" +
        Object.keys(BUILTIN_PROFILES).map(function (key) {
          return "<option value=\"builtin:" + escapeHtml(key) + "\">" + escapeHtml(BUILTIN_PROFILES[key].name) + "</option>";
        }).join("") +
      "</optgroup>" +
      (userNames.length
        ? "<optgroup label=\"My profiles\">" +
            userNames.map(function (name) {
              return "<option value=\"user:" + escapeHtml(name) + "\">" + escapeHtml(name) + "</option>";
            }).join("") +
          "</optgroup>"
        : "");

    select.value = selectedValue || "";

    if (select.value !== (selectedValue || "")) {
      select.value = "";
    }

    var deleteButton = $("ortep-btn-delete-profile");

    if (deleteButton) {
      deleteButton.disabled = select.value.indexOf("user:") !== 0;
    }
  }

  var darkSchemeQuery = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  /* "auto" follows the app theme (the system dark mode). */
  function effectivePlotBackground(options) {
    if (options.plotBackground === "dark" || options.plotBackground === "white") {
      return options.plotBackground;
    }

    return darkSchemeQuery && darkSchemeQuery.matches ? "dark" : "white";
  }

  var LIGHT_DIRECTION_NAMES = ["right", "upper right", "top", "upper left", "left", "lower left", "bottom", "lower right"];
  var DEFAULT_LIGHT = { x: -0.51, y: -0.66 };

  function lightPositionText(x, y) {
    var r = Math.sqrt(x * x + y * y);

    if (r < 0.15) {
      return "front";
    }

    var angle = Math.atan2(-y, x) * 180 / Math.PI;
    var name = LIGHT_DIRECTION_NAMES[Math.round(((angle % 360) + 360) % 360 / 45) % 8];

    if (r > 0.85) {
      return name + ", from the side";
    }

    if (r < 0.45) {
      return name + ", nearly front";
    }

    return name;
  }

  function updateLightControls(options) {
    var box = document.querySelector(".ortep-light-controls");

    if (box) {
      box.hidden = ["shaded", "toon", "toonLight"].indexOf(options.fillMode) < 0;
    }

    /* the diffuse falloff only exists in 3D shaded (cartoon has one hard shadow band) */
    var diffuseRow = $("ortep-diffuse-row");

    if (diffuseRow) {
      diffuseRow.hidden = options.fillMode !== "shaded";
    }

    /* bond highlight only exists on 3D shaded bond cylinders */
    var bondReflectanceRow = $("ortep-bond-reflectance-row");

    if (bondReflectanceRow) {
      bondReflectanceRow.hidden = options.fillMode !== "shaded";
    }

    var positionValue = $("ortep-light-position-value");

    if (positionValue) {
      positionValue.textContent = lightPositionText(Number(options.lightX) || 0, Number(options.lightY) || 0);
    }

    var strengthValue = $("ortep-shading-strength-value");

    if (strengthValue) {
      strengthValue.textContent = Math.round((Number(options.shadingStrength) || 0) * 100) + "%";
    }

    var reflectanceValue = $("ortep-reflectance-value");

    if (reflectanceValue) {
      reflectanceValue.textContent = Math.round((Number(options.reflectance) || 0) * 100) + "%";
    }

    var bondReflectanceValue = $("ortep-bond-reflectance-value");

    if (bondReflectanceValue) {
      bondReflectanceValue.textContent = Math.round((Number(options.bondReflectance) || 0) * 100) + "%";
    }

    var highlightSizeValue = $("ortep-highlight-size-value");

    if (highlightSizeValue) {
      highlightSizeValue.textContent = Math.round((Number(options.highlightSize) || 0) * 100) + "%";
    }

    updateLightBall(options);
  }

  /*
    Light ball preview: the same highlight geometry as the 3D shaded atoms
    (see ortep-svg.js); the yellow marker sits where the light is placed.
  */
  function updateLightBall(options) {
    var ball = $("ortep-light-ball");

    if (!ball || !CIFLord.Elements || !CIFLord.Elements.mixHex) {
      return;
    }

    var lx = Number(options.lightX) || 0;
    var ly = Number(options.lightY) || 0;
    var base = "#8f98a2";
    var gradient = $("ortep-light-ball-gradient");

    if (gradient) {
      gradient.setAttribute("cx", (0.5 + 0.2 * lx).toFixed(3));
      gradient.setAttribute("cy", (0.5 + 0.2 * ly).toFixed(3));
      gradient.setAttribute("fx", (0.5 + 0.35 * lx).toFixed(3));
      gradient.setAttribute("fy", (0.5 + 0.35 * ly).toFixed(3));

      /* Same smooth profile as the 3D shaded atoms. */
      var stops = CIFLord.OrtepSvg && CIFLord.OrtepSvg.sphereGradientStops
        ? CIFLord.OrtepSvg.sphereGradientStops(
            base,
            Math.max(0, Number(options.shadingStrength)),
            Math.max(0, Number(options.reflectance)),
            Number(options.highlightSize) || 1,
            options.diffuseMode
          )
        : [];

      gradient.innerHTML = stops.map(function (s) {
        return "<stop offset=\"" + s.offset.toFixed(3) + "\" stop-color=\"" + s.color + "\"/>";
      }).join("");
    }

    var marker = $("ortep-light-ball-marker");

    if (marker) {
      marker.setAttribute("cx", (32 + 28 * lx).toFixed(2));
      marker.setAttribute("cy", (32 + 28 * ly).toFixed(2));
    }
  }

  /* Set the light position (clamped to the unit disk) and redraw. */
  function setLightPosition(state, x, y, onChange) {
    var r = Math.sqrt(x * x + y * y);

    if (r > 1) {
      x /= r;
      y /= r;
    }

    var options = ensureState(state).options;

    options.lightX = Math.round(x * 100) / 100;
    options.lightY = Math.round(y * 100) / 100;

    updateLightControls(options);

    if (typeof onChange === "function") {
      onChange();
    }
  }

  function bindLightBall(state, onChange) {
    var ball = $("ortep-light-ball");

    if (!ball) {
      return;
    }

    var dragging = false;

    function placeFromEvent(event) {
      var rect = ball.getBoundingClientRect();
      var radius = rect.width * 28 / 64;
      var x = (event.clientX - (rect.left + rect.width / 2)) / radius;
      var y = (event.clientY - (rect.top + rect.height / 2)) / radius;

      setLightPosition(state, x, y, onChange);
    }

    ball.addEventListener("pointerdown", function (event) {
      dragging = true;
      ball.setPointerCapture(event.pointerId);
      ball.focus();
      placeFromEvent(event);
      event.preventDefault();
    });

    ball.addEventListener("pointermove", function (event) {
      if (dragging) {
        placeFromEvent(event);
      }
    });

    ["pointerup", "pointercancel"].forEach(function (type) {
      ball.addEventListener(type, function () {
        dragging = false;
      });
    });

    ball.addEventListener("dblclick", function () {
      setLightPosition(state, DEFAULT_LIGHT.x, DEFAULT_LIGHT.y, onChange);
    });

    ball.addEventListener("keydown", function (event) {
      var options = ensureState(state).options;
      var step = event.shiftKey ? 0.2 : 0.05;
      var x = Number(options.lightX) || 0;
      var y = Number(options.lightY) || 0;

      if (event.key === "ArrowLeft") {
        x -= step;
      } else if (event.key === "ArrowRight") {
        x += step;
      } else if (event.key === "ArrowUp") {
        y -= step;
      } else if (event.key === "ArrowDown") {
        y += step;
      } else if (event.key === "Home") {
        x = DEFAULT_LIGHT.x;
        y = DEFAULT_LIGHT.y;
      } else {
        return;
      }

      setLightPosition(state, x, y, onChange);
      event.preventDefault();
    });
  }

  function updateBondColorControls(options) {
    var metalRow = $("ortep-metal-bond-color-row");

    if (metalRow) {
      metalRow.hidden = options.metalBondMode === "same";
    }

    var bondInput = $("ortep-input-bond-color");
    var bondRow = bondInput ? bondInput.closest(".ortep-bond-color-row") : null;
    var autoButton = $("ortep-btn-bond-color-auto");

    if (bondRow) {
      bondRow.classList.toggle("is-auto", !options.bondColorCustom);

      /* The one-color setting only applies when two-colored bonds are off. */
      bondRow.hidden = options.twoColoredBonds !== false;
      bondRow.title = options.twoColoredBonds !== false
        ? "Applies when two-colored bonds are off"
        : "";
    }

    if (bondInput) {
      bondInput.disabled = options.twoColoredBonds !== false;
    }

    if (autoButton) {
      autoButton.hidden = !options.bondColorCustom;
    }
  }

  /* Show the resulting pixel size next to each PNG resolution option. */
  function updatePngScaleLabels(ortep) {
    var select = $("ortep-select-png-scale");

    if (!select) {
      return;
    }

    var size = ortep && ortep.liveSvg ? svgSize(ortep.liveSvg) : { width: 1100, height: 800 };

    Array.prototype.forEach.call(select.options, function (option) {
      var k = Number(option.value);

      option.textContent = k + "×";
      option.title = Math.round(size.width * k) + " × " + Math.round(size.height * k) + " px";
    });
  }

  function updateAtomModelVisibility(options) {
    var balls = options.atomModel === "balls";

    Array.prototype.forEach.call(document.querySelectorAll(".ortep-ellipsoid-only"), function (el) {
      el.hidden = balls;
    });

    Array.prototype.forEach.call(document.querySelectorAll(".ortep-balls-only"), function (el) {
      el.hidden = !balls;
    });

    var value = $("ortep-ball-scale-value");

    if (value) {
      value.textContent = Number(options.ballScale || 1).toFixed(2) + "×";
    }
  }

  function applyColorSettings(options) {
    if (CIFLord.Elements && CIFLord.Elements.setColorScheme) {
      CIFLord.Elements.setColorScheme(options.colorScheme, options.colorOverrides);
    }

    if (CIFLord.Elements && CIFLord.Elements.setBallRadii) {
      CIFLord.Elements.setBallRadii(options.radiusOverrides);
    }
  }

  function fillColorSchemeSelect() {
    var select = $("ortep-select-color-scheme");
    var schemes = CIFLord.Elements && CIFLord.Elements.colorSchemes;

    if (!select || !schemes || select.options.length) {
      return;
    }

    select.innerHTML = Object.keys(schemes).map(function (key) {
      return "<option value=\"" + escapeHtml(key) + "\">" + escapeHtml(schemes[key].name) + "</option>";
    }).join("");
  }

  function colorEditorElements(state) {
    var ortep = ensureState(state);
    var atoms = ortep.fragment && ortep.fragment.atoms && ortep.fragment.atoms.length
      ? ortep.fragment.atoms
      : (ortep.model && ortep.model.atoms) || [];
    var seen = {};

    atoms.forEach(function (atom) {
      if (atom && atom.element) {
        seen[atom.element] = true;
      }
    });

    Object.keys(ortep.options.colorOverrides || {}).forEach(function (el) {
      seen[el] = true;
    });

    Object.keys(ortep.options.radiusOverrides || {}).forEach(function (el) {
      seen[el] = true;
    });

    Object.keys(ortep.options.opacityOverrides || {}).forEach(function (el) {
      seen[el] = true;
    });

    return Object.keys(seen).sort(function (a, b) {
      return atomicNumber(b) - atomicNumber(a) || (a < b ? -1 : 1);
    });
  }

  /*
    The element editor is only rebuilt when its content changes. Rebuilding
    it on every redraw (slider moves, rotation frames) replaced the inputs
    while the user was typing a radius or had the color picker open, and
    the edit was lost.
  */
  var lastColorEditorSignature = null;

  function colorEditorSignature(state) {
    var options = ensureState(state).options;

    return JSON.stringify([
      colorEditorElements(state),
      options.colorScheme,
      options.colorOverrides || {},
      options.radiusOverrides || {},
      options.opacityOverrides || {},
      options.atomModel,
      options.carbonAsBalls
    ]);
  }

  function renderColorEditor(state, force) {
    var box = $("ortep-color-editor");

    if (!box) {
      return;
    }

    var signature = colorEditorSignature(state);

    if (!force && signature === lastColorEditorSignature) {
      return;
    }

    lastColorEditorSignature = signature;

    var ortep = ensureState(state);

    /* Scheme radii and colors must be active before default values are shown. */
    applyColorSettings(ortep.options);
    var elements = colorEditorElements(state);
    var overrides = ortep.options.colorOverrides || {};
    var radiusOverrides = ortep.options.radiusOverrides || {};
    var opacityOverrides = ortep.options.opacityOverrides || {};
    var withRadius = ortep.options.atomModel === "balls" || ortep.options.carbonAsBalls === true;
    var summary = $("ortep-color-editor-summary");

    if (summary) {
      summary.textContent = withRadius ? "Edit element colors, radii & opacity" : "Edit element colors & opacity";
    }

    if (!elements.length) {
      box.className = "ortep-color-editor hint";
      box.innerHTML = "Load a CIF to edit element colors.";
      return;
    }

    box.className = "ortep-color-editor" + (withRadius ? " with-radius" : "");
    box.innerHTML = elements.map(function (el) {
      var isOverride = !!overrides[el];
      var isRadiusOverride = withRadius && !!radiusOverrides[el];
      var color = isOverride
        ? overrides[el]
        : CIFLord.Elements.baseColorForElement(el, ortep.options.colorScheme);
      var radius = radiusOverrides[el] || CIFLord.Elements.schemeBallRadius(el);
      var isOpacityOverride = typeof opacityOverrides[el] === "number";
      var opacityPercent = isOpacityOverride ? Math.round(opacityOverrides[el] * 100) : 100;

      return "<div class=\"ortep-color-row" + (isOverride ? " is-override" : "") + (isRadiusOverride ? " is-radius-override" : "") + (isOpacityOverride ? " is-opacity-override" : "") + "\">" +
        "<input type=\"color\" data-ortep-color-el=\"" + escapeHtml(el) + "\" value=\"" + escapeHtml(color) + "\" aria-label=\"Color of " + escapeHtml(el) + "\">" +
        "<span class=\"ortep-color-el\">" + escapeHtml(el) + "</span>" +
        "<span class=\"ortep-color-hex\">" + escapeHtml(color) + "</span>" +
        (withRadius
          ? "<input type=\"number\" class=\"ortep-radius-input\" data-ortep-radius-el=\"" + escapeHtml(el) + "\" value=\"" + Number(radius).toFixed(2) + "\" min=\"0.05\" max=\"2\" step=\"0.01\" aria-label=\"Ball radius of " + escapeHtml(el) + " in Å\" title=\"Ball radius (Å); default " + Number(CIFLord.Elements.schemeBallRadius(el)).toFixed(2) + " Å\">" +
            "<span class=\"ortep-radius-unit\">Å</span>"
          : "") +
        "<input type=\"number\" class=\"ortep-opacity-input\" data-ortep-opacity-el=\"" + escapeHtml(el) + "\" value=\"" + opacityPercent + "\" min=\"5\" max=\"100\" step=\"5\" aria-label=\"Opacity of " + escapeHtml(el) + " in %\" title=\"Opacity of all " + escapeHtml(el) + " atoms (%); bonds between two atoms that both have an element opacity take the lower value\">" +
        "<span class=\"ortep-radius-unit\">%</span>" +
        "<button type=\"button\" class=\"ortep-color-reset\" data-ortep-color-reset=\"" + escapeHtml(el) + "\" title=\"Back to scheme color" + (withRadius ? ", default radius" : "") + " and full opacity\"" + (isOverride || isRadiusOverride || isOpacityOverride ? "" : " hidden") + ">↺</button>" +
      "</div>";
    }).join("");
  }

  function reset(state) {
    state.ortep = {
      initialized: false,

      model: null,
      components: [],
      fragment: null,
      viewState: null,

      liveSvg: "",
      figureSvg: "",
      lastFitScale: null,
      addedHydrogenBonds: [],
      addedHydrogenBondsByComponent: {},

      sourceFilename: state.fileName || "",

      options: {
        componentId: "",
        probability: 50,

        bondWidthA: 0.04,
        ortepLineScale: 1,
        fixedDrawingScale: false,
        projectionScale: 80,
        labelSizeA: 0.16,

        maxAtoms: 250,
        maxRadius: 20,
        maxDepth: 17,

        showLabels: true,
        labelCarbon: false,
        labelHydrogen: false,
        showBackfaces: false,
        twoColoredBonds: true,
        bondShadows: true,
        zeroBondGap: false,

        showHydrogen: false,
        showHeteroatomHydrogen: true,
        addMissingHydrogenAtoms: true
      },

      displayOptions: {
        showHydrogen: true,
        showHeteroatomHydrogen: true,
        labelCarbon: false,
        labelHydrogen: false,
        atomOverrides: {},
        bondOverrides: {}
      },

      selectedItem: null,

      dragging: false,
      dragMoved: false,
      lastMouse: null,
      renderPending: false
    };

    applySettingsToOptions(state.ortep.options, loadStoredSettings());
    ensureState(state);

    renderShell(state);
  }

  function numericControlValue(id, fallback) {
    var el = $(id);
    var value = el ? parseFloat(el.value) : fallback;

    if (!isFinite(value)) {
      return fallback;
    }

    return value;
  }

  function atomicNumber(element) {
    if (CIFLord.Elements && CIFLord.Elements.atomicNumber) {
      return CIFLord.Elements.atomicNumber(element);
    }

    return 0;
  }

  function chooseDefaultCenterAtom(model) {
    var atoms = (model.atoms || []).filter(function (atom) {
      return atom.element !== "H";
    });

    if (!atoms.length) {
      atoms = model.atoms || [];
    }

    if (!atoms.length) {
      return "";
    }

    var best = atoms[0];
    var bestZ = atomicNumber(best.element);

    atoms.forEach(function (atom) {
      var z = atomicNumber(atom.element);

      if (z > bestZ) {
        best = atom;
        bestZ = z;
      }
    });

    return best.label || "";
  }

  function chooseBestAtomInComponent(component) {
    var atoms = (component && component.atoms ? component.atoms : []).filter(function (atom) {
      return atom.element !== "H";
    });

    if (!atoms.length && component && component.atoms) {
      atoms = component.atoms.slice();
    }

    if (!atoms.length) {
      return "";
    }

    var best = atoms[0];
    var bestZ = atomicNumber(best.element);

    atoms.forEach(function (atom) {
      var z = atomicNumber(atom.element);

      if (z > bestZ) {
        best = atom;
        bestZ = z;
      }
    });

    return best.label || "";
  }

  function buildBondComponents(model) {
    var atoms = model.atoms || [];
    var atomByLabel = model.atomByLabel || {};
    var adjacency = {};
    var visited = {};
    var components = [];

    atoms.forEach(function (atom) {
      adjacency[atom.label] = adjacency[atom.label] || {};
    });

    (model.bonds || []).forEach(function (bond) {
      var a = bond.atom1Label;
      var b = bond.atom2Label;

      if (!atomByLabel[a] || !atomByLabel[b]) {
        return;
      }

      adjacency[a] = adjacency[a] || {};
      adjacency[b] = adjacency[b] || {};

      adjacency[a][b] = true;
      adjacency[b][a] = true;
    });

    atoms.forEach(function (atom) {
      if (visited[atom.label]) {
        return;
      }

      var queue = [atom.label];
      var labels = [];

      visited[atom.label] = true;

      while (queue.length) {
        var label = queue.shift();

        labels.push(label);

        Object.keys(adjacency[label] || {}).forEach(function (next) {
          if (visited[next]) {
            return;
          }

          visited[next] = true;
          queue.push(next);
        });
      }

      var componentAtoms = labels.map(function (label) {
        return atomByLabel[label];
      }).filter(Boolean);

      components.push({
        id: "component_" + components.length,
        atomLabels: labels,
        atoms: componentAtoms
      });
    });

    components.forEach(function (component) {
      var labelSet = {};

      component.atomLabels.forEach(function (label) {
        labelSet[label] = true;
      });

      component.bondCount = (model.bonds || []).filter(function (bond) {
        return labelSet[bond.atom1Label] && labelSet[bond.atom2Label];
      }).length;

      component.heaviestZ = component.atoms.reduce(function (max, atom) {
        if (atom.element === "H") {
          return max;
        }

        return Math.max(max, atomicNumber(atom.element));
      }, 0);
    });

    components.sort(function (a, b) {
      if (b.heaviestZ !== a.heaviestZ) {
        return b.heaviestZ - a.heaviestZ;
      }

      if (b.atoms.length !== a.atoms.length) {
        return b.atoms.length - a.atoms.length;
      }

      return b.bondCount - a.bondCount;
    });

    components = components.filter(function (component) {
      if (component.atoms.length === 1 && component.atoms[0].element === "H") {
        return false;
      }

      return true;
    });

    components.forEach(function (component, index) {
      component.id = "component_" + index;
      component.index = index + 1;
    });

    return components;
  }

  function componentFormulaText(component) {
    var counts = {};
    var elements = [];

    (component.atoms || []).forEach(function (atom) {
      var element = atom.element || "";

      if (!element) {
        return;
      }

      if (!counts[element]) {
        counts[element] = 0;
        elements.push(element);
      }

      counts[element]++;
    });

    elements.sort(function (a, b) {
      var za = atomicNumber(a);
      var zb = atomicNumber(b);

      if (za !== zb) {
        return zb - za;
      }

      return a.localeCompare(b);
    });

    return elements.map(function (element) {
      return element + (counts[element] > 1 ? counts[element] : "");
    }).join(" ");
  }

  function componentLabel(component) {
    var formula = componentFormulaText(component);

    if (!formula) {
      formula = "unknown composition";
    }

    return (
      "Component " +
      component.index +
      ": " +
      formula +
      " · " +
      component.atoms.length +
      " atoms"
    );
  }

  function componentById(state, id) {
    var ortep = ensureState(state);

    return (ortep.components || []).find(function (component) {
      return component.id === id;
    }) || null;
  }

  function chooseDefaultComponent(components) {
    if (!components || !components.length) {
      return null;
    }

    return components[0];
  }

  function fillComponentSelect(state) {
    var select = $("ortep-select-component");
    var ortep = ensureState(state);
    var components = ortep.components || [];

    if (!select) {
      return;
    }

    if (!components.length) {
      select.innerHTML = "<option value=\"\">No components</option>";
      select.disabled = true;
      return;
    }

    select.innerHTML = components.map(function (component) {
      return (
        "<option value=\"" + escapeHtml(component.id) + "\">" +
          escapeHtml(componentLabel(component)) +
        "</option>"
      );
    }).join("");

    select.disabled = false;

    if (!ortep.options.componentId || !componentById(state, ortep.options.componentId)) {
      ortep.options.componentId = components[0].id;
    }

    select.value = ortep.options.componentId;
  }

  function currentStartLabel(state) {
    var ortep = ensureState(state);

    if (!ortep.model) {
      return "";
    }

    var component = componentById(state, ortep.options.componentId);

    if (component) {
      return chooseBestAtomInComponent(component);
    }

    return chooseDefaultCenterAtom(ortep.model);
  }

  function updateSliderLabels(state) {
    var ortep = ensureState(state);

    var bondWidthValue = $("ortep-bond-width-value");
    var ortepLineScaleValue = $("ortep-ortep-line-scale-value");
    var projectionScaleValue = $("ortep-projection-scale-value");
    var labelFontSizeValue = $("ortep-label-font-size-value");
    var maxAtomsValue = $("ortep-max-atoms-value");
    var maxRadiusValue = $("ortep-max-radius-value");
    var maxDepthValue = $("ortep-max-depth-value");

    if (bondWidthValue) {
      bondWidthValue.textContent = Number(ortep.options.bondWidthA).toFixed(3) + " Å";
    }

    var haloValue = $("ortep-halo-value");
    var shadowValue = $("ortep-shadow-value");

    if (haloValue) {
      haloValue.textContent = Number(ortep.options.haloA).toFixed(3) + " Å";
    }

    if (shadowValue) {
      shadowValue.textContent = Number(ortep.options.shadowA).toFixed(3) + " Å";
    }

    /* size sliders only while halos / shadows are switched on */
    if ($("ortep-halo-row")) {
      $("ortep-halo-row").hidden = !!ortep.options.zeroBondGap;
    }

    if ($("ortep-shadow-row")) {
      $("ortep-shadow-row").hidden = !ortep.options.bondShadows;
    }

    if (ortepLineScaleValue) {
      ortepLineScaleValue.textContent = Number(ortep.options.ortepLineScale) > 0
        ? Number(ortep.options.ortepLineScale).toFixed(2) + "×"
        : "none";
    }

    if (projectionScaleValue) {
      projectionScaleValue.textContent = String(parseInt(ortep.options.projectionScale, 10)) + " px/Å";
    }

    if (labelFontSizeValue) {
      labelFontSizeValue.textContent = Number(ortep.options.labelSizeA).toFixed(2) + " Å";
    }

    if (maxAtomsValue) {
      maxAtomsValue.textContent = String(parseInt(ortep.options.maxAtoms, 10));
    }

    if (maxRadiusValue) {
      maxRadiusValue.textContent = String(ortep.options.maxRadius) + " Å";
    }

    if (maxDepthValue) {
      maxDepthValue.textContent = String(parseInt(ortep.options.maxDepth, 10));
    }
  }

  function writeStateToControls(state) {
    var ortep = ensureState(state);
    var options = ortep.options;

    function setValue(id, value) {
      var el = $(id);

      if (el) {
        el.value = String(value);
      }
    }

    function setChecked(id, value) {
      var el = $(id);

      if (el) {
        el.checked = !!value;
      }
    }

    setValue("ortep-select-probability", options.probability);
    setValue("ortep-input-bond-width", options.bondWidthA);
    setValue("ortep-input-halo", options.haloA);
    setValue("ortep-input-shadow", options.shadowA);
    setValue("ortep-input-ortep-line-scale", options.ortepLineScale);
    setValue("ortep-input-projection-scale", options.projectionScale);
    setValue("ortep-input-label-font-size", options.labelSizeA);
    setValue("ortep-input-max-atoms", options.maxAtoms);
    setValue("ortep-input-max-radius", options.maxRadius);
    setValue("ortep-input-max-depth", options.maxDepth);

    setChecked("ortep-opt-fixed-drawing-scale", options.fixedDrawingScale);
    setChecked("ortep-opt-show-labels", options.showLabels);
    setChecked("ortep-opt-label-c", options.labelCarbon);
    setChecked("ortep-opt-label-h", options.labelHydrogen);
    setChecked("ortep-opt-show-backfaces", options.showBackfaces);
    setChecked("ortep-opt-two-colored-bonds", options.twoColoredBonds);
    setChecked("ortep-opt-show-h", options.showHydrogen);
    setChecked("ortep-opt-show-heteroatom-h", options.showHeteroatomHydrogen);
    setChecked("ortep-opt-bond-shadows", options.bondShadows);
    setChecked("ortep-opt-zero-bond-gap", !options.zeroBondGap);
    setChecked("ortep-opt-add-missing-h", options.addMissingHydrogenAtoms);

    fillColorSchemeSelect();
    setValue("ortep-select-color-scheme", options.colorScheme);
    setValue("ortep-select-fill-mode", options.fillMode);
    setValue("ortep-select-ellipsoid-style", options.ellipsoidStyle);
    setValue("ortep-select-plot-background", options.plotBackground);
    setValue("ortep-select-atom-model", options.atomModel);
    setValue("ortep-select-png-scale", options.pngScale);
    setValue("ortep-select-line-color", options.lineColorMode);
    setValue("ortep-select-label-color", options.labelColorMode);
    setChecked("ortep-opt-carbon-balls", options.carbonAsBalls);
    setChecked("ortep-opt-ball-lines", options.ballLines);
    setValue("ortep-input-shading-strength", options.shadingStrength);
    setValue("ortep-input-reflectance", options.reflectance);
    setValue("ortep-input-bond-reflectance", options.bondReflectance);
    setValue("ortep-input-highlight-size", options.highlightSize);
    setValue("ortep-select-diffuse", options.diffuseMode);
    updateLightControls(options);
    setValue("ortep-select-metal-bonds", options.metalBondMode);
    setValue("ortep-select-hapto", options.haptoMode);
    setValue("ortep-input-metal-bond-color", options.metalBondColor);
    setValue("ortep-input-bond-color", options.bondColorCustom || "#111111");
    updateBondColorControls(options);
    updatePngScaleLabels(ortep);
    setValue("ortep-input-ball-scale", options.ballScale);
    updateAtomModelVisibility(options);
    setChecked("ortep-opt-inner-lines-c", options.innerLinesOnCarbon);
    renderColorEditor(state);

    var projectionScale = $("ortep-input-projection-scale");

    if (projectionScale) {
      projectionScale.disabled = !options.fixedDrawingScale;
    }

    var projectionScaleRow = $("ortep-projection-scale-row");

    if (projectionScaleRow) {
      projectionScaleRow.hidden = !options.fixedDrawingScale;
    }

    updateSliderLabels(state);
    syncSegmentedControls();
    renderDiamondPictureSelect(state);
  }

  function readControlsToState(state) {
    var ortep = ensureState(state);
    var options = ortep.options;

    var componentSelect = $("ortep-select-component");

    if (componentSelect) {
      options.componentId = componentSelect.value || "";
    }

    options.probability = parseInt(numericControlValue("ortep-select-probability", 50), 10);

    var haptoSelect = $("ortep-select-hapto");

    if (haptoSelect && ["centroid", "individual"].indexOf(haptoSelect.value) >= 0) {
      options.haptoMode = haptoSelect.value;
    }

    options.bondWidthA = numericControlValue("ortep-input-bond-width", 0.04);
    options.haloA = numericControlValue("ortep-input-halo", 0.031);
    options.shadowA = numericControlValue("ortep-input-shadow", 0.008);
    options.ortepLineScale = numericControlValue("ortep-input-ortep-line-scale", 1);
    options.fixedDrawingScale = $("ortep-opt-fixed-drawing-scale")
      ? $("ortep-opt-fixed-drawing-scale").checked
      : false;
    options.projectionScale = numericControlValue("ortep-input-projection-scale", 80);
    options.labelSizeA = numericControlValue("ortep-input-label-font-size", 0.16);

    options.maxAtoms = parseInt(numericControlValue("ortep-input-max-atoms", 250), 10);
    options.maxRadius = numericControlValue("ortep-input-max-radius", 20);
    options.maxDepth = parseInt(numericControlValue("ortep-input-max-depth", 17), 10);

    options.showLabels = $("ortep-opt-show-labels")
      ? $("ortep-opt-show-labels").checked
      : true;
    options.labelCarbon = $("ortep-opt-label-c")
      ? $("ortep-opt-label-c").checked
      : false;
    options.labelHydrogen = $("ortep-opt-label-h")
      ? $("ortep-opt-label-h").checked
      : false;
    options.showBackfaces = $("ortep-opt-show-backfaces")
      ? $("ortep-opt-show-backfaces").checked
      : false;
    options.twoColoredBonds = $("ortep-opt-two-colored-bonds")
      ? $("ortep-opt-two-colored-bonds").checked
      : true;
    options.bondShadows = $("ortep-opt-bond-shadows")
      ? $("ortep-opt-bond-shadows").checked
      : true;
    options.zeroBondGap = $("ortep-opt-zero-bond-gap")
      ? !$("ortep-opt-zero-bond-gap").checked
      : false;
    options.showHydrogen = $("ortep-opt-show-h")
      ? $("ortep-opt-show-h").checked
      : false;
    options.showHeteroatomHydrogen = $("ortep-opt-show-heteroatom-h")
      ? $("ortep-opt-show-heteroatom-h").checked
      : false;
    options.addMissingHydrogenAtoms = $("ortep-opt-add-missing-h")
      ? $("ortep-opt-add-missing-h").checked
      : true;

    var schemeSelect = $("ortep-select-color-scheme");

    if (schemeSelect && schemeSelect.value) {
      options.colorScheme = schemeSelect.value;
    }

    var fillSelect = $("ortep-select-fill-mode");

    if (fillSelect && FILL_MODES.indexOf(fillSelect.value) >= 0) {
      options.fillMode = fillSelect.value;
    }

    var ellipsoidSelect = $("ortep-select-ellipsoid-style");

    if (ellipsoidSelect && ELLIPSOID_STYLES.indexOf(ellipsoidSelect.value) >= 0) {
      options.ellipsoidStyle = ellipsoidSelect.value;
    }

    options.shadingStrength = numericControlValue("ortep-input-shading-strength", 1);
    options.reflectance = numericControlValue("ortep-input-reflectance", 1);
    options.bondReflectance = numericControlValue("ortep-input-bond-reflectance", 1);
    options.highlightSize = numericControlValue("ortep-input-highlight-size", 1);

    var diffuseSelect = $("ortep-select-diffuse");

    if (diffuseSelect && ["even", "lambert"].indexOf(diffuseSelect.value) >= 0) {
      options.diffuseMode = diffuseSelect.value;
    }

    var lineColorSelect = $("ortep-select-line-color");

    if (lineColorSelect && ["element", "ink"].indexOf(lineColorSelect.value) >= 0) {
      options.lineColorMode = lineColorSelect.value;
    }

    var labelColorSelect = $("ortep-select-label-color");

    if (labelColorSelect && ["element", "ink"].indexOf(labelColorSelect.value) >= 0) {
      options.labelColorMode = labelColorSelect.value;
    }

    var ballLinesInput = $("ortep-opt-ball-lines");

    if (ballLinesInput) {
      options.ballLines = ballLinesInput.checked;
    }

    var carbonBalls = $("ortep-opt-carbon-balls");

    if (carbonBalls) {
      options.carbonAsBalls = carbonBalls.checked;
    }

    var metalBondSelect = $("ortep-select-metal-bonds");

    if (metalBondSelect && ["same", "color", "dashed"].indexOf(metalBondSelect.value) >= 0) {
      options.metalBondMode = metalBondSelect.value;
    }

    var metalBondColorInput = $("ortep-input-metal-bond-color");

    if (metalBondColorInput && /^#[0-9a-fA-F]{6}$/.test(metalBondColorInput.value)) {
      options.metalBondColor = metalBondColorInput.value.toLowerCase();
    }

    var pngScaleSelect = $("ortep-select-png-scale");

    if (pngScaleSelect && [1, 2, 3, 4].indexOf(Number(pngScaleSelect.value)) >= 0) {
      options.pngScale = Number(pngScaleSelect.value);
    }

    var atomModelSelect = $("ortep-select-atom-model");

    if (atomModelSelect && ATOM_MODELS.indexOf(atomModelSelect.value) >= 0) {
      options.atomModel = atomModelSelect.value;
    }

    options.ballScale = numericControlValue("ortep-input-ball-scale", 1);

    var plotBackgroundSelect = $("ortep-select-plot-background");

    if (plotBackgroundSelect && PLOT_BACKGROUNDS.indexOf(plotBackgroundSelect.value) >= 0) {
      options.plotBackground = plotBackgroundSelect.value;
    }

    var innerLinesC = $("ortep-opt-inner-lines-c");

    if (innerLinesC) {
      options.innerLinesOnCarbon = innerLinesC.checked;
    }

    ortep.displayOptions.showHydrogen = options.showHydrogen;
    ortep.displayOptions.showHeteroatomHydrogen = options.showHeteroatomHydrogen;
    ortep.displayOptions.labelCarbon = options.labelCarbon;
    ortep.displayOptions.labelHydrogen = options.labelHydrogen;

    updateSliderLabels(state);
    scheduleSaveSettings(state);
  }

  function setProjectionScaleFromLastFit(state) {
    var ortep = ensureState(state);
    var input = $("ortep-input-projection-scale");

    if (!input || !isFinite(ortep.lastFitScale) || ortep.lastFitScale <= 0) {
      return;
    }

    var value = ortep.lastFitScale;
    var min = parseFloat(input.min);
    var max = parseFloat(input.max);
    var step = parseFloat(input.step);

    if (isFinite(min)) {
      value = Math.max(min, value);
    }

    if (isFinite(max)) {
      value = Math.min(max, value);
    }

    if (isFinite(step) && step > 0) {
      var base = isFinite(min) ? min : 0;
      value = base + Math.round((value - base) / step) * step;
    }

    input.value = String(value);
    ortep.options.projectionScale = value;
  }

  function bondKey(bond) {
    return [bond.atom1Key, bond.atom2Key].sort().join("::");
  }

  function atomMapForFragment(fragment) {
    var map = {};

    (fragment.atoms || []).forEach(function (atom) {
      map[atom.key] = atom;
    });

    return map;
  }

  function overrideValue(value) {
    if (value === true) {
      return "yes";
    }

    if (value === false) {
      return "no";
    }

    return "auto";
  }

  function overrideFromValue(value) {
    if (value === "yes") {
      return true;
    }

    if (value === "no") {
      return false;
    }

    return null;
  }

  function bondStyleValue(value) {
    if (value === "solid") {
      return "solid";
    }

    if (value === "dashed") {
      return "dashed";
    }

    return "auto";
  }

  function bondStyleFromValue(value) {
    if (value === "solid" || value === "dashed") {
      return value;
    }

    return null;
  }

  function displayBondLabel(bond, atomMap) {
    var a = atomMap[bond.atom1Key];
    var b = atomMap[bond.atom2Key];

    var aLabel = a ? (a.displayLabel || a.label) : bond.atom1Key;
    var bLabel = b ? (b.displayLabel || b.label) : bond.atom2Key;

    return aLabel + "–" + bLabel;
  }

  function atomEffectivelyLabelled(state, atom) {
    var ortep = ensureState(state);
    var override = ortep.displayOptions.atomOverrides[atom.key] || {};

    if (override.label === true) {
      return true;
    }

    if (override.label === false) {
      return false;
    }

    if (atom.element === "C") {
      return !!ortep.displayOptions.labelCarbon;
    }

    if (atom.element === "H") {
      return !!ortep.displayOptions.labelHydrogen;
    }

    return true;
  }

  function symmetryOperationHtml(operation) {
    return escapeHtml(operation)
      .replace(/\b([XYZxyz])\b/g, function (m) {
        return "<em>" + m.toLowerCase() + "</em>";
      });
  }

  function renderSymmetryNotes(fragment) {
    var notes = fragment.symmetryNotes || [];

    if (!notes.length) {
      return "";
    }

    var label = notes.length === 1
      ? "Symmetry transformation used to generate equivalent atoms:"
      : "Symmetry transformations used to generate equivalent atoms:";

    return (
      "<h3>Symmetry</h3>" +
      "<p class=\"hint\"><strong>" + escapeHtml(label) + "</strong> " +
        notes.map(function (note) {
          return (
            "(" + escapeHtml(note.symbol) + ") " +
            symmetryOperationHtml(note.operation || note.code || "")
          );
        }).join("; ") +
      ".</p>"
    );
  }

  function findAtomByKey(fragment, key) {
    return (fragment.atoms || []).find(function (atom) {
      return atom.key === key;
    }) || null;
  }

  function findBondByKey(fragment, key) {
    return (fragment.bonds || []).find(function (bond) {
      return bondKey(bond) === key;
    }) || null;
  }

  function attachedHydrogenAtomsForAtom(fragment, atom) {
    if (!fragment || !atom || atom.element === "H") {
      return [];
    }

    return (fragment.atoms || []).filter(function (candidate) {
      return (
        candidate.element === "H" &&
        candidate.attachedToAtomKey === atom.key
      );
    });
  }

  function setAttachedHydrogenVisibility(state, atom, visible) {
    var ortep = ensureState(state);
    var hydrogens = attachedHydrogenAtomsForAtom(ortep.fragment, atom);

    hydrogens.forEach(function (hydrogen) {
      ortep.displayOptions.atomOverrides[hydrogen.key] =
        ortep.displayOptions.atomOverrides[hydrogen.key] || {};

      ortep.displayOptions.atomOverrides[hydrogen.key].show = visible;
    });
  }

  function isHydrogenBondedToCarbon(fragment, atom) {
    if (!fragment || !atom) {
      return false;
    }

    var bonds = fragment.bonds || [];
    var atomsByKey = {};

    (fragment.atoms || []).forEach(function (candidate) {
      atomsByKey[candidate.key] = candidate;
    });

    return bonds.some(function (bond) {
      var otherKey = null;

      if (bond.atom1Key === atom.key) {
        otherKey = bond.atom2Key;
      } else if (bond.atom2Key === atom.key) {
        otherKey = bond.atom1Key;
      } else {
        return false;
      }

      var other = atomsByKey[otherKey];

      return !!other && other.element === "C";
    });
  }

  function atomIsVisibleInOrtep(state, atom) {
    var ortep = ensureState(state);
    var override = ortep.displayOptions.atomOverrides[atom.key] || {};

    if (override.show === true) {
      return true;
    }

    if (override.show === false) {
      return false;
    }

    if (atom.element === "H" && ortep.displayOptions.showHydrogen === false) {
      if (
        ortep.displayOptions.showHeteroatomHydrogen &&
        !isHydrogenBondedToCarbon(ortep.fragment, atom)
      ) {
        return true;
      }

      return false;
    }

    return true;
  }

  function isHydrogenBondDonorElement(element) {
    return element === "N" || element === "O" || element === "S";
  }

  function isHydrogenBondAcceptorElement(element) {
    return (
      element === "N" ||
      element === "O" ||
      element === "F" ||
      element === "Cl" ||
      element === "Br" ||
      element === "I" ||
      element === "S"
    );
  }

  function maxHydrogenAcceptorDistance(acceptorElement) {
    if (
      acceptorElement === "Cl" ||
      acceptorElement === "Br" ||
      acceptorElement === "I"
    ) {
      return 3.10;
    }

    if (acceptorElement === "S") {
      return 3.00;
    }

    return 2.70;
  }

  function distanceBetweenAtoms(a, b) {
    var dx = Number(a.cart[0]) - Number(b.cart[0]);
    var dy = Number(a.cart[1]) - Number(b.cart[1]);
    var dz = Number(a.cart[2]) - Number(b.cart[2]);

    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function angleDHA(donor, hydrogen, acceptor) {
    var v1 = [
      Number(donor.cart[0]) - Number(hydrogen.cart[0]),
      Number(donor.cart[1]) - Number(hydrogen.cart[1]),
      Number(donor.cart[2]) - Number(hydrogen.cart[2])
    ];

    var v2 = [
      Number(acceptor.cart[0]) - Number(hydrogen.cart[0]),
      Number(acceptor.cart[1]) - Number(hydrogen.cart[1]),
      Number(acceptor.cart[2]) - Number(hydrogen.cart[2])
    ];

    var n1 = Math.sqrt(
      v1[0] * v1[0] +
      v1[1] * v1[1] +
      v1[2] * v1[2]
    );

    var n2 = Math.sqrt(
      v2[0] * v2[0] +
      v2[1] * v2[1] +
      v2[2] * v2[2]
    );

    if (n1 < 1e-10 || n2 < 1e-10) {
      return NaN;
    }

    var cos =
      (v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]) /
      (n1 * n2);

    cos = Math.max(-1, Math.min(1, cos));

    return Math.acos(cos) * 180 / Math.PI;
  }

  function fragmentBondConnects(fragment, keyA, keyB) {
    return (fragment.bonds || []).some(function (bond) {
      return (
        (bond.atom1Key === keyA && bond.atom2Key === keyB) ||
        (bond.atom1Key === keyB && bond.atom2Key === keyA)
      );
    });
  }

  function donorForHydrogen(state, hydrogen) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment || {};

    if (!hydrogen || hydrogen.element !== "H") {
      return null;
    }

    if (hydrogen.attachedToAtomKey) {
      var attachedDonor = findAtomByKey(fragment, hydrogen.attachedToAtomKey);

      if (
        attachedDonor &&
        isHydrogenBondDonorElement(attachedDonor.element)
      ) {
        return attachedDonor;
      }
    }

    var donor = null;

    (fragment.bonds || []).some(function (bond) {
      var otherKey = "";

      if (bond.atom1Key === hydrogen.key) {
        otherKey = bond.atom2Key;
      } else if (bond.atom2Key === hydrogen.key) {
        otherKey = bond.atom1Key;
      } else {
        return false;
      }

      var other = findAtomByKey(fragment, otherKey);

      if (
        other &&
        other.element !== "H" &&
        isHydrogenBondDonorElement(other.element)
      ) {
        donor = other;
        return true;
      }

      return false;
    });

    return donor;
  }

  function currentHydrogenBondStoreKey(state) {
    var ortep = ensureState(state);
    return ortep.options.componentId || "__default__";
  }

  function saveCurrentHydrogenBonds(state) {
    var ortep = ensureState(state);
    var key = currentHydrogenBondStoreKey(state);

    ortep.addedHydrogenBondsByComponent[key] =
      (ortep.addedHydrogenBonds || []).slice();
  }

  function restoreHydrogenBondsForCurrentComponent(state) {
    var ortep = ensureState(state);
    var key = currentHydrogenBondStoreKey(state);
    var atomMap = {};

    (ortep.fragment && ortep.fragment.atoms || []).forEach(function (atom) {
      atomMap[atom.key] = true;
    });

    ortep.addedHydrogenBonds = (ortep.addedHydrogenBondsByComponent[key] || []).filter(function (hbond) {
      return atomMap[hbond.hydrogenAtomKey] && atomMap[hbond.acceptorAtomKey];
    });

    ortep.addedHydrogenBondsByComponent[key] =
      ortep.addedHydrogenBonds.slice();
  }

  function hbondCandidateKey(candidate) {
    return [
      "geom",
      candidate.hydrogen.key,
      candidate.acceptor.key
    ].join("::");
  }

  function hbondAlreadyAdded(state, key) {
    var ortep = ensureState(state);

    return (ortep.addedHydrogenBonds || []).some(function (hbond) {
      return hbond.id === key;
    });
  }

  function hbondContactText(candidateOrBond) {
    var h = candidateOrBond.hydrogen;
    var a = candidateOrBond.acceptor;

    if (h && a) {
      return (h.displayLabel || h.label) + "···" + (a.displayLabel || a.label);
    }

    return (
      (candidateOrBond.hydrogenLabel || "") +
      "···" +
      (candidateOrBond.acceptorDisplayLabel || candidateOrBond.acceptorLabel || "")
    );
  }

  function hbondValueText(value) {
    value = String(value || "").trim();
    return value || "—";
  }

  function hbondCandidatesForAtom(state, atom) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment || {};

    if (!atom || atom.element !== "H") {
      return [];
    }

    var donor = donorForHydrogen(state, atom);

    if (!donor) {
      return [];
    }

    var candidates = [];

    (fragment.atoms || []).forEach(function (acceptor) {
      if (!atomIsVisibleInOrtep(state, acceptor)) {
        return;
      }

      if (!isHydrogenBondAcceptorElement(acceptor.element)) {
        return;
      }

      if (acceptor.key === atom.key || acceptor.key === donor.key) {
        return;
      }

      if (fragmentBondConnects(fragment, donor.key, acceptor.key)) {
        return;
      }

      var hA = distanceBetweenAtoms(atom, acceptor);
      var maxHA = maxHydrogenAcceptorDistance(acceptor.element);

      if (!isFinite(hA) || hA > maxHA) {
        return;
      }

      var angle = angleDHA(donor, atom, acceptor);

      if (!isFinite(angle) || angle < 120) {
        return;
      }

      var dA = distanceBetweenAtoms(donor, acceptor);

      var candidate = {
        donor: donor,
        hydrogen: atom,
        acceptor: acceptor,

        donorLabel: donor.sourceLabel || donor.label,
        hydrogenLabel: atom.sourceLabel || atom.label,
        acceptorLabel: acceptor.sourceLabel || acceptor.label,

        distanceHA: hA.toFixed(2),
        distanceDA: dA.toFixed(2),
        angleDHA: angle.toFixed(0),

        numericalDistanceHA: hA,
        numericalDistanceDA: dA,
        numericalAngleDHA: angle,

        source: "geometry"
      };

      candidate.key = hbondCandidateKey(candidate);

      candidates.push(candidate);
    });

    candidates.sort(function (a, b) {
      if (a.numericalDistanceHA !== b.numericalDistanceHA) {
        return a.numericalDistanceHA - b.numericalDistanceHA;
      }

      if (a.numericalAngleDHA !== b.numericalAngleDHA) {
        return b.numericalAngleDHA - a.numericalAngleDHA;
      }

      return hbondContactText(a).localeCompare(hbondContactText(b));
    });

    return candidates;
  }

  function makeAddedHydrogenBond(candidate) {
    return {
      id: candidate.key,

      donorAtomKey: candidate.donor.key,
      hydrogenAtomKey: candidate.hydrogen.key,
      acceptorAtomKey: candidate.acceptor.key,

      donorLabel: candidate.donorLabel,
      hydrogenLabel: candidate.hydrogenLabel,
      acceptorLabel: candidate.acceptorLabel,
      acceptorDisplayLabel: candidate.acceptor.displayLabel || candidate.acceptor.label,

      distanceHA: candidate.distanceHA,
      distanceDA: candidate.distanceDA,
      angleDHA: candidate.angleDHA,

      source: "geometry"
    };
  }

  function findHydrogenBondCandidateByKey(state, key) {
    var ortep = ensureState(state);
    var candidates = [];

    (ortep.fragment && ortep.fragment.atoms || []).forEach(function (atom) {
      if (atom.element === "H") {
        candidates = candidates.concat(hbondCandidatesForAtom(state, atom));
      }
    });

    return candidates.find(function (candidate) {
      return candidate.key === key;
    }) || null;
  }

  function removeAddedHydrogenBond(state, key) {
    var ortep = ensureState(state);

    ortep.addedHydrogenBonds = (ortep.addedHydrogenBonds || []).filter(function (hbond) {
      return hbond.id !== key;
    });
  }

  function hydrogenBondCandidatesHtml(state, atom) {
    var candidates = hbondCandidatesForAtom(state, atom);

    if (!candidates.length) {
      return (
        "<div class=\"ortep-hbond-block\">" +
          "<h4>Hydrogen bonds</h4>" +
          "<p class=\"hint\">No visible hydrogen-bond acceptors for this H atom.</p>" +
        "</div>"
      );
    }

    var rows = candidates.map(function (candidate) {
      var isAdded = hbondAlreadyAdded(state, candidate.key);

      return (
        "<tr>" +
          "<td>" +
            (isAdded
              ? "<button type=\"button\" data-ortep-hbond-remove=\"" + escapeHtml(candidate.key) + "\">Remove</button>"
              : "<button type=\"button\" data-ortep-hbond-add=\"" + escapeHtml(candidate.key) + "\">Add</button>") +
          "</td>" +
          "<td>" + escapeHtml(hbondContactText(candidate)) + "</td>" +
          "<td class=\"number\">" + escapeHtml(hbondValueText(candidate.distanceHA)) + "</td>" +
          "<td class=\"number\">" + escapeHtml(hbondValueText(candidate.angleDHA)) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      "<div class=\"ortep-hbond-block\">" +
        "<h4>Hydrogen bonds</h4>" +
        "<table class=\"ortep-table\">" +
          "<thead>" +
            "<tr>" +
              "<th>Action</th>" +
              "<th>Contact</th>" +
              "<th>d(H···A) /Å</th>" +
              "<th>Angle /°</th>" +
            "</tr>" +
          "</thead>" +
          "<tbody>" + rows + "</tbody>" +
        "</table>" +
      "</div>"
    );
  }
  function renderSelectedOverride(state) {
    var ortep = ensureState(state);
    var box = $("ortep-selected-override");

    if (!box) {
      return;
    }

    if (!ortep.fragment || !ortep.selectedItem) {
      box.innerHTML = "No atom or bond selected.";
      return;
    }

    var atomOverrides = ortep.displayOptions.atomOverrides || {};
    var bondOverrides = ortep.displayOptions.bondOverrides || {};

    if (ortep.selectedItem.type === "atom") {
      var atom = findAtomByKey(ortep.fragment, ortep.selectedItem.key);

      if (!atom) {
        box.innerHTML = "Selected atom is no longer available.";
        return;
      }

      var atomOverride = atomOverrides[atom.key] || {};
      var attachedHydrogens = attachedHydrogenAtomsForAtom(ortep.fragment, atom);
      var attachedHydrogenText = attachedHydrogens.length
        ? attachedHydrogens.map(function (hydrogen) {
            return atomLabelHtml(hydrogen);
          }).join(", ")
        : "";

      var hydrogenBondHtml = atom.element === "H"
        ? hydrogenBondCandidatesHtml(state, atom)
        : "";

      box.innerHTML =
        "<div><strong>Atom:</strong> " + atomLabelHtml(atom) + "</div>" +
        "<div><strong>Element:</strong> " + escapeHtml(atom.element) + "</div>" +
        "<div><strong>Image:</strong> " + escapeHtml(atom.symCode || "identity") + "</div>" +
        (attachedHydrogens.length
          ? "<div><strong>Attached H:</strong> " + attachedHydrogenText + "</div>"
          : "") +
        hydrogenBondHtml +
        "<div class=\"ortep-selected-actions\">" +
          "<label>Show" +
            "<select data-ortep-selected-atom-show=\"" + escapeHtml(atom.key) + "\">" +
              "<option value=\"yes\"" + (overrideValue(atomOverride.show) === "yes" ? " selected" : "") + ">show</option>" +
              "<option value=\"no\"" + (overrideValue(atomOverride.show) === "no" ? " selected" : "") + ">hide</option>" +
              "<option value=\"auto\"" + (overrideValue(atomOverride.show) === "auto" ? " selected" : "") + ">auto</option>" +
            "</select>" +
          "</label>" +
          "<label>Label" +
            "<select data-ortep-selected-atom-label=\"" + escapeHtml(atom.key) + "\">" +
              "<option value=\"yes\"" + (overrideValue(atomOverride.label) === "yes" ? " selected" : "") + ">show</option>" +
              "<option value=\"no\"" + (overrideValue(atomOverride.label) === "no" ? " selected" : "") + ">hide</option>" +
              "<option value=\"auto\"" + (overrideValue(atomOverride.label) === "auto" ? " selected" : "") + ">auto</option>" +
            "</select>" +
          "</label>" +
          (attachedHydrogens.length
            ? "<div class=\"table-toolbar\">" +
                "<button type=\"button\" data-ortep-selected-attached-h-show=\"" + escapeHtml(atom.key) + "\">Show attached H</button>" +
                "<button type=\"button\" data-ortep-selected-attached-h-hide=\"" + escapeHtml(atom.key) + "\">Hide attached H</button>" +
              "</div>"
            : "") +
        "</div>";

      return;
    }

    if (ortep.selectedItem.type === "hbond") {
      var selectedHydrogenBond = (ortep.addedHydrogenBonds || []).find(function (hbond) {
        return hbond.id === ortep.selectedItem.key;
      });

      if (!selectedHydrogenBond) {
        box.innerHTML = "Selected hydrogen bond is no longer available.";
        return;
      }

      box.innerHTML =
        "<div><strong>Hydrogen bond:</strong> " + escapeHtml(hbondContactText(selectedHydrogenBond)) + "</div>" +
        "<div><strong>H···A:</strong> " + escapeHtml(hbondValueText(selectedHydrogenBond.distanceHA)) + " Å</div>" +
        "<div><strong>D–H···A:</strong> " + escapeHtml(hbondValueText(selectedHydrogenBond.angleDHA)) + "°</div>" +
        "<div class=\"table-toolbar\">" +
          "<button type=\"button\" data-ortep-hbond-remove=\"" + escapeHtml(selectedHydrogenBond.id) + "\">Remove</button>" +
        "</div>";

      return;
    }

    if (ortep.selectedItem.type === "bond") {
      var bond = findBondByKey(ortep.fragment, ortep.selectedItem.key);

      if (!bond) {
        box.innerHTML = "Selected bond is no longer available.";
        return;
      }

      var atomMap = atomMapForFragment(ortep.fragment);
      var bondOverride = bondOverrides[ortep.selectedItem.key] || {};

      box.innerHTML =
        "<div><strong>Bond:</strong> " + escapeHtml(displayBondLabel(bond, atomMap)) + "</div>" +
        "<div><strong>Distance:</strong> " +
          (isFinite(bond.distance) ? Number(bond.distance).toFixed(3) + " Å" : "—") +
        "</div>" +
        "<div class=\"ortep-selected-actions\">" +
          "<label>Show" +
            "<select data-ortep-selected-bond-show=\"" + escapeHtml(ortep.selectedItem.key) + "\">" +
              "<option value=\"yes\"" + (overrideValue(bondOverride.show) === "yes" ? " selected" : "") + ">show</option>" +
              "<option value=\"no\"" + (overrideValue(bondOverride.show) === "no" ? " selected" : "") + ">hide</option>" +
              "<option value=\"auto\"" + (overrideValue(bondOverride.show) === "auto" ? " selected" : "") + ">auto</option>" +
            "</select>" +
          "</label>" +
          "<label>Style" +
            "<select data-ortep-selected-bond-style=\"" + escapeHtml(ortep.selectedItem.key) + "\">" +
              "<option value=\"solid\"" + (bondStyleValue(bondOverride.style) === "solid" ? " selected" : "") + ">solid</option>" +
              "<option value=\"dashed\"" + (bondStyleValue(bondOverride.style) === "dashed" ? " selected" : "") + ">dashed</option>" +
              "<option value=\"auto\"" + (bondStyleValue(bondOverride.style) === "auto" ? " selected" : "") + ">auto</option>" +
            "</select>" +
          "</label>" +
        "</div>";
    }
  }

  function renderOverrideTables(state) {
    var ortep = ensureState(state);
    var atomBox = $("ortep-atom-overrides");
    var bondBox = $("ortep-bond-overrides");

    if (!ortep.fragment) {
      if (atomBox) {
        atomBox.innerHTML = "No fragment.";
      }

      if (bondBox) {
        bondBox.innerHTML = "No fragment.";
      }

      return;
    }

    var search = $("ortep-override-search")
      ? String($("ortep-override-search").value || "").trim().toLowerCase()
      : "";

    var atomOverrides = ortep.displayOptions.atomOverrides || {};
    var bondOverrides = ortep.displayOptions.bondOverrides || {};
    var atomMap = atomMapForFragment(ortep.fragment);

    var atoms = (ortep.fragment.atoms || []).filter(function (atom) {
      if (!search) {
        return true;
      }

      return (
        String(atom.label || "").toLowerCase().indexOf(search) !== -1 ||
        String(atom.displayLabel || "").toLowerCase().indexOf(search) !== -1 ||
        String(atom.element || "").toLowerCase().indexOf(search) !== -1 ||
        String(atom.symCode || "").toLowerCase().indexOf(search) !== -1
      );
    });

    atoms.sort(function (a, b) {
      if (ortep.fragment.start && a.key === ortep.fragment.start.key) return -1;
      if (ortep.fragment.start && b.key === ortep.fragment.start.key) return 1;

      return String(a.label).localeCompare(String(b.label), undefined, {
        numeric: true,
        sensitivity: "base"
      });
    });

    if (atomBox) {
      if (!atoms.length) {
        atomBox.innerHTML = "<p class=\"hint\">No matching atoms.</p>";
      } else {
        atomBox.innerHTML =
          "<table class=\"ortep-table\">" +
            "<thead>" +
              "<tr>" +
                "<th>Atom</th>" +
                "<th>El.</th>" +
                "<th>Img</th>" +
                "<th>Show</th>" +
                "<th>Label</th>" +
              "</tr>" +
            "</thead>" +
            "<tbody>" +
              atoms.map(function (atom) {
                var ov = atomOverrides[atom.key] || {};
                var showValue = overrideValue(ov.show);
                var labelValue = overrideValue(ov.label);

                return (
                  "<tr>" +
                    "<td>" + atomLabelHtml(atom) + "</td>" +
                    "<td>" + escapeHtml(atom.element) + "</td>" +
                    "<td>" + escapeHtml(atom.symCode || "id") + "</td>" +
                    "<td>" +
                      "<select data-ortep-atom-show=\"" + escapeHtml(atom.key) + "\">" +
                        "<option value=\"yes\"" + (showValue === "yes" ? " selected" : "") + ">show</option>" +
                        "<option value=\"no\"" + (showValue === "no" ? " selected" : "") + ">hide</option>" +
                        "<option value=\"auto\"" + (showValue === "auto" ? " selected" : "") + ">auto</option>" +
                      "</select>" +
                    "</td>" +
                    "<td>" +
                      "<select data-ortep-atom-label=\"" + escapeHtml(atom.key) + "\">" +
                        "<option value=\"yes\"" + (labelValue === "yes" ? " selected" : "") + ">show</option>" +
                        "<option value=\"no\"" + (labelValue === "no" ? " selected" : "") + ">hide</option>" +
                        "<option value=\"auto\"" + (labelValue === "auto" ? " selected" : "") + ">auto</option>" +
                      "</select>" +
                    "</td>" +
                  "</tr>"
                );
              }).join("") +
            "</tbody>" +
          "</table>";
      }
    }

    var bonds = (ortep.fragment.bonds || []).filter(function (bond) {
      if (!search) {
        return true;
      }

      return displayBondLabel(bond, atomMap).toLowerCase().indexOf(search) !== -1;
    });

    if (bondBox) {
      if (!bonds.length) {
        bondBox.innerHTML = "<p class=\"hint\">No matching bonds.</p>";
      } else {
        bondBox.innerHTML =
          "<table class=\"ortep-table\">" +
            "<thead>" +
              "<tr>" +
                "<th>Bond</th>" +
                "<th>Å</th>" +
                "<th>Show</th>" +
              "</tr>" +
            "</thead>" +
            "<tbody>" +
              bonds.map(function (bond) {
                var key = bondKey(bond);
                var ov = bondOverrides[key] || {};
                var showValue = overrideValue(ov.show);

                return (
                  "<tr>" +
                    "<td>" + escapeHtml(displayBondLabel(bond, atomMap)) + "</td>" +
                    "<td class=\"number\">" +
                      (isFinite(bond.distance) ? Number(bond.distance).toFixed(3) : "—") +
                    "</td>" +
                    "<td>" +
                      "<select data-ortep-bond-show=\"" + escapeHtml(key) + "\">" +
                        "<option value=\"yes\"" + (showValue === "yes" ? " selected" : "") + ">show</option>" +
                        "<option value=\"no\"" + (showValue === "no" ? " selected" : "") + ">hide</option>" +
                        "<option value=\"auto\"" + (showValue === "auto" ? " selected" : "") + ">auto</option>" +
                      "</select>" +
                    "</td>" +
                  "</tr>"
                );
              }).join("") +
            "</tbody>" +
          "</table>";
      }
    }
  }

  /*
    Planar rings without metal from the Cg / pi calculation, as label sets,
    for drawing hapto coordination via the centroid.
  */
  function haptoRingsFor(state) {
    var m = state.cgModel;

    if (!m || !m.cg) {
      return [];
    }

    return Object.keys(m.cg).map(function (n) {
      return m.cg[n];
    }).filter(function (c) {
      return c.ring && c.ring.planar;
    }).map(function (c) {
      var srcs = c.ring.atoms.map(function (l) {
        var a = m.atomByLabel[l];
        return a && a.src ? a.src : { label: l, cls: -1 };
      });

      return {
        cg: c.n,
        metal: srcs.some(function (a) { return a.cls > 0; }),
        labels: srcs.map(function (a) { return a.label; })
      };
    }).filter(function (r) {
      return !r.metal;
    });
  }

  function renderSvgOnly(state) {
    var ortep = ensureState(state);

    if (!ortep.model || !ortep.fragment || !ortep.viewState) {
      return;
    }

    readControlsToState(state);
    applyColorSettings(ortep.options);

    var svg = CIFLord.OrtepSvg.makeSvg(ortep.fragment, {
      fillMode: ortep.options.fillMode,
      plotBackground: effectivePlotBackground(ortep.options),
      bondColorCustom: ortep.options.bondColorCustom,
      carbonAsBalls: ortep.options.carbonAsBalls,
      ballLines: ortep.options.ballLines,
      lineColorMode: ortep.options.lineColorMode,
      labelColorMode: ortep.options.labelColorMode,
      lightX: ortep.options.lightX,
      lightY: ortep.options.lightY,
      shadingStrength: ortep.options.shadingStrength,
      reflectance: ortep.options.reflectance,
      bondReflectance: ortep.options.bondReflectance,
      haptoMode: ortep.options.haptoMode,
      haptoRings: haptoRingsFor(state),
      highlightSize: ortep.options.highlightSize,
      diffuseMode: ortep.options.diffuseMode,
      metalBondMode: ortep.options.metalBondMode,
      metalBondColor: ortep.options.metalBondColor,
      atomModel: ortep.options.atomModel,
      ballScale: ortep.options.ballScale,
      elementOpacity: ortep.options.opacityOverrides,
      ellipsoidStyle: ortep.options.ellipsoidStyle,
      innerLinesOnCarbon: ortep.options.innerLinesOnCarbon,
      width: 1100,
      height: 800,

      probability: ortep.options.probability,
      ellipsoidScale: 1,
      bondWidthAngstrom: ortep.options.bondWidthA,
      haloAngstrom: ortep.options.haloA,
      shadowAngstrom: ortep.options.shadowA,
      ortepLineScale: ortep.options.ortepLineScale,

      fixedDrawingScale: ortep.options.fixedDrawingScale,
      projectionScale: ortep.options.projectionScale,

      labelSizeAngstrom: ortep.options.labelSizeA,
      showLabels: ortep.options.showLabels,
      showBackfaces: ortep.options.showBackfaces,
      twoColoredBonds: ortep.options.twoColoredBonds,
      bondShadows: ortep.options.bondShadows,
      zeroBondGap: ortep.options.zeroBondGap,

      /* quick label placement while rotating; full placement on release */
      fastLabels: !!(ortep.dragging && ortep.dragMoved),

      /* added distances as contacts / values, measurements */
      contacts: contactsForPlot(state),
      measurements: measurementsForPlot(state),
      measureOffsets: ortep.measureOffsets || {},

      viewState: ortep.viewState,
      displayOptions: ortep.displayOptions,
      hydrogenBonds: ortep.addedHydrogenBonds
    });

    ortep.liveSvg = svg;

    var box = $("ortep-svg-output");

    if (box) {
      box.innerHTML = svg;
      box.classList.toggle("ortep-plot-dark", effectivePlotBackground(ortep.options) === "dark");
      applySelectionOverlay(state);
      renderSelectionBar(state);
    }

    var renderedSvg = box ? box.querySelector("svg") : null;

    if (renderedSvg && !ortep.options.fixedDrawingScale) {
      var fitScale = parseFloat(renderedSvg.getAttribute("data-fit-scale"));

      if (isFinite(fitScale) && fitScale > 0) {
        ortep.lastFitScale = fitScale;
        setProjectionScaleFromLastFit(state);
      }
    }

    writeStateToControls(state);

    var useAsFigureButton = $("ortep-btn-use-as-figure");
    var removeFigureButton = $("ortep-btn-remove-figure");
    var copyPngButton = $("ortep-btn-copy-png");
    var pngButton = $("ortep-btn-download-png");
    var svgButton = $("ortep-btn-download-svg");
    var copyXyzButton = $("ortep-btn-copy-xyz");
    var xyzButton = $("ortep-btn-download-xyz");

    if (useAsFigureButton) {
      useAsFigureButton.disabled = !ortep.liveSvg;
    }

    if (removeFigureButton) {
      removeFigureButton.disabled = !ortep.figureSvg;
    }

    if (copyPngButton) {
      copyPngButton.disabled = false;
    }

    if (pngButton) {
      pngButton.disabled = false;
    }

    if (svgButton) {
      svgButton.disabled = false;
    }

    if (copyXyzButton) {
      copyXyzButton.disabled = false;
    }

    if (xyzButton) {
      xyzButton.disabled = false;
    }

    scheduleHistoryCheck(state);
  }

  function renderFragment(state, opts) {
    var ortep = ensureState(state);
    var keepView = !!(opts && opts.keepView && ortep.viewState && ortep.viewState.view);
    var keptView = keepView ? JSON.parse(JSON.stringify(ortep.viewState.view)) : null;

    if (!ortep.model) {
      return;
    }

    readControlsToState(state);

    var centerLabel = currentStartLabel(state);

    if (!centerLabel) {
      return;
    }

    var fragment = CIFLord.OrtepSvg.makeBondedComponentForAtom(
      ortep.model,
      centerLabel,
      {
        showHydrogen: true,
        addMissingHydrogenAtoms: ortep.options.addMissingHydrogenAtoms,
        maxAtoms: ortep.options.maxAtoms,
        maxRadius: ortep.options.maxRadius,
        maxDepth: ortep.options.maxDepth
      }
    );

    ortep.fragment = fragment;
    ortep.structureSig = structureSignature(state).all;
    ortep.contactsSig = contactsSignature(state);

    restoreHydrogenBondsForCurrentComponent(state);

    ortep.viewState = CIFLord.OrtepSvg.makeViewState(fragment, {
      probability: ortep.options.probability,
      ellipsoidScale: 1,
      model: ortep.model
    });

    if (keptView) {
      ortep.viewState.view = keptView;
    }

    var symmetryBox = $("ortep-symmetry-notes");

    if (symmetryBox) {
      symmetryBox.innerHTML = renderSymmetryNotes(fragment);
    }

    renderOverrideTables(state);
    renderSelectedOverride(state);
    renderSvgOnly(state);
  }

  function ensureInitialized(state) {
    var ortep = ensureState(state);

    if (!state.hasLoadedCif || !state.parsedCif) {
      renderShell(state);
      return;
    }

    if (ortep.initialized && ortep.model) {
      renderShell(state);
      return;
    }

    try {
      ortep.model = CIFLord.OrtepSvg.parseCif(state.parsedCif);
      ortep.customBondSig = structureSignature(state).bonds;
      syncCustomBonds(state);
      ortep.components = buildBondComponents(ortep.model);
      ortep.sourceFilename = state.fileName || "";

      var defaultComponent = chooseDefaultComponent(ortep.components);

      if (defaultComponent) {
        ortep.options.componentId = defaultComponent.id;
      }

      ortep.initialized = true;
      ortep.selectedItem = null;
      ortep.displayOptions.atomOverrides = {};
      ortep.displayOptions.bondOverrides = {};

      applyPendingProjectBeforeFragment(state);

      fillComponentSelect(state);
      writeStateToControls(state);
      renderFragment(state);

      applyPendingProjectAfterFragment(state);

      setText(
        "ortep-status",
        state.fileName +
          " · " +
          ortep.model.atoms.length +
          " atoms · " +
          ortep.model.bonds.filter(function (b) { return !b.custom; }).length +
          " CIF bonds · " +
          ortep.model.adpCount +
          " anisotropic ADPs",
        "hint"
      );
    } catch (e) {
      console.error(e);
      setText("ortep-status", "Parse error: " + e.message, "hint error");
    }
  }

  function renderShell(state) {
    var ortep = ensureState(state);

    updateHistoryButtons(state);

    if (!state.hasLoadedCif) {
      setText("ortep-status", "No CIF loaded.", "hint");

      var box = $("ortep-svg-output");

      if (box) {
        box.innerHTML = "";
      }

      var useAsFigureButton = $("ortep-btn-use-as-figure");
      var removeFigureButton = $("ortep-btn-remove-figure");
      var copyPngButton = $("ortep-btn-copy-png");
      var pngButton = $("ortep-btn-download-png");
      var svgButton = $("ortep-btn-download-svg");
      var copyXyzButton = $("ortep-btn-copy-xyz");
      var xyzButton = $("ortep-btn-download-xyz");

      if (useAsFigureButton) {
        useAsFigureButton.disabled = true;
      }

      if (removeFigureButton) {
        removeFigureButton.disabled = true;
      }

      if (copyPngButton) {
        copyPngButton.disabled = true;
      }

      if (pngButton) {
        pngButton.disabled = true;
      }

      if (svgButton) {
        svgButton.disabled = true;
      }

      if (copyXyzButton) {
        copyXyzButton.disabled = true;
      }

      if (xyzButton) {
        xyzButton.disabled = true;
      }

      return;
    }

    fillComponentSelect(state);
    writeStateToControls(state);

    if (ortep.initialized && ortep.model) {
      setText(
        "ortep-status",
        state.fileName +
          " · " +
          ortep.model.atoms.length +
          " atoms · " +
          ortep.model.bonds.filter(function (b) { return !b.custom; }).length +
          " CIF bonds · " +
          ortep.model.adpCount +
          " anisotropic ADPs",
        "hint"
      );
    } else {
      setText("ortep-status", "Open this tab to generate the ORTEP view.", "hint");
    }

    useAsFigureButton = $("ortep-btn-use-as-figure");
    removeFigureButton = $("ortep-btn-remove-figure");
    copyPngButton = $("ortep-btn-copy-png");
    pngButton = $("ortep-btn-download-png");
    svgButton = $("ortep-btn-download-svg");
    copyXyzButton = $("ortep-btn-copy-xyz");
    xyzButton = $("ortep-btn-download-xyz");
    var enabled = !!ortep.liveSvg;

    if (useAsFigureButton) {
      useAsFigureButton.disabled = !enabled;
    }

    if (removeFigureButton) {
      removeFigureButton.disabled = !ortep.figureSvg;
    }

    if (copyPngButton) {
      copyPngButton.disabled = !enabled;
    }

    if (pngButton) {
      pngButton.disabled = !enabled;
    }

    if (svgButton) {
      svgButton.disabled = !enabled;
    }

    if (copyXyzButton) {
      copyXyzButton.disabled = !enabled;
    }

    if (xyzButton) {
      xyzButton.disabled = !enabled;
    }

    /* added distances may have changed in the Interatomic Distances tab */
    if (ortep.initialized && ortep.fragment) {
      refreshContacts(state);
      renderSelectionBar(state);
    }
  }

  function svgSize(svgText) {
    var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    var svg = doc.documentElement;

    var width = parseFloat(svg.getAttribute("width"));
    var height = parseFloat(svg.getAttribute("height"));

    if (isFinite(width) && isFinite(height)) {
      return {
        width: width,
        height: height
      };
    }

    var viewBox = String(svg.getAttribute("viewBox") || "").trim().split(/\s+/);

    if (viewBox.length === 4) {
      width = parseFloat(viewBox[2]);
      height = parseFloat(viewBox[3]);

      if (isFinite(width) && isFinite(height)) {
        return {
          width: width,
          height: height
        };
      }
    }

    return {
      width: 1100,
      height: 800
    };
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

  function filenameBase(filename) {
    filename = String(filename || "").trim();

    if (!filename) {
      return "ortep";
    }

    filename = filename.replace(/^.*[\\/]/, "");
    filename = filename.replace(/\.[^.]*$/, "");

    return filename || "ortep";
  }

  function safeFilenamePart(value) {
    value = String(value || "").trim();

    if (!value) {
      return "";
    }

    return value
      .replace(/[^\w.\-]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function currentComponentFilenamePart(state) {
    var ortep = ensureState(state);
    var component = componentById(state, ortep.options.componentId);

    if (!component) {
      return "";
    }

    return safeFilenamePart(
      "component_" +
      component.index +
      "_" +
      componentFormulaText(component).replace(/\s+/g, "")
    );
  }

  function currentExportBaseName(state) {
    var base = safeFilenamePart(filenameBase(state.fileName || "ortep"));
    var componentPart = currentComponentFilenamePart(state);

    if (componentPart) {
      return base + "_" + componentPart + "_ortep";
    }

    return base + "_ortep";
  }

  function currentXyzExportBaseName(state) {
    var base = safeFilenamePart(filenameBase(state.fileName || "ortep"));
    var componentPart = currentComponentFilenamePart(state);

    if (componentPart) {
      return base + "_" + componentPart;
    }

    return base;
  }

  /*
    XYZ export.

    WYSIWYG: only atoms currently visible in the ORTEP plot
    (atomIsVisibleInOrtep) are exported — same atoms, manual
    overrides, and disorder choices as shown on screen.

    Coordinates are re-centered on the geometric centroid of the
    exported atoms (unweighted mean of x, y, z) so the molecule sits
    near the origin, and atoms are sorted by descending atomic number
    (hydrogen last) with a stable sort so same-element atoms keep
    their original order. No atom labels are written, matching plain
    XMol .xyz format.
  */
  function formatXyzFixed(value) {
    var fixed = value.toFixed(8);

    return fixed.length < 12 ? " ".repeat(12 - fixed.length) + fixed : fixed;
  }

  function exportableOrtepAtoms(state) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment;

    if (!fragment || !fragment.atoms) {
      return [];
    }

    return fragment.atoms.filter(function (atom) {
      return atomIsVisibleInOrtep(state, atom);
    });
  }

  function buildXyzExportText(state) {
    var atoms = exportableOrtepAtoms(state);

    if (!atoms.length) {
      return "";
    }

    var centroid = [0, 0, 0];

    atoms.forEach(function (atom) {
      centroid[0] += atom.cart[0];
      centroid[1] += atom.cart[1];
      centroid[2] += atom.cart[2];
    });

    centroid[0] /= atoms.length;
    centroid[1] /= atoms.length;
    centroid[2] /= atoms.length;

    /*
      Stable sort (guaranteed by the JS spec): atoms of the same
      element keep their original relative order.
    */
    var sorted = atoms.slice().sort(function (a, b) {
      return atomicNumber(b.element) - atomicNumber(a.element);
    });

    var lines = [String(sorted.length), currentXyzExportBaseName(state) + " - exported from ORTEP plot, centroid at origin"];

    sorted.forEach(function (atom) {
      var x = atom.cart[0] - centroid[0];
      var y = atom.cart[1] - centroid[1];
      var z = atom.cart[2] - centroid[2];

      lines.push(
        atom.element.padEnd(2) +
        "  " + formatXyzFixed(x) +
        "  " + formatXyzFixed(y) +
        "  " + formatXyzFixed(z)
      );
    });

    return lines.join("\n") + "\n";
  }

  function downloadXyzExport(state) {
    var text = buildXyzExportText(state);

    if (!text) {
      return;
    }

    var blob = new Blob([text], { type: "chemical/x-xyz;charset=utf-8" });

    downloadBlob(currentXyzExportBaseName(state) + ".xyz", blob);
  }

  function copyXyzExport(state, button) {
    var text = buildXyzExportText(state);

    if (!text) {
      return;
    }

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      alert("Copy XYZ is not supported by this browser or context.");
      return;
    }

    navigator.clipboard.writeText(text).then(function () {
      flashButtonText(button, "Copied");
    }).catch(function (error) {
      console.error("Copy XYZ failed:", error);
      alert(
        "Copy XYZ failed" +
        (error && error.name ? ": " + error.name : "") +
        (error && error.message ? " — " + error.message : ".")
      );
    });
  }

  function svgToPngBlob(svgText, dpi, onSuccess, onError) {
    dpi = dpi || 300;

    /*
      Browser canvas PNG export does not reliably embed DPI metadata.
      The pixel size is set via the CSS pixel reference of 96 dpi:
      dpi = 96 × the chosen PNG resolution factor (1×–4×).
    */
    var scale = dpi / 96;
    var size = svgSize(svgText);

    var svgBlob = new Blob([svgText], {
      type: "image/svg+xml;charset=utf-8"
    });

    var url = URL.createObjectURL(svgBlob);
    var img = new Image();

    img.onload = function () {
      var canvas = document.createElement("canvas");

      canvas.width = Math.round(size.width * scale);
      canvas.height = Math.round(size.height * scale);

      var ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(url);

      canvas.toBlob(function (blob) {
        if (!blob) {
          if (typeof onError === "function") {
            onError(new Error("PNG export failed."));
          }

          return;
        }

        if (typeof onSuccess === "function") {
          onSuccess(blob);
        }
      }, "image/png");
    };

    img.onerror = function () {
      URL.revokeObjectURL(url);

      if (typeof onError === "function") {
        onError(new Error("PNG export failed."));
      }
    };

    img.src = url;
  }

  function svgToPngBlobPromise(svgText, dpi) {
    return new Promise(function (resolve, reject) {
      svgToPngBlob(
        svgText,
        dpi || 300,
        resolve,
        reject
      );
    });
  }

  function downloadPngFromSvg(svgText, filename, dpi) {
    svgToPngBlob(
      svgText,
      dpi || 300,
      function (blob) {
        downloadBlob(filename, blob);
      },
      function () {
        alert("PNG export failed.");
      }
    );
  }

  function flashButtonText(button, text) {
    if (!button) {
      return;
    }

    var oldText = button.textContent;

    button.textContent = text;
    button.disabled = true;

    setTimeout(function () {
      button.textContent = oldText;
      button.disabled = false;
    }, 1400);
  }

  function cleanSvgForFigure(svgText) {
    var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    var svg = doc.documentElement;

    if (!svg || String(svg.nodeName).toLowerCase() !== "svg") {
      return svgText;
    }

    Array.prototype.slice.call(svg.querySelectorAll(".ortep-hit-layer")).forEach(function (node) {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    });

    Array.prototype.slice.call(svg.querySelectorAll("[data-atom-key]")).forEach(function (node) {
      node.removeAttribute("data-atom-key");
    });

    Array.prototype.slice.call(svg.querySelectorAll("[data-bond-key]")).forEach(function (node) {
      node.removeAttribute("data-bond-key");
    });

    Array.prototype.slice.call(svg.querySelectorAll("[data-hbond-key]")).forEach(function (node) {
      node.removeAttribute("data-hbond-key");
    });

    Array.prototype.slice.call(svg.querySelectorAll("[pointer-events]")).forEach(function (node) {
      node.removeAttribute("pointer-events");
    });

    return new XMLSerializer().serializeToString(svg);
  }

  function refreshPreviewAfterFigureChange(state) {
    if (CIFLord.UI && typeof CIFLord.UI.renderPreview === "function") {
      CIFLord.UI.renderPreview(state);
    }
  }

  function updateFigureButtons(state) {
    var ortep = ensureState(state);
    var useAsFigureButton = $("ortep-btn-use-as-figure");
    var removeFigureButton = $("ortep-btn-remove-figure");

    if (useAsFigureButton) {
      useAsFigureButton.disabled = !ortep.liveSvg;
    }

    if (removeFigureButton) {
      removeFigureButton.disabled = !ortep.figureSvg;
    }
  }

  function copyPngFromSvg(svgText, button, pngDpi) {
    pngDpi = pngDpi || 288;

    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) {
      alert("Copy PNG is not supported by this browser or context.");
      return;
    }

    if (window.isSecureContext === false) {
      alert("Copy PNG requires a secure browser context such as HTTPS or localhost.");
      return;
    }

    try {
      /*
        Important:
        navigator.clipboard.write() must be called directly from the button
        click/user gesture. Therefore the PNG Blob is provided as a Promise
        to ClipboardItem instead of waiting for canvas.toBlob first.
      */
      var pngBlobPromise = svgToPngBlobPromise(svgText, pngDpi);

      var item = new ClipboardItem({
        "image/png": pngBlobPromise
      });

      navigator.clipboard.write([item]).then(function () {
        flashButtonText(button, "Copied");
      }).catch(function (error) {
        console.error("Copy PNG failed:", error);
        alert(
          "Copy PNG failed" +
          (error && error.name ? ": " + error.name : "") +
          (error && error.message ? " — " + error.message : ".")
        );
      });
    } catch (error) {
      console.error("Copy PNG failed:", error);
      alert(
        "Copy PNG failed" +
        (error && error.name ? ": " + error.name : "") +
        (error && error.message ? " — " + error.message : ".")
      );
    }
  }

  function refreshAfterSettingsChange(state, fragmentChanged) {
    var ortep = ensureState(state);

    writeStateToControls(state);

    if (fragmentChanged && ortep.model) {
      renderFragment(state);
      return;
    }

    if (ortep.fragment) {
      renderSvgOnly(state);
      renderOverrideTables(state);
      renderSelectedOverride(state);
    } else {
      readControlsToState(state);
    }
  }

  /*
    Individual style settings of atoms and bonds (selection bar, Shift-click
    labels). A whole new style (profile, defaults, imported settings) starts
    from the style alone; visibility (hidden atoms/bonds) is kept.
  */
  var INDIVIDUAL_STYLE_PROPS = ["color", "opacity", "reflectance", "style", "twoColored", "label"];

  function clearIndividualStyles(state) {
    var display = ensureState(state).displayOptions;

    [display.atomOverrides, display.bondOverrides].forEach(function (store) {
      Object.keys(store || {}).forEach(function (key) {
        var ov = store[key];

        INDIVIDUAL_STYLE_PROPS.forEach(function (prop) {
          delete ov[prop];
        });

        if (!Object.keys(ov).length) {
          delete store[key];
        }
      });
    });
  }

  function replaceAllSettings(state, settings, message) {
    var ortep = ensureState(state);
    var previousAddH = ortep.options.addMissingHydrogenAtoms;
    var merged = defaultSettings();

    clearIndividualStyles(state);

    /* The PNG resolution is an export preference: profiles without it keep the current one. */
    merged.pngScale = ortep.options.pngScale || merged.pngScale;

    applySettingsToOptions(merged, settings);
    applySettingsToOptions(ortep.options, merged);

    refreshAfterSettingsChange(state, previousAddH !== ortep.options.addMissingHydrogenAtoms);
    saveSettingsNow(state);
    setText("ortep-settings-status", message, "hint");
  }

  function bindColorAndSettingsControls(state) {
    var renderQueued = false;

    function queueRender() {
      if (renderQueued) {
        return;
      }

      renderQueued = true;

      window.requestAnimationFrame(function () {
        renderQueued = false;

        if (ensureState(state).fragment) {
          renderSvgOnly(state);
        } else {
          scheduleSaveSettings(state);
        }
      });
    }

    if (darkSchemeQuery) {
      var onThemeChange = function () {
        var ortep = ensureState(state);

        if (ortep.options.plotBackground === "auto" && ortep.fragment) {
          renderSvgOnly(state);
        }
      };

      if (darkSchemeQuery.addEventListener) {
        darkSchemeQuery.addEventListener("change", onThemeChange);
      } else if (darkSchemeQuery.addListener) {
        darkSchemeQuery.addListener(onThemeChange);
      }
    }

    var bondColorInput = $("ortep-input-bond-color");

    if (bondColorInput) {
      bondColorInput.addEventListener("input", function () {
        var opts = ensureState(state).options;

        opts.bondColorCustom = String(bondColorInput.value).toLowerCase();
        updateBondColorControls(opts);
        scheduleSaveSettings(state);
        queueRender();
      });
    }

    var bondColorAuto = $("ortep-btn-bond-color-auto");

    if (bondColorAuto) {
      bondColorAuto.addEventListener("click", function () {
        var opts = ensureState(state).options;

        opts.bondColorCustom = "";

        if (bondColorInput) {
          bondColorInput.value = "#111111";
        }

        updateBondColorControls(opts);
        scheduleSaveSettings(state);
        queueRender();
      });
    }

    bindLightBall(state, function () {
      scheduleSaveSettings(state);
      queueRender();
    });

    ["ortep-input-shading-strength", "ortep-input-reflectance", "ortep-input-bond-reflectance",
      "ortep-input-highlight-size", "ortep-select-diffuse"].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        readControlsToState(state);
        updateLightControls(ensureState(state).options);
        queueRender();
      });
    });

    ["ortep-select-metal-bonds", "ortep-input-metal-bond-color"].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        readControlsToState(state);
        updateBondColorControls(ensureState(state).options);
        queueRender();
      });
    });

    var pngScaleSelectBind = $("ortep-select-png-scale");

    if (pngScaleSelectBind) {
      pngScaleSelectBind.addEventListener("change", function () {
        readControlsToState(state);
      });
    }

    var ballScaleInput = $("ortep-input-ball-scale");

    if (ballScaleInput) {
      ballScaleInput.addEventListener("input", function () {
        readControlsToState(state);
        updateAtomModelVisibility(ensureState(state).options);
        queueRender();
      });
    }

    ["ortep-select-color-scheme", "ortep-select-fill-mode", "ortep-select-ellipsoid-style", "ortep-opt-inner-lines-c", "ortep-select-plot-background", "ortep-select-atom-model", "ortep-select-line-color", "ortep-select-label-color", "ortep-opt-carbon-balls", "ortep-opt-ball-lines"].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener("change", function () {
        readControlsToState(state);
        renderColorEditor(state);
        queueRender();
      });
    });

    var editor = $("ortep-color-editor");

    if (editor) {
      editor.addEventListener("input", function (event) {
        var input = event.target;
        var radiusEl = input && input.getAttribute && input.getAttribute("data-ortep-radius-el");
        var opacityEl = input && input.getAttribute && input.getAttribute("data-ortep-opacity-el");

        if (opacityEl) {
          var pct = Number(input.value);

          if (!isFinite(pct) || pct < 5 || pct > 100) {
            return;
          }

          var oopts = ensureState(state).options;
          var opacityRow = input.closest(".ortep-color-row");

          if (pct >= 100) {
            delete oopts.opacityOverrides[opacityEl];
          } else {
            oopts.opacityOverrides[opacityEl] = Math.round(pct) / 100;
          }

          if (opacityRow) {
            opacityRow.classList.toggle("is-opacity-override", pct < 100);

            var opacityReset = opacityRow.querySelector(".ortep-color-reset");

            if (opacityReset && pct < 100) {
              opacityReset.hidden = false;
            }
          }

          lastColorEditorSignature = colorEditorSignature(state);
          scheduleSaveSettings(state);
          queueRender();
          return;
        }

        if (radiusEl) {
          var r = Number(input.value);

          if (!isFinite(r) || r < 0.05 || r > 2) {
            return;
          }

          var opts = ensureState(state).options;

          opts.radiusOverrides[radiusEl] = Math.round(r * 1000) / 1000;

          var radiusRow = input.closest(".ortep-color-row");

          if (radiusRow) {
            radiusRow.classList.add("is-radius-override");

            var radiusReset = radiusRow.querySelector(".ortep-color-reset");

            if (radiusReset) {
              radiusReset.hidden = false;
            }
          }

          /* DOM already updated in place: keep the inputs (and focus). */
          lastColorEditorSignature = colorEditorSignature(state);
          scheduleSaveSettings(state);
          queueRender();
          return;
        }

        var el = input && input.getAttribute && input.getAttribute("data-ortep-color-el");

        if (!el) {
          return;
        }

        var ortep = ensureState(state);

        ortep.options.colorOverrides[el] = String(input.value).toLowerCase();

        var row = input.closest(".ortep-color-row");

        if (row) {
          row.classList.add("is-override");

          var hex = row.querySelector(".ortep-color-hex");
          var resetButton = row.querySelector(".ortep-color-reset");

          if (hex) {
            hex.textContent = ortep.options.colorOverrides[el];
          }

          if (resetButton) {
            resetButton.hidden = false;
          }
        }

        lastColorEditorSignature = colorEditorSignature(state);
        scheduleSaveSettings(state);
        queueRender();
      });

      editor.addEventListener("click", function (event) {
        var button = event.target.closest && event.target.closest("[data-ortep-color-reset]");

        if (!button) {
          return;
        }

        var ortep = ensureState(state);

        delete ortep.options.colorOverrides[button.getAttribute("data-ortep-color-reset")];

        if (ortep.options.atomModel === "balls") {
          delete ortep.options.radiusOverrides[button.getAttribute("data-ortep-color-reset")];
        }

        delete ortep.options.opacityOverrides[button.getAttribute("data-ortep-color-reset")];
        renderColorEditor(state);
        scheduleSaveSettings(state);
        queueRender();
      });
    }

    var resetColors = $("ortep-btn-reset-colors");

    if (resetColors) {
      resetColors.addEventListener("click", function () {
        var resetOptions = ensureState(state).options;

        resetOptions.colorOverrides = {};
        resetOptions.radiusOverrides = {};
        resetOptions.opacityOverrides = {};
        renderColorEditor(state);
        scheduleSaveSettings(state);
        queueRender();
      });
    }

    var exportButton = $("ortep-btn-export-settings");

    if (exportButton) {
      exportButton.addEventListener("click", function () {
        readControlsToState(state);

        var payload = {
          app: "ciflordg-web",
          type: "ortep-settings",
          version: 1,
          exported: new Date().toISOString(),
          settings: collectSettings(state),
          profiles: loadUserProfiles()
        };

        downloadBlob(
          "ciflordg-ortep-settings.json",
          new Blob([JSON.stringify(payload, null, 2) + "\n"], { type: "application/json" })
        );
        setText("ortep-settings-status", "Settings exported.", "hint");
      });
    }

    var importButton = $("ortep-btn-import-settings");
    var importInput = $("ortep-input-import-settings");

    if (importButton && importInput) {
      importButton.addEventListener("click", function () {
        importInput.value = "";
        importInput.click();
      });

      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];

        if (!file) {
          return;
        }

        var reader = new FileReader();

        reader.onload = function () {
          try {
            var data = JSON.parse(String(reader.result || ""));
            var raw = data && data.settings && typeof data.settings === "object" ? data.settings : data;
            var settings = sanitizeSettings(raw);
            var importedProfiles = sanitizeProfiles(data && data.profiles);
            var profileCount = Object.keys(importedProfiles).length;

            if (!Object.keys(settings).length && !profileCount) {
              setText("ortep-settings-status", "No ORTEP settings found in " + file.name + ".", "hint error");
              return;
            }

            if (profileCount) {
              var merged = loadUserProfiles();

              Object.keys(importedProfiles).forEach(function (name) {
                merged[name] = importedProfiles[name];
              });

              saveUserProfiles(merged);
              fillProfileSelect("");
            }

            var message = "Imported from " + file.name + ": " +
              (Object.keys(settings).length ? "settings" : "") +
              (Object.keys(settings).length && profileCount ? " and " : "") +
              (profileCount ? profileCount + " profile" + (profileCount === 1 ? "" : "s") : "") + ".";

            if (Object.keys(settings).length) {
              replaceAllSettings(state, settings, message);
              setAppliedProfile(state, null);
              fillProfileSelect("");
            } else {
              setText("ortep-settings-status", message, "hint");
            }
          } catch (e) {
            setText("ortep-settings-status", "Could not read " + file.name + ": " + e.message, "hint error");
          }
        };

        reader.onerror = function () {
          setText("ortep-settings-status", "Could not read " + file.name + ".", "hint error");
        };

        reader.readAsText(file);
      });
    }

    var resetSettings = $("ortep-btn-reset-settings");

    if (resetSettings) {
      resetSettings.addEventListener("click", function () {
        if (!window.confirm("Reset all ORTEP display settings and element colors to the defaults?")) {
          return;
        }

        replaceAllSettings(state, {}, "Settings reset to defaults.");
        fillProfileSelect("");
        setAppliedProfile(state, null);
      });
    }

    fillProfileSelect(appliedProfile ? appliedProfile.value : "");

    var profileSelect = $("ortep-select-profile");

    if (profileSelect) {
      profileSelect.addEventListener("change", function () {
        var value = profileSelect.value || "";
        var deleteButton = $("ortep-btn-delete-profile");

        if (deleteButton) {
          deleteButton.disabled = value.indexOf("user:") !== 0;
        }

        if (value.indexOf("builtin:") === 0) {
          var builtin = BUILTIN_PROFILES[value.slice(8)];

          if (builtin) {
            replaceAllSettings(state, builtin.settings, "Profile \u201c" + builtin.name + "\u201d applied.");
            setAppliedProfile(state, value, builtin.name);
          }
        } else if (value.indexOf("user:") === 0) {
          var name = value.slice(5);
          var profile = loadUserProfiles()[name];

          if (profile) {
            replaceAllSettings(state, profile, "Profile \u201c" + name + "\u201d applied.");
            setAppliedProfile(state, value, name);
          }
        }
      });
    }

    var saveProfile = $("ortep-btn-save-profile");

    if (saveProfile) {
      saveProfile.addEventListener("click", function () {
        readControlsToState(state);

        var current = profileSelect && profileSelect.value.indexOf("user:") === 0
          ? profileSelect.value.slice(5)
          : "";
        var name = window.prompt("Name for this style profile:", current);

        if (name === null) {
          return;
        }

        name = String(name).trim().slice(0, 60);

        if (!name) {
          setText("ortep-settings-status", "Profile not saved: the name is empty.", "hint error");
          return;
        }

        var profiles = loadUserProfiles();

        if (profiles[name] && name !== current &&
            !window.confirm("A profile named \u201c" + name + "\u201d already exists. Overwrite it?")) {
          return;
        }

        profiles[name] = collectSettings(state);
        saveUserProfiles(profiles);
        fillProfileSelect("user:" + name);
        setAppliedProfile(state, "user:" + name, name);
        setText("ortep-settings-status", "Profile \u201c" + name + "\u201d saved.", "hint");
      });
    }

    var deleteProfile = $("ortep-btn-delete-profile");

    if (deleteProfile) {
      deleteProfile.addEventListener("click", function () {
        var value = profileSelect ? profileSelect.value : "";

        if (value.indexOf("user:") !== 0) {
          return;
        }

        var name = value.slice(5);

        if (!window.confirm("Delete the profile \u201c" + name + "\u201d?")) {
          return;
        }

        var profiles = loadUserProfiles();

        delete profiles[name];
        saveUserProfiles(profiles);
        fillProfileSelect("");

        if (appliedProfile && appliedProfile.value === "user:" + name) {
          setAppliedProfile(state, null);
        }

        setText("ortep-settings-status", "Profile \u201c" + name + "\u201d deleted.", "hint");
      });
    }
  }

  function bindControls(state) {
    var componentSelect = $("ortep-select-component");

    if (componentSelect) {
      componentSelect.addEventListener("change", function () {
        var ortep = ensureState(state);

        saveCurrentHydrogenBonds(state);

        ortep.options.componentId = this.value || "";
        ortep.selectedItem = null;

        if (ortep.model) {
          renderFragment(state);
        }
      });
    }

    [
      "ortep-select-probability",
      "ortep-select-hapto",
      "ortep-opt-show-labels",
      "ortep-opt-show-backfaces",
      "ortep-opt-two-colored-bonds",
      "ortep-opt-bond-shadows",
      "ortep-opt-zero-bond-gap",
      "ortep-opt-show-h",
      "ortep-opt-show-heteroatom-h",
      "ortep-opt-label-c",
      "ortep-opt-label-h"
    ].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener("change", function () {
        var ortep = ensureState(state);

        if (!ortep.fragment) {
          readControlsToState(state);
          writeStateToControls(state);
          return;
        }

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
      });
    });

    [
      "ortep-input-bond-width",
      "ortep-input-halo",
      "ortep-input-shadow",
      "ortep-input-ortep-line-scale",
      "ortep-input-label-font-size"
    ].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener("input", function () {
        var ortep = ensureState(state);

        if (!ortep.fragment) {
          readControlsToState(state);
          writeStateToControls(state);
          return;
        }

        renderSvgOnly(state);
      });
    });

    var fixedDrawingScale = $("ortep-opt-fixed-drawing-scale");

    if (fixedDrawingScale) {
      fixedDrawingScale.addEventListener("change", function () {
        var ortep = ensureState(state);

        readControlsToState(state);

        if (ortep.options.fixedDrawingScale) {
          setProjectionScaleFromLastFit(state);
        }

        writeStateToControls(state);

        if (ortep.fragment) {
          renderSvgOnly(state);
        }
      });
    }

    var projectionScale = $("ortep-input-projection-scale");

    if (projectionScale) {
      projectionScale.addEventListener("input", function () {
        var ortep = ensureState(state);

        if (!ortep.fragment) {
          readControlsToState(state);
          writeStateToControls(state);
          return;
        }

        renderSvgOnly(state);
      });
    }

    [
      "ortep-input-max-atoms",
      "ortep-input-max-radius",
      "ortep-input-max-depth"
    ].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener("input", function () {
        readControlsToState(state);
        writeStateToControls(state);
      });
    });

    [
      "ortep-opt-add-missing-h",
      "ortep-input-max-atoms",
      "ortep-input-max-radius",
      "ortep-input-max-depth"
    ].forEach(function (id) {
      var el = $(id);

      if (!el) {
        return;
      }

      el.addEventListener("change", function () {
        var ortep = ensureState(state);

        readControlsToState(state);

        if (ortep.model) {
          renderFragment(state);
        }
      });
    });

    var search = $("ortep-override-search");

    if (search) {
      search.addEventListener("input", function () {
        renderOverrideTables(state);
      });
    }
  }

  function bindOverrideControls(state) {
    document.body.addEventListener("change", function (event) {
      var target = event.target;
      var ortep = ensureState(state);

      function updateAtomOverride(key, prop, value) {
        ortep.displayOptions.atomOverrides[key] =
          ortep.displayOptions.atomOverrides[key] || {};

        ortep.displayOptions.atomOverrides[key][prop] = value;
      }

      function updateBondOverride(key, prop, value) {
        ortep.displayOptions.bondOverrides[key] =
          ortep.displayOptions.bondOverrides[key] || {};

        ortep.displayOptions.bondOverrides[key][prop] = value;
      }

      if (target.matches("[data-ortep-selected-atom-show]")) {
        updateAtomOverride(
          target.getAttribute("data-ortep-selected-atom-show"),
          "show",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-selected-atom-label]")) {
        updateAtomOverride(
          target.getAttribute("data-ortep-selected-atom-label"),
          "label",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-selected-bond-show]")) {
        updateBondOverride(
          target.getAttribute("data-ortep-selected-bond-show"),
          "show",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-selected-bond-style]")) {
        updateBondOverride(
          target.getAttribute("data-ortep-selected-bond-style"),
          "style",
          bondStyleFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-atom-show]")) {
        updateAtomOverride(
          target.getAttribute("data-ortep-atom-show"),
          "show",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-atom-label]")) {
        updateAtomOverride(
          target.getAttribute("data-ortep-atom-label"),
          "label",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-bond-show]")) {
        updateBondOverride(
          target.getAttribute("data-ortep-bond-show"),
          "show",
          overrideFromValue(target.value)
        );

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
      }
    });

    document.body.addEventListener("click", function (event) {
      var target = event.target;
      var ortep = ensureState(state);

      if (target.matches("[data-ortep-hbond-add]")) {
        var addKey = target.getAttribute("data-ortep-hbond-add");
        var candidate = findHydrogenBondCandidateByKey(state, addKey);

        if (!candidate) {
          return;
        }

        if (!hbondAlreadyAdded(state, addKey)) {
          ortep.addedHydrogenBonds.push(makeAddedHydrogenBond(candidate));
          saveCurrentHydrogenBonds(state);
        }

        renderSvgOnly(state);
        renderSelectedOverride(state);
        return;
      }

      if (target.matches("[data-ortep-hbond-remove]")) {
        var removeKey = target.getAttribute("data-ortep-hbond-remove");

        removeAddedHydrogenBond(state, removeKey);
        saveCurrentHydrogenBonds(state);

        if (
          ortep.selectedItem &&
          ortep.selectedItem.type === "hbond" &&
          ortep.selectedItem.key === removeKey
        ) {
          ortep.selectedItem = null;
        }

        renderSvgOnly(state);
        renderSelectedOverride(state);
        return;
      }

      if (
        !target.matches("[data-ortep-selected-attached-h-show]") &&
        !target.matches("[data-ortep-selected-attached-h-hide]")
      ) {
        return;
      }

      var atomKey =
        target.getAttribute("data-ortep-selected-attached-h-show") ||
        target.getAttribute("data-ortep-selected-attached-h-hide");

      var atom = findAtomByKey(ortep.fragment, atomKey);

      if (!atom) {
        return;
      }

      var visible = target.matches("[data-ortep-selected-attached-h-show]");

      setAttachedHydrogenVisibility(state, atom, visible);

      renderSvgOnly(state);
      renderOverrideTables(state);
      renderSelectedOverride(state);
    });
  }

  function bindResetButtons(state) {
    var showHidden = $("ortep-btn-show-hidden-atoms");
    var resetOverrides = $("ortep-btn-reset-overrides");

    if (showHidden) {
      showHidden.addEventListener("click", function () {
        var ortep = ensureState(state);

        Object.keys(ortep.displayOptions.atomOverrides || {}).forEach(function (key) {
          var override = ortep.displayOptions.atomOverrides[key];

          if (override && override.show === false) {
            override.show = null;
          }
        });

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
      });
    }

    if (resetOverrides) {
      resetOverrides.addEventListener("click", function () {
        var ortep = ensureState(state);

        ortep.displayOptions.atomOverrides = {};
        ortep.displayOptions.bondOverrides = {};
        ortep.addedHydrogenBonds = [];
        saveCurrentHydrogenBonds(state);
        ortep.selectedItem = null;

        renderSvgOnly(state);
        renderOverrideTables(state);
        renderSelectedOverride(state);
      });
    }
  }

  function bindDownloads(state) {
    var useAsFigureButton = $("ortep-btn-use-as-figure");
    var removeFigureButton = $("ortep-btn-remove-figure");
    var copyPngButton = $("ortep-btn-copy-png");
    var pngButton = $("ortep-btn-download-png");
    var svgButton = $("ortep-btn-download-svg");
    var copyXyzButton = $("ortep-btn-copy-xyz");
    var xyzButton = $("ortep-btn-download-xyz");

    if (useAsFigureButton) {
      useAsFigureButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.liveSvg) {
          return;
        }

        ortep.figureSvg = cleanSvgForFigure(ortep.liveSvg);

        updateFigureButtons(state);
        refreshPreviewAfterFigureChange(state);
        flashButtonText(useAsFigureButton, "Used");
      });
    }

    if (removeFigureButton) {
      removeFigureButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        ortep.figureSvg = "";

        updateFigureButtons(state);
        refreshPreviewAfterFigureChange(state);
        flashButtonText(removeFigureButton, "Removed");
      });
    }

    if (copyPngButton) {
      copyPngButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.liveSvg) {
          return;
        }

        copyPngFromSvg(ortep.liveSvg, copyPngButton, 96 * ortep.options.pngScale);
      });
    }

    if (pngButton) {
      pngButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.liveSvg) {
          return;
        }

        downloadPngFromSvg(
          ortep.liveSvg,
          currentExportBaseName(state) + ".png",
          96 * ortep.options.pngScale
        );
      });
    }

    if (svgButton) {
      svgButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.liveSvg) {
          return;
        }

        var blob = new Blob([ortep.liveSvg], {
          type: "image/svg+xml;charset=utf-8"
        });

        downloadBlob(currentExportBaseName(state) + ".svg", blob);
      });
    }

    if (copyXyzButton) {
      copyXyzButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.fragment) {
          return;
        }

        copyXyzExport(state, copyXyzButton);
      });
    }

    if (xyzButton) {
      xyzButton.addEventListener("click", function () {
        var ortep = ensureState(state);

        if (!ortep.fragment) {
          return;
        }

        downloadXyzExport(state);
      });
    }
  }

  /* -------------------------------------------------
     Selection (atoms and bonds) for per-item color and opacity
     ------------------------------------------------- */

  var SELECTION_ACCENT = "#f97316";

  function measureKeyExists(state, key) {
    var box = $("ortep-svg-output");

    return !!(box && Array.prototype.some.call(box.querySelectorAll("[data-measure-key]"), function (el) {
      return el.getAttribute("data-measure-key") === key;
    }));
  }

  function selectionList(state) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment;

    if (!Array.isArray(ortep.selection) || !fragment) {
      ortep.selection = [];
      return ortep.selection;
    }

    /* filter in place: callers keep a reference to this array */
    for (var i = ortep.selection.length - 1; i >= 0; i--) {
      var item = ortep.selection[i];
      var ok = item && (
        (item.type === "atom" && findAtomByKey(fragment, item.key)) ||
        (item.type === "bond" && findBondByKey(fragment, item.key)) ||
        (item.type === "contact" && addedDistanceById(state, item.key) &&
          ortepModeOf(addedDistanceById(state, item.key)) === "contact") ||
        (item.type === "measure" && measureKeyExists(state, item.key))
      );

      if (!ok) {
        ortep.selection.splice(i, 1);
      }
    }

    return ortep.selection;
  }

  function selectionIndex(state, item) {
    var list = selectionList(state);

    for (var i = 0; i < list.length; i++) {
      if (list[i].type === item.type && list[i].key === item.key) {
        return i;
      }
    }

    return -1;
  }

  function setSelection(state, items) {
    ensureState(state).selection = (items || []).filter(function (item) {
      return item && (item.type === "atom" || item.type === "bond" || item.type === "contact" || item.type === "measure");
    }).map(function (item) {
      return { type: item.type, key: item.key };
    });
  }

  function toggleSelection(state, item) {
    var list = selectionList(state);
    var index = selectionIndex(state, item);

    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.push({ type: item.type, key: item.key });
    }
  }

  function removeFromSelection(state, item) {
    var index = selectionIndex(state, item);

    if (index >= 0) {
      selectionList(state).splice(index, 1);
    }
  }

  /* Marks the selection in the displayed plot only (not in the exported SVG/PNG). */
  function applySelectionOverlay(state) {
    var box = $("ortep-svg-output");
    var svg = box ? box.querySelector("svg") : null;

    if (!svg) {
      return;
    }

    var old = svg.querySelector(".ortep-selection-layer");

    if (old && old.parentNode) {
      old.parentNode.removeChild(old);
    }

    var list = selectionList(state);
    var atoms = {};
    var bonds = {};

    var contacts = {};
    var measures = {};

    list.forEach(function (item) {
      if (item.type === "atom") {
        atoms[item.key] = true;
      } else if (item.type === "bond") {
        bonds[item.key] = true;
      } else if (item.type === "contact") {
        contacts[item.key] = true;
      } else if (item.type === "measure") {
        measures[item.key] = true;
      }
    });

    if (!list.length) {
      return;
    }

    var ns = "http://www.w3.org/2000/svg";
    var layer = document.createElementNS(ns, "g");

    layer.setAttribute("class", "ortep-selection-layer");
    layer.setAttribute("pointer-events", "none");

    Array.prototype.forEach.call(svg.querySelectorAll(".ortep-hit-layer [data-bond-key]"), function (line) {
      if (!bonds[line.getAttribute("data-bond-key")]) {
        return;
      }

      var mark = document.createElementNS(ns, "line");

      ["x1", "y1", "x2", "y2"].forEach(function (a) {
        mark.setAttribute(a, line.getAttribute(a));
      });
      mark.setAttribute("stroke", SELECTION_ACCENT);
      mark.setAttribute("stroke-opacity", "0.45");
      mark.setAttribute("stroke-width", "11");
      mark.setAttribute("stroke-linecap", "round");
      layer.appendChild(mark);
    });

    Array.prototype.forEach.call(svg.querySelectorAll(".ortep-hit-layer [data-contact-key]"), function (line) {
      if (!contacts[line.getAttribute("data-contact-key")]) {
        return;
      }

      var mark = document.createElementNS(ns, "line");

      ["x1", "y1", "x2", "y2"].forEach(function (a) {
        mark.setAttribute(a, line.getAttribute(a));
      });
      mark.setAttribute("stroke", SELECTION_ACCENT);
      mark.setAttribute("stroke-opacity", "0.45");
      mark.setAttribute("stroke-width", "9");
      mark.setAttribute("stroke-linecap", "round");
      layer.appendChild(mark);
    });

    Array.prototype.forEach.call(svg.querySelectorAll(".ortep-hit-layer [data-measure-key]"), function (rect) {
      if (!measures[rect.getAttribute("data-measure-key")]) {
        return;
      }

      var mark = document.createElementNS(ns, "rect");

      ["x", "y", "width", "height", "transform"].forEach(function (a) {
        if (rect.getAttribute(a)) {
          mark.setAttribute(a, rect.getAttribute(a));
        }
      });
      mark.setAttribute("fill", "none");
      mark.setAttribute("stroke", SELECTION_ACCENT);
      mark.setAttribute("stroke-width", "2");
      mark.setAttribute("stroke-dasharray", "4 2");
      mark.setAttribute("rx", "3");
      layer.appendChild(mark);
    });

    Array.prototype.forEach.call(svg.querySelectorAll(".ortep-hit-layer [data-atom-key]"), function (circle) {
      if (!atoms[circle.getAttribute("data-atom-key")]) {
        return;
      }

      var mark = document.createElementNS(ns, "circle");

      mark.setAttribute("cx", circle.getAttribute("cx"));
      mark.setAttribute("cy", circle.getAttribute("cy"));
      mark.setAttribute("r", (Number(circle.getAttribute("r")) * 0.85).toFixed(2));
      mark.setAttribute("fill", "none");
      mark.setAttribute("stroke", SELECTION_ACCENT);
      mark.setAttribute("stroke-width", "3");
      mark.setAttribute("stroke-dasharray", "5 3");
      layer.appendChild(mark);
    });

    var hit = svg.querySelector(".ortep-hit-layer");

    svg.insertBefore(layer, hit || null);
  }

  function overridesFor(state, item) {
    if (item.type !== "atom" && item.type !== "bond") {
      return {};
    }

    var display = ensureState(state).displayOptions;
    var store = item.type === "atom" ? display.atomOverrides : display.bondOverrides;

    store[item.key] = store[item.key] || {};
    return store[item.key];
  }

  function clearOverrideProperty(state, item, prop) {
    if (item.type !== "atom" && item.type !== "bond") {
      return;
    }

    var display = ensureState(state).displayOptions;
    var store = item.type === "atom" ? display.atomOverrides : display.bondOverrides;
    var ov = store[item.key];

    if (!ov) {
      return;
    }

    delete ov[prop];

    if (!Object.keys(ov).length) {
      delete store[item.key];
    }
  }

  function selectionItemName(state, item) {
    var fragment = ensureState(state).fragment;

    if (item.type === "atom") {
      var atom = findAtomByKey(fragment, item.key);
      return atom ? (atom.displayLabel || atom.label) : "?";
    }

    var bond = findBondByKey(fragment, item.key);

    if (!bond) {
      return "?";
    }

    var a = findAtomByKey(fragment, bond.atom1Key);
    var b = findAtomByKey(fragment, bond.atom2Key);

    return (a ? (a.displayLabel || a.label) : "?") + "–" + (b ? (b.displayLabel || b.label) : "?");
  }

  function defaultColorFor(state, item) {
    var ortep = ensureState(state);

    if (item.type === "atom") {
      var atom = findAtomByKey(ortep.fragment, item.key);
      var style = atom && CIFLord.Elements && CIFLord.Elements.styleForElement
        ? CIFLord.Elements.styleForElement(atom.element)
        : null;

      return style && /^#[0-9a-f]{6}$/i.test(style.baseColor || "") ? style.baseColor : "#808080";
    }

    var custom = ortep.options.bondColorCustom;

    return /^#[0-9a-f]{6}$/i.test(custom || "") ? custom : "#808080";
  }

  function renderSelectionBar(state) {
    var bar = $("ortep-selection-bar");

    if (!bar) {
      return;
    }

    var ortep = ensureState(state);
    var list = selectionList(state);

    /* the bar stays visible with a structure: actions, "Show hidden" */
    bar.hidden = !ortep.fragment;

    var hiddenButton = $("ortep-btn-show-hidden");
    var nHidden = hiddenCount(state);

    if (hiddenButton) {
      hiddenButton.hidden = !nHidden;
      hiddenButton.textContent = "Show hidden (" + nHidden + ")";
    }

    renderSelectionActions(state);

    var styleGroup = $("ortep-selection-style");
    var styleItems = list.filter(function (i) { return i.type === "atom" || i.type === "bond"; });

    if (styleGroup) {
      styleGroup.hidden = !styleItems.length;
    }

    if (!list.length) {
      $("ortep-selection-summary").textContent = "Nothing selected – click an atom, bond, contact or value";
      return;
    }

    var nAtoms = list.filter(function (i) { return i.type === "atom"; }).length;
    var nBonds = list.filter(function (i) { return i.type === "bond"; }).length;
    var nOther = list.length - nAtoms - nBonds;
    var summary;

    if (list.length === 1 && list[0].type === "contact") {
      var cItem = addedDistanceById(state, list[0].key);
      summary = "Contact " + (cItem ? String(cItem.atomsText || "") + " " + String(cItem.value || "") + " Å" : "");
    } else if (list.length === 1 && list[0].type === "measure") {
      var mText = document.querySelector("#ortep-svg-output [data-measure-for=\"" + (window.CSS && CSS.escape ? CSS.escape(list[0].key) : list[0].key) + "\"]");
      summary = "Value " + (mText ? mText.textContent : "");
    } else if (list.length === 1) {
      summary = (list[0].type === "atom" ? "Atom " : "Bond ") + selectionItemName(state, list[0]);
    } else {
      summary = [
        nAtoms ? nAtoms + (nAtoms === 1 ? " atom" : " atoms") : "",
        nBonds ? nBonds + (nBonds === 1 ? " bond" : " bonds") : "",
        nOther ? nOther + " other" : ""
      ].filter(Boolean).join(", ") + " selected";

      if (nAtoms === list.length && nAtoms <= 4) {
        summary += ": " + list.map(function (i) { return selectionItemName(state, i); }).join(" – ");
      }
    }

    $("ortep-selection-summary").textContent = summary;

    if (!styleItems.length) {
      return;
    }

    list = styleItems;

    var display = ortep.displayOptions;
    var ovOf = function (item) {
      return (item.type === "atom" ? display.atomOverrides : display.bondOverrides)[item.key] || {};
    };

    var first = list[0];
    var firstOv = ovOf(first);
    var colorInput = $("ortep-selection-color");

    if (colorInput && document.activeElement !== colorInput) {
      colorInput.value = /^#[0-9a-f]{6}$/i.test(firstOv.color || "") ? firstOv.color : defaultColorFor(state, first);
    }

    var opacities = list.map(function (item) {
      var v = Number(ovOf(item).opacity);
      return isFinite(v) && ovOf(item).opacity !== undefined ? v : null;
    });
    var set = opacities.filter(function (v) { return v !== null; });
    var same = set.length === opacities.length && set.every(function (v) { return Math.abs(v - set[0]) < 1e-6; });
    var opacityInput = $("ortep-selection-opacity");
    var opacityValue = $("ortep-selection-opacity-value");

    if (opacityInput && document.activeElement !== opacityInput) {
      opacityInput.value = set.length ? set[0] : 1;
    }

    if (opacityValue) {
      opacityValue.textContent = !set.length ? "auto" : (same ? Math.round(set[0] * 100) + "%" : "mixed");
    }

    /* reflectance: only where a highlight is drawn */
    var glossGroup = $("ortep-selection-gloss-group");
    var fill = ortep.options.fillMode;

    if (glossGroup) {
      glossGroup.hidden = !(fill === "shaded" || fill === "toon");
    }

    var refls = list.map(function (item) {
      var raw = ovOf(item).reflectance;
      var v = Number(raw);
      return raw !== undefined && raw !== null && raw !== "" && isFinite(v) ? v : null;
    });
    var reflSet = refls.filter(function (v) { return v !== null; });
    var reflSame = reflSet.length === refls.length && reflSet.every(function (v) { return Math.abs(v - reflSet[0]) < 1e-6; });
    var reflInput = $("ortep-selection-reflectance");
    var reflValue = $("ortep-selection-reflectance-value");
    var styleRefl = nAtoms ? (ortep.options.reflectance != null ? ortep.options.reflectance : 1)
      : (ortep.options.bondReflectance != null ? ortep.options.bondReflectance : 1);

    if (reflInput && document.activeElement !== reflInput) {
      reflInput.value = reflSet.length ? reflSet[0] : styleRefl;
    }

    if (reflValue) {
      reflValue.textContent = !reflSet.length ? "auto" : (reflSame ? Math.round(reflSet[0] * 100) + "%" : "mixed");
    }

    /* line style: bonds only */
    var lineSelect = $("ortep-selection-line");

    if (lineSelect) {
      var bondItems = list.filter(function (i) { return i.type === "bond"; });
      var styles = bondItems.map(function (item) {
        var st = ovOf(item).style;
        return st === "solid" || st === "dashed" ? st : "auto";
      });
      var mixed = styles.some(function (st) { return st !== styles[0]; });

      lineSelect.disabled = !bondItems.length;
      lineSelect.querySelector("option[value=mixed]").hidden = !mixed;
      lineSelect.value = !bondItems.length ? "auto" : (mixed ? "mixed" : styles[0]);
    }

    var twoSelect = $("ortep-selection-two-colored");

    if (twoSelect) {
      var bondList = list.filter(function (i) { return i.type === "bond"; });
      var modes = bondList.map(function (item) {
        var tc = ovOf(item).twoColored;
        return tc === true ? "two" : (tc === false ? "one" : "auto");
      });
      var mixedModes = modes.some(function (m) { return m !== modes[0]; });

      twoSelect.disabled = !bondList.length;
      twoSelect.querySelector("option[value=mixed]").hidden = !mixedModes;
      twoSelect.value = !bondList.length ? "auto" : (mixedModes ? "mixed" : modes[0]);
    }

    var addBonds = $("ortep-selection-add-bonds");

    if (addBonds) {
      addBonds.disabled = !nAtoms;
    }
  }

  function refreshAfterSelectionEdit(state) {
    renderSvgOnly(state);
    renderOverrideTables(state);
    renderSelectedOverride(state);
  }

  function bindSelectionBar(state) {
    var colorInput = $("ortep-selection-color");
    var opacityInput = $("ortep-selection-opacity");
    var addBonds = $("ortep-selection-add-bonds");
    var clear = $("ortep-selection-clear");
    var reflInput = $("ortep-selection-reflectance");
    var lineSelect = $("ortep-selection-line");

    if (reflInput) {
      reflInput.addEventListener("input", function () {
        var v = Math.max(0, Math.min(1.5, Number(reflInput.value)));

        if (!isFinite(v)) {
          return;
        }

        selectionList(state).forEach(function (item) {
          overridesFor(state, item).reflectance = v;
        });
        refreshAfterSelectionEdit(state);
      });
    }


    if (lineSelect) {
      lineSelect.addEventListener("change", function () {
        var value = lineSelect.value;

        if (value === "mixed") {
          return;
        }

        selectionList(state).forEach(function (item) {
          if (item.type !== "bond") {
            return;
          }

          if (value === "auto") {
            clearOverrideProperty(state, item, "style");
          } else {
            overridesFor(state, item).style = value;
          }
        });
        refreshAfterSelectionEdit(state);
      });
    }

    if (colorInput) {
      colorInput.addEventListener("input", function () {
        selectionList(state).forEach(function (item) {
          var ov = overridesFor(state, item);

          ov.color = colorInput.value.toLowerCase();

          /* a bond with its own color is drawn in that one color */
          if (item.type === "bond" && ov.twoColored === true) {
            delete ov.twoColored;
          }
        });
        refreshAfterSelectionEdit(state);
      });
    }

    var twoSelect = $("ortep-selection-two-colored");

    if (twoSelect) {
      twoSelect.addEventListener("change", function () {
        var value = twoSelect.value;

        if (value === "mixed") {
          return;
        }

        selectionList(state).forEach(function (item) {
          if (item.type !== "bond") {
            return;
          }

          if (value === "auto") {
            clearOverrideProperty(state, item, "twoColored");
          } else if (value === "two") {
            overridesFor(state, item).twoColored = true;
            clearOverrideProperty(state, item, "color");
          } else {
            overridesFor(state, item).twoColored = false;
          }
        });
        refreshAfterSelectionEdit(state);
      });
    }

    /* one Reset: all individual settings of the selection except visibility */
    var resetAll = $("ortep-selection-reset");

    if (resetAll) {
      resetAll.addEventListener("click", function () {
        selectionList(state).forEach(function (item) {
          INDIVIDUAL_STYLE_PROPS.forEach(function (prop) {
            clearOverrideProperty(state, item, prop);
          });

          /* label moved by hand: automatic again */
          if (item.type === "atom") {
            clearOverrideProperty(state, item, "labelOffset");
          }
        });
        refreshAfterSelectionEdit(state);
      });
    }

    if (opacityInput) {
      opacityInput.addEventListener("input", function () {
        var v = Math.max(0.05, Math.min(1, Number(opacityInput.value) || 1));

        selectionList(state).forEach(function (item) {
          overridesFor(state, item).opacity = v;
        });
        refreshAfterSelectionEdit(state);
      });
    }


    if (addBonds) {
      addBonds.addEventListener("click", function () {
        var ortep = ensureState(state);
        var atomKeys = {};

        selectionList(state).forEach(function (item) {
          if (item.type === "atom") {
            atomKeys[item.key] = true;
          }
        });

        (ortep.fragment && ortep.fragment.bonds || []).forEach(function (bond) {
          if (atomKeys[bond.atom1Key] || atomKeys[bond.atom2Key]) {
            var item = { type: "bond", key: bondKey(bond) };

            if (selectionIndex(state, item) < 0) {
              selectionList(state).push(item);
            }
          }
        });

        applySelectionOverlay(state);
        renderSelectionBar(state);
      });
    }

    if (clear) {
      clear.addEventListener("click", function () {
        setSelection(state, []);
        applySelectionOverlay(state);
        renderSelectionBar(state);
      });
    }
  }

  function bindSvgSelection(state) {
    var svgBox = $("ortep-svg-output");

    if (!svgBox) {
      return;
    }

    svgBox.addEventListener("click", function (event) {
      var ortep = ensureState(state);

      if (!ortep.fragment || ortep.dragMoved) {
        return;
      }

      /*
        The item under the pointer is taken at mousedown (pressItem): the
        plot may have been redrawn in between, so event.target can be gone.
      */
      var press = ortep.pressItem || {};

      ortep.pressItem = null;

      var keyEl = function (attr, key) {
        return key ? { getAttribute: function () { return key; } } : null;
      };
      var atomEl = event.target.closest("[data-atom-key]") || keyEl("data-atom-key", press.atomKey);
      var bondEl = atomEl ? null : (event.target.closest("[data-bond-key]") || keyEl("data-bond-key", press.bondKey));
      var hbondEl = event.target.closest("[data-hbond-key]") || keyEl("data-hbond-key", press.hbondKey);

      var useCommand = event.ctrlKey || event.metaKey;
      var useShift = event.shiftKey;
      var useAlt = event.altKey && !useCommand && !useShift;

      /* "Add to selection": a plain click adds / removes like Alt-click */
      if (ortep.addToSelection && !useCommand && !useShift) {
        useAlt = true;
      }

      /* values in the plot and contact lines */
      var measureEl = event.target.closest("[data-measure-key]") || keyEl("data-measure-key", press.measureKey);
      var contactEl = atomEl || measureEl ? null : (event.target.closest("[data-contact-key]") || keyEl("data-contact-key", press.contactKey));

      if (measureEl || contactEl) {
        var otherItem = measureEl
          ? { type: "measure", key: measureEl.getAttribute("data-measure-key") }
          : { type: "contact", key: contactEl.getAttribute("data-contact-key") };

        if (useAlt) {
          toggleSelection(state, otherItem);
        } else {
          setSelection(state, [otherItem]);
        }

        ortep.selectedItem = null;
        applySelectionOverlay(state);
        renderSelectionBar(state);
        renderSelectedOverride(state);
        return;
      }

      /* Alt-click (Option-click): add to / remove from the selection */
      if (useAlt && (atomEl || bondEl)) {
        event.preventDefault();

        var altItem = atomEl
          ? { type: "atom", key: atomEl.getAttribute("data-atom-key") }
          : { type: "bond", key: bondEl.getAttribute("data-bond-key") };

        toggleSelection(state, altItem);
        ortep.selectedItem = { type: altItem.type, key: altItem.key };

        applySelectionOverlay(state);
        renderSelectionBar(state);
        renderSelectedOverride(state);
        return;
      }

      /* click on empty space: clear the selection */
      if (!atomEl && !bondEl && !hbondEl) {
        if (selectionList(state).length || ortep.selectedItem) {
          setSelection(state, []);
          ortep.selectedItem = null;
          applySelectionOverlay(state);
          renderSelectionBar(state);
          renderSelectedOverride(state);
        }
        return;
      }

      if (atomEl) {
        var atomKey = atomEl.getAttribute("data-atom-key");
        var atom = findAtomByKey(ortep.fragment, atomKey);

        if (!atom) {
          return;
        }

        ortep.selectedItem = {
          type: "atom",
          key: atomKey
        };

        if (useCommand && !useShift) {
          removeFromSelection(state, ortep.selectedItem);
        } else {
          setSelection(state, [ortep.selectedItem]);
        }

        applySelectionOverlay(state);
        renderSelectionBar(state);

        if (useShift && useCommand) {
          event.preventDefault();

          setAttachedHydrogenVisibility(state, atom, true);

          renderSvgOnly(state);
          renderOverrideTables(state);
          renderSelectedOverride(state);
          return;
        }

        if (useShift) {
          event.preventDefault();

          ortep.displayOptions.atomOverrides[atomKey] =
            ortep.displayOptions.atomOverrides[atomKey] || {};

          ortep.displayOptions.atomOverrides[atomKey].label =
            atomEffectivelyLabelled(state, atom) ? false : true;

          renderSvgOnly(state);
          renderOverrideTables(state);
          renderSelectedOverride(state);
          return;
        }

        if (useCommand) {
          event.preventDefault();

          ortep.displayOptions.atomOverrides[atomKey] =
            ortep.displayOptions.atomOverrides[atomKey] || {};

          ortep.displayOptions.atomOverrides[atomKey].show = false;

          renderSvgOnly(state);
          renderOverrideTables(state);
          renderSelectedOverride(state);
          return;
        }

        renderSelectedOverride(state);
        return;
      }

      if (hbondEl) {
        var selectedHydrogenBondKey = hbondEl.getAttribute("data-hbond-key");

        ortep.selectedItem = {
          type: "hbond",
          key: selectedHydrogenBondKey
        };

        setSelection(state, []);
        applySelectionOverlay(state);
        renderSelectionBar(state);

        if (useCommand) {
          event.preventDefault();

          removeAddedHydrogenBond(state, selectedHydrogenBondKey);
          saveCurrentHydrogenBonds(state);
          ortep.selectedItem = null;

          renderSvgOnly(state);
          renderSelectedOverride(state);
          return;
        }

        renderSelectedOverride(state);
        return;
      }

      if (bondEl) {
        var selectedBondKey = bondEl.getAttribute("data-bond-key");

        ortep.selectedItem = {
          type: "bond",
          key: selectedBondKey
        };

        if (useCommand) {
          removeFromSelection(state, ortep.selectedItem);
        } else {
          setSelection(state, [ortep.selectedItem]);
        }

        applySelectionOverlay(state);
        renderSelectionBar(state);

        if (useCommand) {
          event.preventDefault();

          ortep.displayOptions.bondOverrides[selectedBondKey] =
            ortep.displayOptions.bondOverrides[selectedBondKey] || {};

          ortep.displayOptions.bondOverrides[selectedBondKey].show = false;

          renderSvgOnly(state);
          renderOverrideTables(state);
          renderSelectedOverride(state);
          return;
        }

        renderSelectedOverride(state);
      }
    });

    svgBox.addEventListener("contextmenu", function (event) {
      if (
        event.target.closest("[data-atom-key]") ||
        event.target.closest("[data-bond-key]") ||
        event.target.closest("[data-hbond-key]")
      ) {
        event.preventDefault();
      }
    });
  }

  /* -------------------------------------------------
     Contacts, own bonds and measurements in the plot

     Contacts and own bonds are the app's added distances
     (state.addedDistances, Interatomic Distances tab, report):
       item.ortep       "off" (default) | "contact" (dashed line) | "bond"
                        (solid bond, part of the molecule)
       item.ortepValue  value at the line
     Atom B lies at item.operation relative to atom A in the asymmetric unit.

     ORTEP-only (orientation-free, saved in project files):
       ortep.measurements   [{ id, type: "bond" | "angle", keys }]
       ortep.measureOffsets { key: { x, y } } texts moved by hand (Å)
     ------------------------------------------------- */

  var renderAllCallback = null;

  function addedDistanceItems(state) {
    if (!Array.isArray(state.addedDistances)) {
      state.addedDistances = [];
    }

    return state.addedDistances;
  }

  /* atom labels of an added distance (older items only have the text) */
  function addedDistanceAtoms(state, item) {
    if (item.atomA && item.atomB) {
      return { a: item.atomA, b: item.atomB };
    }

    var model = ensureState(state).model;
    var parts = String(item.atomsText || "").split("...");

    if (parts.length !== 2) {
      return null;
    }

    var a = parts[0].trim();
    var b = parts[1].trim();

    if (model && model.atomByLabel) {
      while (b && !model.atomByLabel[b]) {
        b = b.slice(0, -1);
      }
    }

    if (!a || !b) {
      return null;
    }

    item.atomA = a;
    item.atomB = b;
    return { a: a, b: b };
  }

  function addedDistanceAffine(item) {
    return CIFLord.OrtepSvg.affineFromOperation(item.operation || "x,y,z");
  }

  function ortepModeOf(item) {
    return item && (item.ortep === "contact" || item.ortep === "bond") ? item.ortep : "off";
  }

  /* own bonds are model bonds: they join molecules and are drawn as bonds */
  function syncCustomBonds(state) {
    var ortep = ensureState(state);
    var model = ortep.model;

    if (!model) {
      return "";
    }

    model.bonds = (model.bonds || []).filter(function (bond) {
      return !bond.custom;
    });

    var sig = [];

    addedDistanceItems(state).forEach(function (item) {
      if (ortepModeOf(item) !== "bond") {
        return;
      }

      var atomsAB = addedDistanceAtoms(state, item);

      if (!atomsAB || !model.atomByLabel[atomsAB.a] || !model.atomByLabel[atomsAB.b]) {
        return;
      }

      model.bonds.push({
        id: "added-" + item.id,
        atom1Label: atomsAB.a,
        atom2Label: atomsAB.b,
        sym1Code: "",
        sym2Code: "",
        sym2Affine: addedDistanceAffine(item),
        value: item.value || "",
        distance: Number(item.numericalValue),
        custom: true
      });

      sig.push(atomsAB.a + ">" + atomsAB.b + "@" + (item.operation || ""));
    });

    return sig.sort().join(";");
  }

  function structureSignature(state) {
    var bondsSig = addedDistanceItems(state).filter(function (item) {
      return ortepModeOf(item) === "bond";
    }).map(function (item) {
      return item.id + "@" + item.operation;
    }).sort().join(";");

    return { bonds: bondsSig, all: bondsSig };
  }

  function contactsSignature(state) {
    return JSON.stringify(contactsForPlot(state).map(function (c) {
      return [c.id, c.atomA, c.atomB, c.line, c.valueText];
    }));
  }

  /*
    After a change of added distances: rebuild the molecule when own bonds
    changed (the view is kept), otherwise
    just redraw.
  */
  function refreshContacts(state) {
    var ortep = ensureState(state);

    if (!ortep.initialized || !ortep.model || !ortep.fragment) {
      return;
    }

    var sig = structureSignature(state);
    var csig = contactsSignature(state);

    if (sig.all !== ortep.structureSig) {
      if (sig.bonds !== ortep.customBondSig) {
        var startLabel = currentStartLabel(state);

        syncCustomBonds(state);
        ortep.customBondSig = sig.bonds;
        ortep.components = buildBondComponents(ortep.model);

        /* keep the molecule: the component that contains the start atom */
        var keep = ortep.components.filter(function (component) {
          return component.atomLabels.indexOf(startLabel) >= 0;
        })[0];

        if (keep) {
          ortep.options.componentId = keep.id;
        }

        fillComponentSelect(state);
      }

      ortep.structureSig = sig.all;
      ortep.contactsSig = csig;
      renderFragment(state, { keepView: true });
      return;
    }

    if (csig !== ortep.contactsSig) {
      ortep.contactsSig = csig;
      renderSvgOnly(state);
    }
  }

  function notifyAddedDistancesChanged(state) {
    if (typeof renderAllCallback === "function") {
      /* renderAll redraws the other tabs and calls renderShell -> refreshContacts */
      renderAllCallback();
    } else {
      refreshContacts(state);
    }
  }

  function formatValueUnit(value, unit) {
    value = String(value || "").trim();
    return value ? value + (unit === "°" ? "°" : " " + unit) : "";
  }

  function contactsForPlot(state) {
    var list = [];

    addedDistanceItems(state).forEach(function (item) {
      var mode = ortepModeOf(item);

      if (mode === "off") {
        return;
      }

      var atomsAB = addedDistanceAtoms(state, item);

      if (!atomsAB) {
        return;
      }

      var line = mode === "contact";
      var valueText = item.ortepValue ? formatValueUnit(item.value, "Å") : "";

      if (!line && !valueText) {
        return;
      }

      list.push({
        id: item.id,
        atomA: atomsAB.a,
        atomB: atomsAB.b,
        T: addedDistanceAffine(item),
        line: line,
        valueText: valueText
      });
    });

    return list;
  }

  var cifAngleCache = { parsed: null, list: [] };

  function cifAngles(state) {
    if (cifAngleCache.parsed === state.parsedCif) {
      return cifAngleCache.list;
    }

    var list = [];
    var loop = state.parsedCif && CIFLord.Parser && CIFLord.Parser.findLoopContaining
      ? CIFLord.Parser.findLoopContaining(state.parsedCif, "_geom_angle_atom_site_label_1")
      : null;

    if (loop) {
      var idx = function (name) {
        return loop.headers ? loop.headers.indexOf(name) : -1;
      };
      var i1 = idx("_geom_angle_atom_site_label_1");
      var i2 = idx("_geom_angle_atom_site_label_2");
      var i3 = idx("_geom_angle_atom_site_label_3");
      var iv = idx("_geom_angle");

      if (i1 >= 0 && i2 >= 0 && i3 >= 0 && iv >= 0) {
        loop.rows.forEach(function (row) {
          var v = String(row[iv] || "");
          var num = parseFloat(v);

          if (isFinite(num)) {
            list.push({ a: row[i1], v: row[i2], c: row[i3], value: v, num: num });
          }
        });
      }
    }

    cifAngleCache = { parsed: state.parsedCif, list: list };
    return list;
  }

  function measuredAngle(A, V, C) {
    var u = [A.cart[0] - V.cart[0], A.cart[1] - V.cart[1], A.cart[2] - V.cart[2]];
    var w = [C.cart[0] - V.cart[0], C.cart[1] - V.cart[1], C.cart[2] - V.cart[2]];
    var lu = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
    var lw = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);

    if (!lu || !lw) {
      return NaN;
    }

    var cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (lu * lw);

    return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  }

  /* text of a measurement: the CIF value with e.s.d. when it matches */
  function measurementText(state, m) {
    var fragment = ensureState(state).fragment;
    var list = (m.keys || []).map(function (k) {
      return findAtomByKey(fragment, k);
    });

    if (list.some(function (a) { return !a; })) {
      return "";
    }

    if (m.type === "bond") {
      var bond = findBondByKey(fragment, [m.keys[0], m.keys[1]].sort().join("::"));

      if (bond && bond.cifValue) {
        return formatValueUnit(bond.cifValue, "Å");
      }

      var d = Math.sqrt(
        Math.pow(list[0].cart[0] - list[1].cart[0], 2) +
        Math.pow(list[0].cart[1] - list[1].cart[1], 2) +
        Math.pow(list[0].cart[2] - list[1].cart[2], 2)
      );

      return formatValueUnit(d.toFixed(3), "Å");
    }

    if (m.type === "angle") {
      var value = measuredAngle(list[0], list[1], list[2]);

      if (!isFinite(value)) {
        return "";
      }

      var a = list[0].sourceLabel;
      var v = list[1].sourceLabel;
      var c = list[2].sourceLabel;
      var match = cifAngles(state).filter(function (row) {
        return row.v === v &&
          ((row.a === a && row.c === c) || (row.a === c && row.c === a)) &&
          Math.abs(row.num - value) < 0.05;
      })[0];

      return formatValueUnit(match ? match.value : value.toFixed(1), "°");
    }

    return "";
  }

  function measurementsForPlot(state) {
    var ortep = ensureState(state);

    return (ortep.measurements || []).map(function (m) {
      return { id: m.id, type: m.type, keys: m.keys, text: measurementText(state, m) };
    }).filter(function (m) {
      return !!m.text;
    });
  }

  function newId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(16).slice(2, 7);
  }

  /*
    Symmetry operation of atom instance b relative to atom instance a, as
    (operation id of the CIF list, translation code) for the distance
    calculation of the Interatomic Distances tab.
  */
  function relativeSymmetry(state, a, b) {
    var S = CIFLord.OrtepSvg;
    var Ta = a.transform || S.identityTransform();
    var Tb = b.transform || S.identityTransform();

    return symOpAndCodeForAffine(state, S.composeAffine(S.inverseAffine(Ta), Tb));
  }

  /* CIF code "n_klm" (or "." / "") -> affine, with the CIF operation list */
  function affineFromCifCode(state, code) {
    var S = CIFLord.OrtepSvg;

    code = String(code || "").trim();

    if (!code || code === "." || code === "1_555" || code === "555") {
      return S.identityTransform();
    }

    var parts = code.split("_");
    var op = (state.symmetryOps || []).filter(function (o) {
      return String(o.id) === parts[0];
    })[0];

    if (!op) {
      return null;
    }

    var T = S.affineFromOperation(op.operation);
    var tr = parts[1] || "555";

    T.t = [0, 1, 2].map(function (k) {
      return T.t[k] + (parseInt(tr.charAt(k) || "5", 10) - 5);
    });

    return T;
  }

  function symOpAndCodeForAffine(state, Trel) {
    var S = CIFLord.OrtepSvg;
    var ops = state.symmetryOps || [];

    for (var i = 0; i < ops.length; i++) {
      var T = S.affineFromOperation(ops[i].operation);
      var same = true;

      for (var r = 0; r < 3 && same; r++) {
        for (var c = 0; c < 3; c++) {
          if (Math.abs(T.R[r][c] - Trel.R[r][c]) > 1e-6) {
            same = false;
            break;
          }
        }
      }

      if (!same) {
        continue;
      }

      var shift = [0, 1, 2].map(function (k) {
        return Trel.t[k] - T.t[k];
      });

      if (shift.every(function (v) { return Math.abs(v - Math.round(v)) < 1e-4; })) {
        var code = shift.map(function (v) {
          return String(5 + Math.round(v));
        }).join("");

        if (/^[0-9]{3}$/.test(code)) {
          return { symOpId: String(ops[i].id), code: code };
        }
      }
    }

    return null;
  }

  function normalizedOperation(op) {
    return String(op || "x,y,z").toLowerCase().replace(/\s+/g, "");
  }

  function findAddedDistance(state, atomA, atomB, operation) {
    var S = CIFLord.OrtepSvg;
    var T = S.affineFromOperation(operation || "x,y,z");
    var Tinv = S.inverseAffine(T);
    var sig = JSON.stringify(T.R) + JSON.stringify(T.t.map(function (v) { return Math.round(v * 1e4); }));
    var sigInv = JSON.stringify(Tinv.R) + JSON.stringify(Tinv.t.map(function (v) { return Math.round(v * 1e4); }));

    return addedDistanceItems(state).filter(function (item) {
      var ab = addedDistanceAtoms(state, item);

      if (!ab) {
        return false;
      }

      var Ti = addedDistanceAffine(item);
      var sigI = JSON.stringify(Ti.R) + JSON.stringify(Ti.t.map(function (v) { return Math.round(v * 1e4); }));

      return (ab.a === atomA && ab.b === atomB && sigI === sig) ||
        (ab.a === atomB && ab.b === atomA && sigI === sigInv);
    })[0] || null;
  }

  /*
    Adds (or updates) an added distance between two drawn atoms.
    mode: "contact" | "bond"; withValue: value at the line.
  */
  function addDistanceBetween(state, a, b, mode, withValue) {
    var rel = relativeSymmetry(state, a, b);

    if (!rel || !CIFLord.Core || !CIFLord.Core.calculateInteratomicDistance) {
      setText("ortep-settings-status", "The symmetry relation of the two atoms could not be found.", "hint error");
      return null;
    }

    var res = CIFLord.Core.calculateInteratomicDistance(state, {
      atomA: a.sourceLabel,
      atomB: b.sourceLabel,
      symOpId: rel.symOpId,
      code: rel.code
    });

    return addDistanceFromResult(state, res, mode, withValue);
  }

  function addDistanceFromResult(state, res, mode, withValue) {
    if (!res) {
      return null;
    }

    var item = findAddedDistance(state, res.atomA, res.atomB, res.operation);

    if (!item) {
      item = CIFLord.UI && CIFLord.UI.makeAddedDistance
        ? CIFLord.UI.makeAddedDistance(state, res)
        : {
            id: newId("d"),
            source: "calculated",
            kind: "distance",
            atomsHtml: escapeHtml(res.atomA + "..." + res.atomB),
            atomsText: res.atomA + "..." + res.atomB,
            value: res.value,
            numericalValue: res.distance,
            esd: res.esd,
            report: true,
            average: true,
            symRefs: [],
            operation: res.operation
          };

      item.atomA = res.atomA;
      item.atomB = res.atomB;
      item.operation = item.operation || res.operation || "";
      addedDistanceItems(state).push(item);
    }

    if (mode) {
      item.ortep = mode;
    }

    if (withValue !== undefined) {
      item.ortepValue = !!withValue;
    }

    return item;
  }

  function addedDistanceById(state, id) {
    return addedDistanceItems(state).filter(function (item) {
      return item.id === id;
    })[0] || null;
  }

  function removeAddedDistance(state, id) {
    state.addedDistances = addedDistanceItems(state).filter(function (item) {
      return item.id !== id;
    });
  }

  /* -------- actions of the selection bar -------- */

  function hydrogenNeighbors(fragment, atom) {
    var byKey = {};

    (fragment.atoms || []).forEach(function (a) {
      byKey[a.key] = a;
    });

    var out = {};

    (fragment.bonds || []).forEach(function (bond) {
      var other = bond.atom1Key === atom.key ? bond.atom2Key : (bond.atom2Key === atom.key ? bond.atom1Key : "");

      if (other && byKey[other] && byKey[other].element === "H") {
        out[other] = byKey[other];
      }
    });

    (fragment.atoms || []).forEach(function (a) {
      if (a.element === "H" && a.attachedToAtomKey === atom.key) {
        out[a.key] = a;
      }
    });

    return Object.keys(out).map(function (k) {
      return out[k];
    });
  }

  function hiddenCount(state) {
    var display = ensureState(state).displayOptions;
    var count = 0;

    [display.atomOverrides, display.bondOverrides].forEach(function (store) {
      Object.keys(store || {}).forEach(function (k) {
        if (store[k] && store[k].show === false) {
          count++;
        }
      });
    });

    return count;
  }

  function contactIdOfMeasureKey(key) {
    return String(key || "").indexOf("c|") === 0 ? String(key).split("|")[1] : "";
  }

  function measurementIdOfMeasureKey(key) {
    return String(key || "").indexOf("m|") === 0 ? String(key).slice(2) : "";
  }

  function selectionActions(state) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment;
    var list = selectionList(state);
    var atomsSel = list.filter(function (i) { return i.type === "atom"; });
    var bondsSel = list.filter(function (i) { return i.type === "bond"; });
    var contactsSel = list.filter(function (i) { return i.type === "contact"; });
    var measuresSel = list.filter(function (i) { return i.type === "measure"; });
    var actions = [];
    var add = function (id, text, title) {
      actions.push({ id: id, text: text, title: title || "" });
    };

    if (!fragment) {
      return actions;
    }

    if (list.length === 1 && atomsSel.length === 1) {
      var atom = findAtomByKey(fragment, atomsSel[0].key);

      if (atom) {
        add("label", atomEffectivelyLabelled(state, atom) ? "Label off" : "Label on");

        var hs = hydrogenNeighbors(fragment, atom);

        if (hs.length) {
          var anyHidden = hs.some(function (h) { return !atomIsVisibleInOrtep(state, h); });
          add(anyHidden ? "show-h" : "hide-h", anyHidden ? "Show H" : "Hide H", "H atoms bonded to this atom");
        }

        add("hide", "Hide", "Hide the atom (Ctrl/Cmd-click)");
      }
    }

    if (atomsSel.length > 1 && atomsSel.length === list.length) {
      if (atomsSel.length === 2) {
        add("distance", "Distance", "Dashed line with the distance (added distance, also in the report)");
        add("contact", "Contact", "Dashed line (added distance, also in the report)");
        add("bond", "Bond", "Solid bond, joins the molecules (added distance, also in the report)");
      }

      if (atomsSel.length === 3) {
        add("angle", "Angle", "Angle at the middle atom (click order), shown in the plot");
      }

      add("labels-on", "Labels on");
      add("labels-off", "Labels off");
      add("hide", "Hide");
    }

    if (bondsSel.length === 1 && list.length === 1) {
      var bond = findBondByKey(fragment, bondsSel[0].key);
      var own = bond && String(bond.sourceBondId || "").indexOf("added-") === 0
        ? addedDistanceById(state, String(bond.sourceBondId).slice(6))
        : null;

      if (own) {
        add("own-value", own.ortepValue ? "Value off" : "Value on", "Distance at the bond");
        add("own-contact", "As contact", "Draw as dashed contact instead");
        add("own-off", "Hide in plot", "Not drawn; the distance stays in the list and the report");
        add("own-delete", "Delete", "Remove the added distance");
      } else if (bond) {
        var keys = [bond.atom1Key, bond.atom2Key].sort();
        var shown = (ortep.measurements || []).some(function (m) {
          return m.type === "bond" && m.keys.slice().sort().join("::") === keys.join("::");
        });

        add(shown ? "bond-value-off" : "bond-value", shown ? "Distance off" : "Distance", "Bond length (CIF value) at the bond");
        add("hide", "Hide", "Hide the bond (Ctrl/Cmd-click)");
      }
    } else if (bondsSel.length > 1 && bondsSel.length === list.length) {
      add("hide", "Hide");
    }

    if (contactsSel.length === 1 && list.length === 1) {
      var item = addedDistanceById(state, contactsSel[0].key);

      if (item) {
        add("contact-value", item.ortepValue ? "Value off" : "Value on", "Distance at the line");
        add("contact-bond", "As bond", "Draw as solid bond (joins the molecules)");
        add("contact-off", "Hide in plot", "Not drawn; the distance stays in the list and the report");
        add("contact-delete", "Delete", "Remove the added distance");
      }
    }

    if (measuresSel.length === 1 && list.length === 1) {
      add("measure-delete", "Remove", "Remove this value from the plot");
    }

    return actions;
  }

  function runSelectionAction(state, action) {
    var ortep = ensureState(state);
    var fragment = ortep.fragment;
    var list = selectionList(state).slice();
    var atomsSel = list.filter(function (i) { return i.type === "atom"; }).map(function (i) {
      return findAtomByKey(fragment, i.key);
    }).filter(Boolean);
    var overrides = ortep.displayOptions.atomOverrides;
    var redraw = true;

    function atomOv(key) {
      overrides[key] = overrides[key] || {};
      return overrides[key];
    }

    switch (action) {
      case "label":
        atomsSel.forEach(function (atom) {
          atomOv(atom.key).label = atomEffectivelyLabelled(state, atom) ? false : true;
        });
        break;

      case "labels-on":
      case "labels-off":
        atomsSel.forEach(function (atom) {
          atomOv(atom.key).label = action === "labels-on";
        });
        break;

      case "show-h":
      case "hide-h":
        atomsSel.forEach(function (atom) {
          hydrogenNeighbors(fragment, atom).forEach(function (h) {
            atomOv(h.key).show = action === "show-h";
          });
        });
        break;

      case "hide":
        list.forEach(function (item) {
          if (item.type === "atom") {
            atomOv(item.key).show = false;
          } else if (item.type === "bond") {
            ortep.displayOptions.bondOverrides[item.key] = ortep.displayOptions.bondOverrides[item.key] || {};
            ortep.displayOptions.bondOverrides[item.key].show = false;
          }
        });
        setSelection(state, []);
        break;

      case "distance":
      case "contact":
      case "bond":
        if (atomsSel.length === 2 && addDistanceBetween(state, atomsSel[0], atomsSel[1], action === "bond" ? "bond" : "contact", action === "distance")) {
          setSelection(state, []);
          notifyAddedDistancesChanged(state);
        }
        redraw = false;
        break;

      case "angle":
        if (atomsSel.length === 3) {
          ortep.measurements = ortep.measurements || [];
          ortep.measurements.push({ id: newId("m"), type: "angle", keys: atomsSel.map(function (a) { return a.key; }) });
          setSelection(state, []);
        }
        break;

      case "bond-value":
      case "bond-value-off":
        var bond = findBondByKey(fragment, list[0].key);

        if (bond) {
          var keys = [bond.atom1Key, bond.atom2Key].sort().join("::");

          ortep.measurements = (ortep.measurements || []).filter(function (m) {
            return !(m.type === "bond" && m.keys.slice().sort().join("::") === keys);
          });

          if (action === "bond-value") {
            ortep.measurements.push({ id: newId("m"), type: "bond", keys: [bond.atom1Key, bond.atom2Key] });
          }
        }
        break;

      case "own-value":
      case "own-contact":
      case "own-off":
      case "own-delete":
      case "contact-value":
      case "contact-bond":
      case "contact-off":
      case "contact-delete":
        var id = list[0].type === "contact"
          ? list[0].key
          : String((findBondByKey(fragment, list[0].key) || {}).sourceBondId || "").slice(6);
        var item = addedDistanceById(state, id);

        if (item) {
          if (/value$/.test(action)) {
            item.ortepValue = !item.ortepValue;
          } else if (action === "own-contact") {
            item.ortep = "contact";
          } else if (action === "contact-bond") {
            item.ortep = "bond";
          } else if (/off$/.test(action)) {
            item.ortep = "off";
          } else if (/delete$/.test(action)) {
            removeAddedDistance(state, id);
          }

          if (!/value$/.test(action)) {
            setSelection(state, []);
          }

          notifyAddedDistancesChanged(state);
        }
        redraw = false;
        break;

      case "measure-delete":
        var key = list[0].key;
        var contactId = contactIdOfMeasureKey(key);

        if (contactId) {
          var c = addedDistanceById(state, contactId);

          if (c) {
            c.ortepValue = false;
            notifyAddedDistancesChanged(state);
          }
          redraw = false;
        } else {
          var mid = measurementIdOfMeasureKey(key);

          ortep.measurements = (ortep.measurements || []).filter(function (m) {
            return m.id !== mid;
          });
        }

        if (ortep.measureOffsets) {
          delete ortep.measureOffsets[key];
        }

        setSelection(state, []);
        break;
    }

    if (redraw) {
      refreshAfterSelectionEdit(state);
    }

    applySelectionOverlay(state);
    renderSelectionBar(state);
  }

  function renderSelectionActions(state) {
    var box = $("ortep-selection-actions");

    if (!box) {
      return;
    }

    var actions = selectionActions(state);

    box.innerHTML = actions.map(function (a) {
      return "<button type=\"button\" data-selection-action=\"" + escapeHtml(a.id) + "\"" +
        (a.title ? " title=\"" + escapeHtml(a.title) + "\"" : "") + ">" + escapeHtml(a.text) + "</button>";
    }).join("");
    box.hidden = !actions.length;
  }

  function bindAddToSelection(state) {
    var box = $("ortep-opt-add-to-selection");

    if (box) {
      box.addEventListener("change", function () {
        ensureState(state).addToSelection = box.checked;
      });
    }
  }

  function bindSelectionActions(state) {
    var box = $("ortep-selection-actions");
    var showHidden = $("ortep-btn-show-hidden");

    if (box) {
      box.addEventListener("click", function (event) {
        var button = event.target.closest("[data-selection-action]");

        if (button) {
          runSelectionAction(state, button.getAttribute("data-selection-action"));
        }
      });
    }

    if (showHidden) {
      showHidden.addEventListener("click", function () {
        var display = ensureState(state).displayOptions;

        [display.atomOverrides, display.bondOverrides].forEach(function (store) {
          Object.keys(store || {}).forEach(function (k) {
            if (store[k] && store[k].show === false) {
              delete store[k].show;

              if (!Object.keys(store[k]).length) {
                delete store[k];
              }
            }
          });
        });

        refreshAfterSelectionEdit(state);
        renderSelectionBar(state);
      });
    }
  }

  /* -------------------------------------------------
     Undo / redo / reset of the plot

     A snapshot holds everything the plot shows: style settings (without
     the export preferences PNG size and background, and without the
     automatic drawing scale), the applied profile, atom/bond overrides
     (colors, opacity, hidden items, label positions ...), the molecule and
     expansion limits, the added H-bonds and the orientation. After every
     redraw the snapshot is compared with the last one; changes within
     0.5 s form one step (a slider pull, one rotation). Up to 20 steps; the
     history starts again with every structure and is not saved in
     project files.
     ------------------------------------------------- */

  var HISTORY_LIMIT = 20;
  var HISTORY_DELAY = 500;

  function historyOf(state) {
    var ortep = ensureState(state);

    if (!ortep.history) {
      ortep.history = { undo: [], redo: [], current: null, timer: null };
    }

    return ortep.history;
  }

  function historySnapshot(state) {
    var ortep = ensureState(state);
    var settings = collectSettings(state);

    delete settings.pngScale;
    delete settings.plotBackground;

    if (!settings.fixedDrawingScale) {
      delete settings.projectionScale;
    }

    var view = ortep.viewState;

    return {
      settings: settings,
      /* with the profile's own settings, so "modified" stays right after undo */
      profile: appliedProfile ? JSON.parse(JSON.stringify(appliedProfile)) : null,
      componentId: ortep.options.componentId || "",
      expansion: {
        maxAtoms: ortep.options.maxAtoms,
        maxRadius: ortep.options.maxRadius,
        maxDepth: ortep.options.maxDepth
      },
      atomOverrides: JSON.parse(JSON.stringify(ortep.displayOptions.atomOverrides || {})),
      bondOverrides: JSON.parse(JSON.stringify(ortep.displayOptions.bondOverrides || {})),
      hydrogenBonds: JSON.parse(JSON.stringify(ortep.addedHydrogenBonds || [])),
      diamondSelected: ortep.diamond ? ortep.diamond.selected : null,
      measurements: JSON.parse(JSON.stringify(ortep.measurements || [])),
      measureOffsets: JSON.parse(JSON.stringify(ortep.measureOffsets || {})),
      /* contacts and own bonds are added distances (shared with the Distances tab) */
      addedDistances: JSON.parse(JSON.stringify(state.addedDistances || [])),
      view: view && view.view
        ? {
            view: { x: view.view.x.slice(), y: view.view.y.slice(), z: view.view.z.slice() },
            center: (view.center || [0, 0, 0]).slice()
          }
        : null
    };
  }

  function scheduleHistoryCheck(state) {
    var ortep = ensureState(state);
    var history = historyOf(state);

    updateHistoryButtons(state);

    if (ortep.historyRestoring || !ortep.fragment) {
      return;
    }

    clearTimeout(history.timer);
    history.timer = setTimeout(function () {
      commitHistory(state);
    }, HISTORY_DELAY);
  }

  function commitHistory(state) {
    var ortep = ensureState(state);
    var history = historyOf(state);

    history.timer = null;

    if (ortep.historyRestoring || !ortep.fragment || !ortep.viewState) {
      return;
    }

    /* not in the middle of a rotation or a label drag */
    if (ortep.dragging || ortep.labelDrag) {
      scheduleHistoryCheck(state);
      return;
    }

    var snap = historySnapshot(state);
    var key = JSON.stringify(snap);

    if (!history.current) {
      history.current = { snap: snap, key: key };
      updateHistoryButtons(state);
      return;
    }

    if (key === history.current.key) {
      return;
    }

    history.undo.push(history.current);

    if (history.undo.length > HISTORY_LIMIT) {
      history.undo.shift();
    }

    history.redo = [];
    history.current = { snap: snap, key: key };
    updateHistoryButtons(state);
  }

  function restoreSnapshot(state, snap) {
    var ortep = ensureState(state);

    if (!ortep.model || !snap) {
      return;
    }

    ortep.historyRestoring = true;

    try {
      var previousAddH = ortep.options.addMissingHydrogenAtoms;
      var exp = snap.expansion || {};
      var fragmentChanged =
        (snap.componentId || "") !== (ortep.options.componentId || "") ||
        exp.maxAtoms !== ortep.options.maxAtoms ||
        exp.maxRadius !== ortep.options.maxRadius ||
        exp.maxDepth !== ortep.options.maxDepth;

      applySettingsToOptions(ortep.options, snap.settings);
      fragmentChanged = fragmentChanged || previousAddH !== ortep.options.addMissingHydrogenAtoms;

      ortep.measurements = JSON.parse(JSON.stringify(snap.measurements || []));
      ortep.measureOffsets = JSON.parse(JSON.stringify(snap.measureOffsets || {}));

      if (Array.isArray(snap.addedDistances)) {
        state.addedDistances = JSON.parse(JSON.stringify(snap.addedDistances));
      }

      var newSig = structureSignature(state);

      if (newSig.bonds !== ortep.customBondSig) {
        syncCustomBonds(state);
        ortep.customBondSig = newSig.bonds;
        ortep.components = buildBondComponents(ortep.model);
        fragmentChanged = true;
      }

      if (newSig.all !== ortep.structureSig) {
        fragmentChanged = true;
      }

      ortep.options.maxAtoms = exp.maxAtoms;
      ortep.options.maxRadius = exp.maxRadius;
      ortep.options.maxDepth = exp.maxDepth;

      appliedProfile = snap.profile ? JSON.parse(JSON.stringify(snap.profile)) : null;

      try {
        if (appliedProfile) {
          window.localStorage.setItem(APPLIED_PROFILE_KEY, JSON.stringify(appliedProfile));
        } else {
          window.localStorage.removeItem(APPLIED_PROFILE_KEY);
        }
      } catch (e) {
        /* storage unavailable */
      }

      saveSettingsNow(state);

      if (fragmentChanged) {
        saveCurrentHydrogenBonds(state);
        ortep.options.componentId = snap.componentId || "";
        fillComponentSelect(state);
        writeStateToControls(state);
        renderFragment(state);
      }

      ortep.displayOptions.atomOverrides = JSON.parse(JSON.stringify(snap.atomOverrides || {}));
      ortep.displayOptions.bondOverrides = JSON.parse(JSON.stringify(snap.bondOverrides || {}));
      ortep.addedHydrogenBonds = JSON.parse(JSON.stringify(snap.hydrogenBonds || []));
      saveCurrentHydrogenBonds(state);

      if (ortep.diamond && snap.diamondSelected !== null && snap.diamondSelected !== undefined) {
        ortep.diamond.selected = snap.diamondSelected;
      }

      if (snap.view && ortep.viewState) {
        ortep.viewState.view = JSON.parse(JSON.stringify(snap.view.view));
        ortep.viewState.center = snap.view.center.slice();
      }

      writeStateToControls(state);
      updateProfileIndicator(state);
      renderOverrideTables(state);
      renderSelectedOverride(state);
      renderSvgOnly(state);
    } finally {
      ortep.historyRestoring = false;
    }
  }

  /* added distances are shared with the Interatomic Distances tab and the report */
  function refreshOtherTabs(state) {
    if (typeof renderAllCallback === "function") {
      var ortep = ensureState(state);

      ortep.historyRestoring = true;

      try {
        renderAllCallback();
      } finally {
        ortep.historyRestoring = false;
      }
    }
  }

  function undoPlot(state) {
    var history = historyOf(state);

    commitHistory(state);

    if (!history.undo.length) {
      return;
    }

    history.redo.push(history.current);
    history.current = history.undo.pop();
    restoreSnapshot(state, history.current.snap);
    refreshOtherTabs(state);
    history.current = { snap: historySnapshot(state), key: JSON.stringify(historySnapshot(state)) };
    updateHistoryButtons(state);
  }

  function redoPlot(state) {
    var history = historyOf(state);

    commitHistory(state);

    if (!history.redo.length) {
      return;
    }

    history.undo.push(history.current);
    history.current = history.redo.pop();
    restoreSnapshot(state, history.current.snap);
    refreshOtherTabs(state);
    history.current = { snap: historySnapshot(state), key: JSON.stringify(historySnapshot(state)) };
    updateHistoryButtons(state);
  }

  /*
    Reset to the chosen standard: the applied profile (for a Diamond
    document the chosen Diamond picture, with its probability), individual
    colors / opacity / reflectance / line style / two-colored / label
    visibility and label positions removed, orientation as at the start
    (the Diamond view or the automatic one). Hidden atoms and bonds and
    added H-bonds stay. One undo step.
  */
  function resetPlotToStandard(state) {
    var ortep = ensureState(state);

    if (!ortep.model || !ortep.fragment) {
      return;
    }

    commitHistory(state);

    var settings = {};
    var name = "defaults";
    var diamondPicture = null;
    var info = ortep.diamond;

    if (info && Array.isArray(info.pictures)) {
      diamondPicture = info.pictures.filter(function (p) {
        return p.index === info.selected;
      })[0] || null;
    }

    if (appliedProfile && appliedProfile.value.indexOf("builtin:") === 0 && BUILTIN_PROFILES[appliedProfile.value.slice(8)]) {
      var key = appliedProfile.value.slice(8);

      settings = diamondPicture && diamondPicture.profileKey === key
        ? diamondPictureSettings(diamondPicture).settings
        : BUILTIN_PROFILES[key].settings;
      name = BUILTIN_PROFILES[key].name;
    } else if (appliedProfile && appliedProfile.value.indexOf("user:") === 0) {
      var own = loadUserProfiles()[appliedProfile.value.slice(5)];

      if (own) {
        settings = own;
        name = appliedProfile.name;
      }
    }

    var keepProfile = appliedProfile ? { value: appliedProfile.value, name: appliedProfile.name } : null;

    ortep.historyRestoring = true;

    try {
      replaceAllSettings(state, settings, "Reset to \u201c" + name + "\u201d.");

      if (keepProfile) {
        setAppliedProfile(state, keepProfile.value, keepProfile.name);
      }

      var overrides = ortep.displayOptions.atomOverrides || {};

      Object.keys(overrides).forEach(function (k) {
        if (overrides[k] && overrides[k].labelOffset) {
          delete overrides[k].labelOffset;
          cleanupAtomOverride(state, k);
        }
      });

      ortep.measureOffsets = {};

      if (ortep.fragment) {
        ortep.viewState = CIFLord.OrtepSvg.makeViewState(ortep.fragment, {
          probability: ortep.options.probability,
          ellipsoidScale: 1,
          model: ortep.model
        });

        var v = diamondPicture && diamondPicture.view;

        if (isPlainObject(v) && Array.isArray(v.x) && Array.isArray(v.y) && Array.isArray(v.z)) {
          ortep.viewState.view = { x: v.x.map(Number), y: v.y.map(Number), z: v.z.map(Number) };
        }
      }

      updateProfileIndicator(state);
      renderOverrideTables(state);
      renderSelectedOverride(state);
      renderSvgOnly(state);
    } finally {
      ortep.historyRestoring = false;
    }

    commitHistory(state);
  }

  function updateHistoryButtons(state) {
    var history = historyOf(state);
    var ready = !!ensureState(state).fragment;
    var undoButton = $("ortep-btn-undo");
    var redoButton = $("ortep-btn-redo");
    var resetButton = $("ortep-btn-reset-plot");

    if (undoButton) {
      undoButton.disabled = !ready || !history.undo.length;
    }

    if (redoButton) {
      redoButton.disabled = !ready || !history.redo.length;
    }

    if (resetButton) {
      resetButton.disabled = !ready;
    }
  }

  function ortepTabActive() {
    var page = document.getElementById("tab-ortep");

    return !!(page && page.classList.contains("active"));
  }

  function bindHistoryControls(state) {
    var undoButton = $("ortep-btn-undo");
    var redoButton = $("ortep-btn-redo");
    var resetButton = $("ortep-btn-reset-plot");

    if (undoButton) {
      undoButton.addEventListener("click", function () {
        undoPlot(state);
      });
    }

    if (redoButton) {
      redoButton.addEventListener("click", function () {
        redoPlot(state);
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        resetPlotToStandard(state);
      });
    }

    /* Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y -- only in the ORTEP tab, not while typing */
    document.addEventListener("keydown", function (event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || !ortepTabActive()) {
        return;
      }

      var t = event.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
      var typing = tag === "textarea" || (t && t.isContentEditable) ||
        (tag === "input" && ["text", "number", "search", "email", "url", "password"].indexOf((t.type || "text").toLowerCase()) >= 0);

      if (typing) {
        return;
      }

      var k = String(event.key || "").toLowerCase();

      if (k === "z" && !event.shiftKey) {
        event.preventDefault();
        undoPlot(state);
      } else if ((k === "z" && event.shiftKey) || (k === "y" && !event.shiftKey)) {
        event.preventDefault();
        redoPlot(state);
      }
    });

    updateHistoryButtons(state);
  }

  /* -------------------------------------------------
     Labels moved by hand: atom override labelOffset = { x, y } in Å
     (screen right / up, label center relative to the atom center).
     Drag = move, double-click = automatic again.
     ------------------------------------------------- */

  function cleanupAtomOverride(state, key) {
    var overrides = ensureState(state).displayOptions.atomOverrides;

    if (overrides[key] && !Object.keys(overrides[key]).length) {
      delete overrides[key];
    }
  }

  function startLabelDrag(state, hit, event) {
    var ortep = ensureState(state);
    var svg = hit.ownerSVGElement;
    var isMeasure = hit.hasAttribute("data-measure-key");
    var key = hit.getAttribute(isMeasure ? "data-measure-key" : "data-label-key");
    var esc = window.CSS && CSS.escape ? CSS.escape(key) : key;
    var text = svg ? svg.querySelector(isMeasure ? "text[data-measure-for=\"" + esc + "\"]" : "text[data-label-for=\"" + esc + "\"]") : null;

    ortep.labelDrag = {
      measure: isMeasure,
      textTransform: text ? (text.getAttribute("transform") || "") : "",
      hitTransform: hit.getAttribute("transform") || "",
      key: key,
      svg: svg,
      hit: hit,
      text: text,
      startX: event.clientX,
      startY: event.clientY,
      anchorX: Number(hit.getAttribute("data-anchor-x")),
      anchorY: Number(hit.getAttribute("data-anchor-y")),
      atomX: Number(hit.getAttribute("data-atom-x")),
      atomY: Number(hit.getAttribute("data-atom-y")),
      scale: svg ? Number(svg.getAttribute("data-projection-scale")) : NaN,
      dx: 0,
      dy: 0,
      moved: false
    };
  }

  /* client pixels -> SVG units (the plot may be shown scaled) */
  function svgUnitsPerPixel(svg) {
    var m = svg && svg.getScreenCTM ? svg.getScreenCTM() : null;

    return m && m.a ? 1 / m.a : 1;
  }

  function moveLabelDrag(state, event) {
    var drag = ensureState(state).labelDrag;
    var k = svgUnitsPerPixel(drag.svg);
    var px = event.clientX - drag.startX;
    var py = event.clientY - drag.startY;

    if (!drag.moved && Math.sqrt(px * px + py * py) <= 3) {
      return;
    }

    drag.moved = true;
    drag.dx = px * k;
    drag.dy = py * k;

    var t = "translate(" + drag.dx.toFixed(2) + " " + drag.dy.toFixed(2) + ")";

    /* keep a rotation of value texts (translate first, in screen space) */
    if (drag.text) {
      drag.text.setAttribute("transform", (t + " " + drag.textTransform).trim());
    }

    drag.hit.setAttribute("transform", (t + " " + drag.hitTransform).trim());
  }

  function endLabelDrag(state, event) {
    var ortep = ensureState(state);
    var drag = ortep.labelDrag;

    ortep.labelDrag = null;

    if (!drag.moved) {
      /* a plain click on a label selects its atom, on a value the value (see bindSvgSelection) */
      ortep.pressItem = drag.measure
        ? { atomKey: "", bondKey: "", hbondKey: "", contactKey: "", measureKey: drag.key }
        : { atomKey: drag.key, bondKey: "", hbondKey: "", contactKey: "", measureKey: "" };
      ortep.dragMoved = false;
      return;
    }

    if (!isFinite(drag.scale) || drag.scale <= 0) {
      renderSvgOnly(state);
      return;
    }

    var ax = drag.anchorX + drag.dx;
    var ay = drag.anchorY + drag.dy;
    var overrides = ortep.displayOptions.atomOverrides;

    if (drag.measure) {
      ortep.measureOffsets = ortep.measureOffsets || {};
      ortep.measureOffsets[drag.key] = {
        x: Math.round((ax - drag.atomX) / drag.scale * 1000) / 1000,
        y: Math.round((drag.atomY - ay) / drag.scale * 1000) / 1000
      };
      ortep.dragMoved = true;

      setTimeout(function () {
        ortep.dragMoved = false;
      }, 0);

      renderSvgOnly(state);
      return;
    }

    overrides[drag.key] = Object.assign({}, overrides[drag.key] || {}, {
      labelOffset: {
        x: Math.round((ax - drag.atomX) / drag.scale * 1000) / 1000,
        y: Math.round((drag.atomY - ay) / drag.scale * 1000) / 1000
      }
    });

    /* the click that follows the drag must not change the selection */
    ortep.dragMoved = true;

    setTimeout(function () {
      ortep.dragMoved = false;
    }, 0);

    renderSvgOnly(state);
  }

  function resetAllLabelPositions(state) {
    var ortep = ensureState(state);
    var overrides = ortep.displayOptions.atomOverrides || {};
    var count = 0;

    Object.keys(overrides).forEach(function (key) {
      if (overrides[key] && overrides[key].labelOffset) {
        delete overrides[key].labelOffset;
        cleanupAtomOverride(state, key);
        count++;
      }
    });

    renderSvgOnly(state);
    return count;
  }

  function bindLabelReset(state) {
    var button = $("ortep-btn-labels-auto");

    if (button) {
      button.addEventListener("click", function () {
        resetAllLabelPositions(state);
      });
    }
  }

  function bindMouseRotation(state) {
    var svgBox = $("ortep-svg-output");

    if (!svgBox) {
      return;
    }

    svgBox.addEventListener("mousedown", function (event) {
      var ortep = ensureState(state);

      if (!ortep.fragment || !ortep.viewState) {
        return;
      }

      /* drag a label (no modifier keys): move it by hand */
      var labelHit = event.target && event.target.closest
        ? event.target.closest("[data-label-key], [data-measure-key]")
        : null;

      if (labelHit && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && event.button === 0) {
        startLabelDrag(state, labelHit, event);
        event.preventDefault();
        return;
      }

      ortep.dragging = true;
      ortep.dragMoved = false;
      ortep.lastMouse = {
        x: event.clientX,
        y: event.clientY
      };
      ortep.pressPoint = {
        x: event.clientX,
        y: event.clientY
      };

      var t = event.target && event.target.closest ? event.target : null;
      var atomHit = t && t.closest("[data-atom-key]");
      var bondHit = t && t.closest("[data-bond-key]");
      var hbondHit = t && t.closest("[data-hbond-key]");

      var contactHit = t && t.closest("[data-contact-key]");

      ortep.pressItem = {
        atomKey: atomHit ? atomHit.getAttribute("data-atom-key") : "",
        bondKey: bondHit ? bondHit.getAttribute("data-bond-key") : "",
        hbondKey: hbondHit ? hbondHit.getAttribute("data-hbond-key") : "",
        contactKey: contactHit ? contactHit.getAttribute("data-contact-key") : "",
        measureKey: ""
      };

      event.preventDefault();
    });

    window.addEventListener("mousemove", function (event) {
      var ortep = ensureState(state);

      if (ortep.labelDrag) {
        moveLabelDrag(state, event);
        return;
      }

      if (!ortep.dragging || !ortep.lastMouse || !ortep.viewState) {
        return;
      }

      /*
        Rotation starts only after the pointer has moved more than 4 px from
        where it was pressed; smaller movements belong to a click.
      */
      if (!ortep.dragMoved) {
        var px = event.clientX - (ortep.pressPoint ? ortep.pressPoint.x : ortep.lastMouse.x);
        var py = event.clientY - (ortep.pressPoint ? ortep.pressPoint.y : ortep.lastMouse.y);

        if (Math.sqrt(px * px + py * py) <= 4) {
          return;
        }

        ortep.dragMoved = true;
        ortep.pressItem = null;
      }

      var dx = event.clientX - ortep.lastMouse.x;
      var dy = event.clientY - ortep.lastMouse.y;

      ortep.lastMouse = {
        x: event.clientX,
        y: event.clientY
      };

      ortep.viewState.view = CIFLord.OrtepSvg.rotateView(
        ortep.viewState.view,
        dx,
        dy,
        0.008
      );

      if (!ortep.renderPending) {
        ortep.renderPending = true;

        requestAnimationFrame(function () {
          ortep.renderPending = false;
          renderSvgOnly(state);
        });
      }
    });

    window.addEventListener("mouseup", function (event) {
      var ortep = ensureState(state);

      if (ortep.labelDrag) {
        endLabelDrag(state, event);
      }

      var wasRotating = ortep.dragging && ortep.dragMoved;

      ortep.dragging = false;

      if (wasRotating) {
        /* full label placement after the quick one used while rotating */
        renderSvgOnly(state);
      }
      ortep.lastMouse = null;

      setTimeout(function () {
        ortep.dragMoved = false;
      }, 0);
    });

    svgBox.addEventListener("dblclick", function (event) {
      var ortep = ensureState(state);

      if (!ortep.fragment || !ortep.model) {
        return;
      }

      /* double-click on a value: back to its automatic place */
      var measureHit = event.target && event.target.closest
        ? event.target.closest("[data-measure-key]")
        : null;

      if (measureHit) {
        if (ortep.measureOffsets && ortep.measureOffsets[measureHit.getAttribute("data-measure-key")]) {
          delete ortep.measureOffsets[measureHit.getAttribute("data-measure-key")];
          renderSvgOnly(state);
        }

        return;
      }

      /* double-click on a label: back to automatic placement */
      var labelHit = event.target && event.target.closest
        ? event.target.closest("[data-label-key]")
        : null;

      if (labelHit) {
        var ov = ortep.displayOptions.atomOverrides[labelHit.getAttribute("data-label-key")];

        if (ov && ov.labelOffset) {
          delete ov.labelOffset;
          cleanupAtomOverride(state, labelHit.getAttribute("data-label-key"));
          renderSvgOnly(state);
        }

        return;
      }

      ortep.viewState = CIFLord.OrtepSvg.makeViewState(ortep.fragment, {
        probability: ortep.options.probability,
        ellipsoidScale: 1,
        model: ortep.model
      });

      renderSvgOnly(state);
    });
  }

  /* -------------------------------------------------
     Project file (CIFLord.Project): export / restore the plot
     ------------------------------------------------- */

  function exportProject(state) {
    var ortep = ensureState(state);
    var view = ortep.viewState;

    if (ortep.initialized && ortep.model) {
      saveCurrentHydrogenBonds(state);
    }

    return {
      settings: collectSettings(state),
      profile: appliedProfile ? { value: appliedProfile.value, name: appliedProfile.name } : null,
      componentId: ortep.options.componentId || "",
      expansion: {
        maxAtoms: ortep.options.maxAtoms,
        maxRadius: ortep.options.maxRadius,
        maxDepth: ortep.options.maxDepth
      },
      view: view && view.view
        ? { view: JSON.parse(JSON.stringify(view.view)), center: (view.center || [0, 0, 0]).slice() }
        : null,
      atomOverrides: JSON.parse(JSON.stringify(ortep.displayOptions.atomOverrides || {})),
      bondOverrides: JSON.parse(JSON.stringify(ortep.displayOptions.bondOverrides || {})),
      addedHydrogenBondsByComponent: JSON.parse(JSON.stringify(ortep.addedHydrogenBondsByComponent || {})),
      diamond: ortep.diamond ? JSON.parse(JSON.stringify(ortep.diamond)) : null,
      measurements: JSON.parse(JSON.stringify(ortep.measurements || [])),
      measureOffsets: JSON.parse(JSON.stringify(ortep.measureOffsets || {})),
      initialized: !!ortep.initialized
    };
  }

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  /*
    Called after the project's CIF has been loaded (ORTEP reset). The style
    is applied at once (like a profile); molecule, orientation and overrides
    are applied when the plot is built (ensureInitialized), which happens
    right away if the plot had been opened when the project was saved.
  */
  function importProject(state, saved) {
    var ortep = ensureState(state);

    if (!isPlainObject(saved)) {
      return;
    }

    var merged = defaultSettings();

    merged.pngScale = ortep.options.pngScale || merged.pngScale;
    applySettingsToOptions(merged, sanitizeSettings(saved.settings || {}));
    applySettingsToOptions(ortep.options, merged);

    var exp = saved.expansion || {};

    ["maxAtoms", "maxRadius", "maxDepth"].forEach(function (key) {
      var v = Number(exp[key]);

      if (isFinite(v) && v > 0) {
        ortep.options[key] = v;
      }
    });

    saveSettingsNow(state);

    var profile = saved.profile;

    if (profile && typeof profile.value === "string" && typeof profile.name === "string") {
      setAppliedProfile(state, profile.value, profile.name);
    } else {
      setAppliedProfile(state, "", "");
    }

    if (saved.diamond) {
      ortep.diamond = sanitizeDiamondInfo(saved.diamond);
    }

    if (Array.isArray(saved.measurements)) {
      ortep.measurements = saved.measurements.filter(function (m) {
        return isPlainObject(m) && (m.type === "bond" || m.type === "angle") && Array.isArray(m.keys);
      }).map(function (m) {
        return { id: String(m.id || newId("m")), type: m.type, keys: m.keys.map(String) };
      });
    }

    if (isPlainObject(saved.measureOffsets)) {
      ortep.measureOffsets = {};
      Object.keys(saved.measureOffsets).forEach(function (k) {
        var o = saved.measureOffsets[k];

        if (isPlainObject(o) && isFinite(Number(o.x)) && isFinite(Number(o.y))) {
          ortep.measureOffsets[k] = { x: Number(o.x), y: Number(o.y) };
        }
      });
    }

    ortep.pendingProject = saved;
    writeStateToControls(state);
    updateProfileIndicator(state);

    if (saved.initialized) {
      ensureInitialized(state);
    } else {
      renderShell(state);
    }
  }

  /*
    Diamond document: only what this plot can show is taken over: the
    drawing style (sd-ortep / fm-presentation / sd-standard when recognized,
    otherwise the ciflordg classic profile), the orientation and the
    molecule shown in the Diamond picture. Returns the name of the applied
    profile.

    pictures: the recognized pictures of the document (from the reader);
    with two or more, the Style section offers "Diamond picture" to switch.
  */
  function diamondPictureSettings(picture) {
    var key = picture && picture.profileKey && BUILTIN_PROFILES[picture.profileKey]
      ? picture.profileKey
      : "classic";
    var profile = BUILTIN_PROFILES[key];
    var settings = profile.settings;

    /* ellipsoid probability stored in the Diamond picture (30/50/70/90 %) */
    if (picture && [30, 50, 70, 90].indexOf(picture.probability) >= 0 &&
        picture.probability !== (settings.probability || 50) &&
        (settings.atomModel || "ellipsoids") === "ellipsoids") {
      settings = Object.assign({}, settings, { probability: picture.probability });
    }

    return { key: key, profile: profile, settings: settings };
  }

  /*
    Dashed lines of a Diamond picture (e.g. M...H, K...O) become added
    distances drawn as contacts (also in the Interatomic Distances tab and
    the report). Lines that are CIF bonds or already added are skipped.
  */
  function importDiamondContacts(state, picture, dashedBonds) {
    var lines = picture && Array.isArray(picture.dashedLines) ? picture.dashedLines : [];
    var S = CIFLord.OrtepSvg;
    var added = 0;

    dashedBonds = dashedBonds || [];

    if (!lines.length || !CIFLord.Core || !CIFLord.Core.calculateInteratomicDistance || !S) {
      return 0;
    }

    lines.forEach(function (line) {
      var TA = affineFromCifCode(state, line.codeA);
      var TB = affineFromCifCode(state, line.codeB);

      if (!TA || !TB) {
        return;
      }

      var rel = symOpAndCodeForAffine(state, S.composeAffine(S.inverseAffine(TA), TB));

      if (!rel) {
        return;
      }

      var res = CIFLord.Core.calculateInteratomicDistance(state, {
        atomA: line.atomA,
        atomB: line.atomB,
        symOpId: rel.symOpId,
        code: rel.code
      });

      if (!res) {
        return;
      }

      /* a CIF bond with the same atoms and length: nothing to add */
      var isBond = (state.bonds || []).some(function (bond) {
        var text = String(bond.atomsText || "");
        var hasBoth = text.indexOf(line.atomA) >= 0 && text.indexOf(line.atomB) >= 0;

        return hasBoth && Math.abs(Number(bond.numericalValue) - res.distance) < 0.002;
      });

      /* a CIF bond drawn dashed in Diamond: dashed here too (bond style) */
      if (isBond) {
        dashedBonds.push({ atomA: line.atomA, atomB: line.atomB, distance: res.distance });
        return;
      }

      var item = findAddedDistance(state, res.atomA, res.atomB, res.operation);

      if (item && ortepModeOf(item) !== "off") {
        return;
      }

      addDistanceFromResult(state, res, "contact", false);
      added++;
    });

    return added;
  }

  function applyDiamondPicture(state, picture, pictures, initialize) {
    var ortep = ensureState(state);
    var chosen = diamondPictureSettings(picture);

    var dashedBonds = [];

    importDiamondContacts(state, picture, dashedBonds);

    if (Array.isArray(pictures)) {
      ortep.diamond = {
        pictures: JSON.parse(JSON.stringify(pictures)),
        selected: picture && isFinite(picture.index) ? picture.index : -1
      };
    }

    importProject(state, {
      settings: chosen.settings,
      profile: { value: "builtin:" + chosen.key, name: chosen.profile.name },
      componentAtomLabel: picture && picture.atomLabel ? picture.atomLabel : "",
      hiddenLabels: picture && Array.isArray(picture.hiddenLabels) ? picture.hiddenLabels.slice() : [],
      view: picture && picture.view ? { view: picture.view } : null,
      dashedBonds: dashedBonds,
      initialized: !!initialize
    });

    return chosen.profile.name;
  }

  function diamondPictureText(picture) {
    var profile = BUILTIN_PROFILES[picture.profileKey];
    var parts = [picture.name || "Picture " + (picture.index + 1), profile ? profile.name : picture.profileKey];

    if (picture.ellipsoids && picture.probability) {
      parts.push(picture.probability + " %");
    }

    parts.push(picture.atomCount + " atoms");

    return parts.join(" \u00b7 ");
  }

  function renderDiamondPictureSelect(state) {
    var ortep = ensureState(state);
    var row = $("ortep-diamond-picture-row");
    var select = $("ortep-select-diamond-picture");

    if (!row || !select) {
      return;
    }

    var info = ortep.diamond;
    var pictures = info && Array.isArray(info.pictures) ? info.pictures : [];

    row.hidden = pictures.length < 2;

    if (pictures.length < 2) {
      select.innerHTML = "";
      return;
    }

    var html = pictures.map(function (picture) {
      return "<option value=\"" + escapeHtml(String(picture.index)) + "\">" + escapeHtml(diamondPictureText(picture)) + "</option>";
    }).join("");

    if (select.innerHTML !== html) {
      select.innerHTML = html;
    }

    select.value = String(info.selected);
  }

  /* switch to another recognized picture: its profile, view and molecule (own changes are dropped) */
  function selectDiamondPicture(state, index) {
    var ortep = ensureState(state);
    var info = ortep.diamond;
    var picture = info && (info.pictures || []).filter(function (p) {
      return p.index === index;
    })[0];

    if (!picture) {
      return;
    }

    info.selected = index;

    var wasInitialized = !!(ortep.initialized && ortep.model);

    ortep.initialized = false;
    ortep.selection = [];
    ortep.selectedItem = null;

    var name = applyDiamondPicture(state, picture, null, wasInitialized && state.hasLoadedCif);

    /* contacts of the picture are added distances: update the other tabs */
    if (typeof renderAllCallback === "function") {
      renderAllCallback();
    }

    setText("ortep-settings-status", "Diamond " + (picture.name || "picture") + ": profile \u201c" + name + "\u201d applied.", "hint");
  }

  function bindDiamondPictureSelect(state) {
    var select = $("ortep-select-diamond-picture");

    if (!select) {
      return;
    }

    select.addEventListener("change", function () {
      selectDiamondPicture(state, Number(select.value));
    });
  }

  /* project file: the recognized Diamond pictures and the one in use */
  function sanitizeDiamondInfo(raw) {
    if (!isPlainObject(raw) || !Array.isArray(raw.pictures)) {
      return null;
    }

    var pictures = raw.pictures.filter(function (p) {
      return isPlainObject(p) && isFinite(Number(p.index)) && typeof p.profileKey === "string" &&
        BUILTIN_PROFILES[p.profileKey];
    }).map(function (p) {
      return {
        index: Number(p.index),
        name: String(p.name || ""),
        profileKey: p.profileKey,
        ellipsoids: !!p.ellipsoids,
        probability: isFinite(Number(p.probability)) && p.probability !== null ? Number(p.probability) : null,
        atomCount: Math.max(0, Number(p.atomCount) || 0),
        view: isPlainObject(p.view) ? p.view : null,
        atomLabel: String(p.atomLabel || ""),
        hiddenLabels: Array.isArray(p.hiddenLabels) ? p.hiddenLabels.map(String) : [],
        dashedLines: Array.isArray(p.dashedLines) ? p.dashedLines.filter(isPlainObject).map(function (l) {
          return { atomA: String(l.atomA || ""), codeA: String(l.codeA || "."), atomB: String(l.atomB || ""), codeB: String(l.codeB || ".") };
        }) : []
      };
    });

    return pictures.length
      ? { pictures: pictures, selected: isFinite(Number(raw.selected)) ? Number(raw.selected) : -1 }
      : null;
  }

  /* inside ensureInitialized: molecule, overrides and H-bonds before the first fragment */
  function applyPendingProjectBeforeFragment(state) {
    var ortep = ensureState(state);
    var saved = ortep.pendingProject;

    if (!saved) {
      return;
    }

    if (saved.componentId && componentById(state, saved.componentId)) {
      ortep.options.componentId = saved.componentId;
    } else if (saved.componentAtomLabel) {
      var match = (ortep.components || []).filter(function (component) {
        return (component.atomLabels || []).indexOf(saved.componentAtomLabel) >= 0;
      })[0];

      if (match) {
        ortep.options.componentId = match.id;
      }
    }

    ortep.displayOptions.atomOverrides = isPlainObject(saved.atomOverrides)
      ? JSON.parse(JSON.stringify(saved.atomOverrides))
      : {};
    ortep.displayOptions.bondOverrides = isPlainObject(saved.bondOverrides)
      ? JSON.parse(JSON.stringify(saved.bondOverrides))
      : {};
    ortep.addedHydrogenBondsByComponent = isPlainObject(saved.addedHydrogenBondsByComponent)
      ? JSON.parse(JSON.stringify(saved.addedHydrogenBondsByComponent))
      : {};
  }

  /* inside ensureInitialized: orientation after the first fragment */
  function applyPendingProjectAfterFragment(state) {
    var ortep = ensureState(state);
    var saved = ortep.pendingProject;

    ortep.pendingProject = null;

    if (!saved) {
      return;
    }

    /* Diamond: CIF bonds drawn dashed in the Diamond picture (e.g. K-O) */
    if (Array.isArray(saved.dashedBonds) && saved.dashedBonds.length && ortep.fragment) {
      var byKeyD = {};

      (ortep.fragment.atoms || []).forEach(function (atom) {
        byKeyD[atom.key] = atom;
      });

      (ortep.fragment.bonds || []).forEach(function (bond) {
        var a = byKeyD[bond.atom1Key];
        var b = byKeyD[bond.atom2Key];

        if (!a || !b) {
          return;
        }

        var d = Math.sqrt(
          Math.pow(a.cart[0] - b.cart[0], 2) + Math.pow(a.cart[1] - b.cart[1], 2) + Math.pow(a.cart[2] - b.cart[2], 2)
        );
        var match = saved.dashedBonds.some(function (db) {
          return ((db.atomA === a.sourceLabel && db.atomB === b.sourceLabel) ||
            (db.atomA === b.sourceLabel && db.atomB === a.sourceLabel)) &&
            Math.abs(Number(db.distance) - d) < 0.005;
        });

        if (match) {
          var k = bondKey(bond);

          ortep.displayOptions.bondOverrides[k] = Object.assign({}, ortep.displayOptions.bondOverrides[k] || {}, { style: "dashed" });
        }
      });

      renderSvgOnly(state);
    }

    /* Diamond: atoms the Diamond picture leaves out (minor disorder part) */
    if (Array.isArray(saved.hiddenLabels) && saved.hiddenLabels.length && ortep.fragment) {
      var hidden = {};

      saved.hiddenLabels.forEach(function (label) {
        hidden[label] = true;
      });

      (ortep.fragment.atoms || []).forEach(function (atom) {
        if (hidden[atom.sourceLabel || atom.label]) {
          ortep.displayOptions.atomOverrides[atom.key] = Object.assign(
            {},
            ortep.displayOptions.atomOverrides[atom.key] || {},
            { show: false }
          );
        }
      });

      renderOverrideTables(state);
      renderSelectedOverride(state);
      renderSvgOnly(state);
    }

    if (!saved.view || !ortep.viewState) {
      return;
    }

    var v = saved.view.view;
    var c = saved.view.center;
    var vec3 = function (a) {
      return Array.isArray(a) && a.length === 3 && a.every(function (x) {
        return isFinite(Number(x));
      });
    };

    /* view = { x, y, z }: the screen axes as unit vectors in Cartesian space */
    if (!isPlainObject(v) || !vec3(v.x) || !vec3(v.y) || !vec3(v.z)) {
      return;
    }

    ortep.viewState.view = {
      x: v.x.map(Number),
      y: v.y.map(Number),
      z: v.z.map(Number)
    };

    if (Array.isArray(c) && c.length === 3 && c.every(function (x) { return isFinite(Number(x)); })) {
      ortep.viewState.center = c.map(Number);
    }

    renderOverrideTables(state);
    renderSelectedOverride(state);
    renderSvgOnly(state);
  }

  CIFLord.OrtepUI = {
    exportProject: exportProject,
    importProject: importProject,
    applyDiamondPicture: applyDiamondPicture,

    init: function (state, renderAll) {
      renderAllCallback = typeof renderAll === "function" ? renderAll : null;
      applySettingsToOptions(ensureState(state).options, loadStoredSettings());

      bindControls(state);
      bindColorAndSettingsControls(state);
      bindOverrideControls(state);
      bindResetButtons(state);
      bindDownloads(state);
      bindSvgSelection(state);
      bindSelectionBar(state);
      bindMouseRotation(state);
      bindDiamondPictureSelect(state);
      bindLabelReset(state);
      bindHistoryControls(state);
      bindSelectionActions(state);
      bindAddToSelection(state);

      buildSegmentedControls();
      bindRememberedSections();

      renderShell(state);
      writeStateToControls(state);
      updateProfileIndicator(state);
    },

    reset: reset,
    renderShell: renderShell,
    ensureInitialized: ensureInitialized
  };
})();