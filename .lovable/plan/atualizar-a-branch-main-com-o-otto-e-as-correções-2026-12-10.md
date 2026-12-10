# Atualizar a branch main com o Otto e as correções

## Situação
- Na main do mpv-flowtalk entrou o avatar do Otto, que veio do pedido de mudança #1. Esse pedido trouxe o componente OttoAvatar, as imagens do Otto e mudanças na tela de atendimento e nos estilos.
- Este projeto tem duas correções que ainda não estão na main: a da tela que não abria e a do convite de atendente, que também trouxe a página para criar senha.

## Passos
1. Trazer o Otto da main para cá: o componente, as imagens e as mudanças na tela de atendimento e nos estilos.
2. Juntar tudo com as correções daqui, sem perder nenhum dos dois lados.
3. Aplicar o pedido do Otto:
   - O avatar oficial passa a ser o OttoAvatar, sem foto.
   - As boas-vindas, o teste de voz e a fala trazem "Otto, recepcionista virtual da T-Systems" em português e "Otto, T-Systems virtual receptionist" em inglês.
   - O nome do app continua FlowTalk.
   - O fundo do avatar fica rosa-claro.
4. Conferir se o Otto aparece inteiro no tablet (1024x768) e no totem (1080x1920), e se os testes passam.
5. Enviar o resultado para a main como um novo salvamento sobre o que já está lá. Nada do que existe hoje na main é apagado.

## Detalhes técnicos
- Baixar via conector GitHub: src/modules/flowtalk/OttoAvatar.tsx, src/assets/otto.svg, public/avatar/otto.{png,svg}, e os diffs de src/routes/index.tsx e src/styles.css desde 61cef97. Mesclar manualmente com 6f4ea2b e e56c033.
- Textos em src/routes/index.tsx, testVoice em conversations.functions.ts e a memória do projeto (nome Otto).
- Push: criar blobs e tree com base em eef5bce e um commit com parent eef5bce, depois mover refs/heads/main. Sem force push e sem .env.
