# **Resumo do projeto — Tiny Factory Empire**

## **Conceito**

**Tiny Factory Empire** é um jogo mobile idle/clicker inspirado em jogos como **Cookie Clicker** e **AdVenture Communist**.

O foco principal é:

* treino de criação de UI na Unity;  
* poucas mecânicas complexas;  
* progressão baseada em produção automática;  
* melhoria de máquinas;  
* desbloqueio de setores;  
* alocação de workers;  
* pesquisa, missões e prestígio.

O jogo será desenvolvido inicialmente para celular em modo vertical.

---

# **Identidade visual**

Estilo de UI:

* cartoon premium;  
* tema industrial;  
* cores azul-marinho e azul metálico;  
* botões verdes;  
* detalhes dourados e amarelos;  
* molduras grossas e arredondadas;  
* bordas chanfradas;  
* brilho leve;  
* sombras internas;  
* ícones 3D cartoon;  
* visual semelhante a jogos idle mobile.

A identidade principal deve manter:

Painéis: azul-marinho  
Bordas: azul metálico  
Ações positivas: verde  
Recursos premium: azul ou roxo  
Moedas: dourado  
Alertas: vermelho  
Progresso: verde ou amarelo

---

# **Configuração do projeto Unity**

## **Plataforma**

Mobile  
Android inicialmente  
Orientação Portrait

## **Resolução de referência**

1080 × 1920  
Proporção base: 9:16

## **Canvas**

Pode utilizar:

Render Mode: Screen Space \- Camera  
Render Camera: UICamera  
UI Camera: Orthographic

Canvas Scaler:

UI Scale Mode: Scale With Screen Size  
Reference Resolution: 1080 × 1920  
Screen Match Mode: Match Width Or Height  
Match: 0.5  
Reference Pixels Per Unit: 100

## **Player Settings**

Default Orientation: Portrait  
Fullscreen Mode: Fullscreen Window  
Resizable Activity: ativado  
Hide Navigation Bar: ativado  
Render Outside Safe Area: ativado  
Optimized Frame Pacing: ativado  
Resolution Scaling Mode: Disabled  
Aspect Ratio Mode: Native Aspect Ratio  
Use 32-bit Display Buffer: ativado  
Render Over Native UI: desativado

A interface importante deve ficar dentro de um objeto `SafeArea`.

---

# **Estrutura principal da interface**

MainCanvas  
├── TopBar  
├── SafeArea  
│   ├── Header  
│   ├── ScreenContainer  
│   ├── ScrollContent  
│   └── BottomNavigation  
├── ModalContainer  
├── TutorialCanvas  
└── LoadingOverlay

O jogo deve usar:

* uma única cena principal;  
* telas reaproveitáveis;  
* prefabs configuráveis;  
* ScriptableObjects para dados;  
* estado do jogador separado da configuração.

---

# **Barra superior**

A Top Bar possui:

* moedas;  
* produção por segundo;  
* energia;  
* recurso de pesquisa;  
* botões de adicionar;  
* botão de menu.

Cada componente deve ser modular.

Assets separados:

ResourcePanelFrame  
InnerPanel  
CoinIcon  
EnergyIcon  
ResearchIcon  
GenericResourceIconBase  
GreenButtonNormal  
GreenButtonPressed  
GreenButtonDisabled  
PlusSymbol  
MenuButtonBase  
HamburgerIcon  
NotificationBadge  
GlossOverlays  
ShadowOverlays

Os painéis devem ser preparados para `9-slicing`.

---

# **Navegação inferior**

Abas principais:

Production  
Workers  
Research  
Missions  
Prestige

Cada aba possui:

* ícone separado;  
* botão normal;  
* botão selecionado;  
* estado desativado;  
* badge de notificação.

---

# **Loop principal**

