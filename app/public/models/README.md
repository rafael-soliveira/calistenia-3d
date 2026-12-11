# Modelo do atleta

`athlete.glb` é o **X Bot** (rig Mixamo, malha com anatomia proporcional), distribuído nos exemplos do
three.js (`examples/models/gltf/Xbot.glb`). Animações embutidas foram removidas para reduzir o tamanho.
Personagens Mixamo são gratuitos para uso em projetos pessoais e comerciais, mas **não podem ser
redistribuídos isoladamente**; confira os termos em https://www.mixamo.com/ antes de reutilizar o arquivo.

## Trocar por outro personagem

Qualquer GLB com esqueleto Mixamo (`mixamorig:Hips`, `Spine`, `LeftArm`, ...) funciona sem mudar código:

1. Baixe o personagem em T-pose no Mixamo (FBX) e converta para GLB (Blender ou `fbx2gltf`).
2. Salve como `app/public/models/athlete.glb`.
3. Teste: `npm run build && npm run preview` e, em outro terminal, `node tools/check-athlete.mjs`.

Para testar sem substituir, coloque `outro.glb` nesta pasta e abra o app com `?athlete=outro`.
