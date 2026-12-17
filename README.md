# Orçamento Expresso

Orçamentos por voz: toque em **Gerar orçamento**, fale, diga "finalizar", confira a prévia e envie o PDF pelo WhatsApp. Feito com React Native e Expo (SDK 58). Tudo fica salvo no próprio celular.

## Rodar no celular

O reconhecimento de voz usa código nativo, então o app **não funciona com voz dentro do Expo Go**. Use uma das opções:

```bash
npm install

# Android ligado no cabo USB, com Android Studio instalado
npx expo run:android

# ou gerar um APK na nuvem da Expo (precisa de conta gratuita)
npx eas-cli build --profile preview --platform android
```

Também dá para gerar um APK de teste pelo GitHub: em **Actions → APK → Run workflow**, baixe o arquivo `orcamento-expresso-apk` no fim. Ele serve para celulares Android de 64 bits.

Para ver só as telas, `npm run web` abre no navegador. No Chrome a voz também funciona.

## Comandos

| Comando              | O que faz                                              |
| -------------------- | ------------------------------------------------------ |
| `npm run check`      | Formatação, lint, tipos e testes                       |
| `npm run eval:voice` | Mede o acerto da interpretação das falas e lista erros |
| `npm run web`        | Abre no navegador                                      |

## Arquitetura

```
src/
  app/        Rotas (Expo Router). Só ligam o endereço à tela.
  features/
    home/       Tela inicial
    quotes/     Orçamento: regras, edição, prévia e histórico
    templates/  Modelos: campos, serviços e cor
    voice/      Reconhecimento, interpretação e avaliação da fala
    sharing/    PDF, mensagem e WhatsApp
    profile/    Dados da empresa
    settings/   Ajustes: empresa e tamanho da tela
  shared/     Componentes visuais, tema, armazenamento e utilitários
```

- `domain/` e `voice/parser/` são funções puras, sem React nem armazenamento. O ESLint impede que isso mude.
- `shared/` não conhece nenhuma feature.
- As telas só falam com os stores. Os stores só conhecem `KeyValueStorage`, então trocar o celular por uma API muda um arquivo.
- Dinheiro é sempre inteiro em centavos.
- Código em inglês, textos da tela em português.

## Como a fala vira orçamento

1. **Vocabulário:** os serviços e campos do modelo são enviados ao reconhecedor antes de ouvir.
2. **Melhor palpite:** o reconhecedor devolve até 5 versões e o app escolhe a que faz mais sentido para um orçamento.
3. **Interpretação:** `parseSpeech` retira, em ordem, telefone, desconto, placa e veículo, cliente e campos. O que sobra são serviços.
4. **Correção:** nomes mal ouvidos são comparados pelo som com os serviços do modelo ("igienização" vira "Higienização interna").
5. **Etapas:** `segments.ts` segue os comandos ("próximo", o nome da etapa, "serviço 1") e `interpretSpeech` entrega cada resposta à etapa certa. Quem conta tudo de uma vez cai no `parseSpeech`.
6. **Dúvidas visíveis:** serviço sem preço ou com preço ambíguo aparece destacado. Conversa solta fica só em "Ver o que eu falei".

### IA no microfone

As regras respondem na hora quando a pessoa fala de forma direta. Quando a fala sai solta ("ele quer lavar por fora, aí fica 120"), a IA lê a fala inteira e separa cliente, serviços e preços.

- O modelo é o Qwen3 0.6B, que roda no celular com `llama.rn`. O download de cerca de 480 MB é feito uma vez, pelo botão abaixo do microfone principal.
- Nome, quantidade ou preço que não apareça na fala é recusado. O que a IA sugere fica marcado para conferir.
- Se ela demorar mais de 15 segundos ou falhar, vale o resultado das regras.
- Ainda precisa ser testado em aparelhos reais.

### Quando o app entender errado

Abra o orçamento, toque em "Mudar escrevendo" e em "Ver o que eu falei". Copie a fala para `src/features/voice/evaluation/corpus.ts` com a resposta certa e rode `npm run eval:voice`. Corrija o interpretador só depois disso.

## Contribuir

Branches `feat/...` ou `fix/...`, commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br) e `npm run check` passando.
