/* =====================================================================
   PROTEÇÃO DE DADOS (CPF e RG) — FCosta
   ---------------------------------------------------------------------
   O que faz (regra pensada pela LGPD: guardar só o tempo necessário):
   - Olha os dados que as ferramentas guardam NESTE aparelho/navegador.
   - Quando acha CPF ou RG de clientes, anota a data.
   - Depois de 15 dias: mostra uma faixa amarela pedindo para guardar
     o documento em PDF na pasta do computador.
   - Depois de 30 dias: apaga sozinho só o CPF e o RG. O resto fica.
   NÃO mexe em: recibos de locação (recibos.html e alugueis.html),
   no CPF do próprio corretor, nem nos dados do Mercado.
   Para mudar os prazos, troque os números AVISO_DIAS e APAGA_DIAS.
   ===================================================================== */
(function () {
  'use strict';
  var AVISO_DIAS = 15;
  var APAGA_DIAS = 30;
  var DIA = 86400000;
  var REG = 'lgpd_registro_v1';
  var ADIAR = 'lgpd_adiar_v1';

  // Chaves que NUNCA são mexidas (recibos de locação e outros sistemas)
  var NAO_MEXER = ['alugueis_v1', 'fcosta_recibos_v1', REG, ADIAR];
  var PREFIXOS_NAO_MEXER = ['pc_', 'cc-', 'adm-', 'ped-', 'sb-', 'painel_', 'tvfc_', 'lgpd_', 'firebase', 'pub2_'];
  // CPF do próprio corretor e números de exemplo não contam
  var CPFS_LIVRES = ['022.478.348-33', '02247834833', '000.000.000-00', '111.111.111-11',
    '222.222.222-22', '333.333.333-33', '444.444.444-44', '999.999.999-99'];

  var RX_CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;
  var RX_CAMPO = /(^|[_\-.])(cpf|rg)$/i;
  var RX_SPAN = /(data-k="[\w-]*_(?:cpf|rg)"[^>]*>)([^<]+)/gi;

  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function ler(k, padrao) { try { var v = ls().getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } }
  function gravar(k, v) { try { ls().setItem(k, JSON.stringify(v)); } catch (e) {} }

  function podeMexer(k) {
    if (NAO_MEXER.indexOf(k) >= 0) return false;
    for (var i = 0; i < PREFIXOS_NAO_MEXER.length; i++) if (k.indexOf(PREFIXOS_NAO_MEXER[i]) === 0) return false;
    return true;
  }
  function valorLivre(v) { return !v || CPFS_LIVRES.indexOf(String(v).trim()) >= 0; }

  // ---- procura CPF/RG num texto ou objeto ----
  function textoTem(s) {
    var m = String(s).match(RX_CPF) || [];
    for (var i = 0; i < m.length; i++) if (!valorLivre(m[i])) return true;
    var r; RX_SPAN.lastIndex = 0;
    while ((r = RX_SPAN.exec(s))) if (!valorLivre(r[2])) return true;
    return false;
  }
  function objTem(o) {
    if (o == null) return false;
    if (typeof o === 'string') return textoTem(o);
    if (typeof o !== 'object') return false;
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var v = o[k];
      if (RX_CAMPO.test(k) && typeof v === 'string' && !valorLivre(v)) return true;
      if (objTem(v)) return true;
    }
    return false;
  }

  // ---- apaga CPF/RG (deixa o campo em branco) ----
  function limparTexto(s) {
    return String(s)
      .replace(RX_CPF, function (c) { return valorLivre(c) ? c : ''; })
      .replace(RX_SPAN, function (t, a, v) { return valorLivre(v) ? t : a; });
  }
  function limparObj(o) {
    if (typeof o === 'string') return limparTexto(o);
    if (o == null || typeof o !== 'object') return o;
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var v = o[k];
      if (RX_CAMPO.test(k) && typeof v === 'string') { if (!valorLivre(v)) o[k] = ''; }
      else o[k] = limparObj(v);
    }
    return o;
  }
  function limparChave(k) {
    var bruto; try { bruto = ls().getItem(k); } catch (e) { return; }
    if (bruto == null) return;
    var novo;
    try { novo = JSON.stringify(limparObj(JSON.parse(bruto))); }
    catch (e) { novo = limparTexto(bruto); }
    try { ls().setItem(k, novo); } catch (e) {}
  }

  function chaveTem(k) {
    var bruto; try { bruto = ls().getItem(k); } catch (e) { return false; }
    if (!bruto) return false;
    try { return objTem(JSON.parse(bruto)); } catch (e) { return textoTem(bruto); }
  }

  // ---- verificação principal ----
  function verificar() {
    var s = ls(); if (!s) return null;
    var reg = ler(REG, {}), agora = Date.now(), chaves = [];
    for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k && podeMexer(k)) chaves.push(k); }
    var novoReg = {}, apagadas = 0, avisar = [];
    chaves.forEach(function (k) {
      if (!chaveTem(k)) return;
      var desde = reg[k] || agora;
      var idade = (agora - desde) / DIA;
      if (idade >= APAGA_DIAS) { limparChave(k); apagadas++; return; }
      novoReg[k] = desde;
      if (idade >= AVISO_DIAS) avisar.push({ k: k, resta: Math.max(1, Math.ceil(APAGA_DIAS - idade)) });
    });
    gravar(REG, novoReg);
    return { avisar: avisar, apagadas: apagadas };
  }

  // ---- faixa amarela ----
  function css() {
    if (document.getElementById('lgpd-css')) return;
    var st = document.createElement('style'); st.id = 'lgpd-css';
    st.textContent =
      '#lgpd-faixa{position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483000;background:#FFF3B0;color:#3a2e00;' +
      'border:2px solid #E0B400;border-radius:14px;padding:14px 16px;font:18px/1.4 system-ui,Arial,sans-serif;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:720px;margin:0 auto}' +
      '#lgpd-faixa b{font-size:19px}#lgpd-faixa .lb{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
      '#lgpd-faixa button{font:600 17px system-ui,Arial,sans-serif;padding:10px 14px;border-radius:10px;border:0;cursor:pointer;min-height:46px}' +
      '#lgpd-faixa .ok{background:#1b7f3b;color:#fff}#lgpd-faixa .pdf{background:#1f4fa3;color:#fff}' +
      '#lgpd-faixa .dep{background:#fff;color:#3a2e00;border:1px solid #c9a300}' +
      '@media print{#lgpd-faixa{display:none!important}}';
    document.head.appendChild(st);
  }
  function fechar() { var f = document.getElementById('lgpd-faixa'); if (f) f.remove(); }

  function mostrar(r) {
    css(); fechar();
    var f = document.createElement('div'); f.id = 'lgpd-faixa'; f.setAttribute('role', 'alert');
    if (r.apagadas && !r.avisar.length) {
      f.innerHTML = '<b>🔒 Proteção de dados</b><br>O CPF e o RG de documentos com mais de ' + APAGA_DIAS +
        ' dias foram apagados deste aparelho, como manda a lei (LGPD). O resto do documento continua.' +
        '<div class="lb"><button class="dep" data-a="fechar">Entendi</button></div>';
    } else {
      var resta = Math.min.apply(null, r.avisar.map(function (a) { return a.resta; }));
      var ehPainel = /(^|\/)(index\.html)?$/.test(location.pathname);
      f.innerHTML = '<b>🔒 Guarde seus documentos</b><br>Há documento com <b>CPF ou RG</b> preenchido há mais de ' +
        AVISO_DIAS + ' dias. Salve em PDF na sua pasta do computador.<br>Em <b>' + resta + ' dia' + (resta > 1 ? 's' : '') +
        '</b> o CPF e o RG serão apagados deste aparelho (o resto do documento fica).' +
        '<div class="lb">' +
        (ehPainel ? '' : '<button class="pdf" data-a="pdf">🖨️ Salvar em PDF</button>') +
        '<button class="ok" data-a="apagar">✅ Já guardei, pode apagar</button>' +
        '<button class="dep" data-a="depois">Lembrar amanhã</button></div>';
    }
    f.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'fechar') fechar();
      else if (a === 'pdf') { fechar(); setTimeout(function () { window.print(); }, 100); }
      else if (a === 'depois') { gravar(ADIAR, Date.now() + DIA); fechar(); }
      else if (a === 'apagar') {
        if (!b.dataset.conf) { b.dataset.conf = '1'; b.textContent = 'Toque de novo para confirmar'; return; }
        var reg = ler(REG, {});
        r.avisar.forEach(function (x) { limparChave(x.k); delete reg[x.k]; });
        gravar(REG, reg);
        f.innerHTML = '<b>✅ Pronto.</b> O CPF e o RG foram apagados deste aparelho. Recarregue a página para ver.' +
          '<div class="lb"><button class="dep" data-a="fechar">Fechar</button></div>';
      }
    });
    document.body.appendChild(f);
  }

  function iniciar() {
    var r; try { r = verificar(); } catch (e) { return; }
    if (!r) return;
    var adiado = ler(ADIAR, 0);
    if (r.avisar.length && Date.now() < adiado) r.avisar = [];
    if (r.avisar.length || r.apagadas) mostrar(r);
  }

  window.FCostaProtecaoDados = { verificar: verificar, limparChave: limparChave, AVISO_DIAS: AVISO_DIAS, APAGA_DIAS: APAGA_DIAS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 800); });
  else setTimeout(iniciar, 800);
})();
