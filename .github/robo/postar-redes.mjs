// Robô de postagem: todo dia pega o "Imóvel do dia" do Painel ADM (Firebase)
// e posta sozinho na Página do Facebook e no Instagram, com fotos, texto e link.
// A chave da Meta fica só no cofre do GitHub (secret META_PAGE_TOKEN), nunca aqui.
const DB = "https://fcosta2026-847c3-default-rtdb.firebaseio.com";
const SITE = "https://fcostacorretor.com";
const G = "https://graph.facebook.com/" + (process.env.META_VERSAO || "v27.0");
const TOKENS = [process.env.META_PAGE_TOKEN, process.env.META_PAGE_TOKEN_2].filter(Boolean); // uma chave por Página
let TOKEN = TOKENS[0] || "";
const TESTE = process.env.SO_PREVIA === "sim" || !TOKEN;
const CFG = { nome: "Sérgio Costa", creci: "CRECI-SP 294791-F", whats: "11993509109" };

const arr = v => Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
function achaFotos(d) { const out = []; const add = u => { if (typeof u === "string" && /^https?:\/\//.test(u) && !out.includes(u)) out.push(u) };
  add(d.fotoDestaque); arr(d.fotos).forEach(f => { if (typeof f === "string") add(f); else if (f && typeof f === "object") add(f.url || f.src) });
  ["foto", "imagem", "capa"].forEach(k => add(d[k])); return out }
const cloud = (u, w) => (u && u.includes("res.cloudinary.com") && u.includes("/upload/")) ? u.replace("/upload/", "/upload/f_jpg,q_auto,w_" + w + "/") : u;
function norm(id, d) { const slug = String(d.slug || "").replace(/^\/+|\/+$/g, "");
  return { id, codigo: d.codigo || "", titulo: d.titulo || "Imóvel", status: d.status || "venda", tipo: d.tipo || "", preco: d.preco ?? "", area: d.area || "",
    quartos: +d.quartos || 0, banheiros: +d.banheiros || 0, vagas: +d.vagas || 0, bairro: d.bairro || "", cidade: d.cidade || "",
    descricao: String(d.descricao || "").trim(), fotos: achaFotos(d), destaque: !!d.destaque, atualizado: d.atualizado || "",
    link: /^[a-z0-9-]+$/i.test(slug) ? SITE + "/" + slug + "/" : SITE + "/imovel?id=" + encodeURIComponent(id) } }
function money(p) { if (p === "" || p == null) return "Consulte"; if (typeof p === "number") return p.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }); p = String(p).trim(); return /^R\$/.test(p) ? p : "R$ " + p }
const preco = i => money(i.preco) + (i.status === "aluguel" ? "/mês" : "");
const onde = i => [i.bairro, i.cidade].filter(Boolean).join(" – ");
const feats = i => [i.quartos && i.quartos + (i.quartos > 1 ? " quartos" : " quarto"), i.banheiros && i.banheiros + (i.banheiros > 1 ? " banheiros" : " banheiro"), i.vagas && i.vagas + (i.vagas > 1 ? " vagas" : " vaga"), i.area && (i.area + (/m/i.test(String(i.area)) ? "" : " m²"))].filter(Boolean).join(" · ");
const curta = (i, n) => { const d = i.descricao.replace(/\s+/g, " "); return d.length > n ? d.slice(0, n).replace(/\s\S*$/, "") + "…" : d };
const lk = (i, src) => i.link + (i.link.includes("?") ? "&" : "?") + "utm_source=" + src + "&utm_medium=organico&utm_campaign=" + encodeURIComponent((i.codigo || i.id).toLowerCase());
const zap = () => "wa.me/55" + CFG.whats;
const ABRE = [
  i => (i.status === "aluguel" ? "🔑 PARA ALUGAR" : i.status === "lancamento" ? "🚀 LANÇAMENTO" : "🏡 À VENDA") + " – " + i.titulo,
  i => "📢 Oportunidade em " + (i.bairro || i.cidade || "São Paulo") + "!",
  i => "✨ Acabou de chegar: " + i.titulo,
  i => "👀 Procurando " + (i.tipo ? i.tipo.toLowerCase() : "imóvel") + " em " + (i.bairro || i.cidade || "SP") + "?",
  i => "🏠 " + i.titulo + " – " + preco(i)];
