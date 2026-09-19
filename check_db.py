from supabase import create_client, Client

# Paste Tanish's keys here
SUPABASE_URL ="https://roatfszqjltgackkthog.supabase.co"
SUPABASE_KEY ="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvYXRmc3pxamx0Z2Fja2t0aG9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk3Mjg2NjUsImV4cCI6MjEwNTMwNDY2NX0.8PvqMui0qO_LBViS0lUQ5CThWqE7aqMZAXpiJKcqueA"

print("Connecting to Tanish's database...")

try:
    # 1. Connect to the database
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    # 2. Try to look at the 'Tasks' table he built
    print("\n--- Fetching 'Tasks' Table ---")
    response = supabase.table("tasks").select("*").limit(5).execute()
    
    if len(response.data) == 0:
        print("The 'Tasks' table exists, but it is currently empty.")
    else:
        print(f"Found {len(response.data)} tasks!")
        print(response.data)

except Exception as e:
    print(f"\nError: Could not read the database. The error is: {e}")
    print("Check if the URL and Key are correct, or ask Tanish if he named the table exactly 'Tasks'.")