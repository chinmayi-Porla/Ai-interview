import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

url: str = os.environ.get("SUPABASE_URL", "https://placeholder-project.supabase.co")
key: str = os.environ.get("SUPABASE_KEY", "placeholder-service-role-key")

supabase: Client = create_client(url, key)
