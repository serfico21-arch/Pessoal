/* FCOSTA — NUVEM: guarda os dados das páginas (localStorage) no Firebase do Sérgio
   e traz de volta em qualquer aparelho (PC e celular).
   Uso: <script src="nuvem-sync.js"></script> logo no começo do <head> (sem defer, para pegar todas as gravações)
   - Precisa entrar UMA vez por aparelho (e-mail e senha do Firebase fcosta2026).
   - Nada é apagado na primeira vez: o que já está no aparelho sobe para a nuvem.
   - Cada dado tem um "horário"; vale sempre o mais novo.
   - Local na nuvem: central_sync/<uid>/k/<chave> = {v: valor (texto) ou null se apagado, t: horário} */
(function () {
  'use strict';
  if (window.__fcNuvem) return;
  window.__fcNuvem = true;

  var CFG = {
    apiKey: 'AIzaSyBo3zQ-yUNJ2Zk9d6jkEpslF-bsrFcRu8I',
    authDomain: 'fcosta2026-847c3.firebaseapp.com',
    databaseURL: 'https://fcosta2026-847c3-default-rtdb.firebaseio.com',
    projectId: 'fcosta2026-847c3',
    storageBucket: 'fcosta2026-847c3.firebasestorage.app',
    messagingSenderId: '131225040087',
    appId: '1:131225040087:web:d468aad3d80bd26aaa2c92'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var META = '_fc_nuvem_t';            // horários de cada chave neste aparelho
  // chaves que são só deste aparelho (não sobem)
  var SO_AQUI = /^(_fc_nuvem|firebase:|painel_versao_arquivo|painel_faixa_init|controle-v)/;

  var LS = window.localStorage;
  if (!LS) return;
  var setOrig = Storage.prototype.setItem;
  var remOrig = Storage.prototype.removeItem;
  var clrOrig = Storage.prototype.clear;

  function lerMeta() { try { return JSON.parse(LS.getItem(META)) || {}; } catch (e) { return {}; } }
  function gravarMeta(m) { try { setOrig.call(LS, META, JSON.stringify(m)); } catch (e) {} }
  function agora() { return Date.now(); }
  function cod(k) { return encodeURIComponent(k).replace(/\./g, '%2E'); }
  function dec(k) { try { return decodeURIComponent(k); } catch (e) { return k; } }

  var db = null, uid = null, fila = {}, timer = null, aplicando = false;

  // marca toda mudança feita pelas páginas
  function marcar(k, v) {
    if (aplicando || !k || SO_AQUI.test(k)) return;
    var m = lerMeta(); m[k] = agora(); gravarMeta(m);
    fila[k] = { v: v, t: m[k] };
    agendar();
  }
  Storage.prototype.setItem = function (k, v) {
    setOrig.call(this, k, v);
    if (this === LS) marcar(String(k), String(v));
  };
  Storage.prototype.removeItem = function (k) {
    var tinha = this.getItem(k) !== null;
    remOrig.call(this, k);
    if (this === LS && tinha) marcar(String(k), null);
  };
  Storage.prototype.clear = function () {
    if (this === LS) { // nunca limpar a nuvem por causa de um clear(): só limpa o aparelho
      var meta = LS.getItem(META);
      clrOrig.call(this);
      if (meta) setOrig.call(LS, META, meta);
      return;
    }
    clrOrig.call(this);
  };

  function agendar() {
    if (!db || !uid) return;
    clearTimeout(timer);
    timer = setTimeout(enviar, 1500);
  }
  function enviar() {
    if (!db || !uid) return;
    var up = {}, n = 0;
    for (var k in fila) { up['k/' + cod(k)] = fila[k]; n++; }
    if (!n) return;
    var copia = fila; fila = {};
    up['ultimo'] = { t: agora(), aparelho: nomeAparelho() };
    status('Salvando…');
    db.ref('central_sync/' + uid).update(up).then(function () {
      status('☁️ Salvo na nuvem');
    }).catch(function (e) {
      for (var k in copia) if (!fila[k]) fila[k] = copia[k];
      status('⚠️ Sem nuvem agora (fica salvo no aparelho)');
      console.warn('[nuvem]', e && e.message);
    });
  }
  function nomeAparelho() { return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'celular' : 'computador'; }

  // junta nuvem + aparelho; vale o mais novo
  function juntar(nuvem) {
    nuvem = nuvem || {};
    var m = lerMeta(), mudou = false, up = {};
    aplicando = true;
    try {
      for (var ck in nuvem) {
        var k = dec(ck), r = nuvem[ck] || {};
        if (SO_AQUI.test(k)) continue;
        var tl = m[k] || 0, tn = r.t || 0;
        if (tn > tl) {
          var atual = LS.getItem(k);
          if (r.v === null || r.v === undefined) { if (atual !== null) { remOrig.call(LS, k); mudou = true; } }
          else if (atual !== r.v) { try { setOrig.call(LS, k, r.v); mudou = true; } catch (e) {} }
          m[k] = tn;
        }
      }
      // o que só existe aqui (ou é mais novo aqui) sobe — inclusive dados antigos sem horário
      for (var i = 0; i < LS.length; i++) {
        var kk = LS.key(i);
        if (!kk || SO_AQUI.test(kk)) continue;
        var rn = nuvem[cod(kk)];
        var tAqui = m[kk] || 1; // dado antigo sem horário: sobe, mas perde para qualquer edição datada
        if (!rn || tAqui > (rn.t || 0)) { m[kk] = tAqui; up['k/' + cod(kk)] = { v: LS.getItem(kk), t: tAqui }; }
      }
    } finally { aplicando = false; }
    gravarMeta(m);
    var n = Object.keys(up).length;
    if (n) {
      up['ultimo'] = { t: agora(), aparelho: nomeAparelho() };
      db.ref('central_sync/' + uid).update(up).then(function () { status('☁️ Salvo na nuvem'); })
        .catch(function (e) { status('⚠️ Sem nuvem agora'); console.warn('[nuvem]', e && e.message); });
    } else status('☁️ Tudo em dia');
    return mudou;
  }

  function recarregarSePuder() {
    var a = document.activeElement;
    var digitando = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) || (a && a.isContentEditable);
    if (digitando || document.querySelector('dialog[open]')) {
      status('🔄 Dados novos chegaram — toque aqui para ver', true);
      return;
    }
    location.reload();
  }

  // ---- botão pequeno de status / entrar ----
  var bolha = null, recarregarAoTocar = false;
  function status(txt, recarregar) {
    recarregarAoTocar = !!recarregar;
    if (!bolha) return;
    bolha.textContent = txt;
    bolha.style.display = '';
  }
  function criarBolha() {
    if (window.self !== window.top) return; // dentro de iframe não mostra
    var st = document.createElement('style');
    st.textContent =
      '#fc-nuvem{position:fixed;left:10px;bottom:10px;z-index:99998;background:#047857;color:#fff;border:0;border-radius:999px;' +
      'padding:8px 14px;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;opacity:.92}' +
      '#fc-nuvem-box{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#fc-nuvem-box form{background:#fff;color:#17332b;border-radius:16px;padding:20px;width:100%;max-width:380px;font:17px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '#fc-nuvem-box h3{margin:0 0 6px;font-size:21px}#fc-nuvem-box p{margin:0 0 12px;font-size:15px}' +
      '#fc-nuvem-box input{display:block;width:100%;box-sizing:border-box;font-size:18px;padding:12px;margin:0 0 10px;border:1px solid #9ca3af;border-radius:10px}' +
      '#fc-nuvem-box button{font-size:18px;font-weight:700;padding:12px 16px;border-radius:10px;border:0;cursor:pointer}' +
      '#fc-nuvem-box .ok{background:#047857;color:#fff;width:100%}#fc-nuvem-box .x{background:#e5e7eb;color:#111;width:100%;margin-top:8px}' +
      '#fc-nuvem-box .erro{color:#b91c1c;font-weight:700;min-height:1.2em}@media print{#fc-nuvem{display:none!important}}';
    document.head.appendChild(st);
    bolha = document.createElement('button');
    bolha.type = 'button'; bolha.id = 'fc-nuvem';
    bolha.textContent = '☁️ …';
    bolha.onclick = function () {
      if (recarregarAoTocar) { location.reload(); return; }
      if (!uid) abrirLogin(); else menuSair();
    };
    document.body.appendChild(bolha);
  }
  function menuSair() {
    if (confirm('Seus dados estão salvos na nuvem e aparecem no PC e no celular.\n\nQuer SAIR da nuvem neste aparelho?\n(Os dados continuam aqui e na nuvem.)')) {
      firebase.auth().signOut();
    }
  }
  function abrirLogin() {
    if (document.getElementById('fc-nuvem-box')) return;
    var box = document.createElement('div');
    box.id = 'fc-nuvem-box';
    box.innerHTML = '<form><h3>☁️ Guardar na nuvem</h3>' +
      '<p>Entre com o mesmo e-mail e senha do Painel ADM. Só precisa fazer isso uma vez em cada aparelho.</p>' +
      '<input type="email" name="e" placeholder="E-mail" autocomplete="username" required>' +
      '<input type="password" name="s" placeholder="Senha" autocomplete="current-password" required>' +
      '<div class="erro"></div><button class="ok" type="submit">Entrar</button>' +
      '<button class="x" type="button">Agora não</button></form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), er = box.querySelector('.erro');
    box.querySelector('.x').onclick = function () { box.remove(); };
    f.onsubmit = function (ev) {
      ev.preventDefault(); er.textContent = 'Entrando…';
      firebase.auth().signInWithEmailAndPassword(f.e.value.trim(), f.s.value).then(function () {
        box.remove();
      }).catch(function () { er.textContent = 'E-mail ou senha não conferem. Tente de novo.'; });
    };
    setTimeout(function () { f.e.focus(); }, 50);
  }

  function carregar(src) {
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
  }

  function iniciar() {
    criarBolha();
    var p = window.firebase && firebase.database ? Promise.resolve() :
      carregar(SDK + 'firebase-app-compat.js')
        .then(function () { return Promise.all([carregar(SDK + 'firebase-auth-compat.js'), carregar(SDK + 'firebase-database-compat.js')]); });
    p.then(function () {
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      var auth = firebase.auth();
      try { auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
      db = firebase.database();
      var ref = null, primeira = true;
      auth.onAuthStateChanged(function (u) {
        if (ref) { ref.off(); ref = null; }
        uid = u ? u.uid : null;
        if (!uid) { status('☁️ Entrar na nuvem'); return; }
        status('☁️ Conectando…');
        ref = db.ref('central_sync/' + uid + '/k');
        ref.once('value').then(function (snap) {
          var mudou = juntar(snap.val());
          if (mudou && primeira && !sessionStorage.getItem('_fc_nuvem_rl')) {
            try { sessionStorage.setItem('_fc_nuvem_rl', '1'); } catch (e) {}
            recarregarSePuder();
            return;
          }
          primeira = false;
          enviar();
          // mudanças vindas do outro aparelho, ao vivo
          ref.on('child_changed', function (s) {
            var o = {}; o[s.key] = s.val();
            if (juntar(o)) recarregarSePuder();
          });
          ref.on('child_added', function (s) {
            var k = dec(s.key), r = s.val() || {};
            if ((lerMeta()[k] || 0) < (r.t || 0)) { var o = {}; o[s.key] = r; if (juntar(o)) recarregarSePuder(); }
          });
        }).catch(function (e) {
          status('⚠️ Nuvem sem permissão');
          console.warn('[nuvem]', e && e.message);
        });
      });
    }).catch(function () { status('⚠️ Sem internet: dados ficam no aparelho'); });
  }

  window.addEventListener('pagehide', enviar);
  document.addEventListener('visibilitychange', function () { if (document.hidden) enviar(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  // depois de 10 s a página pode recarregar de novo numa próxima mudança
  setTimeout(function () { try { sessionStorage.removeItem('_fc_nuvem_rl'); } catch (e) {} }, 10000);
})();
