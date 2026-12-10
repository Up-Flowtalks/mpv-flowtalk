# Corrigir o erro que impede a prévia de abrir

## O que muda para você
A tela de atendimento volta a abrir, e o código que você baixar para o mvpflowtalk já funciona.

## Passos
1. Corrigir o texto do idioma no rodapé da tela de atendimento, que mostra "English (US)" ou "Português (BR)".
2. Remover as repetições que sobraram nos textos do botão de microfone, da legenda e do botão de digitar, sem mudar o que aparece na tela.
3. Conferir se a prévia volta a abrir e se os testes passam.
4. Salvar a correção, para que você possa baixar o código.

## Detalhes técnicos
- Em `src/routes/index.tsx`, linha 319: trocar a expressão quebrada por `{en ? 'English (US)' : 'Português (BR)'}`. Hoje é a única falha listada no log da prévia.
- Nas linhas 241–258, trocar as chamadas `t(...)` aninhadas por uma chamada única, e no envio do formulário deixar um só `setQuestion('')`.
- Validar pelo log de build e por `bunx vitest run --maxWorkers=2`, depois fazer o commit.
