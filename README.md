# Painel do Corretor — Sérgio Costa (FCosta)

Este repositório é o **site pessoal de ferramentas** do Sérgio Costa, corretor de imóveis
(CRECI-SP · CNAI 52708) e pastor da OBPC Jardim São Fernando.

**Endereço do site:** https://serfico21-arch.github.io/Pessoal/

Abra esse endereço no celular ou no computador. A primeira página (o **Painel**) tem botões
para todas as ferramentas. No celular, dá para "Adicionar à tela inicial" e usar como aplicativo.

---

## Como editar uma página (passo a passo, sem programar)

1. Entre em https://github.com/serfico21-arch/Pessoal
2. Clique no nome do arquivo (por exemplo `calculadora-itbi.html`).
3. Clique no **lápis** ✏️ (canto de cima, à direita) para editar.
4. Aperte **Ctrl+F** e procure o texto que quer mudar (ex.: um telefone).
5. Troque só o texto. Não apague sinais como `<`, `>`, `"`, `{`, `}`, `;`.
6. Clique em **Commit changes** (verde) para salvar.
7. Espere 1 a 2 minutos e recarregue a página do site.

**Deu errado?** Abra o arquivo no GitHub, clique em **History** (Histórico), escolha a versão
anterior e volte para ela. Nada se perde: o GitHub guarda todas as versões.

Cada página `.html` tem, logo no começo, um bloco **AJUDA** explicando o que ela faz,
onde os dados ficam guardados e como editar.

### Proteção de CPF e RG (LGPD)
O arquivo `protecao-dados.js` cuida dos CPFs e RGs de clientes guardados no aparelho:
- **15 dias** depois de preenchido, aparece uma faixa amarela pedindo para salvar o documento em PDF na pasta.
- **30 dias** depois, o CPF e o RG são apagados sozinhos (o resto do documento fica).
- Não mexe nos recibos de locação (`recibos.html` e `alugueis.html`) nem no CPF do corretor.
- Para mudar os prazos, troque `AVISO_DIAS` e `APAGA_DIAS` no começo do arquivo.

### Onde ficam os dados que eu digito?
A maioria das ferramentas guarda os dados **no próprio celular/navegador** (não na internet).
Isso quer dizer:
- Os dados do celular **não aparecem** no computador, e vice-versa.
- Se limpar o histórico/dados do navegador, eles **somem**.
- Quando a página tiver botão de **Exportar / Backup**, use de vez em quando.

### Por que os arquivos não estão em pastas?
O site é publicado pelo **GitHub Pages**. Se um arquivo mudar de pasta, o endereço dele muda e
**os links que você já mandou no WhatsApp param de abrir**, além dos atalhos no celular.
Por isso os arquivos continuam na raiz, e a organização é feita por este guia e pelo Painel.

---

## Lista de todas as ferramentas

### Painel principal

