import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import pandas as pd
from langchain_community.utilities import SQLDatabase
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.agent_toolkits.sql.base import create_sql_agent
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "graph.db"

# We initialize the agent lazily or check if DB exists
def get_agent():
    if not os.path.exists(DB_PATH):
        raise ValueError("Database not initialized yet.")
    if not os.environ.get("GEMINI_API_KEY"):
        raise ValueError("GEMINI_API_KEY environment variable is not set. Please provide it in the backend/.env file.")
        
    db = SQLDatabase.from_uri(f"sqlite:///{DB_PATH}")
    llm = ChatGoogleGenerativeAI(model="gemini-1.5-pro", temperature=0)
    agent_executor = create_sql_agent(
        llm,
        db=db,
        agent_type="tool-calling",
        verbose=True,
        handle_parsing_errors=True
    )
    return agent_executor

class ChatRequest(BaseModel):
    message: str

@app.post("/api/chat")
async def chat(request: ChatRequest):
    try:
        agent_executor = get_agent()
        prefix = "You are a specialized SAP Order-to-Cash data analyst AI. You only answer questions related to the provided dataset (Sales Orders, Deliveries, Billing, etc.). If the user asks general knowledge questions or creative requests, reply EXACTLY with: 'This system is designed to answer questions related to the provided dataset only.'"
        
        response = agent_executor.invoke({"input": f"{prefix}\n\nUser Question: {request.message}"})
        return {"reply": response["output"]}
    except Exception as e:
        return {"reply": f"System Message: {str(e)}"}

@app.get("/api/graph")
async def get_graph():
    if not os.path.exists(DB_PATH):
        return {"nodes": [], "links": []}
        
    conn = sqlite3.connect(DB_PATH)
    try:
        orders_df = pd.read_sql_query("SELECT salesOrder, soldToParty FROM sales_order_headers LIMIT 50", conn)
        
        if orders_df.empty:
            return {"nodes": [], "links": []}
        
        customer_ids = orders_df['soldToParty'].unique().tolist()
        
        nodes = []
        links = []
        
        for cust in customer_ids:
            nodes.append({"id": f"CUST_{cust}", "group": "Customer", "label": f"Customer {cust}"})
            
        for _, row in orders_df.iterrows():
            order_id = row['salesOrder']
            cust_id = row['soldToParty']
            nodes.append({"id": f"ORD_{order_id}", "group": "SalesOrder", "label": f"Order {order_id}"})
            links.append({"source": f"CUST_{cust_id}", "target": f"ORD_{order_id}", "label": "PLACED_ORDER"})
            
        return {"nodes": nodes, "links": links}
    except Exception as e:
        print(f"Error generating graph: {e}")
        return {"nodes": [], "links": []}
    finally:
        conn.close()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
