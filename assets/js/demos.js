// Interactive demos: breast cancer SVM (real model), ML workflow, Med-VQA explorer, BI dashboard (synthetic data).
(function () {
  "use strict";
  var P = window.portfolio || {};
  var gsap = window.gsap, anim = !!(gsap && !P.reduce);
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nice(n) { return n.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  var nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  function money(v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + " M" : v >= 1e3 ? nf0.format(v / 1e3) + " k" : nf0.format(v); }

  /* ---------- Shared tooltip ---------- */
  var tip = el("div", { "class": "chart-tip", role: "status" }); document.body.appendChild(tip);
  function showTip(e, html) { tip.innerHTML = html; tip.classList.add("show"); moveTip(e); }
  function moveTip(e) {
    var x = e.clientX + 14, y = e.clientY + 14, r = tip.getBoundingClientRect();
    if (x + r.width > window.innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { tip.classList.remove("show"); }

  /* ---------- Horizontal bar chart (single series, one highlighted) ---------- */
  function hbars(container, items, fmt, max) {
    container.innerHTML = "";
    max = max || Math.max.apply(null, items.map(function (d) { return d.value; }));
    var fills = [];
    items.forEach(function (d) {
      var row = el("div", { "class": "hbar" + (d.hi ? " hi" : "") });
      row.innerHTML = '<span class="lab" title="' + esc(d.label) + '">' + esc(d.label) + '</span><span class="track"><span class="fill" style="display:block;width:' + (100 * d.value / max).toFixed(2) + '%"></span></span><span class="val">' + fmt(d.value) + "</span>";
      if (d.tip) {
        row.addEventListener("pointerenter", function (e) { showTip(e, d.tip); });
        row.addEventListener("pointermove", moveTip);
        row.addEventListener("pointerleave", hideTip);
      }
      container.appendChild(row); fills.push(row.querySelector(".fill"));
    });
    if (anim) gsap.from(fills, { scaleX: 0, duration: .7, ease: "power3.out", stagger: .05 });
  }

  /* ---------- Demo tabs ---------- */
  var tabs = $$(".demo-tab"), panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
  var inited = {};
  function selectDemo(i, focus) {
    tabs.forEach(function (t, j) { var on = i === j; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; panels[j].hidden = !on; });
    if (focus) tabs[i].focus();
    var id = panels[i].id;
    if (!inited[id] && inits[id]) { inited[id] = true; inits[id](); }
    if (anim) gsap.fromTo(panels[i], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .35, ease: "power2.out" });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectDemo(i); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, k = null;
      if (e.key === "ArrowRight") k = (i + 1) % n; else if (e.key === "ArrowLeft") k = (i - 1 + n) % n; else if (e.key === "Home") k = 0; else if (e.key === "End") k = n - 1;
      if (k !== null) { e.preventDefault(); selectDemo(k, true); }
    });
  });

  var dataCache = {};
  function getJSON(url) { if (!dataCache[url]) dataCache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }); return dataCache[url]; }
  function fail(panel, err) { panel.insertAdjacentHTML("beforeend", '<p class="demo-disclaimer">This demo could not load its data (' + esc(err.message) + "). Please reload the page.</p>"); }

  /* ======================= Breast cancer (real model) ======================= */
  function initBC() {
    var panel = $("#demo-bc");
    getJSON("assets/data/svm_model.json").then(function (m) {
      var svm = new window.BreastSVM(m);
      var top = m.importance.slice(0, 6).map(function (d) { return m.features.indexOf(d.Feature); });
      var current = 0, x = m.cases[0].x.slice();
      var box = $("#bc-sliders");
      top.forEach(function (fi) {
        var lo = m.min[fi], hi = m.max[fi], step = (hi - lo) / 200, id = "sl-" + fi;
        var w = el("div", { "class": "slider" });
        w.innerHTML = '<label for="' + id + '"><span>' + esc(nice(m.features[fi])) + '</span><output id="' + id + '-o"></output></label>' +
          '<input type="range" id="' + id + '" min="' + lo + '" max="' + hi + '" step="' + step.toPrecision(3) + '">' +
          '<div class="range-ends"><span>' + +lo.toPrecision(3) + '</span><span>dataset range</span><span>' + +hi.toPrecision(3) + "</span></div>";
        box.appendChild(w);
        var input = w.querySelector("input");
        input.addEventListener("input", function () { x[fi] = parseFloat(input.value); render(true); });
      });
      function syncSliders() {
        top.forEach(function (fi) { var i = document.getElementById("sl-" + fi); i.value = x[fi]; });
      }
      var fill = $("#gauge-fill"), lastP = null;
      function render(edited) {
        top.forEach(function (fi) { document.getElementById("sl-" + fi + "-o").textContent = (+x[fi].toPrecision(4)).toString(); });
        var r = svm.predict(x), pct = r.probability * 100, c = m.cases[current];
        fill.style.strokeDasharray = pct.toFixed(1) + " 100";
        fill.classList.toggle("mal", r.label === 1);
        var pEl = $("#bc-prob");
        if (anim && lastP !== null) { var o = { v: lastP }; gsap.to(o, { v: pct, duration: .4, onUpdate: function () { pEl.textContent = o.v.toFixed(1) + "%"; } }); }
        else pEl.textContent = pct.toFixed(1) + "%";
        lastP = pct;
        var v = $("#bc-verdict");
        v.className = "verdict " + (r.label ? "mal" : "ben");
        v.textContent = r.label ? "Predicted: malignant" : "Predicted: benign";
        $("#bc-dec").textContent = (r.decision > 0 ? "+" : "") + r.decision.toFixed(3);
        $("#bc-truth").textContent = edited ? "n/a (values edited)" : (c.label ? "Malignant" : "Benign");
        var note = $("#bc-note");
        if (!edited && c.kind === "missed") note.textContent = "This is one of the 3 malignant tumours my model misses at the default threshold (out of 42 in the test set). Lowering the threshold would catch it, at the cost of more false alarms: this is the main limitation reported in the README.";
        else note.textContent = "The class comes from the SVM decision function (positive means malignant), as in the Streamlit app; the probability comes from Platt scaling. Verified against scikit-learn on all 114 test samples.";
      }
      function loadCase(i) {
        current = i; x = m.cases[i].x.slice(); syncSliders(); render(false);
        $$(".case-picker .pill").forEach(function (b, j) { b.classList.toggle("is-on", j === i); b.setAttribute("aria-pressed", String(j === i)); });
      }
      $(".case-picker").addEventListener("click", function (e) { var b = e.target.closest("[data-case]"); if (b) loadCase(+b.getAttribute("data-case")); });
      $("#bc-reset").addEventListener("click", function () { loadCase(current); });
      loadCase(0);
    }).catch(function (e) { fail(panel, e); });
  }

  /* ======================= ML workflow ======================= */
  function initML() {
    var panel = $("#demo-ml"), body = $("#ml-body");
    getJSON("assets/data/svm_model.json").then(function (m) {
      var metric = "Accuracy";
      var steps = [
        function () {
          return ['<div><h4>1. The data</h4><p>Wisconsin Diagnostic Breast Cancer dataset: <strong>569 tumours</strong>, each described by <strong>30 measurements</strong> of cell nuclei (mean, standard error and worst value of radius, texture, perimeter, area, smoothness, compactness, concavity, concave points, symmetry and fractal dimension).</p><p>I re-encoded the labels so that <strong>1 = malignant</strong>, the class we must not miss.</p></div>',
            '<div class="step-visual"><h4 class="chart-title">Class balance</h4><div class="splitbar"><div style="flex:357;background:var(--s-local)">357 benign</div><div style="flex:212;background:var(--s-export)">212 malignant</div></div><div class="split-legend"><span><i class="swatch" style="background:var(--s-local)"></i>Benign 62.7%</span><span><i class="swatch" style="background:var(--s-export)"></i>Malignant 37.3%</span></div></div>'];
        },
        function () {
          return ['<div><h4>2. Train/test split</h4><p>A <strong>stratified 80/20 split</strong> with a fixed seed keeps the same class proportions in both sets. The test set is put aside and only used to report the final scores.</p></div>',
            '<div class="step-visual"><h4 class="chart-title">569 samples</h4><div class="splitbar"><div style="flex:455;background:#334155">455 training</div><div style="flex:114;background:var(--bar)">114 test</div></div><div class="split-legend"><span>Test set: 72 benign, 42 malignant</span></div></div>'];
        },
        function () {
          return ['<div><h4>3. Feature scaling</h4><p>Features range from about 0.001 to 4,000, and SVM and k-NN are sensitive to scale. A <strong>StandardScaler</strong> is fitted <strong>on the training set only</strong>, then applied to the test set, so no information leaks from the test data.</p></div>',
            '<div class="step-visual"><div class="formula">z = (x − μ<sub>train</sub>) / σ<sub>train</sub></div><p class="demo-note" style="text-align:center">μ and σ are computed on the 455 training samples only.</p></div>'];
        },
        function () {
          return ['<div><h4>4. Compare five models</h4><p>Logistic regression, k-NN (k = 5), decision tree, random forest (100 trees) and an SVM with an RBF kernel, all trained on the same data.</p><p>SVM and random forest tie on the test set, so I used <strong>5-fold stratified cross-validation</strong> to choose: SVM 97.14% vs random forest 96.48% mean accuracy.</p></div>',
            '<div class="step-visual"><div class="metric-switch" role="group" aria-label="Metric">' + ["Accuracy", "Precision", "Recall", "F1-score"].map(function (k) { return '<button type="button" class="pill' + (k === metric ? " is-on" : "") + '" data-metric="' + k + '" aria-pressed="' + (k === metric) + '">' + k + "</button>"; }).join("") + '</div><h4 class="chart-title">' + metric + ' on the test set (114 samples)</h4><div class="hbar-chart" id="ml-chart"></div></div>'];
        },
        function () {
          return ['<div><h4>5. Explain the model</h4><p><strong>Permutation importance</strong>: shuffle one feature at a time on the test set and measure how much accuracy drops. Texture and concave points of the worst cells matter most to my SVM.</p></div>',
            '<div class="step-visual"><h4 class="chart-title">Top 10 features: mean accuracy drop when shuffled</h4><div class="hbar-chart" id="ml-imp"></div></div>'];
        },
        function () {
          return ['<div><h4>6. Deploy</h4><p>The scaler, feature list and SVM are saved with joblib and loaded by a <strong>Streamlit dashboard</strong> (prediction, model comparison, feature importance, history).</p><p>For this portfolio I exported the same trained parameters to JavaScript: the <strong>Breast cancer model</strong> tab runs it in your browser, and I checked it against scikit-learn on all 114 test samples (same class every time).</p></div>',
            '<div class="step-visual"><img src="assets/img/projects/bc-prediction.webp" alt="Prediction page of the Streamlit dashboard" loading="lazy" width="1400" height="875" style="border-radius:8px;border:1px solid var(--line)"></div>'];
        }
      ];
      function draw(i) {
        var html = steps[i]();
        body.innerHTML = html[0] + html[1];
        $$(".step", panel).forEach(function (b, j) { b.classList.toggle("is-on", j === i); b.classList.toggle("done", j < i); b.setAttribute("aria-pressed", String(j === i)); });
        if (i === 3) {
          hbars($("#ml-chart"), m.comparison.map(function (d) { return { label: d.Model, value: d[metric], hi: d.Model === "SVM", tip: "<b>" + esc(d.Model) + "</b><div>Accuracy " + (d.Accuracy * 100).toFixed(2) + "% · Precision " + (d.Precision * 100).toFixed(2) + "%<br>Recall " + (d.Recall * 100).toFixed(2) + "% · F1 " + d["F1-score"].toFixed(3) + "</div>" }; }), function (v) { return (v * 100).toFixed(1) + "%"; }, 1);
          $$("[data-metric]", body).forEach(function (b) { b.addEventListener("click", function () { metric = b.getAttribute("data-metric"); draw(3); }); });
        }
        if (i === 4) hbars($("#ml-imp"), m.importance.slice(0, 10).map(function (d, k) { return { label: nice(d.Feature), value: d.Importance, hi: k === 0 }; }), function (v) { return v.toFixed(4); });
        if (anim) gsap.from(body.children, { opacity: 0, y: 10, duration: .35, stagger: .06, ease: "power2.out" });
      }
      $(".steps", panel).addEventListener("click", function (e) { var b = e.target.closest("[data-step]"); if (b) draw(+b.getAttribute("data-step")); });
      draw(0);
    }).catch(function (e) { fail(panel, e); });
  }

  /* ======================= Med-VQA explorer ======================= */
  var VQA = {
    img: ["Medical image", "A radiology image (X-ray, CT or MRI) from VQA-RAD. It is converted to RGB, resized to 224 × 224 and normalised with the statistics of the pretrained ViT checkpoint (mean = std = 0.5)."],
    q: ["Clinical question", "For example <em>“Is there evidence of a pleural effusion?”</em> (closed, yes/no) or <em>“Which plane is this image taken in?”</em> (open). Lower-cased, split into WordPiece tokens, truncated to 32 tokens; an attention mask marks padding."],
    vit: ["ViT-Large (google/vit-large-patch16-224)", "Splits the image into 196 patches of 16 × 16 pixels, adds a [CLS] token and applies 24 self-attention layers. We keep <strong>all 197 output tokens</strong> so the fusion can look at specific regions. Output: <code>[B, 197, 1024]</code>."],
    bert: ["BlueBERT", "BERT-base further pre-trained on PubMed abstracts and MIMIC-III clinical notes, so it represents clinical vocabulary (“effusion”, “hilar”) better than a general model. Output: one vector per token, <code>[B, L, 768]</code>, then projected to 1024."],
    fusion: ["Bidirectional co-attention (the key component)", "Two blocks run in parallel: <strong>text → image</strong> (each word gathers the visual evidence it needs) and <strong>image → text</strong> (each region is re-weighted by the question), with residual connections, LayerNorm and a feed-forward network. The two streams are concatenated into one fused sequence <code>[B, L + 197, 1024]</code>. Unlike pooling, this keeps the spatial detail of the 196 patches."],
    t5: ["T5-Large encoder–decoder", "The fused sequence enters T5 through <code>inputs_embeds</code>: the word-embedding lookup is bypassed, so the multimodal vectors themselves are encoded (24 layers) and the decoder (24 layers) generates the answer token by token. Our audit found that the original notebook passed the fusion to T5 as text; the re-implementation fixes this."],
    ans: ["Generated answer", "Short answers such as “yes”, “no” or “axial”, or a free-text phrase. The same generative model handles closed and open questions. Research prototype, not a medical device: answers can be fluent but wrong, and have no confidence estimate."]
  };
  function initVQA() {
    var nodes = $$(".node", $("#demo-vqa")), detail = $("#vqa-detail");
    function show(key) {
      nodes.forEach(function (n) { n.classList.toggle("is-on", n.getAttribute("data-node") === key); });
      detail.innerHTML = "<h4>" + VQA[key][0] + "</h4><p style=\"margin:0\">" + VQA[key][1] + "</p>";
      if (anim) gsap.fromTo(detail, { opacity: .3 }, { opacity: 1, duration: .3 });
    }
    nodes.forEach(function (n) { n.addEventListener("click", function () { show(n.getAttribute("data-node")); }); });
    show("fusion");
    var order = [["img", "q"], ["vit", "bert"], ["fusion"], ["t5"], ["ans"]];
    $("#vqa-play").addEventListener("click", function () {
      var stepI = 0;
      function next() {
        if (stepI >= order.length) return;
        var keys = order[stepI];
        nodes.forEach(function (n) { n.classList.toggle("pulse", keys.indexOf(n.getAttribute("data-node")) > -1); });
        show(keys[keys.length - 1]);
        stepI++;
        setTimeout(function () { if (stepI >= order.length) nodes.forEach(function (n) { n.classList.remove("pulse"); }); else next(); }, P.reduce ? 1500 : 1300);
      }
      next();
    });
    var variants = [
      ["ViT-L + BlueBERT + co-att. + T5-L (retained)", 60.75, true],
      ["ViT-L + BioLinkBERT + co-att. + T5-L", 60.75],
      ["ViT-L + BioMed-RoBERTa + co-att. + T5-L", 58.76],
      ["ViT-B + BERT-base + cross-att. + T5-L", 58.54],
      ["ViT-L + Clinical ModernBERT + co-att. + T5-Base", 54.77],
      ["Retained model, frozen encoders", 37.43]
    ];
    hbars($("#vqa-chart"), variants.map(function (v) { return { label: v[0], value: v[1], hi: !!v[2], tip: "<b>" + esc(v[0]) + "</b><div>Overall accuracy " + v[1].toFixed(2) + "% on 451 test questions</div>" }; }), function (v) { return v.toFixed(2) + "%"; }, 100);
  }

  /* ======================= BI dashboard (synthetic) ======================= */
  function initBI() {
    var panel = $("#demo-bi");
    getJSON("assets/data/bi_synthetic.json").then(function (d) {
      var rows = d.rows.map(function (r) { return { month: r[0], seg: r[1], client: r[2], dep: r[3], country: r[4], rev: r[5], rec: r[6] }; });
      var deps = Array.from(new Set(rows.map(function (r) { return r.dep; }))).sort();
      var depSel = $("#bi-dep");
      deps.forEach(function (x) { depSel.appendChild(el("option", { value: x }, esc(nice(x.toLowerCase())))); });
      var SEG = { L: { name: "Local", color: "var(--s-local)" }, E: { name: "Export", color: "var(--s-export)" } };
      function filtered() {
        var y = $("#bi-year").value, s = $("#bi-seg").value, dp = depSel.value;
        return rows.filter(function (r) { return (y === "all" || r.month.slice(0, 4) === y) && (s === "all" || r.seg === s) && (dp === "all" || r.dep === dp); });
      }
      function kpis(f) {
        var rev = 0, rec = 0; f.forEach(function (r) { rev += r.rev; rec += r.rec; });
        var items = [["Revenue (TND)", money(rev)], ["Collected (TND)", money(rec)], ["Outstanding (TND)", money(rev - rec)], ["Collection rate", rev ? (100 * rec / rev).toFixed(1) + "%" : "–"], ["Invoices", nf0.format(f.length)]];
        $("#bi-kpis").innerHTML = items.map(function (k) { return '<div class="kpi"><span>' + k[0] + "</span><b>" + k[1] + "</b></div>"; }).join("");
        if (anim) gsap.from("#bi-kpis .kpi b", { opacity: 0, y: 6, duration: .3, stagger: .04 });
      }
      function monthly(f) {
        var segs = $("#bi-seg").value === "all" ? ["L", "E"] : [$("#bi-seg").value];
        var months = Array.from(new Set(rows.filter(function (r) { var y = $("#bi-year").value; return y === "all" || r.month.slice(0, 4) === y; }).map(function (r) { return r.month; }))).sort();
        var agg = {}; months.forEach(function (mo) { agg[mo] = { L: 0, E: 0 }; });
        f.forEach(function (r) { if (agg[r.month]) agg[r.month][r.seg] += r.rev; });
        var max = Math.max.apply(null, months.map(function (mo) { return segs.reduce(function (s, k) { return s + agg[mo][k]; }, 0); })) || 1;
        var W = 640, H = 220, pl = 44, pb = 22, pt = 6, bw = (W - pl) / months.length, inner = Math.max(2, bw - 4);
        var raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), nrm = raw / mag;
        var stepV = (nrm <= 1 ? 1 : nrm <= 2 ? 2 : nrm <= 5 ? 5 : 10) * mag;
        var top = Math.ceil(max / stepV) * stepV, sy = function (v) { return pt + (H - pb - pt) * (1 - v / top); };
        var svg = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="Monthly revenue by segment"><g class="grid">';
        for (var v = 0; v <= top + 1e-6; v += stepV) svg += '<line x1="' + pl + '" x2="' + W + '" y1="' + sy(v) + '" y2="' + sy(v) + '"/>';
        svg += '</g><g class="axis">';
        for (v = 0; v <= top + 1e-6; v += stepV) svg += '<text x="' + (pl - 6) + '" y="' + (sy(v) + 3) + '" text-anchor="end">' + money(v) + "</text>";
        months.forEach(function (mo, i) { if (months.length <= 12 || i % 3 === 0) svg += '<text x="' + (pl + i * bw + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + mo.slice(2).replace("-", "/") + "</text>"; });
        svg += "</g>";
        months.forEach(function (mo, i) {
          var x = pl + i * bw + (bw - inner) / 2, base = 0, g = '<g class="col" data-m="' + mo + '">';
          g += '<rect x="' + (pl + i * bw) + '" y="' + pt + '" width="' + bw + '" height="' + (H - pb - pt) + '" fill="transparent"/>';
          segs.forEach(function (k, si) {
            var val = agg[mo][k]; if (val <= 0) return;
            var y1 = sy(base + val), y0 = sy(base), h = Math.max(0, y0 - y1 - (si > 0 ? 2 : 0));
            g += '<rect class="seg" x="' + x + '" y="' + y1 + '" width="' + inner + '" height="' + h + '" rx="' + (si === segs.length - 1 ? 2 : 0) + '" fill="' + SEG[k].color + '"/>';
            base += val;
          });
          svg += g + "</g>";
        });
        svg += "</svg>";
        var box = $("#bi-monthly"); box.innerHTML = svg;
        $$(".col", box).forEach(function (g) {
          var mo = g.getAttribute("data-m");
          var html = function () { return "<b>" + mo + "</b>" + segs.map(function (k) { return "<div>" + SEG[k].name + ": " + nf0.format(agg[mo][k]) + " TND</div>"; }).join(""); };
          g.addEventListener("pointerenter", function (e) { showTip(e, html()); });
          g.addEventListener("pointermove", moveTip);
          g.addEventListener("pointerleave", hideTip);
        });
        if (anim) gsap.from($$("rect.seg", box), { scaleY: 0, transformOrigin: "50% 100%", duration: .5, ease: "power2.out", stagger: .01 });
        $("#bi-legend").innerHTML = segs.length > 1 ? segs.map(function (k) { return '<span><i class="swatch" style="background:' + SEG[k].color + '"></i>' + SEG[k].name + "</span>"; }).join("") : "";
        $("#bi-table").innerHTML = "<table><thead><tr><th>Month</th>" + segs.map(function (k) { return "<th>" + SEG[k].name + "</th>"; }).join("") + "</tr></thead><tbody>" +
          months.map(function (mo) { return "<tr><td>" + mo + "</td>" + segs.map(function (k) { return "<td>" + nf0.format(agg[mo][k]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
      }
      function topClients(f) {
        var by = {};
        f.forEach(function (r) { var c = by[r.client] || (by[r.client] = { rev: 0, rec: 0, seg: r.seg }); c.rev += r.rev; c.rec += r.rec; });
        var list = Object.keys(by).map(function (k) { return { name: k, rev: by[k].rev, rec: by[k].rec, seg: by[k].seg }; }).sort(function (a, b) { return b.rev - a.rev; }).slice(0, 5);
        hbars($("#bi-top"), list.map(function (c, i) { return { label: nice(c.name.toLowerCase()), value: c.rev, hi: i === 0, tip: "<b>" + esc(c.name) + "</b><div>Revenue " + nf0.format(c.rev) + " TND<br>Collection rate " + (100 * c.rec / c.rev).toFixed(1) + "%</div>" }; }), money);
      }
      function update() { var f = filtered(); kpis(f); monthly(f); topClients(f); }
      ["#bi-year", "#bi-seg", "#bi-dep"].forEach(function (s) { $(s).addEventListener("change", update); });
      update();
    }).catch(function (e) { fail(panel, e); });
  }

  var inits = { "demo-bc": initBC, "demo-ml": initML, "demo-vqa": initVQA, "demo-bi": initBI };
  // Initialise the first demo when the section approaches the viewport (keeps the initial page load light).
  var demos = document.getElementById("demos");
  if (demos && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); if (!inited["demo-bc"]) { inited["demo-bc"] = true; initBC(); } } }, { rootMargin: "400px 0px" });
    io.observe(demos);
  } else if (demos) { inited["demo-bc"] = true; initBC(); }
})();
