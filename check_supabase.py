#!/usr/bin/env python3
"""
Run this script AFTER you paste the correct keys into backend/.env
It will:
  1. Test the Supabase connection
  2. Verify all required tables exist
  3. Report what's missing
"""
import os, sys
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), 'backend', '.env'))

url = os.environ.get('SUPABASE_URL', '')
key = os.environ.get('SUPABASE_KEY', '')

print("=" * 55)
print("  Supabase Connection Checker")
print("=" * 55)
print(f"URL: {url}")
print(f"KEY: {key[:40]}...")
print()

# Check key format
if not key or 'placeholder' in key or 'here' in key:
    print("❌  SUPABASE_KEY is still a placeholder!")
    print()
    print("   HOW TO FIX:")
    print("   1. Go to: https://supabase.com/dashboard/project/lroxkwzpsgqytvkzcwkt/settings/api")
    print("   2. Copy 'anon public' key (starts with eyJ...)")
    print("   3. Paste it in backend/.env as SUPABASE_KEY=")
    sys.exit(1)

if key.startswith('sb_publishable'):
    print("❌  SUPABASE_KEY is a FRONTEND publishable key!")
    print("   This key does NOT work on the server.")
    print()
    print("   HOW TO FIX:")
    print("   1. Go to: https://supabase.com/dashboard/project/lroxkwzpsgqytvkzcwkt/settings/api")
    print("   2. Copy 'anon public' key (starts with eyJ...)")
    print("   3. Replace SUPABASE_KEY in backend/.env")
    sys.exit(1)

if not key.startswith('eyJ'):
    print(f"⚠️  KEY format unexpected: {key[:20]}...")
    print("   Expected a JWT starting with eyJ...")
    print()

print("✅  Key format looks correct (JWT)")
print()

# Test connection
try:
    from supabase import create_client
    sb = create_client(url, key)
    print("✅  Supabase client created")
except Exception as e:
    print(f"❌  Failed to create client: {e}")
    sys.exit(1)

# Test each required table
TABLES = [
    'profiles',
    'resume_analyses',
    'code_submissions',
    'interview_sessions',
    'user_stats',
]

print()
print("Checking tables:")
print("-" * 40)
all_ok = True
for table in TABLES:
    try:
        r = sb.table(table).select('id').limit(1).execute()
        print(f"  ✅  {table}")
    except Exception as e:
        err = str(e)
        if 'does not exist' in err or 'relation' in err:
            print(f"  ❌  {table} — TABLE NOT FOUND (run database_schema.sql)")
        elif 'Invalid API key' in err:
            print(f"  ❌  {table} — Invalid API key")
            all_ok = False
            break
        elif 'permission denied' in err or 'row-level security' in err.lower():
            # RLS blocking anon key without auth — table exists but RLS is blocking
            print(f"  ✅  {table} (RLS active — table exists)")
        else:
            print(f"  ⚠️   {table} — {err[:80]}")
        all_ok = False

print()
if all_ok:
    print("🎉  All tables found — Supabase is fully connected!")
else:
    print("👉  If tables are missing: paste database_schema.sql into Supabase SQL Editor and Run")
    print("   URL: https://supabase.com/dashboard/project/lroxkwzpsgqytvkzcwkt/editor")
