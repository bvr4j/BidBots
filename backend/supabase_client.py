import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import Client, create_client

# Load backend/.env if present
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path)

_client: Client | None = None

def get_supabase_client() -> Client:
    """Return an initialized Supabase client singleton."""
    global _client
    if _client is not None:
        return _client

    url = os.getenv("SUPABASE_URL")
    # CHANGED: Use the Service Role Key to bypass RLS for backend writes!
    key = os.getenv("SUPABASE_SERVICE_ROLE")

    if not url or not key:
        raise ValueError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE environment variables are required."
        )

    _client = create_client(url, key)
    return _client