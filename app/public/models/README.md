# Modelo do atleta

`athlete.glb` (+ `athlete-hair.glb`) é o **Superhero Male** do pacote *Universal Base Characters*
da **Quaternius** (https://quaternius.com), licença **CC0 (domínio público)**: uso livre, inclusive
comercial, sem atribuição obrigatória. Foi otimizado com gltf-transform (texturas WebP, animações removidas,
cabelo/barba curtos combinados).

O esqueleto segue a nomenclatura Unreal (`pelvis`, `spine_01..03`, `upperarm_l`, `thigh_l`, ...), que
`src/three/athlete.js` mapeia para os nomes canônicos (estilo Mixamo). Esqueletos Mixamo também funcionam.

## Trocar por outro personagem

1. Salve o GLB rigado em T/A-pose como `app/public/models/athlete.glb` (cabelo opcional em `athlete-hair.glb`).
2. `npm run build && npm run preview` e, em outro terminal, `node tools/check-athlete.mjs`.

Para testar sem substituir, coloque `outro.glb` nesta pasta e abra o app com `?athlete=outro`.
