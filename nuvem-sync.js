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
  var SO_AQUI = /^(_fc_nuvem|_fc_nuvem_chave|firebase:|painel_versao_arquivo|painel_faixa_init|controle-v)/;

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

  var db = null, uid = null, fila = {}, timer = null, aplicando = false, precisaSenha = false;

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
      var meta = LS.getItem(META), ch = LS.getItem('_fc_nuvem_chave');
      clrOrig.call(this);
      if (meta) setOrig.call(LS, META, meta);
      if (ch) setOrig.call(LS, '_fc_nuvem_chave', ch);
      return;
    }
    clrOrig.call(this);
  };

  // ---- cadeado: os dados vão TRANCADOS (AES-GCM) com chave feita da sua senha.
  // Mesmo que alguém leia o banco, só vê letras embaralhadas.
  var CHAVE = '_fc_nuvem_chave', chave = null;
  var TE = new TextEncoder(), TD = new TextDecoder();
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function ub64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function importar(raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function derivar(senha, sal) {
    return crypto.subtle.importKey('raw', TE.encode(senha), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: TE.encode('fcosta-nuvem:' + sal), iterations: 200000, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) {
      var u = new Uint8Array(bits);
      try { setOrig.call(LS, CHAVE, b64(u)); } catch (e) {}
      return importar(u);
    });
  }
  function carregarChave() { var s = LS.getItem(CHAVE); return s ? importar(ub64(s)) : Promise.resolve(null); }
  function cifrar(txt) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, TE.encode(txt)).then(function (c) { return b64(iv) + '.' + b64(new Uint8Array(c)); });
  }
  function decifrar(s) {
    var p = String(s).split('.');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(p[0]) }, chave, ub64(p[1])).then(function (b) { return TD.decode(b); });
  }
  // registro na nuvem: {e: texto trancado, t: horário}  ou  {t} = apagado
  function registro(v, t) {
    if (v === null || v === undefined) return Promise.resolve({ t: t });
    return cifrar(v).then(function (e) { return { e: e, t: t }; });
  }
  function pronto() { return !!(db && uid && chave); }

  function agendar() {
    if (!pronto()) return;
    clearTimeout(timer);
    timer = setTimeout(enviar, 1500);
  }
  function subir(itens) { // itens: {chave: {v,t}}
    var ks = Object.keys(itens);
    if (!ks.length || !pronto()) return Promise.resolve(false);
    status('Salvando…');
    return Promise.all(ks.map(function (k) { return registro(itens[k].v, itens[k].t); })).then(function (rs) {
      var up = {};
      ks.forEach(function (k, i) { up['k/' + cod(k)] = rs[i]; });
      up['ultimo'] = { t: agora(), aparelho: nomeAparelho() };
      return db.ref('central_sync/' + uid).update(up);
    }).then(function () { status('☁️ Salvo na nuvem'); return true; });
  }
  function enviar() {
    if (!pronto()) return;
    var copia = fila; fila = {};
    subir(copia).catch(function (e) {
      for (var k in copia) if (!fila[k]) fila[k] = copia[k];
      status('⚠️ Sem nuvem agora (fica salvo no aparelho)');
      console.warn('[nuvem]', e && e.message);
    });
  }
  function nomeAparelho() { return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'celular' : 'computador'; }

  // junta nuvem + aparelho; vale o mais novo. Devolve Promise(true se mudou algo aqui)
  var corrente = Promise.resolve(), avisouSenha = false;
  function juntar(nuvem) {
    corrente = corrente.then(function () { return juntarAgora(nuvem || {}); }, function () { return juntarAgora(nuvem || {}); });
    return corrente;
  }
  function juntarAgora(nuvem) {
    var m = lerMeta(), cks = Object.keys(nuvem).filter(function (ck) {
      var k = dec(ck); return !SO_AQUI.test(k) && ((nuvem[ck] || {}).t || 0) > (m[k] || 0);
    });
    return Promise.all(cks.map(function (ck) {
      var r = nuvem[ck] || {};
      if (!r.e) return Promise.resolve({ apagado: true });
      return decifrar(r.e).then(function (v) { return { v: v }; }, function () { return { erro: true }; });
    })).then(function (vals) {
      var mudou = false, erros = 0;
      m = lerMeta();
      aplicando = true;
      try {
        cks.forEach(function (ck, i) {
          var k = dec(ck), r = nuvem[ck] || {}, x = vals[i];
          if (x.erro) { erros++; return; } // não consegui abrir: não mexe em nada
          var atual = LS.getItem(k);
          if (x.apagado) { if (atual !== null) { remOrig.call(LS, k); mudou = true; } }
          else if (atual !== x.v) { try { setOrig.call(LS, k, x.v); mudou = true; } catch (e) {} }
          m[k] = r.t;
        });
      } finally { aplicando = false; }
      // o que só existe aqui (ou é mais novo aqui) sobe — inclusive dados antigos sem horário
      var sobe = {};
      for (var i = 0; i < LS.length; i++) {
        var kk = LS.key(i);
        if (!kk || SO_AQUI.test(kk)) continue;
        var rn = nuvem[cod(kk)];
        if (rn && rn.e && cks.indexOf(cod(kk)) >= 0) continue; // acabou de vir da nuvem (ou não abriu)
        var tAqui = m[kk] || 1; // dado antigo sem horário: sobe, mas perde para qualquer edição datada
        if (!rn || tAqui > (rn.t || 0)) { m[kk] = tAqui; sobe[kk] = { v: LS.getItem(kk), t: tAqui }; }
      }
      gravarMeta(m);
      if (erros && !avisouSenha) { avisouSenha = true; status('⚠️ Senha mudou? Toque para entrar de novo'); precisaSenha = true; }
      subir(sobe).then(function (ok) { if (!ok && !erros) status('☁️ Tudo em dia'); })
        .catch(function (e) { status('⚠️ Sem nuvem agora'); console.warn('[nuvem]', e && e.message); });
      return mudou;
    });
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
      '#fc-nuvem{position:fixed;right:10px;bottom:10px;z-index:2147483000;background:#047857;color:#fff;border:0;border-radius:999px;' +
      'padding:8px 14px;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;opacity:.92}' +
      '#fc-nuvem-box{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#fc-nuvem-box form{background:#fff;color:#17332b;border-radius:16px;padding:20px;width:100%;max-width:380px;font:17px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '#fc-nuvem-box h3{margin:0 0 6px;font-size:21px}#fc-nuvem-box p{margin:0 0 12px;font-size:15px}' +
      '#fc-nuvem-box input{display:block;width:100%;box-sizing:border-box;font-size:18px;padding:12px;margin:0 0 10px;border:1px solid #9ca3af;border-radius:10px}' +
      '#fc-nuvem-box button{display:block!important;position:static!important;float:none!important;inset:auto!important;transform:none!important;box-sizing:border-box!important;width:100%!important;font-size:18px!important;font-weight:700!important;padding:12px 16px!important;border-radius:10px!important;border:0!important;cursor:pointer;margin:8px 0 0!important}' +
      '#fc-nuvem-box .fcn-ok{background:#047857!important;color:#fff!important}#fc-nuvem-box .fcn-b{background:#e5e7eb!important;color:#111!important}' +
      '#fc-nuvem-box .fcn-erro{color:#b91c1c;font-weight:700;min-height:1.2em}@media print{#fc-nuvem{display:none!important}}';
    document.head.appendChild(st);
    bolha = document.createElement('button');
    bolha.type = 'button'; bolha.id = 'fc-nuvem';
    bolha.textContent = '☁️ …';
    bolha.onclick = function () {
      if (recarregarAoTocar) { location.reload(); return; }
      if (!uid || !chave || precisaSenha) abrirLogin(); else menuSair();
    };
    document.body.appendChild(bolha);
  }
  function menuSair() {
    if (confirm('Seus dados estão salvos na nuvem e aparecem no PC e no celular.\n\nQuer SAIR da nuvem neste aparelho?\n(Os dados continuam aqui e na nuvem.)')) {
      try { remOrig.call(LS, '_fc_nuvem_chave'); } catch (e) {}
      chave = null;
      firebase.auth().signOut();
    }
  }
  function abrirLogin() {
    if (document.getElementById('fc-nuvem-box')) return;
    var box = document.createElement('div');
    box.id = 'fc-nuvem-box';
    box.innerHTML = '<form><h3>☁️ Guardar na nuvem</h3>' +
      '<p>Digite seu e-mail e senha. Só precisa fazer isso uma vez em cada aparelho.</p>' +
      '<input type="email" name="e" placeholder="E-mail" autocomplete="username" required>' +
      '<input type="password" name="s" placeholder="Senha (mínimo 6 letras ou números)" autocomplete="current-password" required>' +
      '<div class="fcn-erro"></div><button class="fcn-ok" type="submit">Entrar</button>' +
      '<button class="fcn-b fcn-novo" type="button">Criar acesso novo</button>' +
      '<button class="fcn-b fcn-esq" type="button">Esqueci a senha</button>' +
      '<button class="fcn-b fcn-sair" type="button">Agora não</button></form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), er = box.querySelector('.fcn-erro');
    function msg(t, ok) { er.style.color = ok ? '#047857' : ''; er.textContent = t; }
    function entrou(cred, senha) {
      msg('Preparando o cadeado…', true);
      return derivar(senha, cred.user.uid).then(function (k) {
        chave = k; precisaSenha = false; avisouSenha = false; box.remove();
        ligar(cred.user.uid);
      });
    }
    box.querySelector('.fcn-sair').onclick = function () { box.remove(); };
    box.querySelector('.fcn-esq').onclick = function () {
      var em = f.e.value.trim();
      if (!em) { msg('Digite o seu e-mail primeiro.'); f.e.focus(); return; }
      msg('Enviando…', true);
      firebase.auth().sendPasswordResetEmail(em).then(function () {
        msg('Se este e-mail tiver acesso, chegou um link para criar senha nova. Veja também o Spam.', true);
      }).catch(function (e) {
        msg((e && /user-not-found/.test(e.code)) ? 'Este e-mail não tem acesso. Toque em "Criar acesso novo".' : 'Não consegui enviar agora. Confira o e-mail e tente de novo.');
      });
    };
    box.querySelector('.fcn-novo').onclick = function () {
      var em = f.e.value.trim(), senha = f.s.value;
      if (!em || senha.length < 6) { msg('Digite o e-mail e uma senha com pelo menos 6 letras ou números.'); return; }
      msg('Criando…', true);
      firebase.auth().createUserWithEmailAndPassword(em, senha).then(function (cred) { return entrou(cred, senha); })
        .catch(function (e) {
          var c = (e && e.code) || '';
          if (/email-already-in-use/.test(c)) msg('Este e-mail JÁ tem acesso. A senha é que está errada: toque em "Esqueci a senha".');
          else if (/weak-password/.test(c)) msg('Senha fraca. Use pelo menos 6 letras ou números.');
          else if (/invalid-email/.test(c)) msg('E-mail escrito errado. Confira.');
          else msg('Não consegui criar agora (' + c + ').');
        });
    };
    f.onsubmit = function (ev) {
      ev.preventDefault(); msg('Entrando…', true);
      var senha = f.s.value;
      firebase.auth().signInWithEmailAndPassword(f.e.value.trim(), senha).then(function (cred) { return entrou(cred, senha); })
        .catch(function (e) {
          var c = (e && e.code) || '';
          if (/too-many-requests/.test(c)) msg('Muitas tentativas. Espere uns minutos e tente de novo.');
          else if (/network/.test(c)) msg('Sem internet agora. Tente de novo.');
          else msg('E-mail ou senha não conferem. Digite a senha à mão (sem o preenchimento automático) ou toque em "Esqueci a senha".');
        });
    };
    setTimeout(function () { f.e.focus(); }, 50);
  }

  function carregar(src) {
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
  }

  var ref = null, primeira = true, ligadoUid = null;
  function desligar() { if (ref) { ref.off(); ref = null; } ligadoUid = null; }
  function ligar(u) {
    if (ligadoUid === u && ref) return;
    desligar();
    uid = u; ligadoUid = u;
    status('☁️ Conectando…');
    ref = db.ref('central_sync/' + uid + '/k');
    var r0 = ref;
    ref.once('value').then(function (snap) { return juntar(snap.val()); }).then(function (mudou) {
      if (r0 !== ref) return;
      if (mudou && primeira && !sessionStorage.getItem('_fc_nuvem_rl')) {
        try { sessionStorage.setItem('_fc_nuvem_rl', '1'); } catch (e) {}
        primeira = false;
        recarregarSePuder();
      }
      primeira = false;
      enviar();
      // mudanças vindas do outro aparelho, ao vivo
      function chegou(s) {
        var k = dec(s.key), r = s.val() || {};
        if ((lerMeta()[k] || 0) >= (r.t || 0)) return;
        var o = {}; o[s.key] = r;
        juntar(o).then(function (mudou) { if (mudou) recarregarSePuder(); });
      }
      ref.on('child_changed', chegou);
      ref.on('child_added', chegou);
    }).catch(function (e) {
      status('⚠️ Nuvem sem permissão');
      console.warn('[nuvem]', e && e.message);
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
      auth.onAuthStateChanged(function (u) {
        if (!u) { desligar(); uid = null; chave = null; status('☁️ Entrar na nuvem'); return; }
        carregarChave().then(function (k) {
          chave = k;
          if (!chave) { uid = u.uid; status('☁️ Toque e digite a senha'); return; }
          ligar(u.uid);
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
