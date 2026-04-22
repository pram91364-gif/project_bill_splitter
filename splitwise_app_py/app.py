from flask import Flask, render_template, jsonify, request
from datetime import datetime
import json
import os
import hashlib
from pathlib import Path

app = Flask(__name__)
app.config['JSON_SORT_KEYS'] = False

# Data directory
DATA_DIR = Path(__file__).parent / 'data'
DATA_DIR.mkdir(exist_ok=True)

DATA_FILE = DATA_DIR / 'data.json'

# ═══════════════════════════════════════
# JSON FILE MANAGEMENT
# ═══════════════════════════════════════

def load_data():
    """Load all data from the single JSON file"""
    try:
        if DATA_FILE.exists():
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
    except Exception as e:
        print(f"Error loading {DATA_FILE}: {e}")
    
    # Return default structure
    return {
        "users": [],
        "login_logs": [],
        "user_data": {}
    }

def save_data(data):
    """Save all data to the single JSON file"""
    try:
        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"Error saving {DATA_FILE}: {e}")
        return False

def load_user_data(email):
    """Get user data for a specific email"""
    data = load_data()
    return data["user_data"].get(email, {"members": [], "expenses": [], "historyList": []})

def store_user_data(email, user_data):
    """Save user data for a specific email"""
    data = load_data()
    data["user_data"][email] = user_data
    return save_data(data)

def hash_password(password):
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

# ═══════════════════════════════════════
# ROUTES
# ═══════════════════════════════════════

@app.route('/')
def index():
    """Serve the main SplitWise Pro application"""
    return render_template('index.html')

@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})

# ═══════════════════════════════════════
# AUTHENTICATION ENDPOINTS
# ═══════════════════════════════════════

@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.json
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    avatar = data.get('avatar', 'none')
    
    if not name or not email or not password:
        return jsonify({'success': False, 'message': 'Missing required fields'}), 400
    
    all_data = load_data()
    
    if any(u['email'] == email for u in all_data['users']):
        return jsonify({'success': False, 'message': 'Email already registered'}), 400
    
    all_data['users'].append({
        'name': name,
        'email': email,
        'password': hash_password(password),
        'avatar': avatar
    })
    
    # Initialize user data
    all_data['user_data'][email] = {"members": [], "expenses": [], "historyList": []}
    
    save_data(all_data)
    
    return jsonify({'success': True, 'message': 'Account created successfully'}), 201

@app.route('/api/login', methods=['POST'])
def login():
    """Login user"""
    data = request.json
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    
    all_data = load_data()
    user = next((u for u in all_data['users'] if u['email'] == email), None)
    
    if not user or user['password'] != hash_password(password):
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
    
    # Log the login
    all_data['login_logs'].insert(0, {
        'email': email,
        'time': datetime.now().isoformat(),
        'device': request.headers.get('User-Agent', 'Unknown')[:50]
    })
    if len(all_data['login_logs']) > 50:
        all_data['login_logs'] = all_data['login_logs'][:50]
    
    # Load user data
    user_data = all_data['user_data'].get(email, {"members": [], "expenses": [], "historyList": []})
    
    # Ensure user is in members list
    if not any(m['name'] == user['name'] for m in user_data['members']):
        user_data['members'].insert(0, {
            'id': f"MEM_{int(datetime.now().timestamp() * 1000)}",
            'name': user['name'],
            'isOwner': True
        })
        all_data['user_data'][email] = user_data
    
    save_data(all_data)
    
    return jsonify({
        'success': True,
        'user': {
            'name': user['name'],
            'email': user['email'],
            'avatar': user['avatar']
        },
        'data': user_data
    }), 200

@app.route('/api/login-history', methods=['GET'])
def get_login_history():
    """Get login history for a user"""
    email = request.args.get('email', '').strip().lower()
    all_data = load_data()
    user_logs = [l for l in all_data['login_logs'] if l['email'] == email]
    return jsonify(user_logs), 200

# ═══════════════════════════════════════
# DATA ENDPOINTS
# ═══════════════════════════════════════

@app.route('/api/data/<email>', methods=['GET'])
def get_user_data_api(email):
    """Get all user data"""
    email = email.strip().lower()
    user_data = load_user_data(email)
    return jsonify(user_data), 200

@app.route('/api/data/<email>', methods=['POST'])
def save_user_data(email):
    """Save user data"""
    email = email.strip().lower()
    data = request.json
    store_user_data(email, data)
    return jsonify({'success': True}), 200