Produzir manualmente  
↓  
Ganhar moedas  
↓  
Comprar níveis de máquinas  
↓  
Aumentar produção automática  
↓  
Contratar e alocar workers  
↓  
Completar missões  
↓  
Desbloquear novas máquinas  
↓  
Completar setor  
↓  
Desbloquear próximo setor  
↓  
Realizar pesquisas  
↓  
Fazer prestígio  
↓  
Recomeçar com bônus permanentes

---

# **Recursos principais**

## **Moedas**

Usadas para:

* desbloquear máquinas;  
* melhorar máquinas;  
* contratar workers;  
* desbloquear setores;  
* comprar pesquisas.

## **Energia**

Pode ser usada para:

* boosts;  
* pesquisas;  
* produção especial;  
* eventos.

## **Pontos de pesquisa**

Usados na árvore de upgrades.

## **Moeda de prestígio**

Obtida ao reiniciar a fábrica.

Usada em bônus permanentes.

---

# **Setores**

Os setores representam fases maiores da progressão.

## **1\. Setor de Produção Básica**

Custo:

Grátis

Máquinas:

* Prensa de Parafusos;  
* Cortadora de Engrenagens.

Objetivos:

* aprender produção;  
* comprar upgrades;  
* contratar workers;  
* completar missões iniciais.

Bônus:

\+10% de produção para máquinas básicas

---

## **2\. Setor Mecânico**

Custo:

25.000 moedas

Máquinas:

* Montadora de Motores;  
* Montadora de Esteiras.

Requisitos:

* Engrenagens nível 15;  
* produção mínima;  
* missões do setor anterior.

Bônus:

\+15% de velocidade para máquinas mecânicas

---

## **3\. Setor de Automação**

Custo:

2 milhões de moedas

Máquinas:

* Braço Robótico;  
* Fábrica de Drones.

Requisitos:

* Esteiras nível 25;  
* Setor Mecânico 100%;  
* produção total mínima.

Bônus:

\+10% de produção global  
\+5% de chance crítica

---

## **4\. Setor Tecnológico**

Custo:

500 milhões de moedas

Máquinas:

* Laboratório de Chips;  
* Montadora de Robôs.

Bônus:

\+20% de geração de pesquisa  
\-10% no custo das pesquisas

---

## **5\. Setor Aeroespacial**

Custo:

50 bilhões de moedas

Máquinas:

* Fábrica de Foguetes;  
* Centro de Satélites.

Bônus:

\+25% de produção offline  
\+10% de chance de recompensas especiais

---

## **6\. Setor Quântico**

Custo:

5 trilhões de moedas

Máquinas:

* Fábrica Quântica;  
* Reator de Antimatéria.

Bônus:

\+50% de produção global  
\+10% de velocidade global

Libera o sistema de prestígio avançado.

---

# **Progressão dos setores**

Cada setor possui uma barra de progresso.

Composição sugerida:

| Categoria | Peso |
| ----- | ----- |
| Níveis das máquinas | 40% |
| Produção acumulada | 25% |
| Missões | 20% |
| Pesquisas | 15% |

Quando o setor chega a 100%:

* concede recompensa;  
* ativa bônus permanente;  
* libera o próximo setor;  
* altera a aparência da fábrica.

---

# **Máquinas**

Ordem de desbloqueio:

| Ordem | Máquina | Custo |
| ----- | ----- | ----- |
| 1 | Prensa de Parafusos | Grátis |
| 2 | Cortadora de Engrenagens | 250 |
| 3 | Montadora de Motores | 3.000 |
| 4 | Montadora de Esteiras | 35.000 |
| 5 | Braço Robótico | 500.000 |
| 6 | Fábrica de Drones | 8 milhões |
| 7 | Laboratório de Chips | 150 milhões |
| 8 | Montadora de Robôs | 3 bilhões |
| 9 | Fábrica de Foguetes | 75 bilhões |
| 10 | Fábrica Quântica | 2 trilhões |

---

# **Atributos das máquinas**

Todas as máquinas possuem:

Nome  
Ícone  
Produto  
Nível  
Produção base  
Produção por ciclo  
Tempo de ciclo  
Valor do produto  
Produção por segundo  
Custo de upgrade  
Multiplicador de custo  
Capacidade de workers  
Consumo de energia  
Requisito de desbloqueio  
Bônus especial

