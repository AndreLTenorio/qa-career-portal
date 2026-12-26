# Radar — Portal de carreira
Frontend estático, sem dados pessoais ou snapshots. Abra por HTTPS (GitHub Pages) ou localhost; não use file:// para OAuth.

## Preparar acesso
1. Na conta Google, habilite a Google Sheets API em um projeto próprio.
2. Configure consentimento OAuth para aplicativo web e usuário de teste autorizado (se em teste).
3. Crie Client ID OAuth do tipo Web application; inclua a origem exata do site (sem path) em Authorized JavaScript origins. Para teste local use http://localhost:8000. Não copie client secret.
4. Abra o portal e informe o client ID público e o ID/link da planilha privada. Clique Conectar, escolha a conta com acesso, conceda somente leitura. ID/URL da planilha e client ID só são armazenados neste navegador se marcar explicitamente a opção lembrar; o botão Esquecer configuração remove os dois. O token permanece sempre na memória. O escopo Google permite leitura de planilhas que a conta autoriza; este app consulta apenas o ID informado. Não conceda se não confiar no código. Desconectar revoga o token e limpa o painel.
5. O GitHub Pages hospeda somente estes arquivos estáticos. Não publique nenhuma planilha, tokens, senhas, dados do candidato ou configurações privadas no GitHub.
6. Para atualizar clique Atualizar dados. A automação atualiza o Sheets separadamente. O portal identifica as abas existentes e não inventa valores quando faltam dados.

## Pesquisa de entrevistas
Preencha entrevistas.json com uma lista de objetos {question, answer, level, stage, sources:[{title,url}]}. Use apenas conteúdo público, atribuído, sem dados privados. Perguntas originais e relatos rotulados já incluídos. O módulo de remuneração lê a aba Remuneração (A:O): chave, empresa, cargo-alvo, cargo pesquisado, regime, local/moeda, mínimo, máximo, média/mediana, unidade/base, amostra, data do relato, consultado em, fonte URL, qualidade/observação.

## Verificação
node --check app.js
node test-model.js
Credenciais, consentimento e leituras Google ao vivo ainda não testados. O portal não está publicado.
