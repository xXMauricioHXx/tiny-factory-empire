# Game Brief: Tiny Factory Empire

## In your words
"Tiny Factory Empire com a cadeia de máquinas"

Respostas 1 a 8 (moedas, toque, sensação, tamanho da cadeia, outros sistemas, dificuldade, objetivo, fatia): "você escolhe, usa o padrão em todas"

**Pitch:** Monte uma fábrica em que cada máquina constrói a máquina anterior, e veja uma prensa de parafusos virar uma avalanche de produção.

**Genre:** idle / incremental

**Controls:** toque ou clique em tudo, teclas 1 e 2 compram no setor à vista, espaço prensa um parafuso, Q W E R trocam de aba e as setas trocam de setor *(guessed)*

**Question:** gastar máquinas de baixo para comprar a de cima é uma escolha interessante por 10 minutos? *(guessed)*

**Hooks:** cada máquina produz a anterior, e comprar custa moedas e unidades da máquina de baixo.

**Intent:** soft or no failure *(provisional)*

## Look and references
- Look: cartoon industrial premium. Painéis azul-marinho com moldura grossa azul-metálica, chanfros e rebites; botões verdes, moedas douradas, progresso verde ou amarelo, alerta vermelho. Assinatura: a unidade produzida sai do card de cima e cai no de baixo *(guessed)*. Tudo desenhado, sem emoji nem círculos simples.
- References: `prototipo.png` (tela de produção), `alocation-screen.png` (workers), `items.png` (arte das máquinas), fontes Archivo Black e Barlow Condensed, tudo do projeto Unity da própria pessoa. AdVenture Communist (a cadeia).
- View: 2D · Camera: fixa, vertical 9:16, centralizada no PC
- Texto do jogo: português *(guessed)*

## First minute
Você vê uma Prensa de Parafusos já funcionando. Tocar nela solta parafusos, que são vendidos sozinhos, e as moedas sobem. Em poucos toques dá para comprar a segunda prensa, e a taxa por segundo salta. O card cinza da Cortadora de Engrenagens mostra quanto falta. Ao ser liberada, ela começa a fabricar prensas sozinha: é aí que a cadeia aparece *(guessed)*.

## Challenge
Por volta de 3 minutos, só comprar prensas deixa de compensar. Subir na cadeia custa prensas, então uma compra grande demais derruba a produção por um tempo. Nunca se perde o jogo; o erro custa tempo *(provisional)*.

## Core loop
- Produzir parafusos, que viram moedas
- Gastar moedas e máquinas de baixo para comprar a de cima
- A máquina de cima repõe a de baixo, cada vez mais rápido
- Cumprir missões, liberar o próximo setor e repetir

## Goal & fail state
- Vence ao completar o Setor Quântico, o sexto; depois pode continuar jogando. (No protótipo: o Setor Mecânico, em cerca de 10 minutos.) Não há derrota. *(provisional)*

## Features
- [x] Cadeia de 4 máquinas: Prensa, Cortadora, Montadora de Motores, Montadora de Esteiras
- [x] Compra com custo duplo, em x1, x10 e MAX, mostrando o efeito na produção antes de comprar
- [x] Venda automática dos parafusos e toque que ajuda no começo
- [x] Marcos por total já obtido, que não cai ao gastar máquinas, multiplicando a produção *(guessed)*
- [x] 2 setores com 3 missões cada, barra de progresso e bônus
- [x] Workers: contratar e alocar operadores (+10% de produção) e técnicos (+4% de velocidade) (thin stand-in)
- [x] Salvamento local e ganhos enquanto o jogo está fechado *(guessed)*

No jogo em Phaser (raiz do projeto), depois de jogar o protótipo:
- [x] 6 setores com 12 máquinas, 3 missões e um bônus cada; o bônus de pesquisa do Setor Tecnológico virou +20% de produção até a pesquisa existir *(guessed)*
- [x] Equipe por máquina: Operador (+10% produção), Técnico (+4% velocidade), Engenheiro (+2% crítico), Supervisor (+5% produção, −3% custo)
- [x] Críticos: a cada segundo, uma chance de a máquina produzir ×3 por 1 segundo *(guessed)*
- [x] 12 gerentes únicos em 4 raridades, um por máquina, ganhos em setores e metas, sem sorteio
- [x] Uma aba por setor, acima das máquinas, em Produção e Equipe: cada aba mostra só as 2 máquinas do setor
- [ ] Lapidar: ritmo e preços dos setores 3 a 6, retratos próprios para os gerentes, o Engenheiro e o Supervisor

## Your systems
- cadeia de máquinas · in the slice
- setores e missões · in the slice *(guessed)*
- workers e gerentes · no jogo em Phaser
- pesquisa · later *(guessed)*
- prestígio · later *(guessed)*
- energia e boosts · later *(guessed)*

## Keep

## Avoid
- Níveis de máquina com produção independente, como no documento
- Copiar nome, arte ou interface do AdVenture Communist

## Out of scope
- pesquisa: grow it
- prestígio: add it as a feature
- energia e boosts, eventos por tempo: change it after play
- balanceamento de horas ou dias: change it after play
- celular: o toque será construído, mas nenhuma checagem automática o testa

## Build order
1. A fatia completa: cadeia, compra, venda, setores e missões, vitória
2. Workers
3. Salvamento e ganhos offline

---
**Kill condition:** se depois de duas rodadas de ajuste a melhor jogada for sempre comprar MAX sem pensar *(guessed)*

**Who it's for / what they feel:** quem gosta de idle e quer sentir o crescimento acelerar *(guessed)*

**Games you love / don't:** AdVenture Communist e Cookie Clicker, citados no documento da pessoa

**After play:** "joguei, vamos seguir com a ideia, adicione os setores e trabalhadores, depois lapidamos" (2026-12-24)
