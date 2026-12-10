var RedsCharts = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // preview/lfc-kline/reds-charts.mjs
  var reds_charts_exports = {};
  __export(reds_charts_exports, {
    dvDonut: () => dvDonut,
    dvRanked: () => dvRanked,
    hoverOff: () => hoverOff,
    hoverOn: () => hoverOn,
    rcClaims: () => rcClaims,
    rcDumbbell: () => rcDumbbell
  });

  // ../liverpool_data/web/src/lib/reds/charts/core.js
  var h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var num = (v) => v == null ? "\u2014" : v >= 10 ? Number(v).toFixed(1) : Number(v).toFixed(2);
  var pc0 = (v) => v == null ? "\u2014" : Math.round(v * 100) + "%";
  var pc1 = (v) => (v * 100).toFixed(1) + "%";
  var clampV = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  var item = (i, read, extra = "") => `data-i="${i}" data-read="${h(read)}" ${extra}`;
  function hoverOn(host, el) {
    const i = el.dataset.i;
    if (host.dataset.on === i) return;
    host.dataset.on = i;
    host.querySelectorAll("[data-i]").forEach((x) => {
      x.classList.toggle("dim", x.dataset.i !== i);
      x.classList.toggle("on", x.dataset.i === i);
    });
    const read = host.querySelector("[data-readout]");
    if (read) {
      if (read.dataset.default == null) read.dataset.default = read.innerHTML;
      read.innerHTML = el.dataset.read || read.dataset.default;
    }
    for (const [key, sel] of [["alt", "[data-alt-target]"], ["alt2", "[data-alt2-target]"]]) {
      const t = host.querySelector(sel);
      if (t) {
        if (t.dataset.default == null) t.dataset.default = t.textContent;
        t.textContent = el.dataset[key] ?? t.dataset.default;
      }
    }
  }
  function hoverOff(host) {
    if (host.dataset.on == null) return;
    delete host.dataset.on;
    host.querySelectorAll("[data-i]").forEach((x) => x.classList.remove("dim", "on"));
    const read = host.querySelector("[data-readout]");
    if (read && read.dataset.default != null) read.innerHTML = read.dataset.default;
    host.querySelectorAll("[data-alt-target],[data-alt2-target]").forEach((t) => {
      if (t.dataset.default != null) t.textContent = t.dataset.default;
    });
  }

  // ../liverpool_data/web/src/lib/reds/voice.js
  var NAME = "REDS";
  var plain = (s) => String(s ?? "").replace(/（低于七成，模型拿不准）/g, "").replace(/模型拿不准谁/g, NAME + " \u8FD8\u8BF4\u4E0D\u51C6\u8C01").replace(/模型拿不准/g, "\u4E0B\u7ED3\u8BBA\u8FD8\u65E9").replace(/还没有可用模型|还没有模型/g, "\u8FD8\u7B54\u4E0D\u4E0A").replace(/模型/g, ` ${NAME} `).replace(/ +([，。；：、）」])/g, "$1").replace(/([（「]) +/g, "$1").trim();
  var sayVerdict = (v) => plain(v);
  var GAP_BANDS = { "<10": "10% \u4EE5\u5185", "10-25": "10\u201325%", "25-50": "25\u201350%", "50+": "50% \u4EE5\u4E0A" };
  var sayGap = (as, band, short = false) => as === "close" ? short ? "\u5DEE\u4E0D\u5230 1 \u6B21" : "\u76F8\u5DEE\u4E0D\u5230 1 \u6B21" : `${as === "under" ? "\u4F4E\u4E8E" : "\u9AD8\u4E8E"}${short ? "" : "\u5B9E\u9645"} ${GAP_BANDS[band] || ""}`.trim();
  var gapLine = (as, band) => `${NAME} \u7684\u9884\u8BA1${as === "close" ? "\u548C\u5B9E\u9645" : ""}${sayGap(as, band)}`;
  var LABEL_ZH = { duel_success: "\u5BF9\u6297\u6210\u529F\u7387", shots: "\u5C04\u95E8", final_third: "\u8FDB\u5165\u6700\u540E\u4E09\u533A\u7684\u4F20\u7403", interceptions: "\u62E6\u622A", tackles_int: "\u62A2\u65AD+\u62E6\u622A", dribbled_past: "\u88AB\u8FC7", dispossessed: "\u4E22\u5931\u7403\u6743", involvement: "\u8FDB\u7403\u53C2\u4E0E" };
  var claimLabel = (c) => LABEL_ZH[c.label] || c.label;
  var REASONS = [[/^本季比赛太少：只踢了 (\d+) 场$/, "\u672C\u5B63\u53EA\u8E22\u4E86 $1 \u573A"], [/^比赛太少：在这个位置一共只踢了 (\d+) 场$/, "\u5728\u8FD9\u4E2A\u4F4D\u7F6E\u4E00\u5171\u53EA\u8E22\u4E86 $1 \u573A"], [/^本季和此前的表现一高一低.*$/, "\u672C\u5B63\u548C\u4EE5\u524D\u4E00\u9AD8\u4E00\u4F4E"], [/^差距太小.*$/, "\u4E24\u8FB9\u5DEE\u8DDD\u4E0D\u5230\u4E00\u6210"], [/^指标本身起伏大：往季模型在这个指标上只判对 (\d+)%$/, `\u8FD9\u9879\u6307\u6807\u672C\u8EAB\u8D77\u4F0F\u5927\uFF0C${NAME} \u8FC7\u53BB\u5728\u5B83\u4E0A\u9762\u53EA\u5224\u5BF9 $1%`], [/^各项线索互相抵消.*$/, "\u51E0\u6761\u7EBF\u7D22\u4E92\u76F8\u62B5\u6D88"]];
  var reasonText = (m) => {
    for (const [re, to] of REASONS) if (re.test(m)) return m.replace(re, to);
    return plain(m);
  };

  // ../liverpool_data/web/src/lib/reds/charts/dataviz.js
  function dvDonut(segments, label) {
    const R = 54, CC = 2 * Math.PI * R;
    let acc = 0;
    const arcs = segments.map((s, i) => {
      const len = s.value * CC, a = `<circle r="${R}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(CC - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" ${item(i, "", `data-alt="${pc1(s.value)}" data-alt2="${h(s.label)}"`)}/>`;
      acc += len;
      return a;
    }).join("");
    return `<figure class="dv dv-donut" data-hover><svg viewBox="0 0 140 140" role="img" aria-label="${h(label + "\uFF1A" + segments.map((s) => s.label + " " + pc1(s.value)).join("\uFF0C"))}"><g transform="translate(70,70) rotate(-90)"><circle r="${R}" fill="none" stroke="#00000010" stroke-width="18"/>${arcs}</g><text x="70" y="70" text-anchor="middle" class="dv-big" data-alt-target>${pc1(segments[0].value)}</text><text x="70" y="88" text-anchor="middle" class="dv-sub" data-alt2-target>${h(segments[0].label)}</text></svg><figcaption class="dv-legend">${segments.map((s, i) => `<button type="button" ${item(i, "", `data-alt="${pc1(s.value)}" data-alt2="${h(s.label)}"`)}><i style="background:${s.color}"></i>${h(s.label)}<b>${pc1(s.value)}</b></button>`).join("")}</figcaption></figure>`;
  }
  function dvRanked(rows, { probability = false, unit = "", signed = false } = {}) {
    const max = probability ? 1 : Math.max(...rows.map((r) => signed ? Math.abs(r.value) : r.value), 1e-6), text = (v) => probability ? pc1(v) : (signed && v > 0 ? "+" : "") + num(v) + unit;
    return `<figure class="dv" data-hover><div class="dv-ranked" role="img" aria-label="${h(rows.map((r) => r.label + " " + text(r.value)).join("\uFF0C"))}">${rows.map((r, i) => `<button type="button" class="dv-rank" style="--i:${i}" ${item(i, "")}><span class="dv-rank-n">${i + 1}</span><span class="dv-rank-body"><span class="dv-rank-lab">${h(r.label)}<b>${text(r.value)}</b></span><span class="dv-rank-track"><i style="width:${Math.max(2, (signed ? Math.abs(r.value) : r.value) / max * 100).toFixed(1)}%${signed && r.value < 0 ? ";background:var(--slate, #8592a3)" : ""}"></i></span></span></button>`).join("")}</div></figure>`;
  }

  // ../liverpool_data/web/src/lib/reds/charts/recon.js
  function rcDumbbell({ groups, max, unit, fmt: fmt2 = (v) => num(v), model = true, hint = "\u6307\u5411\u4E00\u884C\u770B\u5DEE\u591A\u5C11\uFF0C\u70B9\u5F00\u770B\u8FD9\u540D\u7403\u5458" }) {
    const pos = (v) => +clampV(v / max * 100, 0, 100).toFixed(1), judged = groups.some((g) => g.rows.some((r) => r.as));
    let i = 0;
    const row = (r) => {
      const has = r.act != null, as = !has && r.as, pl = pos(r.pred), al = has ? pos(r.act) : 0, size = r.minutes != null ? Math.round(7 + clampV(r.minutes, 0, 90) / 90 * 9) : 12;
      const read = `<b>${h(r.name)}</b><span>\u9884\u6D4B ${fmt2(r.pred)} ${h(unit)}</span>${has ? `<span>\u5B9E\u9645 ${fmt2(r.act)} ${h(unit)}</span><span>\u5DEE ${fmt2(Math.abs(r.act - r.pred))}</span>` : as ? `<span>${gapLine(as, r.gap)}</span>${r.exp != null && r.minutes != null ? `<span>\u6309\u51FA\u573A ${Math.round(r.minutes)}\u2032 \u6298\u7B97\uFF0C\u7EA6 ${num(r.exp)} \u6B21</span>` : ""}` : `<span>${h(r.pending || "\u6570\u636E\u8FD8\u6CA1\u51FA")}</span>`}${r.minutes != null ? `<span>\u51FA\u573A ${Math.round(r.minutes)}\u2032</span>` : ""}`;
      return `<button type="button" class="rc-row${has || as ? "" : " pending"}" data-player="${r.key}" style="--i:${i}" ${item(i, read)} aria-label="${h(r.name)}\uFF1A\u9884\u6D4B ${fmt2(r.pred)}\uFF0C${has ? "\u5B9E\u9645 " + fmt2(r.act) : as ? gapLine(as, r.gap) : h(r.pending || "\u6570\u636E\u8FD8\u6CA1\u51FA")}"><span class="rc-name"><b>${h(r.name)}</b>${r.note ? `<small>${h(r.note)}</small>` : ""}</span><span class="rc-track">${has ? `<i class="rc-link" style="left:${Math.min(pl, al)}%;width:${Math.abs(pl - al).toFixed(1)}%"></i><i class="rc-act" style="left:${al}%;width:${size}px;height:${size}px"></i>` : ""}<i class="rc-pred${model ? "" : " nomodel"}${has && Math.abs(pl - al) < 1.2 ? " hit" : ""}${as ? ` as-${as}` : ""}" style="left:${pl}%"></i></span><span class="rc-val">${fmt2(r.pred)}<em>\u2192</em>${has ? `<b>${fmt2(r.act)}</b>` : as ? `<b class="as as-${as}">${sayGap(as, r.gap, true)}</b>` : '<b class="wait">\u6CA1\u51FA</b>'}</span></button>`;
    };
    const keys = judged ? '<span class="rc-key"><i class="rc-pred as-close"></i>\u548C\u5B9E\u9645\u76F8\u5DEE\u4E0D\u5230 1 \u6B21</span><span class="rc-key"><i class="rc-pred"></i>\u9AD8\u4E8E\u6216\u4F4E\u4E8E\u5B9E\u9645\uFF0C\u6309\u5DEE\u4E86\u51E0\u6210\u5206\u6863</span>' : '<span class="rc-key"><i class="rc-act"></i>\u5B9E\u9645</span>';
    return `<figure class="dv rc${judged ? " judged" : ""}" data-hover>${groups.filter((g) => g.rows.length).map((g) => `<div class="rc-group"><div class="rc-head"><span>${h(g.title)}</span><span class="rc-axis"><span>0</span><span>${fmt2(max / 2)}</span><span>${fmt2(max)} ${h(unit)}</span></span><span>${judged ? "\u9884\u6D4B \u2192 \u6BD4\u5B9E\u9645" : "\u9884\u6D4B \u2192 \u5B9E\u9645"}</span></div>${g.rows.map(row).join("")}${g.after || ""}</div>`).join("")}<figcaption class="dv-read" data-readout><span class="rc-key"><i class="rc-pred${model ? "" : " nomodel"}"></i>\u8D5B\u524D${model ? "\u9884\u6D4B" : `\u7684\u6570\uFF08${NAME} \u8FD8\u6CA1\u5F00\u59CB\u731C\uFF09`}</span>${keys}<em>${h(hint)}</em></figcaption></figure>`;
  }
  function rcClaims(claims) {
    const kind = (c) => c.confidence == null ? "none" : c.decided ? "yes" : "unsure";
    const n = (k) => claims.filter((c) => kind(c) === k).length, parts = [["yes", "\u6709\u7ED3\u8BBA"], ["unsure", "\u4E0B\u7ED3\u8BBA\u8FD8\u65E9"], ["none", "\u8FD8\u7B54\u4E0D\u4E0A"]].filter(([k]) => n(k));
    return `<figure class="dv rc-claims" data-hover><div class="rc-claims-bar" role="img" aria-label="${parts.map(([k, l]) => `${l} ${n(k)} \u6761`).join("\uFF0C")}">${parts.map(([k]) => `<i class="c-${k}" style="flex:${n(k)}"></i>`).join("")}</div><p class="rc-claims-sum">${claims.length} \u6761\u8BF4\u6CD5\uFF1A${parts.map(([k, l]) => `<b class="c-${k}">${n(k)}</b> \u6761${l}`).join("\uFF0C")}\u3002</p>${claims.map((c, i) => {
      const k = kind(c), conf = c.confidence, line = c.confidenceLine;
      return `<div class="rc-claim" tabindex="0" style="--i:${i}" ${item(i, `<b>${h(claimLabel(c))}</b><span>${h(c.claim || sayVerdict(c.verdict))}</span>`)}><b class="rc-claim-name">${h(c.group ? c.group + " \xB7 " : "")}${h(claimLabel(c))}</b><span class="rc-chip c-${k}">${h(k === "none" ? "\u8FD8\u7B54\u4E0D\u4E0A" : sayVerdict(c.verdict))}</span><div class="rc-claim-body">${conf == null ? `<p class="rc-nomodel">${c.claim ? `\u8FD9\u6761\u770B\u7684\u662F\u300C${h(c.claim)}\u300D\u3002` : ""}\u8FD9\u9879\u6570\u636E\u8FD8\u4E0D\u591F ${NAME} \u5B66\u3002</p>` : `<div class="rc-conf"><span class="rc-conf-track" role="meter" aria-label="${h(claimLabel(c))}\u7684\u628A\u63E1" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(conf * 100)}"><i class="c-${k}" style="width:${(conf * 100).toFixed(1)}%"></i>${line != null ? `<em style="left:${(line * 100).toFixed(1)}%"></em>` : ""}</span><b>\u628A\u63E1 ${pc0(conf)}</b></div><p>${c.claim ? `\u8FD9\u6761\u770B\u7684\u662F\u300C${h(c.claim)}\u300D\u3002` : ""}${k === "unsure" ? `\u6211\u4EEC\u5148\u4E0D\u8BF4\u6B7B${(c.missing || []).length ? `\uFF0C${c.missing.map((m) => h(reasonText(m))).join("\uFF1B")}` : ""}\u3002` : c.pastRight != null ? `\u540C\u6837\u7684\u628A\u63E1\uFF0C${NAME} \u8FC7\u53BB 100 \u6B21\u5BF9\u4E86 ${Math.round(c.pastRight * 100)} \u6B21\u3002` : ""}</p>`}</div></div>`;
    }).join("")}<figcaption class="dv-read" data-readout><span class="rc-key"><i class="sw c-yes"></i>\u6709\u7ED3\u8BBA</span><span class="rc-key"><i class="sw c-unsure"></i>\u4E0B\u7ED3\u8BBA\u8FD8\u65E9</span><span class="rc-key"><i class="rc-line"></i>\u4E03\u6210\u7EBF</span><em>\u6307\u5411\u4E00\u6761\u770B\u5B83\u6BD4\u7684\u662F\u4EC0\u4E48</em></figcaption></figure>`;
  }
  return __toCommonJS(reds_charts_exports);
})();
