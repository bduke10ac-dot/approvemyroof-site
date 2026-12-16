/* Ask Orivaz + Vault — pure logic (browser + Node). No network, no external AI.
   Grounded extractive search: answers are composed ONLY from matched local
   records, each cited. Below threshold => honest "unknown", never a guess. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.OrivazAskVault = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var STOP = new Set(("a an the is are was were be been what when where who whom whose which why how " +
    "do does did done i me my we our you your it its this that these those of in on at to for from with " +
    "and or but if then than so as by about into over under again any all each please tell show give get " +
    "have has had can could should would will there here am need want know").split(" "));

  /* Domain synonyms: query term -> extra index terms (both directions via map). */
  var SYN = {
    hvac: ["furnace", "air", "conditioner", "ac", "heat", "heating", "cooling"],
    furnace: ["hvac", "heat", "heating"], ac: ["hvac", "air", "conditioner", "cooling"],
    heater: ["heating", "hvac"], paint: ["color", "colour", "finish", "swatch"],
    color: ["paint", "colour"], colour: ["paint", "color"],
    roof: ["shingle", "shingles", "roofing"], shingle: ["roof", "shingles"],
    warranty: ["warranties", "coverage", "guarantee"], expire: ["expires", "expiry", "expiration", "ends"],
    expires: ["expire", "expiry", "expiration", "ends"], shutoff: ["shut", "off", "valve", "main"],
    valve: ["shutoff"], water: ["plumbing"], plumbing: ["water", "pipe", "pipes"],
    manual: ["guide", "instructions", "handbook"], receipt: ["invoice", "bill"],
    invoice: ["receipt", "bill"], permit: ["inspection", "code"],
    filter: ["filters"], appliance: ["appliances"], fridge: ["refrigerator"],
    refrigerator: ["fridge"], breaker: ["panel", "electric", "electrical"],
    panel: ["breaker", "electric"], flooring: ["floor", "floors"], floor: ["flooring"]
  };

  function tokenize(text) {
    return String(text == null ? "" : text).toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
  }
  function contentTerms(text) {
    return tokenize(text).filter(function (t) { return !STOP.has(t) && t.length > 1; });
  }
  function expand(terms) {
    var out = new Map(); // term -> weight (1 direct, 0.5 synonym)
    terms.forEach(function (t) {
      out.set(t, 1);
      (SYN[t] || []).forEach(function (s) { if (!out.has(s)) out.set(s, 0.5); });
    });
    return out;
  }
  function stem(t) { return t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t; }

  /* Corpus item: {id,title,body,date,by,source,type,category,tags[],expires,cost} */
  function scoreItem(item, qTerms, expanded, phrase) {
    var fields = [
      { text: item.title || "", w: 3 },
      { text: (item.category || "") + " " + (item.type || "") + " " + ((item.tags || []).join(" ")), w: 2 },
      { text: (item.body || item.detail || "") + (item.expires ? " expires " + item.expires : ""), w: 1 }
    ];
    var score = 0, matchedDirect = new Set();
    fields.forEach(function (f) {
      var toks = tokenize(f.text).map(stem);
      var set = new Set(toks);
      expanded.forEach(function (weight, term) {
        if (set.has(stem(term))) {
          score += f.w * weight;
          if (weight === 1) matchedDirect.add(term);
        }
      });
    });
    var hay = ((item.title || "") + " " + (item.body || item.detail || "")).toLowerCase();
    if (phrase && phrase.length > 2 && hay.indexOf(phrase) !== -1) score += 4;
    return { score: score, matched: matchedDirect.size, coverage: qTerms.length ? matchedDirect.size / qTerms.length : 0 };
  }

  function excerpt(item, qTerms) {
    var body = String(item.body || item.detail || item.title || "");
    if (body.length <= 240) return body;
    var lower = body.toLowerCase(), at = -1;
    qTerms.forEach(function (t) { var i = lower.indexOf(t); if (i !== -1 && (at === -1 || i < at)) at = i; });
    var start = Math.max(0, (at === -1 ? 0 : at) - 80);
    return (start > 0 ? "…" : "") + body.slice(start, start + 240) + (start + 240 < body.length ? "…" : "");
  }

  var MIN_SCORE = 3, MIN_COVERAGE = 0.51; /* majority of content terms must be on file */

  function searchCorpus(query, corpus, limit) {
    var qTerms = [...new Set(contentTerms(query))];
    if (!qTerms.length || !Array.isArray(corpus)) return { qTerms: qTerms, hits: [] };
    var expanded = expand(qTerms);
    var phrase = qTerms.join(" ");
    var hits = corpus.map(function (item) {
      var s = scoreItem(item, qTerms, expanded, phrase);
      return { item: item, score: s.score, matched: s.matched, coverage: s.coverage };
    }).filter(function (h) {
        return h.score >= MIN_SCORE && h.coverage >= MIN_COVERAGE &&
          (qTerms.length < 3 || hasQueryBigram(h.item, qTerms));
      })
      .sort(function (a, b) { return b.score - a.score || String(b.item.date || "").localeCompare(String(a.item.date || "")); })
      .slice(0, limit || 5);
    return { qTerms: qTerms, hits: hits };
  }

  function hasQueryBigram(item, qTerms) {
    var toks = tokenize((item.title || "") + " " + (item.category || "") + " " +
      ((item.tags || []).join(" ")) + " " + (item.body || item.detail || "") +
      (item.expires ? " expires " + item.expires : "")).map(stem);
    var pairs = new Set();
    for (var i = 0; i < toks.length; i++)
      for (var d = 1; d <= 3 && i + d < toks.length; d++) pairs.add(toks[i] + " " + toks[i + d]);
    for (var j = 0; j + 1 < qTerms.length; j++) {
      var aOpts = [qTerms[j]].concat(SYN[qTerms[j]] || []);
      var bOpts = [qTerms[j + 1]].concat(SYN[qTerms[j + 1]] || []);
      for (var a = 0; a < aOpts.length; a++)
        for (var b = 0; b < bOpts.length; b++)
          if (pairs.has(stem(aOpts[a]) + " " + stem(bOpts[b]))) return true;
    }
    return false;
  }

  function citation(hit, n, qTerms) {
    var it = hit.item;
    return {
      n: n, id: it.id, title: it.title || "(untitled)",
      date: it.date || null, by: it.by || "unknown source",
      source: it.source || it.type || "local record",
      category: it.category || it.type || null,
      expires: it.expires || null,
      excerpt: excerpt(it, qTerms),
      score: Math.round(hit.score * 10) / 10,
      label: "[" + n + "] " + (it.title || "(untitled)") +
        (it.date ? " — " + it.date : "") + ", by " + (it.by || "unknown source") +
        " (" + (it.source || it.type || "local record") + ")"
    };
  }

  /* The honest-unknown contract: no hit over threshold => status "unknown",
     zero citations, and an explicit statement of what was searched. */
  function answerQuestion(query, corpus) {
    var res = searchCorpus(query, corpus, 5);
    var searched = Array.isArray(corpus) ? corpus.length : 0;
    if (!res.hits.length) {
      return {
        status: "unknown", query: String(query || ""), searched: searched, citations: [],
        answer: "I don't know — nothing in this home's local records (" + searched +
          " record" + (searched === 1 ? "" : "s") + " searched) answers that. " +
          "Add the document or note to the vault and I can cite it next time. I won't guess.",
        confidence: "none"
      };
    }
    var cites = res.hits.map(function (h, i) { return citation(h, i + 1, res.qTerms); });
    var top = cites[0];
    var answer = top.excerpt + " " + "[" + top.n + "]";
    if (top.expires) answer += " Recorded expiry: " + top.expires + " [" + top.n + "].";
    if (cites[1]) answer += " Also on file: " + cites[1].title + " [" + cites[1].n + "].";
    return {
      status: "answered", query: String(query || ""), searched: searched,
      answer: answer, citations: cites,
      confidence: res.hits[0].coverage >= 0.99 && res.hits[0].score >= 6 ? "high"
        : res.hits[0].coverage >= 0.5 ? "medium" : "low"
    };
  }

  /* ---- Vault ---- */
  var CATEGORIES = ["warranty", "manual", "closing", "permit-inspection", "insurance",
    "receipt-invoice", "photo", "plan-blueprint", "maintenance", "estate-legal", "other"];
  var MAX_BYTES = 25 * 1024 * 1024; // local-only guardrail, stated in UI

  function classifyDoc(name, mime) {
    var n = String(name || "").toLowerCase(), m = String(mime || "").toLowerCase();
    if (m.indexOf("image/") === 0 || /\.(jpe?g|png|gif|webp|heic|heif)$/.test(n)) return "photo";
    if (/warrant/.test(n)) return "warranty";
    if (/manual|guide|handbook|instructions/.test(n)) return "manual";
    if (/closing|deed|title|settlement|hud/.test(n)) return "closing";
    if (/permit|inspection|certificate.of.occupancy|\bco\b/.test(n)) return "permit-inspection";
    if (/insurance|policy|claim/.test(n)) return "insurance";
    if (/receipt|invoice|bill/.test(n)) return "receipt-invoice";
    if (/plan|blueprint|floor|survey|plat/.test(n)) return "plan-blueprint";
    if (/will|trust|estate|poa|power.of.attorney/.test(n)) return "estate-legal";
    if (/maintenance|service|repair/.test(n)) return "maintenance";
    return "other";
  }
  function isTextLike(name, mime) {
    return /^text\//.test(mime || "") || /\.(txt|md|csv|json|log)$/i.test(name || "");
  }
  function validateFile(meta) {
    if (!meta || !meta.name) return { ok: false, reason: "No file name." };
    if (!meta.size) return { ok: false, reason: "File is empty (0 bytes)." };
    if (meta.size > MAX_BYTES) return { ok: false, reason: "Over the 25 MB local-vault limit (" + fmtBytes(meta.size) + ")." };
    return { ok: true };
  }
  function fmtBytes(b) {
    if (!b && b !== 0) return "?";
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    return (b / 1048576).toFixed(2) + " MB";
  }
  /* OCR is NOT connected. This stub never invents text from an image/PDF. */
  function ocrStub(meta) {
    if (isTextLike(meta.name, meta.type)) {
      return { status: "text-extracted-locally", label: "Plain-text file — text read locally in your browser (not OCR) and indexed for Ask Orivaz." };
    }
    return { status: "ocr-not-connected", label: "OCR not connected (stub): no text was extracted from this file, and none was invented. Add a note/tags so Ask Orivaz can find it, or upload a .txt version." };
  }
  function makeImportEntry(fileMeta, result, whenISO) {
    return {
      id: "imp-" + Math.abs(hash((fileMeta.name || "") + (whenISO || "") + (fileMeta.size || 0))),
      at: whenISO || null, name: fileMeta.name || "(unnamed)",
      size: fileMeta.size || 0, type: fileMeta.type || "",
      category: result.category || classifyDoc(fileMeta.name, fileMeta.type),
      outcome: result.ok ? "stored" : "rejected",
      reason: result.ok ? null : result.reason,
      ocr: ocrStub(fileMeta).status
    };
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  /* Vault doc -> Ask corpus item. Only real extracted text / user notes enter. */
  function docToCorpusItem(doc) {
    return {
      id: "vault:" + doc.id, title: doc.name, type: "vault document",
      category: doc.category, date: (doc.addedAt || "").slice(0, 10) || null,
      by: doc.by || "Homeowner", source: "document vault (this device)",
      tags: doc.tags || [],
      body: [doc.note || "", doc.extractedText || ""].join(" ").trim() ||
        ("Vault file " + doc.name + " (" + (doc.category || "other") + "). No extracted text on file.")
    };
  }

  return {
    tokenize: tokenize, contentTerms: contentTerms, searchCorpus: searchCorpus,
    answerQuestion: answerQuestion, classifyDoc: classifyDoc, isTextLike: isTextLike,
    validateFile: validateFile, fmtBytes: fmtBytes, ocrStub: ocrStub,
    makeImportEntry: makeImportEntry, docToCorpusItem: docToCorpusItem,
    CATEGORIES: CATEGORIES, MAX_BYTES: MAX_BYTES, MIN_SCORE: MIN_SCORE, MIN_COVERAGE: MIN_COVERAGE
  };
});
