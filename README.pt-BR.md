# SafeOne

[English](README.md) | Português

**Investigações de fraude mais claras, da primeira análise à decisão.**

O SafeOne é uma plataforma de apoio à investigação de fraudes em pagamentos. Ela reúne
contas, transações e sinais de risco em uma interface para ajudar analistas a identificar
padrões suspeitos, explorar conexões e registrar decisões.

<table>
  <tr>
    <td align="center"><img src="docs/images/console-inicial.png" alt="Tela inicial do SafeOne com a fila de contas" width="100%"><br><strong>Fila de investigação</strong></td>
    <td align="center"><img src="docs/images/grafo-investigacao.png" alt="Grafo de investigação com contas conectadas e assistente SafeOne AI" width="100%"><br><strong>Grafo de conexões</strong></td>
  </tr>
</table>

O projeto combina **Angular**, **Python** e integrações com o **IBM watsonx Orchestrate**.
Dados sintéticos permitem explorar o fluxo localmente, sem depender da integração com o assistente.

## Sobre o projeto

O SafeOne nasceu de um trabalho em equipe desenvolvido ao longo de um programa de três meses
do **IBM SkillsBuild**. A proposta foi criar uma solução que apoiasse a investigação de fraudes
em pagamentos, reunindo dados e ferramentas para auxiliar o trabalho de analistas.

Ao final do programa, o SafeOne foi um dos **cinco projetos da UFRGS selecionados para
apresentação no Instituto Caldeira**.

## Funcionalidades

- **Priorize casos:** consulte contas e acompanhe a fila de investigação.
- **Explore conexões:** navegue por um grafo interativo de contas e transações.
- **Analise evidências:** reúna movimentações, sinais de risco e dados financeiros em um dossiê.
- **Registre decisões:** revise casos, gere relatórios e acompanhe as ações do analista.
- **Converse com o assistente:** utilize a integração com watsonx Orchestrate quando configurada.
- **Integre agentes:** use a API e as ferramentas que apoiam as etapas da investigação.

## Fluxo de investigação

O **SafeOne** coordena cinco agentes especializados: Sentinela, Investigador, Decisão,
Comunicação e Aprendizado.

```
Sentinela ──► Investigador ──► Decisão ──► [ANALISTA APROVA OU REJEITA] ──► Comunicação
    ▲                                                                           │
    └─────────────────────────── Aprendizado ◄── feedback do analista ◄─────────┘
```

Na demonstração com o watsonx Orchestrate, a decisão segue a aprovação explícita do analista.
A API FastAPI é uma implementação separada e também oferece rotas para o fluxo de investigação.

## Instalação

### Pré-requisitos

- Python 3.12 e `pip`.
- Node.js e npm compatíveis com as dependências em `frontend/package.json`.

### 1. Prepare o ambiente Python

Na raiz do projeto, crie o ambiente virtual e instale as dependências do backend:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

No Windows, ative o ambiente com `.\.venv\Scripts\Activate.ps1` no PowerShell.

### 2. Inicie a API da interface

O frontend Angular precisa desta API FastAPI para carregar os dados da investigação.
Com o ambiente virtual ativo, execute:

```bash
cd backend
uvicorn console.server:app --reload --port 8090
```

Para configurar o assistente com o watsonx Orchestrate, copie
`backend/console/.env.example` para `backend/console/.env` e preencha as variáveis.
Essa configuração é necessária apenas para usar a integração com o assistente.

### 3. Inicie o frontend

Em outro terminal, a partir da raiz do projeto:

```bash
cd frontend
npm ci
npm start
```

Acesse [http://localhost:4200](http://localhost:4200). Em desenvolvimento, as chamadas
`/api` são encaminhadas à API da interface na porta 8090.

Para servir a interface pelo próprio servidor Python, execute `npm run build` em
`frontend/`, inicie o servidor e acesse [http://localhost:8090](http://localhost:8090).

### Testes

Execute os testes do frontend a partir de `frontend/`:

```bash
npm test
```

Para testar a API e o servidor da interface, ative o ambiente virtual e execute a partir de `backend/`:

```bash
python -m pytest tests -q
python -m unittest discover -s console -p 'test_*.py' -q
```

## Estrutura do projeto

```text
SafeOne/
├── backend/
│   ├── app/              API FastAPI, modelos, rotas e serviços
│   ├── console/          Servidor e lógica usados pela interface Angular
│   ├── orchestrate/      Agentes e ferramentas para watsonx Orchestrate
│   ├── scripts/          Scripts auxiliares e exportação OpenAPI
│   └── tests/            Testes da API
├── frontend/
│   ├── src/              Interface Angular e componentes
│   └── test/             Testes do frontend
├── docs/
│   └── images/           Imagens do projeto
├── Dockerfile            Imagem da API
├── Dockerfile.console    Imagem do servidor da interface
├── README.md             Documentação em inglês
└── README.pt-BR.md       Documentação em português
```

## Agentes

| Agente | Função |
| --- | --- |
| SafeOne | Coordena os agentes especializados e encaminha os pedidos. |
| Sentinela | Identifica contas com atividade suspeita e avalia sinais de risco. |
| Investigador | Reúne conexões entre contas e acompanha o caminho das transferências. |
| Decisão | Monta o dossiê e apresenta o efeito da decisão do analista. |
| Comunicação | Prepara mensagens ao titular da conta e às vítimas. |
| Aprendizado | Demonstra como o feedback ajustaria os pesos dos sinais. |

Na versão de demonstração, os dados são recriados a cada chamada; decisões e ajustes de
feedback não são persistidos entre chamadas. A confirmação humana é orientada pelo fluxo e
pelas instruções dos agentes. A API separada implementa controle de acesso por chave para
suas próprias operações de decisão e feedback.

## Como o score funciona

| Sinal            | Peso inicial | O que mede                                                                |
| ---------------- | ------------ | ------------------------------------------------------------------------- |
| `network_fan_in` | 35           | Instituições distintas de origem na janela (só visível na infraestrutura) |
| `pass_through`   | 25           | Quanto do que entrou já saiu                                              |
| `new_account`    | 15           | Idade da conta                                                            |
| `disputes`       | 15           | Contestações em transferências recebidas                                  |
| `inbound_spike`  | 10           | Entrada comparada ao histórico da própria conta                           |

O score combina os sinais de risco em uma escala de 0 a 100. A partir de 60, a conta é
sinalizada para investigação. Na demonstração, o feedback mostra como os pesos dos sinais
mais relevantes mudariam em casos de fraude ou falsos positivos, sem persistir o ajuste.