Fórmula inicial de upgrade:

Custo do próximo nível \=  
custo base × 1,15 ^ nível atual

Produção:

Produção final \=  
produção base  
× nível  
× multiplicadores de marco  
× bônus dos workers  
× bônus do setor  
× bônus de pesquisa  
× bônus de prestígio

---

# **Marcos de nível**

Sugestão:

| Nível | Bônus |
| ----- | ----- |
| 10 | Produção ×2 |
| 25 | Produção ×2 |
| 50 | Produção ×3 |
| 75 | Velocidade \+25% |
| 100 | Produção ×5 |
| 150 | Produção ×5 |
| 200 | Produção ×10 |
| 300 | Produção ×20 |

---

# **Tela de produção**

A tela principal contém:

* Top Bar;  
* cabeçalho do setor;  
* progresso do setor;  
* três objetivos atuais;  
* estoque da fábrica;  
* botões de boost;  
* lista de máquinas;  
* máquina bloqueada;  
* Bottom Navigation.

Card de máquina:

MachineCard  
├── Background  
├── MachineIcon  
├── LevelBadge  
├── MachineName  
├── ProductionPerSecond  
├── ProgressBar  
├── UpgradeButton  
├── UpgradeCost  
└── BuyMultiplierButton

Estados:

* desbloqueado;  
* disponível para compra;  
* bloqueado;  
* upgrade disponível;  
* sem recursos suficientes.

---

# **Workers**

Workers afetam a eficiência das máquinas.

## **Operador**

\+10% de produção por worker

## **Técnico**

\-4% no tempo de ciclo

## **Engenheiro**

\+2% de chance crítica

## **Supervisor**

\-3% no custo de upgrades  
\+5% de produção

## **Gerente**

Automatiza a máquina  
Concede bônus à máquina ou ao setor

Para o MVP:

* Operador;  
* Técnico;  
* Gerente.

---

# **Alocação de workers**

Cada máquina possui vagas.

Exemplo:

Parafusos  
Workers: 3/5

O jogador pode:

* adicionar workers;  
* remover workers;  
* realocar gratuitamente;  
* visualizar a produção antes de confirmar.

A tela de alocação possui:

WorkerAllocationScreen  
├── Header  
│   ├── BackButton  
│   ├── Title  
│   └── AvailableWorkers  
├── SelectedMachineCard  
│   ├── Icon  
│   ├── Name  
│   ├── Level  
│   ├── CurrentProduction  
│   └── CapacitySlots  
├── OperatorAllocationRow  
├── TechnicianAllocationRow  
├── ManagerCard  
├── ResultComparison  
└── FooterButtons

Layout:

ALOCAÇÃO DE WORKERS  
Workers disponíveis: 6

Máquina selecionada  
Parafusos  
Nível 25  
Produção atual: 35,96 M/s  
Capacidade: 3/5

Operadores  
\[-\] 2 alocados \[+\]  
\+20% de produção

Técnicos  
\[-\] 1 alocado \[+\]  
\+4% de velocidade

Gerente  
Vazio  
\[ALOCAR GERENTE\]

Resultado  
Produção atual: 35,96 M/s  
Nova produção: 42,18 M/s  
Ganho: \+17,3%

\[CANCELAR\] \[CONFIRMAR\]

Identidade visual da tela:

* painéis azul-marinho;  
* molduras azul-metálico;  
* botão de adicionar verde;  
* botão de remover vermelho;  
* confirmar verde;  
* cancelar cinza;  
* valores positivos em verde.

---

# **Tela de bloqueio de setor**

A tela de bloqueio apresenta:

* nome do setor;  
* imagem do setor;  
* cadeado;  
* barra de progresso do setor anterior;  
* lista de requisitos;  
* bônus ao desbloquear;  
* máquinas liberadas;  
* custo;  
* botão de desbloqueio.

Exemplo:

