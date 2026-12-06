# SafeOne

![Tela inicial com a fila de contas do SafeOne](docs/images/console-inicial.png)

![Grafo de investigação com contas conectadas e o assistente SafeOne AI](docs/images/grafo-investigacao.png)

O SafeOne é uma plataforma de apoio à investigação de fraudes em pagamentos. Ela reúne
informações de contas e transações para ajudar analistas a identificar padrões suspeitos,
examinar conexões e registrar decisões.

O projeto combina uma interface Angular, serviços em Python e integrações com o IBM watsonx.
Os dados de exemplo permitem explorar o fluxo localmente.

## Funcionalidades

- Consulta de contas e fila de casos priorizados.
- Grafo interativo para explorar relações entre contas e transações.
- Dossiê com movimentações, sinais de risco e informações financeiras.
- Ferramentas para revisar decisões, gerar relatórios e registrar ações.
- Assistente conectado ao watsonx Orchestrate, quando configurado.
- API e ferramentas para apoiar as etapas da investigação.

## Fluxo de investigação

```
Sentinela ──► Investigador ──► Decisão ──► [ANALISTA APROVA] ──► Resposta ──► Comunicação
    ▲                                                                              │
    └────────────────────────────── Aprendizado ◄── feedback do analista ◄─────────┘
```

Na API, as ações nascem como propostas e a decisão exige a chave de analista.

## Executar localmente

### Pré-requisitos

- Python 3.12 e `pip`.
- Node.js e npm compatíveis com as dependências do Angular em `frontend/package.json`.

### Console de investigação

Na raiz do projeto, inicie o servidor do console:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend
uvicorn console.server:app --reload --port 8090
```

Em outro terminal, também a partir da raiz, inicie a interface:

```bash
cd frontend
npm ci
npm start
```

Acesse [http://localhost:4200](http://localhost:4200). Durante o desenvolvimento, o
frontend encaminha as chamadas `/api` ao servidor do console na porta 8090. Para servir
o frontend pelo próprio console, execute `npm run build` em `frontend/` antes de iniciar
o servidor e acesse [http://localhost:8090](http://localhost:8090).

O assistente do console usa as variáveis descritas em `backend/console/.env.example`.
Copie o arquivo para `backend/console/.env` e configure a integração quando quiser usar
o watsonx Orchestrate.

### API dos agentes

A API é um serviço separado do servidor do console. Para executá-la, a partir da raiz:

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend
cp .env.example .env
uvicorn app.main:app --reload --port 8080
```

No Windows (PowerShell):

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
cd backend
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8080
```

Documentação interativa em http://localhost:8080/docs (clique em **Authorize** e use as
chaves `AGENT_API_KEY` / `ANALYST_API_KEY` do seu `.env`; sem `.env`, valem `dev-agent-key`
e `dev-analyst-key`). Na primeira execução o banco é populado com dados sintéticos.

### Testes

Execute os testes do frontend a partir de `frontend/`:

```bash
npm test
```

Para testar a API e o console, ative o ambiente virtual e execute a partir de `backend/`:

```bash
python -m pytest tests -q
python -m unittest discover -s console -p 'test_*.py' -q
```

## Estrutura do projeto

```text
frontend/             Interface Angular, componentes e testes
backend/app/          API FastAPI, modelos, rotas e serviços
backend/console/      Servidor e lógica do console de investigação
backend/orchestrate/  Agentes e ferramentas para watsonx Orchestrate
backend/scripts/      Scripts auxiliares, incluindo exportação OpenAPI
backend/tests/        Testes da API
```

## Ferramentas por agente

| Agente                 | operationId                            | Rota                                      |
| ---------------------- | -------------------------------------- | ----------------------------------------- |
| Sentinela              | `ingest_transaction`                   | `POST /transactions`                      |
|                        | `open_dispute`                         | `POST /disputes`                          |
|                        | `scan_recent_activity`                 | `POST /monitoring/scan`                   |
|                        | `score_account`                        | `GET /accounts/{id}/risk`                 |
|                        | `get_account`, `list_transactions`     | `GET /accounts/{id}`, `GET /transactions` |
| Investigador           | `list_cases`, `get_case`               | `GET /cases`, `GET /cases/{id}`           |
|                        | `investigate_case`                     | `GET /cases/{id}/investigation`           |
|                        | `get_account_network`                  | `GET /accounts/{id}/network`              |
| Decisão                | `build_case_dossier`                   | `POST /cases/{id}/dossier`                |
| Resposta (analista)    | `decide_case`                          | `POST /cases/{id}/decision`               |
| Comunicação            | `notify_parties`, `list_notifications` | `POST/GET /cases/{id}/notifications`      |
| Aprendizado (analista) | `submit_feedback`                      | `POST /cases/{id}/feedback`               |
| Aprendizado            | `get_signal_weights`, `get_metrics`    | `GET /learning/weights`, `GET /metrics`   |

### Como o score funciona

Cinco sinais, cada um de 0 a 1 e sempre acompanhado da evidência em texto:

| Sinal            | Peso inicial | O que mede                                                                |
| ---------------- | ------------ | ------------------------------------------------------------------------- |
| `network_fan_in` | 35           | Instituições distintas de origem na janela (só visível na infraestrutura) |
| `pass_through`   | 25           | Quanto do que entrou já saiu                                              |
| `new_account`    | 15           | Idade da conta                                                            |
| `disputes`       | 15           | Contestações em transferências recebidas                                  |
| `inbound_spike`  | 10           | Entrada comparada ao histórico da própria conta                           |

Score = média ponderada × 100. Acima de `CASE_THRESHOLD` (60) abre caso. No feedback, os
sinais que pesaram no caso (valor ≥ 0,5) sobem 10% se era fraude e descem 10% se era falso
positivo.

## Importar no watsonx Orchestrate

```bash
cd backend
PUBLIC_URL=https://sua-api.example.com python scripts/export_openapi.py
```

Isso gera em `openapi/` a especificação completa (`safeone.yaml`) e uma por agente
(`sentinela.yaml`, `investigador.yaml`, `decisao.yaml`...), em OpenAPI 3.0.3. Importe cada
arquivo como ferramenta OpenAPI no agente correspondente, pela interface do Orchestrate ou
pelo ADK (`orchestrate tools import -k openapi -f openapi/sentinela.yaml`), configurando a
autenticação por API key no cabeçalho `X-API-Key`. Confira os comandos de conexão na
documentação do ADK, que muda com frequência.

Os agentes recebem só a **chave de agente**. `decide_case` e `submit_feedback` exigem a chave
de analista e devem ficar na interface do analista, não com os agentes.

## Detalhes da API

```
backend/app/
  main.py              app FastAPI e inicialização
  config.py            variáveis de ambiente
  models.py            tabelas (contas, transferências, casos, ações, notificações...)
  schemas.py           contratos de entrada e saída
  security.py          chaves de agente e de analista
  seed.py              dados sintéticos
  routers/             rotas por agente
  services/
    scoring.py         Sentinela: sinais e score
    graph.py           Investigador: grafo de relacionamento
    dossier.py         Investigador + Decisão: contexto, dossiê, recomendação
    response.py        Resposta: execução após aprovação
    communication.py   Comunicação: mensagens
    learning.py        Aprendizado: ajuste de pesos e métricas
    watsonx.py         cliente watsonx.ai
backend/scripts/export_openapi.py
backend/tests/test_flow.py     fluxo completo, permissões, falso positivo
```