const FECHA = ["💬 Chama no WhatsApp que eu mando fotos e vídeo:", "📲 Quer visitar? Fale comigo:", "👉 Mais informações no WhatsApp:", "📩 Me chama que eu explico tudo:", "🤝 Agende sua visita:"];
const limpa = a => a.filter(x => x !== false && x !== 0 && x != null).join("\n").replace(/\n{3,}/g, "\n\n");
const tag = s => "#" + s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
function textoFb(i, v) { const ft = feats(i);
  return limpa([ABRE[v % 5](i), "📍 " + onde(i) + " · 💰 " + preco(i), ft && "🛏️ " + ft, "",
    "👉 Fotos e detalhes no site: " + i.link, "💬 WhatsApp: https://wa.me/55" + CFG.whats, "",
    curta(i, 350), "", CFG.nome + " · " + CFG.creci + (i.codigo ? " · Cód. " + i.codigo : "")]) }
function textoIg(i, v) { const ft = feats(i), tg = ["#imoveis", i.status === "aluguel" ? "#aluguel" : "#imovelavenda", "#corretordeimoveis", "#casapropria"];
  if (i.bairro) tg.push(tag(i.bairro)); if (i.cidade) tg.push(tag(i.cidade));
  return limpa([ABRE[v % 5](i), "📍 " + onde(i) + " · 💰 " + preco(i), ft && "🛏️ " + ft, "",
    "💬 WhatsApp: (11) 99350-9109", "🔗 Fotos e detalhes: link na bio (Cód. " + (i.codigo || "") + ")", "",
    curta(i, 300), "", CFG.nome + " · " + CFG.creci, "", tg.join(" ")]) }

async function api(caminho, params = {}, metodo = "POST") {
  const u = new URL(G + caminho); const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = metodo === "GET" ? await fetch(u + "?" + body) : await fetch(u, { method: "POST", body });
  const j = await r.json(); if (!r.ok || j.error) throw new Error(caminho + ": " + JSON.stringify(j.error || j)); return j }