Setor de Automação  
Bloqueado

Requisitos:  
✕ Setor Mecânico 100%  
✓ Esteiras nível 25  
✓ Produção total de 100K/s  
✓ 2 milhões de moedas

Bônus:  
\+10% produção global  
\+5% chance crítica

Libera:  
Braço Robótico  
Fábrica de Drones

---

# **Navegação entre setores**

Existem duas formas:

## **Setas rápidas**

\< SETOR MECÂNICO \>

## **Tela geral de setores**

Cards com:

* nome;  
* ícone;  
* progresso;  
* produção;  
* estado;  
* botão abrir;  
* botão ver requisitos.

Não será criada uma cena por setor.

Uma única tela recebe os dados do setor selecionado.

---

# **ScriptableObjects sugeridos**

## **SectorData**

public class SectorData : ScriptableObject  
{  
    public string sectorId;  
    public string displayName;  
    public Sprite icon;  
    public Sprite background;

    public double unlockCost;  
    public string requiredSectorId;  
    public int requiredSectorProgress;

    public List\<MachineData\> machines;

    public float productionBonus;  
    public float speedBonus;  
    public float criticalChanceBonus;  
}

## **MachineData**

public class MachineData : ScriptableObject  
{  
    public string machineId;  
    public string displayName;  
    public string productName;  
    public Sprite icon;

    public double unlockCost;  
    public string requiredMachineId;  
    public int requiredMachineLevel;

    public double baseProductionAmount;  
    public double productValue;  
    public float cycleDuration;

    public double baseUpgradeCost;  
    public float upgradeCostMultiplier;

    public int maxWorkers;  
    public int energyConsumption;  
}

O estado do jogador deve ficar separado:

public class MachineProgress  
{  
    public string machineId;  
    public int level;  
    public bool isUnlocked;  
    public int operatorsAllocated;  
    public int techniciansAllocated;  
    public string managerId;  
}

---

# **Escopo recomendado do MVP**

## **Setores**

* Produção Básica;  
* Mecânico;  
* Automação visível, mas inicialmente bloqueado.

## **Máquinas**

* Parafusos;  
* Engrenagens;  
* Motores;  
* Esteiras;  
* Braço Robótico bloqueado;  
* Drones bloqueados.

## **Sistemas**

* produção automática;  
* upgrade de máquinas;  
* multiplicadores de compra;  
* três missões por setor;  
* alocação de workers;  
* desbloqueio de setores;  
* salvamento local;  
* produção offline;  
* navegação entre telas.

## **Workers no MVP**

* Operador;  
* Técnico;  
* Gerente.

## **Telas**

* Produção;  
* Workers;  
* Alocação de Workers;  
* Setores;  
* Bloqueio de Setor;  
* Missões simples;  
* Pesquisa simples;  
* Prestígio bloqueado.

---

# **Organização de assets**

Os assets devem ser gerados separadamente.

UI  
├── Common  
│   ├── Panels  
│   ├── Buttons  
│   ├── Badges  
│   ├── ProgressBars  
│   └── Icons  
├── TopBar  
├── Production  
├── Workers  
├── Sectors  
├── Research  
├── Missions  
└── BottomNavigation

Sempre gerar:

* moldura sem conteúdo;  
* fundo interno separado;  
* ícones separados;  
* símbolos separados;  
* botão sem texto;  
* estado normal;  
* estado pressionado;  
* estado desativado;  
* overlays de brilho;  
* overlays de sombra.

Os painéis e botões devem permitir `9-slicing`.

---

# **Próximos passos sugeridos**

1. Montar a Top Bar na Unity.  
2. Criar o prefab `MachineCard`.  
3. Criar `MachineData`.  
4. Criar a lista vertical de máquinas.  
5. Implementar produção e upgrade.  
6. Criar o prefab `WorkerAllocationRow`.  
7. Implementar a tela de alocação.  
8. Criar `SectorData`.  
9. Implementar troca e bloqueio de setores.  
10. Adicionar salvamento e produção offline.