# ═══════════════════════════════════════
# MEMBER ENDPOINTS
# ═══════════════════════════════════════

@app.route('/api/members/<email>', methods=['GET'])
def get_members(email):
    """Get all members for a user"""
    user_data = load_user_data(email.strip().lower())
    return jsonify(user_data['members']), 200

@app.route('/api/members/<email>', methods=['POST'])
def add_member(email):
    """Add a new member"""
    email = email.strip().lower()
    data = request.json
    name = data.get('name', '').strip()
    
    user_data = load_user_data(email)
    
    if any(m['name'].lower() == name.lower() for m in user_data['members']):
        return jsonify({'success': False, 'message': 'Member already exists'}), 400
    
    user_data['members'].append({
        'id': f"MEM_{int(datetime.now().timestamp() * 1000)}",
        'name': name,
        'isOwner': False
    })
    
    store_user_data(email, user_data)
    return jsonify({'success': True, 'members': user_data['members']}), 201

@app.route('/api/members/<email>/<member_id>', methods=['DELETE'])
def remove_member(email, member_id):
    """Remove a member"""
    email = email.strip().lower()
    user_data = load_user_data(email)
    
    member = next((m for m in user_data['members'] if m['id'] == member_id), None)
    if not member:
        return jsonify({'success': False, 'message': 'Member not found'}), 404
    
    # Check if member has expenses
    if any(e['paidBy'] == member['name'] for e in user_data['expenses']):
        return jsonify({'success': False, 'message': 'Cannot remove member with expenses'}), 400
    
    user_data['members'] = [m for m in user_data['members'] if m['id'] != member_id]
    store_user_data(email, user_data)
    
    return jsonify({'success': True}), 200

# ═══════════════════════════════════════
# EXPENSE ENDPOINTS
# ═══════════════════════════════════════

@app.route('/api/expenses/<email>', methods=['GET'])
def get_expenses(email):
    """Get all expenses"""
    user_data = load_user_data(email.strip().lower())
    return jsonify(user_data['expenses']), 200

@app.route('/api/expenses/<email>', methods=['POST'])
def add_expense(email):
    """Add a new expense"""
    email = email.strip().lower()
    data = request.json
    
    user_data = load_user_data(email)
    
    expense = {
        'id': f"EXP_{int(datetime.now().timestamp() * 1000)}",
        'desc': data.get('desc', ''),
        'amount': float(data.get('amount', 0)),
        'cat': data.get('cat', ''),
        'paidBy': data.get('paidBy', ''),
        'date': datetime.now().isoformat(),
        'splitType': data.get('splitType', 'equal'),
        'splitDetails': data.get('splitDetails', {})
    }
    
    user_data['expenses'].append(expense)
    store_user_data(email, user_data)
    
    return jsonify({'success': True, 'expense': expense}), 201

@app.route('/api/expenses/<email>/<expense_id>', methods=['DELETE'])
def delete_expense(email, expense_id):
    """Delete an expense"""
    email = email.strip().lower()
    user_data = load_user_data(email)
    
    user_data['expenses'] = [e for e in user_data['expenses'] if e['id'] != expense_id]
    store_user_data(email, user_data)
    
    return jsonify({'success': True}), 200

# ═══════════════════════════════════════
# SETTLEMENT ENDPOINTS
# ═══════════════════════════════════════

@app.route('/api/settlement/<email>', methods=['POST'])
def save_settlement(email):
    """Save a settlement record"""
    email = email.strip().lower()
    data = request.json
    
    user_data = load_user_data(email)
    
    settlement = {
        'id': f"SET_{int(datetime.now().timestamp() * 1000)}",
        'date': datetime.now().isoformat(),
        'totalSpend': float(data.get('totalSpend', 0)),
        'expenseCount': int(data.get('expenseCount', 0)),
        'transactions': data.get('transactions', [])
    }
    
    user_data['historyList'].insert(0, settlement)
    user_data['expenses'] = []  # Clear expenses
    
    store_user_data(email, user_data)
    
    return jsonify({'success': True, 'settlement': settlement}), 201

@app.route('/api/history/<email>', methods=['GET'])
def get_history(email):
    """Get settlement history"""
    user_data = load_user_data(email.strip().lower())
    return jsonify(user_data['historyList']), 200

if __name__ == '__main__':
    # Run Flask development server
    app.run(debug=True, host='localhost', port=5000)
