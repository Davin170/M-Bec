# M-Bec

Landing page da **M-Bec**, loja de roupas em Borborema/SP. O site apresenta as categorias da loja, diferenciais, depoimentos reais do Google, localização, horários e um caminho direto para o atendimento pelo WhatsApp.

## Sobre o projeto

- **Público:** moradores de Borborema/SP e região, homens, mulheres e famílias.
- **Proposta:** moda moderna, confortável e com bom caimento sem precisar viajar para centros maiores.
- **Ação principal:** falar com a loja no WhatsApp para ver novidades, consultar tamanhos ou combinar uma visita.
- **Stack:** HTML, CSS e JavaScript puros, sem build e sem dependências.

## Seções

1. Navbar fixa com menu mobile
2. Hero com chamada principal e prova social
3. Faixa rolante de categorias
4. Categorias: feminino, masculino, infantil, calçados e acessórios
5. Atendimento personalizado
6. Diferenciais
7. Depoimentos com nota 5,0 no Google
8. Sobre a loja
9. Localização com mapa e horário de funcionamento
10. Chamada final e rodapé
11. Botão flutuante de WhatsApp

## Estrutura

```text
.
├── index.html
├── favicon.svg
└── assets
    ├── css
    │   └── styles.css
    ├── img
    │   ├── hero.jpg
    │   ├── feminino.jpg
    │   ├── masculino.jpg
    │   ├── infantil.jpg
    │   ├── acessorios.jpg
    │   ├── atendimento.jpg
    │   ├── sobre.jpg
    │   ├── og.jpg
    │   └── apple-touch-icon.png
    └── js
        └── main.js
```

## Como rodar localmente

Não é necessário instalar nada além de um servidor estático simples:

```bash
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Deploy

O projeto é publicado pelo **GitHub Pages** a partir da branch `main`:

**https://davin170.github.io/M-Bec/**

Para atualizar, basta enviar as alterações para a branch `main`:

```bash
git add .
git commit -m "Atualiza o site"
git push origin main
```

## Dados da loja

- **Endereço:** Avenida José Lourenço de Martin, 1185 — Centro, Borborema/SP, CEP 14955-000
- **WhatsApp:** (16) 99764-2472
- **Horário:** segunda a sábado, das 08h às 18h; domingo, das 08h às 11h30
- **Google:** nota 5,0 com 4 avaliações

## Personalização

- **Cores:** variáveis no topo de `assets/css/styles.css` (`--ink`, `--paper`, `--blue`).
- **WhatsApp:** substitua `5516997642472` nos links `wa.me`.
- **Textos e depoimentos:** em `index.html`.
- **Imagens:** substitua os arquivos em `assets/img` mantendo os nomes.

## Acessibilidade e performance

- HTML semântico, link de pular conteúdo e navegação por teclado.
- Contraste de cores, foco visível e respeito a `prefers-reduced-motion`.
- Imagens com dimensões declaradas, `loading="lazy"` e compressão otimizada.
- SEO com metatags Open Graph, Twitter Card e dados estruturados `ClothingStore`.
- Status de aberto/fechado calculado no horário de Brasília.

## Créditos

Fotografias ilustrativas de [Pexels](https://www.pexels.com) e [Unsplash](https://unsplash.com). Tipografia [Montserrat](https://fonts.google.com/specimen/Montserrat), via Google Fonts.

---

© 2026 M-Bec. Todos os direitos reservados.
