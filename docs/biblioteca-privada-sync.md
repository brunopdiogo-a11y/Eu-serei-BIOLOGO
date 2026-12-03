# Biblioteca privada sincronizada (v1)

- Cada disciplina possui versões imutáveis de HTML em appDataFolder, isoladas do JSON de progresso.
- Ao importar no notebook conectado, o aplicativo envia o HTML na próxima sincronização. Na entrada, ao voltar à tela principal ou na sincronização manual, o APK verifica o Drive e baixa materiais ausentes. O download é validado por SHA-256 antes de gravar.
- O material permanece no IndexedDB, disponível offline. Remover a cópia local não remove o arquivo no Drive; ele pode ser baixado novamente. Não há exclusão automática de versões.
- Uma cópia antiga reconhecida pelo hash recebe a versão mais recente. Se o HTML legado local for diferente de todas as versões na nuvem, há conflito explícito: reimporte a versão desejada ou remova apenas a cópia local. Uma importação explícita é tratada como nova versão.
- O catálogo permanece restrito às disciplinas em data.js. Não publica o conteúdo no repositório público.
- O progresso continua sincronizado pelo mecanismo existente. A biblioteca tem status separado e não bloqueia a entrada no painel.
- Limitações: upload multipart em uma única requisição (sem retomada); versões antigas não são excluídas; sincronização depende de conexão e autenticação Google válidas. Testar arquivos grandes reais no notebook e APK antes de declarar a integração concluída. Não há garantia de sincronização em segundo plano com o app fechado.

Teste de decisão: node --experimental-default-type=module scripts/test-library-cloud.mjs (Node 20+).
