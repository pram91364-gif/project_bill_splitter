#!/usr/bin/env python3
"""
SplitWise Pro - Data Viewer & Manager

This script helps you view, backup, and manage the JSON data files.
Usage: python data_manager.py [command]

Commands:
  view-users          - Show all registered users
  view-data <email>   - Show data for a specific user
  list-users          - List all user data files
  backup              - Create a backup of all data
  cleanup-empty       - Remove empty data files
  stats               - Show application statistics
"""

import json
import sys
from pathlib import Path
from datetime import datetime

# Data directory
DATA_DIR = Path(__file__).parent / 'data'
DATA_FILE = DATA_DIR / 'data.json'

def load_data():
    """Load all data from the single JSON file"""
    try:
        if DATA_FILE.exists():
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
    except Exception as e:
        print(f"Error loading {DATA_FILE}: {e}")
    return {"users": [], "login_logs": [], "user_data": {}}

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

def view_users():
    """Show all registered users"""
    data = load_data()
    users = data.get('users', [])
    
    if not users:
        print("No users registered yet.")
        return
    
    print(f"\n{'='*70}")
    print(f"REGISTERED USERS ({len(users)} total)")
    print(f"{'='*70}\n")
    
    for i, user in enumerate(users, 1):
        print(f"{i}. {user['name']}")
        print(f"   Email: {user['email']}")
        print(f"   Avatar: {user['avatar'] if user['avatar'] != 'none' else 'Default'}")
        print()

def view_user_data(email):
    """Show data for a specific user"""
    email = email.strip().lower()
    data = load_data()
    user_data = data.get('user_data', {}).get(email, {})
    
    if not user_data:
        print(f"\nNo data found for {email}")
        return
    
    print(f"\n{'='*70}")
    print(f"DATA FOR: {email}")
    print(f"{'='*70}\n")
    
    # Members
    members = user_data.get('members', [])
    print(f"MEMBERS ({len(members)}):")
    for member in members:
        print(f"  - {member['name']} {'(Owner)' if member['isOwner'] else ''}")
    print()
    
    # Expenses
    expenses = user_data.get('expenses', [])
    print(f"EXPENSES ({len(expenses)}):")
    total = 0
    for expense in expenses:
        print(f"  - {expense['desc']}: ₹{expense['amount']} by {expense['paidBy']} ({expense['cat']})")
        total += expense['amount']
    if expenses:
        print(f"  Total: ₹{total:.2f}")
    print()
    
    # History
    history = user_data.get('historyList', [])
    print(f"SETTLEMENT HISTORY ({len(history)}):")
    for record in history:
        print(f"  - {record['date'][:10]}: ₹{record['totalSpend']:.2f} ({record['expenseCount']} expenses)")
        for trans in record['transactions']:
            print(f"    • {trans['from']} → {trans['to']}: ₹{trans['amount']:.2f}")
    print()

def list_users():
    """List all user data files"""
    data = load_data()
    user_data = data.get('user_data', {})
    
    if not user_data:
        print("No user data found.")
        return
    
    print(f"\n{'='*70}")
    print(f"USER DATA ENTRIES ({len(user_data)} total)")
    print(f"{'='*70}\n")
    
    for email, user_info in user_data.items():
        members_count = len(user_info.get('members', []))
        expenses_count = len(user_info.get('expenses', []))
        history_count = len(user_info.get('historyList', []))
        print(f"  {email}")
        print(f"    Members: {members_count}, Expenses: {expenses_count}, Settlements: {history_count}")
    print()

def backup_data():
    """Create a backup of all data"""
    import shutil
    
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_file = Path(__file__).parent / f"data_backup_{timestamp}.json"
    
    try:
        if DATA_FILE.exists():
            shutil.copy2(DATA_FILE, backup_file)
            print(f"\n✅ Backup created: {backup_file}")
        else:
            print("\nNo data file to backup.")
    except Exception as e:
        print(f"\n❌ Backup failed: {e}")

def cleanup_empty():
    """Remove empty user data entries"""
    data = load_data()
    user_data = data.get('user_data', {})
    
    removed = 0
    emails_to_remove = []
    
    for email, user_info in user_data.items():
        members = user_info.get('members', [])
        expenses = user_info.get('expenses', [])
        history = user_info.get('historyList', [])
        
        if not members and not expenses and not history:
            emails_to_remove.append(email)
            removed += 1
            print(f"Removed empty data for: {email}")
    
    for email in emails_to_remove:
        del user_data[email]
    
    if removed > 0:
        save_data(data)
    
    print(f"\n✅ Cleanup complete: {removed} empty user data entries removed.")

def show_stats():
    """Show application statistics"""
    data = load_data()
    
    users = data.get('users', [])
    logs = data.get('login_logs', [])
    user_data = data.get('user_data', {})
    
    total_expenses = 0
    total_members = 0
    
    for email, user_info in user_data.items():
        total_expenses += len(user_info.get('expenses', []))
        total_members += len(user_info.get('members', []))
    
    print(f"\n{'='*70}")
    print(f"SPLITWISE PRO - STATISTICS")
    print(f"{'='*70}\n")
    
    print(f"Registered Users:    {len(users)}")
    print(f"Total Members:       {total_members}")
    print(f"Total Expenses:      {total_expenses}")
    print(f"Login Records:       {len(logs)}")
    print(f"\nData File:           {DATA_FILE}")
    print(f"File Exists:         {DATA_FILE.exists()}")
    if DATA_FILE.exists():
        size = DATA_FILE.stat().st_size
        print(f"File Size:           {size} bytes")
    print()

def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    
    command = sys.argv[1].lower()
    
    if command == 'view-users':
        view_users()
    elif command == 'view-data':
        if len(sys.argv) < 3:
            print("Usage: python data_manager.py view-data <email>")
            return
        view_user_data(sys.argv[2])
    elif command == 'list-users':
        list_users()
    elif command == 'backup':
        backup_data()
    elif command == 'cleanup-empty':
        cleanup_empty()
    elif command == 'stats':
        show_stats()
    else:
        print(f"Unknown command: {command}")
        print(__doc__)

if __name__ == '__main__':
    main()
