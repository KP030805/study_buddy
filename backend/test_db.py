import psycopg2
from dotenv import load_dotenv
import os

load_dotenv()
uri = os.environ.get('DATABASE_URI')
print(f"Using URI: {uri}")

try:
    conn = psycopg2.connect(uri)
    print("Database connected OK!")
    conn.close()
except Exception as e:
    print(f"Connection failed: {e}")
