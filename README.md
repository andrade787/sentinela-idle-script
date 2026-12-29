# Sentinela Idle

Abre baús e ovos, organiza a equipe, cuida do inventário e entra em aventuras no [Valor Idle](https://valoridle.com.br/). Roda no Chrome ou no Edge pelo Tampermonkey e se atualiza sozinha.

**Risco para a conta.** A seção 3 dos [termos do jogo](https://valoridle.com.br/termos) proíbe robôs e prevê punições, inclusive encerramento da conta. A Sentinela também combina e vende itens, e isso não se desfaz. Use por sua conta e revise as opções antes de iniciar.

## Instalar

1. Instale o [Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo).
2. Clique com o botão direito no ícone do Tampermonkey, escolha **Gerenciar extensão** e ligue **Permitir scripts de usuário**. Se essa opção não aparecer, ligue o **Modo do desenvolvedor** em `chrome://extensions`.
3. Abra [este link](https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.user.js) e clique em **Instalar**.
4. Recarregue o jogo. O painel **Sentinela Idle** aparece no canto superior direito.

Se você já usava a Sentinela como extensão, desative a antiga em `chrome://extensions` antes do passo 4. Com as duas ligadas, só a que carregar primeiro funciona, e pode ser a antiga. As opções não passam de uma para a outra: marque de novo.

## Usar

1. Em **Jogar** ou **Baús**, abra o painel, marque o que deseja abrir e revise as opções.
2. Clique em **Iniciar** e deixe a guia do jogo visível.
3. Só **Parar** encerra. Se a página recarregar, a sessão volta sozinha.
4. Nada gasta diamantes, a menos que você marque uma destas opções, que começam desligadas: **Manter o VIP com diamantes**, **Comprar o que mais fortalece a equipe por diamante** e **Dar lances**. Também começam desligadas **Receber as vendas e anunciar o que sobra**, **Trocar fragmentos da Torre e da Hidra por boosts e baús** e **Vender ao jogo heróis repetidos e peças soltas**. A Sentinela usa ouro e fragmentos no refino e liga os boosts guardados. Dinheiro de verdade ela nunca usa, e nunca vende o que tem **Selo de Valor**.

## Atualizar

O Tampermonkey procura versões novas uma vez por dia e instala sozinho. Ele espera um momento em que você não esteja mexendo no computador e não haja janela em tela cheia. A versão nova começa a valer quando você recarrega o jogo.

Para não esperar, use o aviso **Versão disponível**, que aparece no painel até uma hora depois de sair uma versão. Clique em **Atualizar**, confirme no Tampermonkey e recarregue o jogo. A versão em uso fica no rodapé do painel.

Não edite o script dentro do Tampermonkey: isso desliga a atualização automática.

## Se algo der errado

- **O painel não aparece:** confira o passo 2 da instalação e recarregue o jogo.
- **Parou ou fez algo estranho:** clique em **Baixar registro** e mande o arquivo para quem lhe passou este link. Ele traz o histórico das sessões e números da conta, como poder e ouro. Nada é enviado sozinho.
