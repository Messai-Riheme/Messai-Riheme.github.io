// In-browser inference for the trained breast cancer SVM (scikit-learn SVC, RBF kernel, probability=True).
// Parameters are exported from models/model.pkl and models/scaler.pkl of
// https://github.com/Messai-Riheme/breast-cancer-prediction . No server, no API key.
(function (root) {
  "use strict";

  function sigmoid(dec, A, B) {
    var f = dec * A + B;
    return f >= 0 ? Math.exp(-f) / (1 + Math.exp(-f)) : 1 / (1 + Math.exp(f));
  }

  // libsvm multiclass_probability for k = 2 (scikit-learn uses it even for binary problems).
  function coupling(r01) {
    var k = 2, r = [[0, r01], [1 - r01, 0]], p = [0.5, 0.5], eps = 0.005 / k;
    var Q = [[0, 0], [0, 0]], t, j, it;
    for (t = 0; t < k; t++) {
      for (j = 0; j < t; j++) { Q[t][t] += r[j][t] * r[j][t]; Q[t][j] = Q[j][t]; }
      for (j = t + 1; j < k; j++) { Q[t][t] += r[j][t] * r[j][t]; Q[t][j] = -r[j][t] * r[t][j]; }
    }
    for (it = 0; it < 100; it++) {
      var Qp = [0, 0], pQp = 0, maxErr = 0;
      for (t = 0; t < k; t++) { for (j = 0; j < k; j++) Qp[t] += Q[t][j] * p[j]; pQp += p[t] * Qp[t]; }
      for (t = 0; t < k; t++) maxErr = Math.max(maxErr, Math.abs(Qp[t] - pQp));
      if (maxErr < eps) break;
      for (t = 0; t < k; t++) {
        var diff = (-Qp[t] + pQp) / Q[t][t];
        p[t] += diff;
        pQp = (pQp + diff * (diff * Q[t][t] + 2 * Qp[t])) / (1 + diff) / (1 + diff);
        for (j = 0; j < k; j++) { Qp[j] = (Qp[j] + diff * Q[t][j]) / (1 + diff); p[j] /= (1 + diff); }
      }
    }
    return p;
  }

  function SVM(model) { this.m = model; }

  SVM.prototype.scale = function (x) {
    var m = this.m;
    return x.map(function (v, i) { return (v - m.mean[i]) / m.scale[i]; });
  };

  // Same value as scikit-learn's decision_function: > 0 means malignant.
  SVM.prototype.decision = function (x) {
    var m = this.m, z = this.scale(x), s = m.intercept;
    for (var i = 0; i < m.sv.length; i++) {
      var sv = m.sv[i], d2 = 0;
      for (var j = 0; j < z.length; j++) { var d = sv[j] - z[j]; d2 += d * d; }
      s += m.coef[i] * Math.exp(-m.gamma * d2);
    }
    return s;
  };

  // Same value as predict_proba(x)[:, 1] (probability of malignant).
  SVM.prototype.probability = function (x) {
    var r = Math.min(Math.max(sigmoid(-this.decision(x), this.m.probA, this.m.probB), 1e-7), 1 - 1e-7);
    return coupling(r)[1];
  };

  SVM.prototype.predict = function (x) {
    var d = this.decision(x);
    return { label: d > 0 ? 1 : 0, decision: d, probability: this.probability(x) };
  };

  if (typeof module !== "undefined" && module.exports) module.exports = SVM;
  else root.BreastSVM = SVM;
})(this);
