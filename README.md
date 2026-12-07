# SafeOne

English | [Português](README.pt-BR.md)

**Clearer fraud investigations, from initial analysis to decision.**

SafeOne is a platform that supports payment fraud investigations. It brings accounts,
transactions, and risk signals together in one interface to help analysts identify suspicious
patterns, explore connections, and record decisions.

<table>
  <tr>
    <td align="center"><img src="docs/images/console-inicial.png" alt="SafeOne home screen showing the account queue" width="100%"><br><strong>Investigation queue</strong></td>
    <td align="center"><img src="docs/images/grafo-investigacao.png" alt="Investigation graph with connected accounts and the SafeOne AI assistant" width="100%"><br><strong>Connection graph</strong></td>
  </tr>
</table>

The project combines **Angular**, **Python**, and integrations with **IBM watsonx Orchestrate**.
Synthetic data makes it possible to explore the workflow locally without connecting the assistant.

## About the project

SafeOne was developed by a team during a three-month **IBM SkillsBuild** program. The goal
was to create a solution that supports payment fraud investigations by bringing together data
and tools for analysts.

At the end of the program, SafeOne was one of **five UFRGS projects selected to present at
Instituto Caldeira**.

## Features

- **Prioritize cases:** browse accounts and follow the investigation queue.
- **Explore connections:** navigate an interactive graph of accounts and transactions.
- **Analyze evidence:** bring transactions, risk signals, and financial data into a case dossier.
- **Record decisions:** review cases, generate reports, and follow analyst actions.
- **Chat with the assistant:** use the watsonx Orchestrate integration when configured.
- **Integrate agents:** use the API and tools that support the investigation stages.

## Investigation workflow

**SafeOne** coordinates five specialized agents: Sentinela, Investigador, Decisão,
Comunicação, and Aprendizado.

```text
Sentinela ──► Investigador ──► Decisão ──► [ANALYST APPROVES OR REJECTS] ──► Comunicação
    ▲                                                                          │
    └────────────────────────── Aprendizado ◄── analyst feedback ◄─────────────┘
```

In the watsonx Orchestrate demonstration, decisions require explicit analyst approval.
The FastAPI API is a separate implementation that also provides investigation workflow routes.

## Installation

### Prerequisites

- Python 3.12 and `pip`.
- Node.js and npm compatible with the dependencies in `frontend/package.json`.

### 1. Prepare the Python environment

From the project root, create a virtual environment and install the backend dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

On Windows, activate the environment in PowerShell with `.\.venv\Scripts\Activate.ps1`.

### 2. Start the interface API

The Angular frontend needs this FastAPI service to load investigation data. With the virtual
environment active, run:

```bash
cd backend
uvicorn console.server:app --reload --port 8090
```

To configure the assistant with watsonx Orchestrate, copy `backend/console/.env.example` to
`backend/console/.env` and fill in the variables. This configuration is needed only for the
assistant integration.

### 3. Start the frontend

In another terminal, from the project root:

```bash
cd frontend
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). During development, `/api` requests are
forwarded to the interface API on port 8090.

To serve the interface through the Python server, run `npm run build` in `frontend/` before
starting the server, then open [http://localhost:8090](http://localhost:8090).

### Tests

Run the frontend tests from `frontend/`:

```bash
npm test
```

To test the API and interface server, activate the virtual environment and run the following
from `backend/`:

```bash
python -m pytest tests -q
python -m unittest discover -s console -p 'test_*.py' -q
```

## Project structure

```text
SafeOne/
├── backend/
│   ├── app/              FastAPI API, models, routes, and services
│   ├── console/          Server and logic used by the Angular interface
│   ├── orchestrate/      Agents and tools for watsonx Orchestrate
│   ├── scripts/          Utility scripts and OpenAPI export
│   └── tests/            API tests
├── frontend/
│   ├── src/              Angular interface and components
│   └── test/             Frontend tests
├── docs/
│   └── images/           Project images
├── Dockerfile            API image
├── Dockerfile.console    Interface server image
├── README.md             English documentation
└── README.pt-BR.md       Portuguese documentation
```

## Agents

| Agent | Role |
| --- | --- |
| SafeOne | Coordinates the specialized agents and routes requests. |
| Sentinela | Identifies accounts with suspicious activity and assesses risk signals. |
| Investigador | Gathers connections between accounts and follows the path of transfers. |
| Decisão | Builds the dossier and presents the effects of the analyst's decision. |
| Comunicação | Prepares messages for the account holder and victims. |
| Aprendizado | Demonstrates how feedback would adjust signal weights. |

In the demonstration, data is recreated on each call; decisions and feedback weight adjustments
are not persisted between calls. Human confirmation is guided by the workflow and agent
instructions. The separate API implements key-based access control for its own decision and
feedback operations.

## How the score works

| Signal | Initial weight | What it measures |
| --- | --- | --- |
| `network_fan_in` | 35 | Distinct originating institutions in the time window (visible only at the infrastructure level) |
| `pass_through` | 25 | How much of the incoming money has been sent out |
| `new_account` | 15 | Account age |
| `disputes` | 15 | Disputes on incoming transfers |
| `inbound_spike` | 10 | Incoming volume compared with the account's history |

The score combines risk signals on a scale from 0 to 100. At 60 or above, the account is
flagged for investigation. In the demonstration, feedback shows how the weights of the most
relevant signals would change for fraud cases or false positives, without persisting the changes.
