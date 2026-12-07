# RUNNER PRO

Treinador de corrida para iPhone e Android, feito com Expo (SDK 58).

## O que já tem

- Onboarding em 3 passos e plano de treino que se adapta ao esforço de cada corrida
- Corrida com GPS, ritmo atual e médio, trajeto, avisos por voz a cada km e tela sempre ligada
- Evolução (km por semana, ritmo, recordes), conquistas e fortalecimento
- **Apple Saúde (iOS) e Health Connect (Android):** importa corridas dos últimos 90 dias,
  lê a frequência cardíaca do relógio durante a corrida e salva as corridas feitas no app

## Testar de graça no iPhone (Expo Go, sem Apple Developer pago)

1. Instale o **Expo Go** pela App Store e entre com a conta Expo.
2. No Safari, abra **snack.expo.dev** e entre com a mesma conta Expo.
3. No menu do Snack, toque em **Import git repository** e cole o link deste repositório.
4. Escolha **iOS** na pré-visualização e abra no Expo Go (ou leia o QR code com a câmera).

No Expo Go o app roda completo, menos a conexão com o Apple Saúde, que só funciona no app do TestFlight.
Se o Snack avisar que a versão do SDK não é aceita pelo Expo Go, é porque o Expo Go da loja ainda não chegou ao SDK 58.

## Primeira versão no iPhone (só pelo celular, exige Apple Developer pago)

1. Abra **launch.expo.dev** no Safari.
2. Cole o link deste repositório e escolha **App Store**.
3. Entre com a conta Expo e depois com a conta Apple Developer.
4. Toque em **Launch**. Quando terminar, o convite do **TestFlight** chega por e-mail.

O Expo Launch só aceita repositório **público**.

## Versões seguintes

Depois da primeira publicação, as próximas podem sair pelo GitHub:

1. Em expo.dev → Account settings → Access tokens, crie um token.
2. Aqui no GitHub: Settings → Secrets and variables → Actions → New secret, com o nome `EXPO_TOKEN`.
3. Na aba **Actions**, abra **Nova versão no TestFlight** e toque em **Run workflow**.

## Ainda não tem

- Login na nuvem (Supabase) e IA: os dados ficam salvos no aparelho
- GPS com a tela bloqueada: por enquanto, deixe o app aberto durante a corrida
