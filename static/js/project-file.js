(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    CIFLord project file (*.ciflord.json)

    One JSON file with the CIF (without reflection data) and everything the
    user chose in the app: report/average ticks, added distances, geometry
    and ring results, disorder edits, Cg options, the ORTEP plot (style,
    molecule, orientation, per-atom/bond overrides, added H-bonds) and the
    powder pattern settings. Everything that can be derived from the CIF
    (bonds, angles, rings, Cg values, ...) is recalculated on opening, so
    the CIF stays the single source of the structure.

    Reading is tolerant: missing parts keep the app defaults, unknown keys
    are ignored. "version" is raised only for incompatible changes.
  */

  var FORMAT = "ciflord-project";
  var VERSION = 1;
  var EXTENSION = ".ciflord.json";

  /*
    Embedded reflection data (hkl, fcf) is not needed by the app and makes
    up most of a SHELXL CIF; it is left out together with its checksum.
    _shelx_res_file stays (the disorder helper reads it).
  */
  var DROP_ITEMS = {
    _shelx_hkl_file: true,
    _shelx_hkl_checksum: true,
    _shelx_fcf_file: true,
    _shelx_fcf_checksum: true,
    _iucr_refine_fcf_details: true
  };

  function stripReflectionData(text) {
    var lines = String(text || "").split(/\r?\n/);
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var m = /^\s*(_[A-Za-z0-9_.\-\[\]]+)(\s+(\S.*))?$/.exec(line);

      if (m && DROP_ITEMS[m[1].toLowerCase()]) {
        i++;

        /* value on the same line (checksums): done */
        if (m[3]) {
          continue;
        }

        /* value on the next line(s): a semicolon text field or a single token */
        while (i < lines.length && /^\s*$/.test(lines[i])) {
          i++;
        }

        if (i < lines.length && lines[i].charAt(0) === ";") {
          i++;

          while (i < lines.length && lines[i].charAt(0) !== ";") {
            i++;
          }

          i++;
        } else if (i < lines.length && !/^\s*(_|loop_|data_)/i.test(lines[i])) {
          i++;
        }

        continue;
      }

      out.push(line);
      i++;
    }

    return out.join("\n");
  }

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function baseName(fileName) {
    var name = String(fileName || "structure").replace(/\.ciflord\.json$/i, "");

    return name.replace(/\.(cif|txt|json|diamdoc)$/i, "") || "structure";
  }

  function projectFileName(state) {
    return baseName(state.fileName) + EXTENSION;
  }

  /* report / average ticks of the lists that are rebuilt from the CIF */
  function itemFlags(list) {
    var out = {};

    (list || []).forEach(function (item) {
      if (item && item.id != null) {
        out[item.id] = { report: item.report, average: item.average };
      }
    });

    return out;
  }

  function applyItemFlags(list, flags) {
    if (!flags) {
      return;
    }

    (list || []).forEach(function (item) {
      var f = item && flags[item.id];

      if (!f) {
        return;
      }

      if (typeof f.report === "boolean") {
        item.report = f.report;
      }

      if (typeof f.average === "boolean") {
        item.average = f.average;
      }
    });
  }

  function build(state, extra) {
    extra = extra || {};

    var data = {
      format: FORMAT,
      version: VERSION,
      saved: new Date().toISOString(),
      app: "CIFLord Web",
      fileName: state.fileName || "",
      dataName: state.dataName || "",
      activeTab: extra.activeTab || "",
      cif: stripReflectionData(state.cifText || ""),
      state: {
        reportOptions: clone(state.reportOptions),
        sortOptions: clone(state.sortOptions),
        selectionFilter: clone(state.selectionFilter),
        averageFilter: clone(state.averageFilter),
        selectionOptions: clone(state.selectionOptions),
        averageOptions: clone(state.averageOptions),

        itemFlags: {
          bonds: itemFlags(state.bonds),
          angles: itemFlags(state.angles),
          hbonds: itemFlags(state.hbonds)
        },

        addedDistances: clone(state.addedDistances || []),
        interatomicSearchResults: clone(state.interatomicSearchResults || []),
        symmetryNotes: clone(state.symmetryNotes || []),

        geometryOptions: clone(state.geometryOptions),
        geometryResults: clone(state.geometryResults || []),
        ringOptions: clone(state.ringOptions),
        ringResults: clone(state.ringResults || []),
        cgOptions: clone(state.cgOptions),
        disorderOptions: clone(state.disorderOptions),
        disorderEdits: clone(state.disorderEdits || {}),

        ortep: CIFLord.OrtepUI && CIFLord.OrtepUI.exportProject
          ? CIFLord.OrtepUI.exportProject(state)
          : null,
        powder: CIFLord.PowderUI && CIFLord.PowderUI.exportProject
          ? CIFLord.PowderUI.exportProject(state)
          : null
      }
    };

    return data;
  }

  function stringify(state, extra) {
    return JSON.stringify(build(state, extra), null, 1);
  }

  /* Returns the project object, or null if the text is not a project file. */
  function parse(text) {
    var s = String(text || "").replace(/^\uFEFF/, "");

    if (!/^\s*\{/.test(s)) {
      return null;
    }

    var data;

    try {
      data = JSON.parse(s);
    } catch (e) {
      throw new Error("Not a valid project file (JSON error: " + e.message + ").");
    }

    if (!data || data.format !== FORMAT) {
      throw new Error("Not a CIFLord project file.");
    }

    if (Number(data.version) > VERSION) {
      throw new Error("This project file was written by a newer version of CIFLord Web.");
    }

    if (typeof data.cif !== "string" || !data.cif.trim()) {
      throw new Error("The project file contains no CIF.");
    }

    return data;
  }

  function isObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function mergeInto(target, source) {
    if (!isObject(source)) {
      return target;
    }

    target = isObject(target) ? target : {};

    Object.keys(source).forEach(function (key) {
      target[key] = clone(source[key]);
    });

    return target;
  }

  /*
    Restores the user's choices after the CIF of the project has been loaded
    the normal way (state rebuilt from the CIF). ORTEP and powder are
    restored by their modules.
  */
  function applyState(state, saved) {
    if (!isObject(saved)) {
      return;
    }

    state.reportOptions = mergeInto(state.reportOptions, saved.reportOptions);
    state.sortOptions = mergeInto(state.sortOptions, saved.sortOptions);
    state.selectionFilter = mergeInto(state.selectionFilter, saved.selectionFilter);
    state.averageFilter = mergeInto(state.averageFilter, saved.averageFilter);
    state.selectionOptions = mergeInto(state.selectionOptions, saved.selectionOptions);

    if (isObject(saved.averageOptions)) {
      state.averageOptions = mergeInto(state.averageOptions, saved.averageOptions);
    }

    if (isObject(saved.itemFlags)) {
      applyItemFlags(state.bonds, saved.itemFlags.bonds);
      applyItemFlags(state.angles, saved.itemFlags.angles);
      applyItemFlags(state.hbonds, saved.itemFlags.hbonds);
    }

    /*
      Symmetry codes: the CIF's own codes are rebuilt in the same order;
      codes added later (added distances, Cg) are restored with the list.
    */
    if (Array.isArray(saved.symmetryNotes) &&
        saved.symmetryNotes.length >= (state.symmetryNotes || []).length) {
      state.symmetryNotes = clone(saved.symmetryNotes);
    }

    if (Array.isArray(saved.addedDistances)) {
      state.addedDistances = clone(saved.addedDistances);
    }

    if (Array.isArray(saved.interatomicSearchResults)) {
      state.interatomicSearchResults = clone(saved.interatomicSearchResults);
    }

    if (isObject(saved.geometryOptions)) {
      state.geometryOptions = mergeInto(state.geometryOptions, saved.geometryOptions);
    }

    if (Array.isArray(saved.geometryResults)) {
      state.geometryResults = clone(saved.geometryResults);
    }

    if (isObject(saved.ringOptions)) {
      state.ringOptions = mergeInto(state.ringOptions, saved.ringOptions);
    }

    if (Array.isArray(saved.ringResults)) {
      state.ringResults = clone(saved.ringResults);
    }

    if (isObject(saved.cgOptions)) {
      state.cgOptions = mergeInto(state.cgOptions, saved.cgOptions);
    }

    if (isObject(saved.disorderOptions)) {
      state.disorderOptions = mergeInto(state.disorderOptions, saved.disorderOptions);
    }

    if (isObject(saved.disorderEdits)) {
      state.disorderEdits = clone(saved.disorderEdits);
    }

    /* the disorder table is built from the CIF with options and edits */
    if (CIFLord.DisorderHelper && CIFLord.DisorderHelper.regenerateFromParsed) {
      CIFLord.DisorderHelper.regenerateFromParsed(state);
    }

    if (CIFLord.PowderUI && CIFLord.PowderUI.importProject) {
      CIFLord.PowderUI.importProject(state, saved.powder);
    }

    if (CIFLord.OrtepUI && CIFLord.OrtepUI.importProject) {
      CIFLord.OrtepUI.importProject(state, saved.ortep);
    }
  }

  CIFLord.Project = {
    FORMAT: FORMAT,
    VERSION: VERSION,
    EXTENSION: EXTENSION,
    stripReflectionData: stripReflectionData,
    build: build,
    stringify: stringify,
    parse: parse,
    applyState: applyState,
    projectFileName: projectFileName
  };
})();
