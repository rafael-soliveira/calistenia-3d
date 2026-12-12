# Calistenia 3D

Programa de calistenia para hipertrofia com **manequim 3D articulado**, treino guiado e acompanhamento de progresso. Feito para usar no celular, na academia, com funcionamento **offline** depois da primeira visita.

![stack](https://img.shields.io/badge/stack-Vite%20%2B%20Three.js-c8f751) ![pwa](https://img.shields.io/badge/PWA-offline-58e0a1)

## O que tem dentro

- **Programa Full Body A/B**, 3× por semana (seg/qua/sex), ciclo de 8 semanas com deload na semana 8.
- **16 exercícios com animação 3D**: atleta realista rigado (Quaternius Universal Base Characters, CC0) renderizado em estúdio PBR (iluminação por imagem, sombras suaves, verniz, reflexos, tone mapping ACES). O movimento vem de um esqueleto-guia e é retargetado ao modelo com IK de 2 ossos, então mãos ficam na barra e pés no chão qualquer que seja o personagem. Se o GLB não carregar, o app cai para um manequim procedural.
- **Responsivo**: celular (coluna única), tablet e desktop (visualizador 3D fixo ao lado das instruções).
- **HUD de execução**: ângulos articulares calculados em tempo real (cotovelo, joelho, quadril, linha do corpo).
- **Erro comum**: sobreposição de um "fantasma" vermelho mostrando o desvio de técnica.
- **Câmera 3D**: 45°, frente e lado, com arrastar/beliscar; controle de velocidade (1×, 0,5×, 0,25×).
- **Treino guiado**: séries tocáveis, timer de descanso com som/vibração, progresso da sessão.
- **Progresso**: sessões por semana, recordes (barra, dips, pistol), peso corporal e cintura.
- **Dados locais**: `localStorage`, com exportar/importar backup em JSON.
- **PWA**: instalável na tela inicial e com cache offline do app inteiro.

## Rodar

```bash
cd app
npm install
npm run dev      # http://localhost:5173 (já exposto na rede local)
```

Para abrir no celular, use o IP do computador na mesma Wi-Fi: `http://SEU-IP:5173`.

## Build de produção

```bash
cd app
npm run build
npm run preview  # serve o dist em http://localhost:4173
```

O build gera `app/dist` (HTML + JS + CSS + ícones + manifest + service worker). Basta publicar essa pasta em qualquer hospedagem estática (Netlify, Vercel, GitHub Pages, Cloudflare Pages).

> O service worker só é registrado em produção (`npm run build` + `preview`/hospedagem). Em `dev` ele fica desligado para não atrapalhar o hot reload.

> Ao publicar uma versão nova, troque a constante `CACHE` em `app/public/sw.js` (ex.: `v2` → `v3`) para forçar a atualização do cache nos aparelhos que já instalaram o app.

## Deploy no Cloudflare

O app é estático e roda como Cloudflare Workers com Static Assets (`app/wrangler.jsonc`).

```bash
cd app
npx wrangler login   # uma vez
npm run deploy       # build + wrangler deploy
```

Também dá para conectar este repositório ao Cloudflare (Workers & Pages → Import repository) com *root directory* `app`, build `npm run build` e deploy `npx wrangler deploy`.

## Instalar no celular

1. Abra o endereço publicado no navegador do celular.
2. Menu do navegador → **Adicionar à tela inicial** (Android/Chrome) ou **Compartilhar → Adicionar à Tela de Início** (iOS/Safari).
3. Depois da primeira carga o app funciona sem internet.

## Estrutura

```
app/
  index.html
  public/
    manifest.webmanifest
    sw.js                  # precache do shell + runtime cache
    icons/                 # SVG + PNG 192/512
  src/
    main.js                # shell, rotas por hash, nav
    styles.css
    storage.js             # estado, logs, PRs, peso, backup
    data/
      program.js           # fases, sessões, calendário
      exercises.js         # exercícios, cues, erros, músculos
    three/
      mannequin.js         # manequim procedural + destaque muscular
      props.js             # barra, paralelas, banco, apoio
      clips.js             # keyframes de todos os exercícios
      viewer.js            # cena, câmera, IK, HUD, fantasma de erro
    ui/                    # telas: hoje, programa, treino, biblioteca,
                           # exercício, progresso, ajustes
  tools/                   # scripts de QA visual (puppeteer-core + Edge)
```

## Notas técnicas

- O atleta é gerado proceduralmente (superfícies de revolução com volumes musculares, `RoundedBoxGeometry`, materiais `MeshPhysicalMaterial`), sem download de modelos, com juntas nomeadas e membros que apontam para `-Y` em repouso.
- Braços e pernas usam **IK de 2 ossos**: mãos ficam presas na barra/paralelas e pés no chão/banco, então não deslizam durante as repetições.
- Cada exercício é uma lista de keyframes em graus (pose por junta) + alvos de mão/pé em coordenadas de mundo. A interpolação usa *smoothstep*.
- Sem backend. Nenhum dado sai do aparelho.

## Aviso

App educacional. As animações são simulações de referência e não substituem a avaliação de um profissional de educação física ou médico. Interrompa qualquer exercício que cause dor.


## Referências de técnica

As posturas das animações foram conferidas contra estas fontes (e contra uma auditoria automática de penetração no chão, `app/tools/audit.mjs`):

- Flexão: [ACE](https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/), [NASM](https://www.nasm.org/resource-center/exercise-library/push-up) — palmas no chão, dedos à frente, cotovelos ~45° do tronco, linha reta cabeça–calcanhar.
- Barra fixa: [ACE](https://www.acefitness.org/resources/everyone/exercise-library/191/pull-ups/), [NASM](https://www.nasm.org/resource-center/exercise-library/pull-up) — pegada um pouco além dos ombros, escápulas para baixo e para trás, pendurado completo, queixo acima da barra.
- Chin-up: [ACE](https://www.acefitness.org/resources/everyone/exercise-library/190/chin-ups/).
- Remada invertida: [Healthline](https://www.healthline.com/health/fitness/australian-pull-up) — corpo reto, peito à barra, escápulas retraídas.
- Búlgaro: [NASM](https://www.nasm.org/resource-center/exercise-library/bulgarian-split-squat), [Experience Life](https://experiencelife.lifetime.life/article/check-your-bulgarian-split-squat-form-with-these-4-expert-cues/) — pés na largura do quadril, banco à altura do joelho, ~90° nos dois joelhos.
- Ponte unilateral e elevação de pernas: [Healthline](https://www.healthline.com/health/fitness-exercise/glute-bridge-variations), [Healthline](https://www.healthline.com/health/fitness/hanging-knee-raises).
- Dips: [Healthline](https://www.healthline.com/health/fitness-exercise/weighted-dips.html) — leve inclinação à frente, braço paralelo ao chão (~90°).
