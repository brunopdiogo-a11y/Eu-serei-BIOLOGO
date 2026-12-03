# Arquitetura — estado verificado em 03/12/2026

## Aplicação e publicação
- Código Web em `www/`; catálogo em `www/js/data.js`.
- GitHub Pages: `.github/workflows/deploy-web.yml`, com preparação anti-cache; publica alterações de código Web.
- APK: `.github/workflows/build-apk.yml`, copia a aplicação Web para o pacote Android, integra Capacitor e componentes nativos; executa verificações JavaScript e testes configurados no workflow.
- Verificação de atualização Android em `www/js/native-platform.js`, usando release android-preview. Disponibilidade de nova versão e instalação precisam de verificação própria.

## Biblioteca privada
- `www/js/private-library.js`: importação HTML por disciplina, IndexedDB (`eu-serei-biologo-private-v1`, store `documents`), chave de progresso por disciplina; mantém chave histórica de Ecologia Vegetal.
- `www/ecologia-privada.html?course=<id>`: leitor reutilizado por disciplina.
- `www/js/app.js`: catálogo e interface de importação.
- `www/js/study-notes.js` e `www/js/study-questions.js`: anotações e tutor com contexto de disciplina.
- O importador aguarda a conclusão da transação IndexedDB e verifica espaço disponível; não impõe o antigo limite fixo de 40 MB.

## Dados e sincronização
O GitHub publica código, não transfere automaticamente os materiais privados importados no IndexedDB de um dispositivo para outro. A build Android possui componentes nativos de backup e autenticação Drive; a cobertura real da sincronização de HTML, progresso e questões ainda deve ser auditada e testada ponta a ponta. Não confundir atualização do APK com sincronização de dados privados. Não publicar material acadêmico, tokens, credenciais ou backups pessoais no repositório público.

## Evidências
Commits cb4d5178 (biblioteca multidisciplinar), 3c3432fc (importação), f8928621 (atualização APK); workflows e catálogo lidos em 03/12/2026.