const espera = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const d = process.env.DADOS_ARQ ? JSON.parse((await import("node:fs")).readFileSync(process.env.DADOS_ARQ, "utf8")) : await (await fetch(DB + "/fcosta_imoveis.json")).json();
  const l = Object.keys(d || {}).filter(k => { const x = d[k]; return x && typeof x === "object" && x.publicado !== false && x._del !== true && x._excluido !== true && x.status !== "panfleto" && x.status !== "vendido" }).map(k => norm(k, d[k]));
  l.sort((a, b) => (b.destaque - a.destaque) || String(b.atualizado).localeCompare(String(a.atualizado)));
  const comFoto = l.filter(i => i.fotos.length);
  if (!comFoto.length) throw new Error("Nenhum imóvel com foto no Painel");
  const dia = Math.floor((Date.now() - 3 * 3600e3) / 864e5); // dia de Brasília, igual à Central
  const escolhido = process.env.IMOVEL ? comFoto.find(i => i.codigo === process.env.IMOVEL || i.id === process.env.IMOVEL) : null;
  const i = escolhido || comFoto[dia % comFoto.length], v = dia % 5;
  const fotos = i.fotos.slice(0, 5).map(u => cloud(u, 1080));
  const fb = textoFb(i, v), ig = textoIg(i, v);
  console.log("IMÓVEL DO DIA: " + i.codigo + " · " + i.titulo + "\nFOTOS:\n" + fotos.join("\n") + "\n\n===== FACEBOOK =====\n" + fb + "\n\n===== INSTAGRAM =====\n" + ig + "\n");
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), fs = await import("node:fs"), ARQ = "divulgar/robo-ultimo-dia.txt";
  if (!TESTE && process.env.GITHUB_EVENT_NAME === "schedule" && fs.existsSync(ARQ) && fs.readFileSync(ARQ, "utf8").trim() === hoje) { console.log("Hoje (" + hoje + ") já foi postado. Nada a fazer."); return }
  if (TESTE) { console.log(TOKEN ? "Só prévia: nada foi postado." : "Sem a chave da Meta ainda: só prévia."); return }

  // As chaves podem ser de USUÁRIO (vida longa) ou de PÁGINA: o robô descobre sozinho as chaves de cada Página
  const PAGINAS = [{ id: "510205592173482", nome: "FCosta corretor", insta: true }, { id: "104288041290126", nome: "Canal de Missões em Ação", insta: false }];
  const chaves = {};
  for (const tk of TOKENS) { TOKEN = tk;
    try { const c = await api("/me/accounts", { fields: "id,name,access_token", limit: "100" }, "GET"); (c.data || []).forEach(p => { if (!chaves[p.id]) chaves[p.id] = p.access_token }) }
    catch (e) { try { const eu = await api("/me", { fields: "id,name" }, "GET"); if (!chaves[eu.id]) chaves[eu.id] = tk } catch (e2) { console.log("::error::Chave inválida: " + String(e2.message).slice(0, 300)) } } }
  let erros = 0, feitas = 0;
  for (const pg of PAGINAS) { if (!chaves[pg.id]) { console.log("ℹ️ Sem chave para a Página " + pg.nome); continue }
    TOKEN = chaves[pg.id]; try { await postar(pg, fotos, fb, ig); feitas++ } catch (e) { erros++; console.error("❌ " + pg.nome + ": " + e.message); console.log("::error::" + pg.nome + ": " + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900)) } }
  if (feitas) { fs.mkdirSync("divulgar", { recursive: true }); fs.writeFileSync(ARQ, hoje + "\n") }
  if (erros || !feitas) process.exit(1);
}
async function postar(pg, fotos, fb, ig) {
  console.log("Página: " + pg.nome);
  // Facebook: sobe as fotos sem publicar e depois faz um post único com todas
  const ids = []; for (const u of fotos) { try { ids.push((await api("/" + pg.id + "/photos", { url: u, published: "false" })).id) } catch (e) { console.log("foto pulada: " + e.message) } }
  const p = {}; ids.forEach((id, n) => p["attached_media[" + n + "]"] = JSON.stringify({ media_fbid: id }));
  const post = await api("/" + pg.id + "/feed", { message: fb, ...p });
  console.log("✅ Facebook postado: " + post.id);
  if (!pg.insta) return;
  const igId = ((await api("/" + pg.id, { fields: "instagram_business_account" }, "GET")).instagram_business_account || {}).id;
  // Instagram: carrossel (ou foto única)
  if (!igId) { console.log("::warning::Esta Página não tem Instagram ligado: só o Facebook."); return }
  let cont;
  if (fotos.length > 1) { const filhos = []; for (const u of fotos) filhos.push((await api("/" + igId + "/media", { image_url: u, is_carousel_item: "true" })).id);
    cont = (await api("/" + igId + "/media", { media_type: "CAROUSEL", children: filhos.join(","), caption: ig })).id }
  else cont = (await api("/" + igId + "/media", { image_url: fotos[0], caption: ig })).id;
  for (let n = 0; n < 20; n++) { const s = await api("/" + cont, { fields: "status_code" }, "GET"); if (s.status_code === "FINISHED") break; if (s.status_code === "ERROR") throw new Error("Instagram recusou a mídia"); await espera(5000) }
  const pub = await api("/" + igId + "/media_publish", { creation_id: cont });
  console.log("✅ Instagram postado: " + pub.id);
}
main().catch(e => { console.error("❌ " + e.message); console.log("::error::" + String(e.message).replace(/EAA[A-Za-z0-9]+/g, "[chave]").slice(0, 900)); process.exit(1) });
