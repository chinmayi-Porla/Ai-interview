import json
import os
import sys

# Add the current directory to sys.path to import services
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.supabase_client import supabase

def seed_tests():
    # Load JSON data
    frontend_data_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'src', 'data', 'MockTest.json')
    
    try:
        with open(frontend_data_path, 'r', encoding='utf-8') as f:
            tests = json.load(f)
    except Exception as e:
        print(f"Error loading JSON: {e}")
        return

    print(f"Loaded {len(tests)} tests from JSON.")

    for test in tests:
        # Check if test already exists (by title)
        existing = supabase.table('mock_tests').select('*').eq('title', test['title']).execute()
        
        if existing.data and len(existing.data) > 0:
            print(f"Test '{test['title']}' already exists. Updating...")
            supabase.table('mock_tests').update({
                'duration': test.get('duration'),
                'total_marks': test.get('totalMarks'),
                'difficulty': test.get('difficulty'),
                'tag': test.get('tag'),
                'color': test.get('color'),
                'questions': test.get('questions', [])
            }).eq('title', test['title']).execute()
        else:
            print(f"Inserting new test '{test['title']}'...")
            supabase.table('mock_tests').insert({
                'title': test.get('title'),
                'duration': test.get('duration'),
                'total_marks': test.get('totalMarks'),
                'difficulty': test.get('difficulty'),
                'tag': test.get('tag'),
                'color': test.get('color'),
                'questions': test.get('questions', [])
            }).execute()

    print("Seeding complete!")

if __name__ == '__main__':
    print("WARNING: Make sure you have created a table named 'mock_tests' in your Supabase project.")
    print("Table Schema:")
    print("- id: integer, primary key, auto-generated")
    print("- title: text")
    print("- duration: integer")
    print("- total_marks: integer")
    print("- difficulty: text")
    print("- tag: text")
    print("- color: text")
    print("- questions: jsonb")
    print("---------------------------------------------------------")
    seed_tests()
