# Sentinela Idle

Abre baús e ovos, organiza a equipe, cuida do inventário e entra em aventuras no [Valor Idle](https://valoridle.com.br/). Roda no Chrome ou no Edge pelo Tampermonkey e se atualiza sozinha.

**Risco para a conta.** A seção 3 dos [termos do jogo](https://valoridle.com.br/termos) proíbe robôs e prevê punições, inclusive encerramento da conta. A Sentinela também combina e vende itens, e isso não se desfaz. Use por sua conta e revise as opções antes de iniciar.

## Instalar

1. Instale o [Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo).
2. Clique com o botão direito no ícone do Tampermonkey, escolha **Gerenciar extensão** e ligue **Permitir scripts de usuário**. Se essa opção não aparecer, ligue o **Modo do desenvolvedor** em `chrome://extensions`.
3. Abra [este link](https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.user.js) e clique em **Instalar**.
4. Recarregue o jogo. A plaquinha **Sentinela** aparece ao lado do logo. Segure e arraste para pôr onde quiser.

Se você já usava a Sentinela como extensão, desative a antiga em `chrome://extensions` antes do passo 4. Com as duas ligadas, só a que carregar primeiro funciona, e pode ser a antiga. As opções não passam de uma para a outra: marque de novo.

## Usar

1. Clique na engrenagem da plaquinha e escolha o que ela deve fazer. Passe o mouse em cima de uma opção para ver a explicação. Os baús se arrastam para mudar a ordem.
2. Clique em **Iniciar** e deixe a guia do jogo visível.
3. Clique na plaquinha para ver o que ela já fez.
4. Só **Parar**, o quadrado, encerra. Se a página recarregar, a sessão volta sozinha.

**Inventário cheio?** Em Espaço, **Forjar** junta de quatro em quatro o que está livre, e depois para. Você escolhe se quer tudo ou só itens, heróis ou pets, e até que raridade. Não toca no que está em uso, refinado ou com cadeado.

**Tirou Míticos e pôs Elyon e Ellie?** É de propósito. Os dois quase não batem, mas dão bônus em % aos três DPS. O Poder cai um pouco na hora, e numa conta de verdade a EXP por minuto subiu de 38% a 49% no mesmo chefe. Se preferir tanque e curandeiro, desligue **Usar Amplificadores**.

**A campanha parou?** Ela segura a fronteira quando ir mais longe cortaria muita EXP, e o diário diz com quanto Poder volta a avançar. Se quiser avançar mesmo assim, clique em **Ir para a fronteira** no jogo: ela segue dali até a equipe travar.

Nada gasta diamantes, a menos que você ligue uma opção marcada com o diamante: **Comprar melhorias**, **Dar lances em leilões** ou **Manter o VIP**. Também começam desligadas **Incluir Incomuns**, **Vender repetidos até Raro**, **Vender o que sobra**, **Trocar na Loja do Abismo** e **Aceitar raridade menor**. A Sentinela usa ouro e fragmentos no refino e liga os boosts e as chaves guardados. Dinheiro de verdade ela nunca usa, e nunca vende o que tem **Selo de Valor**.

**Peça refinada que sobra vira fragmento.** Com **Vender o que sobra** e **Refinar peças até +6** ligados, ela desmancha as de +2 a +5, até Lendária, que a equipe não usa. Isso não se desfaz: ponha cadeado no que quiser guardar. O que tem Selo de Valor fica.

## Atualizar

O Tampermonkey procura versões novas uma vez por dia e instala sozinho. Ele espera um momento em que você não esteja mexendo no computador e não haja janela em tela cheia. A versão nova começa a valer quando você recarrega o jogo.

Para não esperar, use o botão **Atualizar**, que aparece na plaquinha até uma hora depois de sair uma versão. Confirme no Tampermonkey e recarregue o jogo. A versão em uso fica no topo da janela de opções.

Não edite o script dentro do Tampermonkey: isso desliga a atualização automática.

## Se algo der errado

- **A plaquinha não aparece:** confira o passo 2 da instalação e recarregue o jogo.
- **Parou ou fez algo estranho:** abra as opções, clique no número da versão, ao lado do título, e mande o arquivo baixado para quem lhe passou este link. Ele traz o histórico das sessões e números da conta, como poder e ouro. Nada é enviado sozinho.
