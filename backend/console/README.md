# SafeOne · Console Investigativo de Fraudes e PLD (v2.0)

Bancada analítica para perícia de **contas laranjas, contas de passagem e saltos de dispersão (MED 2.0)**, mantendo **100% de paridade numérica** com as ferramentas dos agentes publicados no **watsonx Orchestrate** (`orchestrate/safeone_tools.py`).

Consulte [DESIGN_PERICIAL.md](./DESIGN_PERICIAL.md) para a justificativa detalhada de cada escolha ergonômica, visual e pericial.

## Executar localmente

Na pasta `backend/`:

```bash
pip install -r requirements.txt
uvicorn console.server:app --reload --port 8090
```

> **Nota:** Se o pacote `ibm-watsonx-orchestrate` estiver instalado no ambiente, o console o utiliza diretamente; caso contrário, o motor pericial aplica um adaptador leve em memória sem alterar `orchestrate/safeone_tools.py`.

Em desenvolvimento, acesse `http://localhost:4200`. Para servir a interface pelo backend na porta 8090, execute `npm run build` em `frontend/` antes de iniciar o servidor.

As decisões simuladas, os relatórios, os avisos, os feedbacks e os pesos aplicados no console são gravados no banco configurado por `DATABASE_URL` (por padrão, `safeone.db`). Os pesos aplicados afetam os cálculos locais do console; não alteram os pesos das ferramentas publicadas no Orchestrate. Os dados sintéticos das contas e transações continuam sendo recriados pelo motor da demonstração. O reset do console apaga os registros salvos e restaura os pesos iniciais.

Após uma decisão, o Watson avalia os sinais do caso e os demais casos com dados registrados e sugere pesos que são aplicados automaticamente na demonstração. A alteração e sua justificativa ficam salvas; o analista pode registrar uma queixa para revisão, sem reversão automática. Aprovar ou rejeitar medidas não comprova o resultado final do caso. Se a avaliação falhar, os pesos anteriores são mantidos e é possível tentar novamente.

A avaliação também recebe 20 casos fictícios encerrados em `console/weight_examples.py`, com data, sinais, resultado e parecer simulados. Eles ajudam a demonstrar padrões distintos, mas não constituem histórico real nem validam a qualidade dos pesos.

## Interface Angular

Em outro terminal na raiz do repositório:

```bash
cd frontend
npm install
npm start
```

Acesse http://localhost:4200. O servidor Angular encaminha `/api` para o console na porta 8090.
O grafo usa Cytoscape.js. Para verificar agrupamento e filtros, execute `npm run test:graph`
em `frontend/`. O chat usa um componente Angular; o controlador de investigação ainda usa JavaScript com
manipulação direta do DOM, incorporado ao build Angular.

## Executar testes

```bash
python -m unittest discover -s console -p "test_*.py" -v
```

## Roteiro rápido de validação pericial

1. **`ACC-900001` (Rede de Contas Laranjas · Score 100):**
   - Compare o bloco **Dados Concretos** vs. **Dados Calculados** (_Dwell Time_, _Pass-through_ de 90% e salto de recuperação de `R$ 4.405,38` no MED 1.0 para `R$ 44.053,90` na Cascata MED 2.0).
   - Examine o grafo e a linha do tempo sincronizada.
   - Nos **Quesitos Pré-Respondidos (Q1–Q6)**, clique em **Correlacionar no fluxo** para iluminar as provas correspondentes.
   - Clique no nó `ACC-900002` ou `ACC-900004` e use **Investigar Conta ➔** no Inspetor Lateral (Zona 03) para ver a **propagação de contaminação a montante** e a trilha de pivoteamento no topo.
2. **`ACC-900020` (República de Estudantes · Falso Positivo · Score 65):**
   - Observe como `Q2` aponta imediatamente **Padrão de Rateio (CV = 0% · 6 cotas fixas de R$ 720,00)** e saída única para conta antiga estabelecida, permitindo rejeitar o caso e calibrar os pesos do aprendizado (`65,0 → 63,2`).
3. **`ACC-900010` (Padaria Bom Grão PJ · Operação Legítima · Score 42):**
   - Use a aba **Consulta Livre** (filtro `PJ` ou atalho rápido) para verificar a estabilidade histórica de 30 dias frente às entradas pulverizadas de varejo.
4. **Copiloto SafeOne (`💬 Agente SafeOne`):**
   - Abra o chat SafeOne AI para consultar a conta em foco.

## Watson no grafo (watsonx Orchestrate)

Na página do grafo, o botão **✦ Watson** abre um chat com o agente SafeOne
publicado no watsonx Orchestrate. O console faz a ponte pela API do Orchestrate; a API key fica
só no servidor.

1. No Orchestrate: perfil → **Settings** → **API details** → **Generate API key**.
2. Copie `console/.env.example` para `console/.env` e preencha `WXO_API_KEY` (o `.env` é ignorado pelo Git).
3. Reinicie o servidor (`uvicorn console.server:app --port 8090`).

O que o chat faz:

- Envia a pergunta com a conta aberta no grafo como contexto ("para onde foi o dinheiro?" já sabe qual conta).
- Destaca no grafo as contas citadas na resposta; clicar numa conta abre ou foca ela.
- Atalhos: investigar, rastro do dinheiro, **hipóteses legítimas**, consulta de contas em linguagem
  natural e **recalibração dos pesos** (Era fraude / Era legítima). Na recalibração, o console aplica
  o mesmo aprendizado que o agente registrou e mostra os pesos antes e depois.

As hipóteses legítimas dependem da regra correspondente nas instruções do agente SafeOne
(`orchestrate/agentes/safeone.yaml`). O chat usa a versão de rascunho (Draft) do agente.
