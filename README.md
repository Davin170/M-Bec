# M-Bec

Landing page da **M-Bec**, loja de tecnologia, acessórios, roupas e variedades em Borborema/SP (M-Bec Mix). O site apresenta as categorias da loja, diferenciais, depoimentos reais do Google, localização, horários e um caminho direto para o atendimento pelo WhatsApp.

## Sobre o projeto

- **Público:** moradores de Borborema/SP e região.
- **Proposta:** tecnologia e acessórios em destaque, além de assistência técnica, roupas e variedades.
- **Ação principal:** falar com a loja no WhatsApp para ver novidades, consultar tamanhos ou combinar uma visita.
- **Stack:** HTML, CSS e JavaScript puros (sem build). Painel e API no **Vercel Serverless** com **Firebase Firestore**.

## Seções

Navbar, hero, faixa de categorias, categorias, atendimento, diferenciais, assistência técnica, depoimentos, sobre, localização, chamada final, rodapé e botão de WhatsApp.

## Estrutura

```text
.
├── index.html               página pública (campos com data-cms)
├── favicon.svg
├── robots.txt               bloqueia /admin e /api
├── vercel.json              rewrites e headers do painel
├── package.json             dependência do servidor (firebase-admin)
├── .env.example             modelo das variáveis de ambiente
├── admin                    painel (só é servido pelo Vercel)
│   ├── index.html
│   ├── admin.css
│   └── admin.js
├── api                      Serverless Functions (Vercel)
│   ├── login.js             POST /api/login      valida a senha
│   ├── ping.js              GET  /api/ping       confere a sessão
│   ├── content.js           GET  /api/content    conteúdo público (1 leitura)
│   ├── track.js             POST /api/track      visitas, cliques e saídas
│   └── admin                exigem sessão válida
│       ├── content.js       GET/PUT/DELETE do conteúdo do site
│       ├── stats.js         métricas do painel
│       └── upload.js        envio de fotos
├── lib
│   └── server               helpers do servidor (sem segredos)
│       ├── env.js           lê .env.local / variáveis da Vercel
│       ├── util.js          respostas, IP, geolocalização, limite, sanitização
│       ├── auth.js          senha + token HMAC da sessão
│       └── firebase.js      conexão única com Firestore/Storage
└── assets
    ├── css
    │   └── styles.css
    ├── img                  fotos reais da loja + og.jpg + ícones
    └── js
        ├── main.js          comportamento da página (nav, loja aberta, ano)
        ├── cms.js           aplica o conteúdo do painel (cache 5 min)
        └── track.js         envia visitas/cliques para /api/track
```

> **Segurança:** o arquivo `.json` da conta de serviço do Firebase e qualquer `.env*` estão no `.gitignore` e **nunca** são enviados ao GitHub.

## Como rodar localmente

Não é necessário instalar nada além de um servidor estático simples:

```bash
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Deploy

O site é publicado em dois lugares:

- **Vercel** (conectado ao este repositório) — site **+ painel `/admin` + API `/api`**. É aí que o painel funciona.
- **GitHub Pages** — apenas a página estática: https://davin170.github.io/M-Bec/

Para atualizar, envie para a branch `main`; o Vercel faz o deploy automático:

```bash
git add .
git commit -m "Atualiza o site"
git push origin main
```

### Variáveis de ambiente na Vercel (obrigatórias)

No projeto do Vercel: **Settings → Environment Variables**, cadastre:

| Variável | Conteúdo |
| --- | --- |
| `ADMIN_PASSWORD` | a senha de acesso ao painel |
| `FIREBASE_SERVICE_ACCOUNT_B64` | o JSON da conta de serviço do Firebase, codificado em **base64** (uma linha só) |
| `SESSION_SECRET` | frase aleatória (opcional, mas recomendada) |
| `FIREBASE_STORAGE_BUCKET` | só se for usar envio de fotos (opcional) |

Depois de cadastrar: **Deployments → Redeploy** (as variáveis só valem no próximo deploy).

Como gerar o base64 do JSON (rode no seu computador, na pasta onde está o arquivo):

```bash
base64 -w0 mbec-27a8d-firebase-adminsdk-*.json
```

Enquanto as variáveis não estiverem configuradas, o site público continua funcionando normalmente (com os textos originais do HTML) e `/admin` mostra a mensagem de "painel não configurado".

### Firebase

- **Firestore:** já criado (banco `(default)`, modo nativo). O conteúdo do site fica em `content/site`, as métricas diárias em `stats_daily` e os eventos em `events`.
- **Storage:** opcional — só é necessário para enviar fotos pelo painel. Se preferir, use apenas URLs de imagem.

## Painel administrativo

Acesse `https://<seu-dominio-vercel>/admin`:

- **Senha** validada no servidor (`ADMIN_PASSWORD`); nada é confiado ao navegador.
- **Painel:** visitas, cliques, quem avançou para o WhatsApp/telefone/mapa, quem saiu sem agir, cidade/país e IP — leitura única, só quando o painel é aberto.
- **Editar site:** todos os textos e fotos do site, salvos em **um único documento** no Firestore. A página pública carrega tudo com **1 leitura** e guarda em cache local por 5 minutos.

Custo no plano gratuito do Firestore (por visita): cerca de **0 a 1 leitura** e **2 escritas**; nenhuma consulta de métrica roda no site público.

## Dados da loja

- **Endereço:** Avenida José Lourenço de Martin, 1185 — Centro, Borborema/SP, CEP 14955-000
- **WhatsApp:** (16) 99764-2472
- **Horário:** segunda a sábado, das 08h às 18h; domingo, das 08h às 11h30
- **Google:** nota 5,0 com 4 avaliações

## Personalização

- **Cores:** variáveis no topo de `assets/css/styles.css` (`--navy`, `--blue`, `--red`).
- **WhatsApp:** substitua `5516997642472` nos links `wa.me`.
- **Textos e depoimentos:** pelo painel `/admin` (recomendado) ou direto em `index.html`.
- **Imagens:** pelo painel `/admin` (URL ou arquivo) ou substituindo os arquivos em `assets/img` mantendo os nomes.
- **Campos editáveis:** todo elemento com `data-cms="chave"` no `index.html` vira um campo no painel.

## Acessibilidade e performance

- HTML semântico, link de pular conteúdo e navegação por teclado.
- Contraste de cores, foco visível e respeito a `prefers-reduced-motion`.
- Imagens com dimensões declaradas, `loading="lazy"` e compressão otimizada.
- SEO com metatags Open Graph, Twitter Card e dados estruturados `ElectronicsStore` e `ClothingStore`.
- Status de aberto/fechado calculado no horário de Brasília.

## Créditos

Fotos da loja e imagens cedidas pela M-Bec. Tipografia [Montserrat](https://fonts.google.com/specimen/Montserrat), via Google Fonts.

---

© 2026 M-Bec. Todos os direitos reservados.
