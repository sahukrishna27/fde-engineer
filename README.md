# SAP Order-to-Cash Graph Explorer

An AI-powered graph visualization and query system for the SAP Order-to-Cash dataset. This project unifies fragmented enterprise ERP data into an interactive visual graph and an intelligent chat assistant capable of answering data-driven questions using Natural Language.

![Demo Application Screenshot](./frontend/public/demo.png)

## Quick Start

### 1. Backend Setup
1. CD into `backend/`.
2. Create `venv` and install: `pip install -r requirements.txt` (or FastAPI, LangChain, etc.).
3. Place the dataset inside `dataset/sap-o2c-data/`.
4. Run `python ingest.py` to populate `graph.db`.
5. Create `.env` inside `backend/` and add: `GEMINI_API_KEY=your_key_here`
6. Run the server: `python -m uvicorn main:app --reload`

### 2. Frontend Setup
1. CD into `frontend/`.
2. Run `npm install`
3. Run `npm run dev`
4. Access the UI at `http://localhost:5173`.

---

## Architectural Decisions

### Data Modeling & Database Choice: SQLite (In-Memory/Local)
- **Why SQLite?** While traditional graph databases (like Neo4j) represent relationships natively, **Relational Databases (SQLite) paired with LLMs running Text-to-SQL logic** are incredibly robust and highly optimized empirically. The dataset structure consists of normalized entities (Orders, Customers, Billing) which cleanly fit a relational model.
- **Portability:** Choosing a local SQLite DB ensures there is no complex infrastructure to configure. A local `graph.db` file is extremely clean and generic, allowing the demo to run anywhere immediately without provisioning external servers.

### Conversational Query System: LangChain SQL Agent + Google Gemini
- **LangChain `create_sql_agent`**: By granting the LLM tools to dynamically inspect the schema, formulate SQL, and observe execution errors, it can trace complex relational flows (e.g., Sales Order -> Billing Document) natively.
- **LLM Choice**: **Google Gemini (1.5 Pro)** was chosen for its remarkable tool-calling proficiency and generous free tier, making it ideal for evaluating large DB schemas.

### Graph Visualization
- **React Force Graph**: Provides a sleek, interactive physics-based simulation. We map `sales_order_headers` and corresponding `soldToParty` into nodes, linking them visually to trace flows at a bird's-eye level. Performance was optimized by sampling nodes on the backend to avoid freezing the client.

## Guardrails & Prompt Strategy

1. **System Directives**: The agent is initialized with a strict persona prefix.
   - *Prompt Snippet:* "You are a specialized SAP Order-to-Cash data analyst AI. You only answer questions related to the provided dataset..."
2. **Deterministic Rejection**: If the query deviates into creative formats or general domains, the LLM is instructed to reject the prompt using verbatim canned text: *"This system is designed to answer questions related to the provided dataset only."*
3. **Data Grounding**: Because the agent uses the `SQLDatabase` toolkit, it exclusively uses the observation loop to formulate answers rather than hallucinating from parametric memory. 

*(AI Session Logs are included in the repository via the `.txt` or markdown transcript exports).*