| Arquivo | O que faz |
|---|---|
| [`index.html`](https://serfico21-arch.github.io/Pessoal/index.html) | Painel do Corretor: a página inicial com botões para todas as ferramentas. |
| [`central-fcosta.html`](https://serfico21-arch.github.io/Pessoal/central-fcosta.html) | Central do dia: rotina de hoje, meta de comissão do mês e atalhos. |
| [`meus-arquivos.html`](https://serfico21-arch.github.io/Pessoal/meus-arquivos.html) | Lista de arquivos e links úteis guardados no painel. |
| [`repositorios-github.html`](https://serfico21-arch.github.io/Pessoal/repositorios-github.html) | Atalho para os repositórios do GitHub. |
| [`notas.html`](https://serfico21-arch.github.io/Pessoal/notas.html) | Bloco de notas simples. |
| [`metas.html`](https://serfico21-arch.github.io/Pessoal/metas.html) | Metas do mês (vendas, captações, visitas). |
| [`agenda_p.html`](https://serfico21-arch.github.io/Pessoal/agenda_p.html) | Agenda pessoal FCosta. |
| [`aniversarios.html`](https://serfico21-arch.github.io/Pessoal/aniversarios.html) | Lista de aniversariantes (clientes e irmãos da igreja). |

### Utilidades

| Arquivo | O que faz |
|---|---|
| [`gerador-senhas.html`](https://serfico21-arch.github.io/Pessoal/gerador-senhas.html) | Cria senhas fortes. |
| [`gerador-qrcode.html`](https://serfico21-arch.github.io/Pessoal/gerador-qrcode.html) | Cria QR Code (link, WhatsApp, Pix, texto). |
| [`contador-caracteres.html`](https://serfico21-arch.github.io/Pessoal/contador-caracteres.html) | Conta letras e palavras de um texto (bom para anúncios). |
| [`valor-por-extenso.html`](https://serfico21-arch.github.io/Pessoal/valor-por-extenso.html) | Escreve valores em reais por extenso (para contratos e recibos). |
| [`link-whatsapp.html`](https://serfico21-arch.github.io/Pessoal/link-whatsapp.html) | Cria link de WhatsApp com mensagem pronta. |
| [`texto-em-voz.html`](https://serfico21-arch.github.io/Pessoal/texto-em-voz.html) | Narração: transforma texto em voz. |
| [`conversor-area.html`](https://serfico21-arch.github.io/Pessoal/conversor-area.html) | Converte medidas de área (m², alqueire, hectare etc.). |
| [`guia-ias-gratuitas.html`](https://serfico21-arch.github.io/Pessoal/guia-ias-gratuitas.html) | Guia de inteligências artificiais gratuitas. |
| [`Apostila_Claude_na_Pratica.html`](https://serfico21-arch.github.io/Pessoal/Apostila_Claude_na_Pratica.html) | Apostila: como usar o Claude na prática. |
| [`assinatura-profissional.html`](https://serfico21-arch.github.io/Pessoal/assinatura-profissional.html) | Cria assinatura profissional de e-mail/WhatsApp. |

### Pessoal

| Arquivo | O que faz |
|---|---|
| [`manual-fiat-idea-2012.html`](https://serfico21-arch.github.io/Pessoal/manual-fiat-idea-2012.html) | Manual do carro Fiat Idea Adventure 2012 (arquivo muito grande: 21 MB). |
| [`manutencao-idea-adventure.html`](https://serfico21-arch.github.io/Pessoal/manutencao-idea-adventure.html) | Controle de manutenção do Fiat Idea Adventure. |
| [`fcosta-gestor.html`](https://serfico21-arch.github.io/Pessoal/fcosta-gestor.html) | Frente de caixa e gestão de vendas (sistema separado, não está no painel). |

### Clientes e atendimento

| Arquivo | O que faz |
|---|---|
| [`atendimento-fcosta.html`](https://serfico21-arch.github.io/Pessoal/atendimento-fcosta.html) | Atendimento FCosta: sistema com 17 agentes para contatos, visitas e vendas (versão mais nova). |
| [`gestor-leads.html`](https://serfico21-arch.github.io/Pessoal/gestor-leads.html) | Gestor de leads (contatos interessados). |
| [`followup-leads.html`](https://serfico21-arch.github.io/Pessoal/followup-leads.html) | Follow-up: lembra de voltar a falar com cada cliente. |
| [`agenda-visitas.html`](https://serfico21-arch.github.io/Pessoal/agenda-visitas.html) | Agenda de visitas a imóveis. |
| [`analise-cadastro.html`](https://serfico21-arch.github.io/Pessoal/analise-cadastro.html) | Análise de cadastro de cliente (renda, documentos). |
| [`consulta_locatario.html`](https://serfico21-arch.github.io/Pessoal/consulta_locatario.html) | Consulta de locatário (inquilino). |
| [`consulta-imovel.html`](https://serfico21-arch.github.io/Pessoal/consulta-imovel.html) | Atalhos para consultar dados de um imóvel (não está no painel). |
| [`captacao-imoveis.html`](https://serfico21-arch.github.io/Pessoal/captacao-imoveis.html) | Registro de captação de imóveis. |
| [`academy-corretor.html`](https://serfico21-arch.github.io/Pessoal/academy-corretor.html) | Academy: estudos e treinamentos do corretor. |
| [`kit-corretor.html`](https://serfico21-arch.github.io/Pessoal/kit-corretor.html) | Kit do Corretor: financiamento e custas de compra (resumo). |

### Redirecionamento

| Arquivo | O que faz |
|---|---|
| [`ferramentas.html`](https://serfico21-arch.github.io/Pessoal/ferramentas.html) | Painel antigo. Agora leva para o Painel principal (index.html). |
| [`FCosta_Corretor.html`](https://serfico21-arch.github.io/Pessoal/FCosta_Corretor.html) | Versão antiga do Atendimento (16 agentes). Agora leva para atendimento-fcosta.html. |
| [`fcosta-corretor.html`](https://serfico21-arch.github.io/Pessoal/fcosta-corretor.html) | Versão antiga do Atendimento (13 agentes). Agora leva para atendimento-fcosta.html. |
| [`contratos-creci.html`](https://serfico21-arch.github.io/Pessoal/contratos-creci.html) | Editor antigo. Agora leva para contratos-editor.html. |

### Cálculos e finanças

| Arquivo | O que faz |
|---|---|
| [`calculadora-comissao.html`](https://serfico21-arch.github.io/Pessoal/calculadora-comissao.html) | Calcula a comissão de venda. |
| [`calculadora-itbi.html`](https://serfico21-arch.github.io/Pessoal/calculadora-itbi.html) | Calcula o ITBI. |
| [`honorarios.html`](https://serfico21-arch.github.io/Pessoal/honorarios.html) | Tabela de honorários do corretor. |
| [`financiamento-sac.html`](https://serfico21-arch.github.io/Pessoal/financiamento-sac.html) | Simula financiamento pela tabela SAC. |
| [`simulador-financiamento-fcosta.html`](https://serfico21-arch.github.io/Pessoal/simulador-financiamento-fcosta.html) | Simulador de financiamento FCosta. |
| [`alugar-ou-financiar.html`](https://serfico21-arch.github.io/Pessoal/alugar-ou-financiar.html) | Compara: vale mais alugar ou financiar? |
| [`custo-total-aquisicao.html`](https://serfico21-arch.github.io/Pessoal/custo-total-aquisicao.html) | Custo total para comprar um imóvel (ITBI, cartório, etc.). |
| [`precificacao-imovel.html`](https://serfico21-arch.github.io/Pessoal/precificacao-imovel.html) | Ajuda a definir o preço de um imóvel. |
| [`orcamento-documentos.html`](https://serfico21-arch.github.io/Pessoal/orcamento-documentos.html) | Orçamento de documentos e custas para o cliente. |
| [`comissoes-receber.html`](https://serfico21-arch.github.io/Pessoal/comissoes-receber.html) | Comissões a receber. |
| [`contas-a-pagar.html`](https://serfico21-arch.github.io/Pessoal/contas-a-pagar.html) | Contas a pagar. |
| [`controle_fin.html`](https://serfico21-arch.github.io/Pessoal/controle_fin.html) | Gestão financeira pessoal/profissional. |
| [`carne-parcelamento.html`](https://serfico21-arch.github.io/Pessoal/carne-parcelamento.html) | Termo de parcelamento e carnê. |
| [`construtoras.html`](https://serfico21-arch.github.io/Pessoal/construtoras.html) | Construtoras e simulador de lançamentos. |
| [`fluxo-metrocasa.html`](https://serfico21-arch.github.io/Pessoal/fluxo-metrocasa.html) | Fluxo de pagamento Metrocasa (aberto pela página Construtoras). |

### Contratos e documentos

| Arquivo | O que faz |
|---|---|
| [`contratos-editor.html`](https://serfico21-arch.github.io/Pessoal/contratos-editor.html) | Editor de contratos (o principal). |
| [`autorizacao-exclusiva.html`](https://serfico21-arch.github.io/Pessoal/autorizacao-exclusiva.html) | Autorização de venda COM exclusividade. |
| [`autorizacao-sem-exclusividade.html`](https://serfico21-arch.github.io/Pessoal/autorizacao-sem-exclusividade.html) | Autorização de venda SEM exclusividade. |
| [`contrato-locacao-residencial.html`](https://serfico21-arch.github.io/Pessoal/contrato-locacao-residencial.html) | Contrato de locação residencial. |
| [`contrato-locacao-comercial.html`](https://serfico21-arch.github.io/Pessoal/contrato-locacao-comercial.html) | Contrato de locação comercial. |
| [`contrato-locacao-temporada.html`](https://serfico21-arch.github.io/Pessoal/contrato-locacao-temporada.html) | Contrato de locação por temporada. |
| [`contrato-locacao-garagem.html`](https://serfico21-arch.github.io/Pessoal/contrato-locacao-garagem.html) | Contrato de locação de vaga de garagem. |
| [`modelo-cessao-direitos-editavel.html`](https://serfico21-arch.github.io/Pessoal/modelo-cessao-direitos-editavel.html) | Modelo editável de cessão de direitos CDHU. |
| [`contrato-francisco-veloso-19-editavel.html`](https://serfico21-arch.github.io/Pessoal/contrato-francisco-veloso-19-editavel.html) | Contrato do imóvel Francisco Veloso, 19 (editável). |
| [`contrato-cessao-preenchido.html`](https://serfico21-arch.github.io/Pessoal/contrato-cessao-preenchido.html) | Outra versão, já preenchida, do contrato Francisco Veloso, 19 (não está no painel). |
| [`recibos-cessao-francisco-veloso-19.html`](https://serfico21-arch.github.io/Pessoal/recibos-cessao-francisco-veloso-19.html) | Recibos e termos da cessão Francisco Veloso, 19. |
| [`recibos.html`](https://serfico21-arch.github.io/Pessoal/recibos.html) | Recibos e cadastro de inquilinos. |
| [`alugueis.html`](https://serfico21-arch.github.io/Pessoal/alugueis.html) | Meus Aluguéis: controle de aluguéis e cobrança. |
| [`documentacao-imoveis.html`](https://serfico21-arch.github.io/Pessoal/documentacao-imoveis.html) | Guia de documentação imobiliária. |
| [`documentos-compra-imovel.html`](https://serfico21-arch.github.io/Pessoal/documentos-compra-imovel.html) | Lista de documentos para comprar imóvel. |
| [`checklist-vistoria.html`](https://serfico21-arch.github.io/Pessoal/checklist-vistoria.html) | Checklist de vistoria. |
| [`vistoria_pro.html`](https://serfico21-arch.github.io/Pessoal/vistoria_pro.html) | Vistoria completa com fotos e laudo. |
| [`areas-imoveis.html`](https://serfico21-arch.github.io/Pessoal/areas-imoveis.html) | Guia das áreas do imóvel (útil, privativa, total). |

### CDHU

| Arquivo | O que faz |
|---|---|
| [`cdhu-corretor.html`](https://serfico21-arch.github.io/Pessoal/cdhu-corretor.html) | Painel do corretor CDHU. |
| [`regras-cdhu-sp.html`](https://serfico21-arch.github.io/Pessoal/regras-cdhu-sp.html) | Regras da CDHU-SP. |
| [`guia-venda-imovel-cdhu.html`](https://serfico21-arch.github.io/Pessoal/guia-venda-imovel-cdhu.html) | Guia: como vender imóvel CDHU. |

### Divulgação e marketing

| Arquivo | O que faz |
|---|---|
| [`anunciar.html`](https://serfico21-arch.github.io/Pessoal/anunciar.html) | Atalhos para sites, portais e redes onde anunciar. |
| [`divulgacao.html`](https://serfico21-arch.github.io/Pessoal/divulgacao.html) | Central de publicação (controle geral). |
| [`painel-divulgacao.html`](https://serfico21-arch.github.io/Pessoal/painel-divulgacao.html) | Painel de divulgação: o que divulgar hoje. |
| [`publicacao.html`](https://serfico21-arch.github.io/Pessoal/publicacao.html) | Painel de publicação: escolhe os imóveis do dia. |
| [`publicador-fcosta.html`](https://serfico21-arch.github.io/Pessoal/publicador-fcosta.html) | Publicador FCosta. |
| [`trafego.html`](https://serfico21-arch.github.io/Pessoal/trafego.html) | Central de tráfego pago (anúncios pagos). |
| [`descricao-imovel.html`](https://serfico21-arch.github.io/Pessoal/descricao-imovel.html) | Cria descrições de imóveis para anúncios. |
| [`banner-imovel.html`](https://serfico21-arch.github.io/Pessoal/banner-imovel.html) | Cria banner (arte) de imóvel. |
| [`foto-editor.html`](https://serfico21-arch.github.io/Pessoal/foto-editor.html) | Fotos e Book: edita fotos e coloca logo. |
| [`tour-imoveis.html`](https://serfico21-arch.github.io/Pessoal/tour-imoveis.html) | Cria vídeo-tour do imóvel a partir de fotos. |
| [`gravador-teleprompter.html`](https://serfico21-arch.github.io/Pessoal/gravador-teleprompter.html) | Estúdio: grava vídeo com teleprompter. |
| [`modelo-i-a.html`](https://serfico21-arch.github.io/Pessoal/modelo-i-a.html) | Modelo IA: cria imagem e voz de apresentadora virtual. |
| [`tv-fcosta.html`](https://serfico21-arch.github.io/Pessoal/tv-fcosta.html) | TV FCosta: lista de vídeos de imóveis (cada vídeo tem sua página v-XXXX.html). |
| [`portfolio.html`](https://serfico21-arch.github.io/Pessoal/portfolio.html) | Portfólio de imóveis (modo público, para o cliente). |
| [`portfolio-admin.html`](https://serfico21-arch.github.io/Pessoal/portfolio-admin.html) | Portfólio de imóveis (modo editor, para cadastrar). |
| [`portfolio-fcosta.html`](https://serfico21-arch.github.io/Pessoal/portfolio-fcosta.html) | Página pública 'Imóveis à venda'. |
| [`selecao-fcosta.html`](https://serfico21-arch.github.io/Pessoal/selecao-fcosta.html) | Seleção de imóveis para enviar ao cliente. |

### Igreja

| Arquivo | O que faz |
|---|---|
| [`gerador-esboco.html`](https://serfico21-arch.github.io/Pessoal/gerador-esboco.html) | Gerador de esboço de sermão. |
| [`biblia-explicada.html`](https://serfico21-arch.github.io/Pessoal/biblia-explicada.html) | Bíblia explicada. |
| [`pedidos-oracao.html`](https://serfico21-arch.github.io/Pessoal/pedidos-oracao.html) | Pedidos de oração. |
| [`visitas-pastorais.html`](https://serfico21-arch.github.io/Pessoal/visitas-pastorais.html) | Visitas pastorais e aconselhamento. |
| [`simulado.html`](https://serfico21-arch.github.io/Pessoal/simulado.html) | Simulado: Ações de Servos na Família, Igreja e Sociedade. |
| [`pix.html`](https://serfico21-arch.github.io/Pessoal/pix.html) | Controle financeiro da OBPC São Fernando (entradas, saídas, Pix). |

---

## Vídeos da TV FCosta (arquivos `v-...`)

A página `tv-fcosta.html` mostra os vídeos dos imóveis. Cada vídeo tem:
- `v-CODIGO.html` → a página que você compartilha no WhatsApp/Facebook;
- `v-CODIGO.jpg`, `v-CODIGO-p.jpg`, `v-CODIGO-og.jpg` → as imagens de capa
  (a `-og` é a que aparece na prévia do WhatsApp);
- `v-tXXXXX.mp4` → o vídeo em si.

**Não renomeie nem apague** esses arquivos se o link já foi compartilhado.

## Arquivos de sistema (não apagar)

| Arquivo | Para que serve |
|---|---|
| `manifest.json` | Faz o Painel virar "aplicativo" no celular (nome, ícone, cor). |
| `manifest.webmanifest` | O mesmo, para a TV FCosta e o Estúdio (teleprompter). |
| `sw.js` | Deixa o Painel abrir mesmo sem internet (guarda uma cópia). |
| `fcosta-padrao.js` | Coloca a barra padrão (logo + voltar ao painel) em algumas páginas. |
| `cta-zap-video.js` | Botão "Fale comigo no Zap" desenhado no vídeo do Tour. **Ainda não está ligado em nenhuma página.** |
| `icone-tela-inicial-*.png`, `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | Ícones do site/app. |
| `splash-*.png` | Telas de abertura do app da TV FCosta no iPhone. |
| `sen_fundo_logo.png`, `banner-tv-fcosta-v2.png` | Logo e banner usados nas páginas. |

## Dicas
- O arquivo `manual-fiat-idea-2012.html` tem **21 MB** e deixa o repositório pesado.
  Se quiser, ele pode virar um PDF guardado no Google Drive com um link no painel.
- Telefone e CRECI aparecem em muitas páginas. Para trocar em todas, peça ajuda ao Claude.
