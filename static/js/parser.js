(function () {
  "use strict";

  window.CIFLord = window.CIFLord || {};

  /*
    CIF quoting rule: a quote character only opens a quoted value at the
    start of a token (line start or after whitespace), and only closes it
    when it is followed by whitespace or the end of the line. This keeps
    values such as 'O'Neil, J.' intact. A "#" only starts a comment at the
    start of a token, outside quotes.
  */

  function isTokenStart(line, i) {
    return i === 0 || /\s/.test(line.charAt(i - 1));
  }

  function isQuoteClose(line, i) {
    return i + 1 >= line.length || /\s/.test(line.charAt(i + 1));
  }

  function stripInlineComment(line) {
    var quote = null;

    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);

      if (quote) {
        if (ch === quote && isQuoteClose(line, i)) {
          quote = null;
        }

        continue;
      }

      if ((ch === "'" || ch === "\"") && isTokenStart(line, i)) {
        quote = ch;
        continue;
      }

      if (ch === "#" && isTokenStart(line, i)) {
        return line.slice(0, i);
      }
    }

    return line;
  }

  function tokenizeLine(line) {
    var tokens = [];
    var i = 0;
    var len = line.length;

    while (i < len) {
      while (i < len && /\s/.test(line.charAt(i))) {
        i++;
      }

      if (i >= len) {
        break;
      }

      var ch = line.charAt(i);

      if (ch === "'" || ch === "\"") {
        var quote = ch;
        var valueStart = i + 1;
        var j = valueStart;
        var closed = false;

        while (j < len) {
          if (line.charAt(j) === quote && isQuoteClose(line, j)) {
            closed = true;
            break;
          }

          j++;
        }

        tokens.push(line.slice(valueStart, j));
        i = closed ? j + 1 : len;
        continue;
      }

      var start = i;

      while (i < len && !/\s/.test(line.charAt(i))) {
        i++;
      }

      tokens.push(line.slice(start, i));
    }

    return tokens;
  }

  /*
    CIF reserved words (data_, loop_) are case-insensitive.
  */

  function isDataLine(t) {
    return /^data_/i.test(t);
  }

  function isLoopLine(t) {
    return /^loop_$/i.test(t);
  }

  function readMultilineValue(lines, startIndex) {
    var valueLines = [];
    var i = startIndex;

    if (i >= lines.length || lines[i].charAt(0) !== ";") {
      return {
        value: "",
        nextIndex: startIndex
      };
    }

    // Text on the opening ";" line belongs to the value; an empty opening
    // line does not (otherwise every value would start with a newline).
    var firstLine = lines[i].slice(1);

    if (firstLine.trim()) {
      valueLines.push(firstLine);
    }

    i++;

    while (i < lines.length) {
      if (lines[i].charAt(0) === ";") {
        i++;
        break;
      }

      valueLines.push(lines[i]);
      i++;
    }

    return {
      value: valueLines.join("\n"),
      nextIndex: i
    };
  }

  function isStopLineForLoop(line) {
    var t = line.trim();

    if (!t) {
      return false;
    }

    if (isDataLine(t)) {
      return true;
    }

    if (isLoopLine(t)) {
      return true;
    }

    if (t.charAt(0) === "_") {
      return true;
    }

    return false;
  }

  function makeLoopIndex(loops) {
    var index = {};

    loops.forEach(function (loop) {
      loop.headers.forEach(function (header) {
        index[header] = loop;
      });
    });

    return index;
  }

  function findLoopContaining(parsed, headerName) {
    for (var i = 0; i < parsed.loops.length; i++) {
      if (parsed.loops[i].headers.indexOf(headerName) !== -1) {
        return parsed.loops[i];
      }
    }

    return null;
  }

  function parse(text) {
    var lines = String(text || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n");

    var result = {
      dataName: "",
      items: {},
      loops: [],
      loopByHeader: {},
      warnings: [],
      rawLines: lines
    };

    var blocks = [];
    var current = null;

    function startBlock(name) {
      current = {
        dataName: name,
        items: {},
        loops: [],
        loopByHeader: {}
      };
      blocks.push(current);
    }

    // Anything before the first data_ line (should not normally happen)
    // is collected into an implicit unnamed block so nothing is lost.
    startBlock("");

    var i = 0;

    while (i < lines.length) {
      var raw = lines[i];
      var line = stripInlineComment(raw).trim();

      if (!line) {
        i++;
        continue;
      }

      if (isDataLine(line)) {
        startBlock(line.replace(/^data_/i, "").trim());
        i++;
        continue;
      }

      if (isLoopLine(line)) {
        var loopStart = i;
        i++;

        var headers = [];

        while (i < lines.length) {
          var headerLine = stripInlineComment(lines[i]).trim();

          if (!headerLine) {
            i++;
            continue;
          }

          if (headerLine.charAt(0) === "_") {
            var headerTokens = tokenizeLine(headerLine);

            if (headerTokens.length) {
              headers.push(headerTokens[0]);
            }

            i++;
            continue;
          }

          break;
        }

        var dataTokens = [];

        while (i < lines.length) {
          var dataRaw = lines[i];
          var dataLineTrim = dataRaw.trim();

          if (isStopLineForLoop(dataRaw)) {
            break;
          }

          if (!dataLineTrim || dataLineTrim.charAt(0) === "#") {
            i++;
            continue;
          }

          if (dataRaw.charAt(0) === ";") {
            var ml = readMultilineValue(lines, i);
            dataTokens.push(ml.value);
            i = ml.nextIndex;
            continue;
          }

          var clean = stripInlineComment(dataRaw);
          var tokens = tokenizeLine(clean);

          for (var ti = 0; ti < tokens.length; ti++) {
            dataTokens.push(tokens[ti]);
          }
          i++;
        }

        var rows = [];
        var width = headers.length;

        if (!width) {
          result.warnings.push(
            "Empty loop found at line " + (loopStart + 1) +
            " (block '" + current.dataName + "')."
          );
        } else {
          if (dataTokens.length % width !== 0) {
            result.warnings.push(
              "Loop at line " + (loopStart + 1) +
              " (block '" + current.dataName + "')" +
              " has " + dataTokens.length +
              " values for " + width +
              " headers. Some trailing values may be ignored."
            );
          }

          for (var r = 0; r + width <= dataTokens.length; r += width) {
            rows.push(dataTokens.slice(r, r + width));
          }
        }

        current.loops.push({
          startLine: loopStart + 1,
          endLine: i,
          headers: headers,
          rows: rows
        });

        continue;
      }

      if (line.charAt(0) === "_") {
        var tokensLine = tokenizeLine(line);
        var key = tokensLine[0];
        var value = tokensLine.slice(1).join(" ");

        i++;

        if (!value && i < lines.length) {
          if (lines[i].charAt(0) === ";") {
            var multi = readMultilineValue(lines, i);
            value = multi.value;
            i = multi.nextIndex;
          } else {
            var nextLine = stripInlineComment(lines[i]).trim();

            if (nextLine && nextLine.charAt(0) !== "_" && !isLoopLine(nextLine) && !isDataLine(nextLine)) {
              var nextTokens = tokenizeLine(nextLine);
              value = nextTokens.join(" ");
              i++;
            }
          }
        }

        current.items[key] = value;
        continue;
      }

      i++;
    }

    // Drop the implicit leading block if nothing was ever written to it
    // (the normal case: every real CIF starts with a data_ line).
    if (blocks.length > 1 &&
        blocks[0].dataName === "" &&
        Object.keys(blocks[0].items).length === 0 &&
        blocks[0].loops.length === 0) {
      blocks.shift();
    }

    blocks.forEach(function (block) {
      block.loopByHeader = makeLoopIndex(block.loops);
    });

    function looksLikeStructureBlock(block) {
      // data_global blocks (common in multi-entry CIFs, e.g. Acta E "sup1"
      // files) carry shared/administrative data, never the atom list for a
      // specific structure, so they're never a pickable structure block.
      if (block.dataName.trim().toLowerCase() === "global") {
        return false;
      }

      var hasCell = !!block.items._cell_length_a;
      var hasAtoms = !!block.loopByHeader._atom_site_label;
      return hasCell && hasAtoms;
    }

    var structureBlocks = blocks.filter(looksLikeStructureBlock);
    var primary = structureBlocks.length ? structureBlocks[0] : (blocks[0] || null);

    // Only warn about "ignored" blocks here when there's no real choice to
    // make (0 or 1 structure block found). When there are several structure
    // blocks, the UI shows a picker instead of silently using the first one,
    // so no warning is needed at parse time.
    if (blocks.length > 1 && structureBlocks.length <= 1) {
      var otherNames = blocks
        .filter(function (b) { return b !== primary; })
        .map(function (b) { return "'" + b.dataName + "'"; })
        .join(", ");

      result.warnings.push(
        "Multiple data_ blocks found in this file. Using block '" +
        (primary ? primary.dataName : "") +
        "'. Other blocks ignored: " + otherNames + "."
      );
    }

    if (primary) {
      result.dataName = primary.dataName;
      result.items = primary.items;
      result.loops = primary.loops;
      result.loopByHeader = primary.loopByHeader;
    }

    result.blocks = blocks;
    result.structureBlocks = structureBlocks;

    if (!result.dataName) {
      result.warnings.push("No data_ block found.");
    }

    return result;
  }

  CIFLord.Parser = {
    parse: parse,
    findLoopContaining: findLoopContaining,
    tokenizeLine: tokenizeLine
  };
})();