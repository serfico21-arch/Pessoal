/* MEMBROS DA IGREJA (OBPC Jd. São Fernando) — aniversários (só dia/mês, sem telefone).
   Entra sozinho na lista de Aniversariantes deste aparelho, uma vez só. Nunca apaga nada.
   Para adicionar alguém: acrescente uma linha ["NOME","dia/mês"] e aumente VERSAO (ex.: 1 → 2). */
(function(){var VERSAO=1,LISTA=[["ANDRÉ JOSÉ MELO DA SILVA", "18/11"], ["ANDREIA FERREIRA", "02/09"], ["BIANCA ARAÚJO SILVA", "16/04"], ["Caroline Dantas Costa", "27/11"], ["CHARLES IVAN MANOEL DA COSTA", "04/06"], ["DANILA MARIA DA SILVA SANTOS", "16/01"], ["DORICO DA COSTA", "20/09"], ["ELISEU FERNANDES DA COSTA", "27/01"], ["Eliza Gonçalves Pereira de Oliveira", "17/11"], ["FLÁVIA CRISTINA BARBOZA DA COSTA", "18/10"], ["Idabete Cerqueira Ferreira", "15/06"], ["JOÃO VITOR ARAUJO SILVA", "21/01"], ["JOEL DE LIMA", "27/04"], ["KÁTIA AUGUSTO SANCHES DA COSTA", "21/01"], ["Leiliana Ribeiro Andrade da Costa", "14/09"], ["Letícia da Silva Oliveira", "14/01"], ["LUCIMAR DE ARAUJO SA", "24/12"], ["MARCIO MARTINS DA SILVA", "08/07"], ["MARIA ANGÉLICA DA SILVA", "11/11"], ["MARIA JOSE DA COSTA SILVA", "07/07"], ["MUNIQUE LEAL FERNANDES", "06/11"], ["NAIR MARIA SILVA COSTA", "24/03"], ["NAYARA GONÇALVES DE OLIVEIRA", "06/02"], ["Nélia Antunes dos Santos", "30/01"], ["Rita de Cassia Silva Neri", "22/02"], ["RODRIGO FERNANDES DA COSTA", "10/03"], ["SERGIO FERNANDES DA COSTA", "07/08"], ["SÉRGIO ROBERTO DA SILVA", "03/06"], ["SILVIO FERNANDES DA COSTA", "11/11"], ["WALLACE DA SILVA OLIVEIRA", "15/12"], ["ZILANDA FERRAZ DA SILVA COSTA", "10/03"]];
 var K='fc_aniv',F='fc_aniv_igreja_v';
 try{if(+localStorage.getItem(F)>=VERSAO)return;var D=JSON.parse(localStorage.getItem(K)||'[]');if(!Array.isArray(D))D=[];
  function nn(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()}
  var base=Date.now();
  LISTA.forEach(function(x,i){var p=x[1].split('/'),nasc='0000-'+p[1]+'-'+p[0],ach=null;
   D.forEach(function(o){if(o&&nn(o.nome)===nn(x[0]))ach=o});
   if(!ach)D.push({id:base+i,nome:x[0],tel:'',nasc:nasc,rel:'Membro da igreja',obs:''});else if(!ach.nasc)ach.nasc=nasc});
  localStorage.setItem(K,JSON.stringify(D));localStorage.setItem(F,String(VERSAO))}catch(e){}})();
