# Sessão Google Drive e navegação entre disciplinas (Web)

- Entrada Web: `www/index.html`; painel: `www/js/app.js`; leitor privado: `www/ecologia-privada.html`.
- No navegador, o painel abre o leitor de uma disciplina em um iframe de tela inteira da mesma origem. O documento principal permanece em memória, incluindo a autorização Drive. O retorno é aceito somente do iframe ativo e da mesma origem. Tanto "Voltar às disciplinas" quanto "Salvar e sair" encerram a sessão de leitura e retornam à biblioteca.
- O APK continua abrindo o leitor como documento independente e usando a ponte de autenticação nativa do Google Play Services. O retorno aponta à biblioteca.
- No notebook, o progresso, as notas, as revisões e o tempo continuam usando as chaves locais existentes. A sincronização de progresso é retomada ao voltar ao painel; durante a leitura, evita-se aplicar dados remotos sobre o estado em uso. Uma alteração durante o upload também impede a sobrescrita local pelo snapshot anterior.
- O OAuth Web mantém o token somente em memória, sem senha, Client Secret ou refresh token no navegador. Somente o Client ID público continua salvo. Uma nova autorização utiliza `prompt: ''`, sem exigir consentimento a cada clique quando a conta já concedeu os escopos. Não há promessa de login permanente: expiração, revogação, fechamento ou atualização completa da página podem exigir nova interação. A biblioteca indica o estado da conexão; a leitura offline permanece disponível.
- Não há mudança nos formatos de backup, banco IndexedDB, escopos do Drive, arquivos privados ou estado sincronizado. A sincronização entre aparelhos não é transacional; evite edição simultânea dos mesmos registros.

## Verificação

`node --test scripts/test-drive-navigation.mjs`

Testa a lógica de troca entre dois leitores, retorno à mesma página, verificação de origem das mensagens, rota Android, token reutilizado, sincronização simulada, preservação de alterações locais durante upload, expiração HTTP 401 e nova autorização sem consentimento forçado. O teste não usa uma conta Google real nem um WebView Android.

Documentação Google: https://developers.google.com/identity/oauth2/web/guides/use-token-model
