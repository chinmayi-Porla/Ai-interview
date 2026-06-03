import json

with open('frontend/src/data/MockTest.json', 'r') as f:
    data = json.load(f)

for test in data:
    test['duration'] = 60
    test['totalMarks'] = 60
    
    # ensure 10 MCQs and 1 Coding
    mcqs = [q for q in test['questions'] if q.get('type') == 'mcq']
    coding = [q for q in test['questions'] if q.get('type') == 'coding']
    
    # Pad mcqs if < 10
    while len(mcqs) < 10:
        mcqs.append({
            "id": test['id']*100 + len(mcqs) + 10,
            "type": "mcq",
            "title": f"Extra Question {len(mcqs)+1}",
            "question": "Which of the following is correct?",
            "options": ["A", "B", "C", "D"],
            "correct": 0,
            "explanation": "Option A is correct by default.",
            "marks": 5
        })
    # Truncate to 10
    mcqs = mcqs[:10]
    
    # Set marks
    for m in mcqs:
        m['marks'] = 5
        
    # Pad coding if < 1
    if len(coding) < 1:
        coding.append({
            "id": test['id']*100 + 99,
            "type": "coding",
            "title": "Basic Coding",
            "desc": "Write a simple function.",
            "examples": [{"input": "none", "output": "none"}],
            "testCases": [{"input": "none", "expected": "none"}],
            "starterCode": {"python": "def solution():\n    pass\n"},
            "marks": 10
        })
    coding = coding[:1]
    coding[0]['marks'] = 10
    
    test['questions'] = mcqs + coding

with open('frontend/src/data/MockTest.json', 'w') as f:
    json.dump(data, f, indent=2)
