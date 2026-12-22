/* ============================================================
   主推梯队在线编辑 v1.0  (2026-10-19)
   点「主推梯队」单元格 → 弹出档位面板 → 选中即改并直连 GitHub 保存
   依赖页面提供：window.__TIER_CFG = {store, path, repo}
   依赖全局：__TIER / __TIER_RANK / __TIER_NOTE / currentData / render()
   ============================================================ */
(function () {
'use strict';

var CFG     = window.__TIER_CFG || {};
var STORE   = CFG.store  || 'POP';
var PATH    = CFG.path   || 'cetong/tier_data.js';
var REPO    = CFG.repo   || 'inman-zhongxin/inman-sellthrough-dashboard';
var BRANCH  = 'gh-pages';
var RANK    = { 'TOP1-5': 3, 'TOP6-10': 2, 'TOP11-20': 1 };
var TIERS   = ['TOP1-5', 'TOP6-10', 'TOP11-20'];
var TOKEN_KEY = 'gh_tier_token_v1';
var NONE_LABEL = '未入梯队';

/* 注入前先兜底，防止 data.js 里没有该变量 */
if (typeof window.__TIER === 'undefined')      window.__TIER = {};
if (typeof window.__TIER_RANK === 'undefined') window.__TIER_RANK = RANK;
if (typeof window.__TIER_NOTE === 'undefined') window.__TIER_NOTE = {};

var CSS = `
.te-pop{position:fixed;z-index:99990;background:#fff;border:1px solid #d8e0e6;border-radius:10px;
  box-shadow:0 10px 30px rgba(16,40,60,.22);padding:5px;min-width:158px;
  font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;animation:teIn .12s ease-out}
@keyframes teIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.te-pop .te-hd{font-size:11px;color:#8b98a3;padding:4px 8px 6px;border-bottom:1px solid #eef2f5;
  margin-bottom:3px;white-space:nowrap;display:flex;justify-content:space-between;gap:10px}
.te-pop .te-hd b{color:#1f4e79;font-weight:600}
.te-opt{display:flex;align-items:center;gap:8px;padding:6px 9px;border-radius:6px;font-size:12px;
  cursor:pointer;color:#2b3a47;white-space:nowrap;user-select:none}
.te-opt:hover{background:#f1f7fa}
.te-opt .te-dot{width:11px;height:11px;border-radius:50%;border:1.5px solid #c6d0d9;flex:none;box-sizing:border-box}
.te-opt.cur{font-weight:700;color:#1f4e79;background:#f1f7fa}
.te-opt.cur .te-dot{border-color:#1f4e79;background:#1f4e79;box-shadow:inset 0 0 0 2.5px #fff}
.te-opt.cur::after{content:"当前";margin-left:auto;font-size:9px;color:#8fa0ad;font-weight:400}
.te-opt.te-none{color:#8b98a3;border-top:1px solid #eef2f5;margin-top:3px;padding-top:7px;border-radius:0 0 6px 6px}
.te-opt.te-none .te-dot{border-style:dashed;border-color:#b9c4cd}
.te-opt.te-cfg{color:#9aa6b0;font-size:11px;border-top:1px solid #eef2f5;margin-top:2px;border-radius:0 0 6px 6px}
.te-tip{position:fixed;z-index:99999;left:50%;transform:translateX(-50%);bottom:36px;padding:9px 18px;
  border-radius:20px;font-size:12.5px;color:#fff;background:rgba(31,78,121,.95);
  box-shadow:0 8px 24px rgba(0,0,0,.26);opacity:0;transition:opacity .2s;pointer-events:none;
  max-width:82vw;line-height:1.5;font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
.te-tip.show{opacity:1}
.te-tip.ok{background:rgba(22,120,80,.96)}
.te-tip.err{background:rgba(186,48,48,.96)}
.te-tk{position:fixed;inset:0;z-index:99998;background:rgba(18,32,42,.45);display:flex;
  align-items:center;justify-content:center;font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
.te-tk-box{background:#fff;border-radius:12px;padding:20px 22px;width:min(430px,90vw);
  box-shadow:0 18px 50px rgba(0,0,0,.32)}
.te-tk-box h4{margin:0 0 7px;font-size:14.5px;color:#1f3a4d}
.te-tk-box p{margin:0 0 11px;font-size:11.5px;color:#7b8794;line-height:1.7}
.te-tk-box code{background:#f2f6f9;padding:1px 4px;border-radius:3px;font-size:11px}
.te-tk-box input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #cfdae2;
  border-radius:7px;font-size:12px;outline:none;font-family:inherit}
.te-tk-box input:focus{border-color:#1f4e79;box-shadow:0 0 0 3px rgba(31,78,121,.1)}
.te-tk-btns{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
.te-tk-btns button{border:none;border-radius:7px;padding:7px 17px;font-size:12px;cursor:pointer;font-family:inherit}
.te-tk-btns .ok{background:#1f4e79;color:#fff}
.te-tk-btns .ok:hover{background:#173d5e}
.te-tk-btns .no{background:#eef2f5;color:#5b6b78}
`;

function injectCss() {
  if (document.getElementById('teStyle')) return;
  var s = document.createElement('style');
  s.id = 'teStyle';
  s.textContent = CSS;
  document.head.appendChild(s);
}

/* ---------- 轻提示 ---------- */
function tip(msg, kind, ms) {
  var el = document.getElementById('teTip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'teTip';
    el.className = 'te-tip';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = 'te-tip show' + (kind ? ' ' + kind : '');
  if (el._timer) clearTimeout(el._timer);
  el._timer = setTimeout(function () { el.className = 'te-tip'; }, ms || 2400);
}

/* ---------- 弹层 ---------- */
var popEl = null, curItem = '', curTier = '';

function closePop() {
  if (popEl && popEl.parentNode) popEl.parentNode.removeChild(popEl);
  popEl = null;
}

function openPop(anchor, item, tier) {
  closePop();
  curItem = item; curTier = tier || '';

  var box = document.createElement('div');
  box.className = 'te-pop';

  var h = '<div class="te-hd"><b>' + item + '</b><span>' + STORE + '</span></div>';
  TIERS.forEach(function (v) {
    h += '<div class="te-opt' + (v === curTier ? ' cur' : '') + '" data-v="' + v + '">' +
         '<span class="te-dot"></span>' + v + '</div>';
  });
  h += '<div class="te-opt te-none' + (curTier ? '' : ' cur') + '" data-v="">' +
       '<span class="te-dot"></span>' + NONE_LABEL + '</div>';
  h += '<div class="te-opt te-cfg" data-cfg="1"><span class="te-dot" style="border:none"></span>⚙ 同步设置</div>';
  box.innerHTML = h;
  document.body.appendChild(box);

  /* 定位：优先在下方，空间不够翻到上方 */
  var rc = anchor.getBoundingClientRect();
  var bw = box.offsetWidth, bh = box.offsetHeight;
  var left = rc.left - 6;
  var top  = rc.bottom + 6;
  if (left + bw > window.innerWidth - 8) left = window.innerWidth - bw - 8;
  if (left < 8) left = 8;
  if (top + bh > window.innerHeight - 8) top = rc.top - bh - 6;
  box.style.left = left + 'px';
  box.style.top = Math.max(8, top) + 'px';

  popEl = box;
}

/* ---------- 改档 ---------- */
function applyTier(item, v) {
  if (!item) return;

  /* 1) 内存映射（切日期范围重建 currentData 时会重新挂载，必须同步） */
  if (v) { window.__TIER[item] = v; window.__TIER_RANK[v] = RANK[v]; }
  else   { delete window.__TIER[item]; }

  /* 2) 当前主表行 */
  if (typeof currentData !== 'undefined' && currentData && currentData.length) {
    for (var i = 0; i < currentData.length; i++) {
      var r = currentData[i];
      if (r.item === item) {
        r.tier      = v || '';
        r.tier_rank = v ? RANK[v] : 0;
        r.tier_note = (window.__TIER_NOTE && window.__TIER_NOTE[item]) || '';
      }
    }
  }

  /* 3) 重渲染 */
  try { if (typeof render === 'function') render(); } catch (e) { console.warn('[tier] render', e); }

  /* 4) 写回线上 */
  saveAll(item, v);
  tip('本地已改为 ' + (v || NONE_LABEL) + '，正在写入线上…', '', 1800);
}

/* ---------- 序列化 ---------- */
function buildContent() {
  var tier = {}, note = {};
  var T = window.__TIER || {};
  Object.keys(T).sort().forEach(function (k) { tier[k] = T[k]; });
  var N = window.__TIER_NOTE || {};
  Object.keys(N).sort().forEach(function (k) { note[k] = N[k]; });
  return 'var __TIER=' + JSON.stringify(tier) + ';\n' +
         'var __TIER_RANK=' + JSON.stringify(RANK) + ';\n' +
         'var __TIER_NOTE=' + JSON.stringify(note) + ';\n' +
         '/* ' + STORE + ' tier saved ' + new Date().toISOString() + ' */\n';
}

/* ---------- 保存 ---------- */
function saveAll(item, v) {
  var token = '';
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
  if (!token) { askToken(function () { saveAll(item, v); }); return; }
  doPut(buildContent(), token, false);
}

function doPut(content, token, retried) {
  var api = 'https://api.github.com/repos/' + REPO + '/contents/' + PATH;
  var H = {
    'Authorization': 'token ' + token,
    'Accept': 'application/vnd.github+json'
  };

  fetch(api + '?ref=' + BRANCH + '&_=' + Date.now(), { headers: H, cache: 'no-store' })
  .then(function (g) {
    if (g.status === 401 || g.status === 403) {
      /* 注意：不要 removeItem。
         401 可能是 token 真的过期/填错，也可能只是瞬间的认证抖动；
         403 也可能是 API 限流或权限不足（Token 其实有效）。
         直接清除会让用户每次改档都被弹窗打断，且弹窗里看不出原因。
         这里保留 token，明确提示「状态码 + 可能原因 + 重填入口」。 */
      tip(g.status === 401
        ? '⚠️ Token 被拒绝（401）：可能已过期、填错或复制时多带了空格／引号。马上重填一次。'
        : '⚠️ 权限不足或被限流（403）：请确认 Token 勾选了 repo 权限；若是限流，等几分钟再试。', 'err', 6000);
      if (g.status === 401) {
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        setTimeout(function () {
          askToken(function () {
            var nt = '';
            try { nt = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
            if (nt) doPut(content, nt, false);
          });
        }, 420);
      }
      return null;
    }
    if (!g.ok) { tip('读取线上文件失败（' + g.status + '）', 'err', 3600); return null; }
    return g.json().then(function (j) {
      var b64;
      try { b64 = btoa(unescape(encodeURIComponent(content))); }
      catch (e) { tip('内容编码失败：' + e.message, 'err', 3600); return null; }
      var body = {
        message: 'tier(' + STORE + '): 页面端调整梯队',
        content: b64,
        branch: BRANCH
      };
      if (j && j.sha) body.sha = j.sha;
      return fetch(api, {
        method: 'PUT',
        headers: Object.assign({ 'Content-Type': 'application/json' }, H),
        body: JSON.stringify(body)
      }).then(function (p) {
        if (p.status === 409 && !retried) { return doPut(content, token, true); }
        if (!p.ok) {
          return p.json().then(function (ej) {
            tip('保存失败 ' + p.status + '：' + ((ej && ej.message) || ''), 'err', 4600);
          }).catch(function () { tip('保存失败 ' + p.status, 'err', 3600); });
        }
        tip('✅ 已写入线上，约 1–3 分钟生效（刷新即可看到）', 'ok', 3600);
      });
    });
  })
  .catch(function (e) { tip('网络异常：' + (e && e.message ? e.message : e), 'err', 4200); });
}

/* ---------- Token 设置 ---------- */
function askToken(cb) {
  if (document.getElementById('teTk')) return;
  var cur = '';
  try { cur = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}

  var m = document.createElement('div');
  m.id = 'teTk';
  m.className = 'te-tk';
  m.innerHTML =
    '<div class="te-tk-box">' +
      '<h4>配置 GitHub Token（只需一次）</h4>' +
      '<p>页面上改的梯队要写回线上，需要一个对仓库 <code>inman-sellthrough-dashboard</code> 有写权限的 Token。' +
      'Token 只保存在本机浏览器，不会发给任何第三方。</p>' +
      '<p><b>推荐用经典 Token（<code>ghp_</code> 开头）</b>：生成路径 GitHub → Settings → Developer settings → ' +
      'Personal access tokens → Tokens (classic) → Generate new token (classic)，' +
      '勾选 <b>repo</b> 权限即可。<b>它没有有效期</b>，配一次长期可用。<br>' +
      '注意：<code>repo</code> 是账号级权限，能读写该账号下所有仓库，不只这个看板。</p>' +
      '<p style="color:#8a6d00">⚠️ 不建议用 Fine-grained token（<code>github_pat_</code> 开头）：它最长 90 天就自动过期，' +
      '过期后页面保存会静默失败，需要重新生成。</p>' +
      '<p style="color:#7b8794">两个看板（POP / ZY）共用本 Token，配一次两边都能写。</p>' +
      '<input id="teTkInput" type="password" autocomplete="off" placeholder="ghp_... 或 github_pat_..." value="' + cur.replace(/"/g, '&quot;') + '" />' +
      '<div class="te-tk-btns">' +
        '<button class="no" id="teTkNo">取消</button>' +
        '<button class="ok" id="teTkOk">保存并使用</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(m);

  var inp = m.querySelector('#teTkInput');
  setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 60);

  m.querySelector('#teTkNo').onclick = function () { m.remove(); };
  m.querySelector('#teTkOk').onclick = function () {
    var v = (inp.value || '').trim();
    /* 清掉复制时可能带进来的空格、引号、换行、BOM */
    v = v.replace(/^[\s"'\uFEFF]+|[\s"'\uFEFF]+$/g, '');
    if (!v) { inp.focus(); return; }

    /* 先做本地格式检查，明显不对的当场拦住，不让用户白试 */
    if (!/^(ghp_|github_pat_|gho_|ghu_|ghs_|ghr_)/.test(v)) {
      tip('⚠️ 这不是 GitHub Token 的样子（应以 ghp_ / github_pat_ 开头），请检查是否粘错了内容。', 'err', 5200);
      inp.focus();
      return;
    }

    /* 真正存进 localStorage 并回读确认。存不进去就明确报错，
       不再"吞掉异常却提示已保存"——那会让用户以为成功了，实际每次都要重填。 */
    var stored = false;
    try { localStorage.setItem(TOKEN_KEY, v); stored = localStorage.getItem(TOKEN_KEY) === v; }
    catch (e) { stored = false; }
    if (!stored) {
      tip('⚠️ 浏览器不允许保存（localStorage 被禁用或已满），Token 未存住。请换浏览器 / 关掉无痕模式后重试。', 'err', 5200);
      return;
    }

    /* 用 /user 验一次：带 token 才 200，坏 token 是 401（不带 token 是 200，不能用来判断） */
    var btn = m.querySelector('#teTkOk');
    btn.disabled = true; btn.textContent = '验证中…';
    fetch('https://api.github.com/user?_=' + Date.now(), {
      headers: { 'Authorization': 'token ' + v, 'Accept': 'application/vnd.github+json' }, cache: 'no-store'
    }).then(function (r) {
      btn.disabled = false; btn.textContent = '保存并使用';
      if (r.status === 401) {
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        tip('⚠️ 这个 Token 无效（GitHub 返回 401）：可能已过期、拼写不对，或复制时漏了字符。请重新复制整个 Token 再试。', 'err', 6000);
        inp.focus();
        return;
      }
      if (r.status === 403) {
        tip('⚠️ 这个 Token 被拒绝（403）：缺少权限或被限流，请确认勾选了 repo 权限。', 'err', 5200);
        return;
      }
      if (!r.ok) {
        tip('⚠️ 验证失败（' + r.status + '）：可能网络不好，Token 已保存，稍后可再试。', 'err', 4200);
      }
      m.remove();
      tip('Token 已保存', 'ok', 1500);
      if (cb) setTimeout(cb, 120);
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = '保存并使用';
      m.remove();
      tip('⚠️ 无法联网验证（' + (e && e.message ? e.message : e) + '）：Token 已保存，但请稍后重试保存。', 'err', 4200);
      if (cb) setTimeout(cb, 120);
    });
  };
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') m.querySelector('#teTkOk').click();
  });
}

/* ---------- 事件绑定 ---------- */
function bind() {
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    /* 1) 点在面板里 */
    if (popEl && popEl.contains(t)) {
      var cfg = t.closest ? t.closest('.te-cfg') : null;
      if (cfg) { closePop(); askToken(null); ev.stopPropagation(); return; }
      var opt = t.closest ? t.closest('.te-opt') : null;
      if (opt) {
        var v = opt.getAttribute('data-v') || '';
        var item = curItem;
        closePop();
        if (v !== curTier) applyTier(item, v);
        ev.stopPropagation();
        return;
      }
      ev.stopPropagation();
      return;
    }
    if (popEl) closePop();

    /* 2) 点在梯队单元格 */
    var pill = (t.closest ? t.closest('#tableBody .tier-pill') : null);
    if (pill) {
      ev.preventDefault();
      ev.stopPropagation();
      var tv = pill.getAttribute('data-tv') || '';
      openPop(pill, pill.getAttribute('data-item') || '', tv === '__none__' ? '' : tv);
      return;
    }
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { closePop(); var m = document.getElementById('teTk'); if (m) m.remove(); }
  });
  window.addEventListener('scroll', function () { closePop(); }, true);
  window.addEventListener('resize', function () { closePop(); });
}

/* ---------- 启动 ---------- */
function boot() {
  injectCss();
  bind();
  /* 便于排查：暴露内部方法 */
  window.__TE = { apply: applyTier, save: saveAll, build: buildContent, rank: RANK };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

})();
