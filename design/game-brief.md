# Game Brief: Tiny Factory Empire

## In your words
"Tiny Factory Empire com a cadeia de máquinas"

Respostas 1 a 8 (moedas, toque, sensação, tamanho da cadeia, outros sistemas, dificuldade, objetivo, fatia): "você escolhe, usa o padrão em todas"

**Pitch:** Monte uma fábrica em que cada máquina constrói a máquina anterior, e veja uma prensa de parafusos virar uma avalanche de produção.

**Genre:** idle / incremental

**Controls:** toque ou clique em tudo; teclas 1 a 4 compram, espaço prensa um parafuso *(guessed)*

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
- Vence ao completar o Setor Mecânico, em cerca de 10 minutos; depois pode continuar jogando. Não há derrota. *(provisional)*

## Features
- [x] Cadeia de 4 máquinas: Prensa, Cortadora, Montadora de Motores, Montadora de Esteiras
- [x] Compra com custo duplo, em x1, x10 e MAX, mostrando o efeito na produção antes de comprar
- [x] Venda automática dos parafusos e toque que ajuda no começo
- [x] Marcos por total já obtido, que não cai ao gastar máquinas, multiplicando a produção *(guessed)*
- [x] 2 setores com 3 missões cada, barra de progresso e bônus
- [x] Workers: contratar e alocar operadores (+10% de produção) e técnicos (+4% de velocidade) (thin stand-in)
- [x] Salvamento local e ganhos enquanto o jogo está fechado *(guessed)*

## Your systems
- cadeia de máquinas · in the slice
- setores e missões · in the slice *(guessed)*
- workers · thin stand-in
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
- as outras 8 máquinas e 4 setores, e balanceamento de horas ou dias: grow it
- celular: o toque será construído, mas nenhuma checagem automática o testa

## Build order
1. A fatia completa: cadeia, compra, venda, setores e missões, vitória
2. Workers
3. Salvamento e ganhos offline

---
**Kill condition:** se depois de duas rodadas de ajuste a melhor jogada for sempre comprar MAX sem pensar *(guessed)*

**Who it's for / what they feel:** quem gosta de idle e quer sentir o crescimento acelerar *(guessed)*

**Games you love / don't:** AdVenture Communist e Cookie Clicker, citados no documento da pessoa
