import os
import glob
import pandas as pd
import sqlite3
import json

def ingest_data(data_dir, db_path):
    conn = sqlite3.connect(db_path)
    
    # Iterate through each folder in the dataset
    for item in os.listdir(data_dir):
        item_path = os.path.join(data_dir, item)
        if os.path.isdir(item_path):
            table_name = item
            print(f"Ingesting into table: {table_name}")
            
            # Find all jsonl files in the folder
            jsonl_files = glob.glob(os.path.join(item_path, "*.jsonl"))
            
            all_records = []
            for file in jsonl_files:
                with open(file, 'r', encoding='utf-8') as f:
                    for line in f:
                        if line.strip():
                            all_records.append(json.loads(line))
            
            if all_records:
                for record in all_records:
                    for k, v in record.items():
                        if isinstance(v, (dict, list)):
                            record[k] = json.dumps(v)
                
                df = pd.DataFrame(all_records)
                df.to_sql(table_name, conn, if_exists='replace', index=False)
                print(f"Loaded {len(all_records)} records into {table_name}")
            else:
                print(f"No records found for {table_name}")
            
    conn.close()
    print("Ingestion complete.")

if __name__ == "__main__":
    db_path = "graph.db"
    data_dir = "../dataset/sap-o2c-data"
    ingest_data(data_dir, db_path)
