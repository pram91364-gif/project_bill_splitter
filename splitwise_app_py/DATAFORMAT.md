# SplitWise Pro - JSON Data Format Documentation

This document explains the JSON file structure used by SplitWise Pro to store all application data.

## File Structure

All data is stored in the `data/` directory:

```
data/
├── .gitkeep
├── users.json           # All user accounts
├── login_logs.json      # Login history
└── user_data/           # Individual user data
    ├── john@example.com.json
    ├── jane@example.com.json
    └── ...
```

## File Formats

### 1. users.json - User Accounts

Contains all registered user accounts with hashed passwords.

**Location:** `data/users.json`

**Structure:**
```json
[
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "abc123def456...",
    "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"
  },
  {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "password": "xyz789uvw012...",
    "avatar": "none"
  }
]
```

**Fields:**
- `name` (string) - User's full name
- `email` (string) - Unique email address (lowercase)
- `password` (string) - SHA-256 hashed password
- `avatar` (string) - Avatar URL or "none" for default colored avatar

---

### 2. login_logs.json - Login History

Records all user login attempts across the application.

**Location:** `data/login_logs.json`

**Structure:**
```json
[
  {
    "email": "john@example.com",
    "time": "2024-04-21T10:30:45.123456",
    "device": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)..."
  },
  {
    "email": "jane@example.com",
    "time": "2024-04-21T09:15:30.654321",
    "device": "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1..."
  }
]
```

**Fields:**
- `email` (string) - User's email address
- `time` (string) - ISO 8601 timestamp of login
- `device` (string) - User agent (first 50 characters)

**Notes:**
- Limited to 50 most recent logins
- Helps track when users access the application

---

### 3. user_data/{email}.json - User-Specific Data

Each registered user has their own data file containing members, expenses, and settlement history.

**Location:** `data/user_data/{email}.json`

**Full Example:**
```json
{
  "members": [
    {
      "id": "MEM_1713606645000",
      "name": "John Doe",
      "isOwner": true
    },
    {
      "id": "MEM_1713606655000",
      "name": "Jane Smith",
      "isOwner": false
    },
    {
      "id": "MEM_1713606665000",
      "name": "Bob Johnson",
      "isOwner": false
    }
  ],
  "expenses": [
    {
      "id": "EXP_1713606700000",
      "desc": "Dinner at Restaurant",
      "amount": 3000,
      "cat": "🍽️ Food",
      "paidBy": "John Doe",
      "date": "2024-04-21T10:31:40.000000",
      "splitType": "equal",
      "splitDetails": {
        "John Doe": 1000,
        "Jane Smith": 1000,
        "Bob Johnson": 1000
      }
    },
    {
      "id": "EXP_1713606750000",
      "desc": "Uber for Trip",
      "amount": 750,
      "cat": "✈️ Travel",
      "paidBy": "Jane Smith",
      "date": "2024-04-21T10:32:30.000000",
      "splitType": "exact",
      "splitDetails": {
        "John Doe": 250,
        "Jane Smith": 250,
        "Bob Johnson": 250
      }
    },
    {
      "id": "EXP_1713606800000",
      "desc": "Hotel for Weekend",
      "amount": 6000,
      "cat": "🏨 Stay",
      "paidBy": "Bob Johnson",
      "date": "2024-04-21T10:33:20.000000",
      "splitType": "percentage",
      "splitDetails": {
        "John Doe": 2000,
        "Jane Smith": 2000,
        "Bob Johnson": 2000
      }
    }
  ],
  "historyList": [
    {
      "id": "SET_1713606900000",
      "date": "2024-04-21T10:35:00.000000",
      "totalSpend": 9750,
      "expenseCount": 3,
      "transactions": [
        {
          "from": "Jane Smith",
          "to": "John Doe",
          "amount": 750
        },
        {
          "from": "Bob Johnson",
          "to": "John Doe",
          "amount": 1000
        }
      ]
    }
  ]
}
```

#### Members Array

Each member represents a person in the group.

```json
{
  "id": "MEM_1713606645000",
  "name": "John Doe",
  "isOwner": true
}
```

**Fields:**
- `id` (string) - Unique member ID (MEM_timestamp)
- `name` (string) - Member's name
- `isOwner` (boolean) - True if this is the account owner

#### Expenses Array

Each expense represents a transaction in the group.

```json
{
  "id": "EXP_1713606700000",
  "desc": "Dinner at Restaurant",
  "amount": 3000,
  "cat": "🍽️ Food",
  "paidBy": "John Doe",
  "date": "2024-04-21T10:31:40.000000",
  "splitType": "equal",
  "splitDetails": {
    "John Doe": 1000,
    "Jane Smith": 1000,
    "Bob Johnson": 1000
  }
}
```

**Fields:**
- `id` (string) - Unique expense ID (EXP_timestamp)
- `desc` (string) - Description of expense
- `amount` (number) - Total amount in rupees
- `cat` (string) - Category with emoji (🍽️ Food, ✈️ Travel, 🏨 Stay, 🎉 Fun, 📦 Other)
- `paidBy` (string) - Name of person who paid
- `date` (string) - ISO 8601 timestamp when expense was created
- `splitType` (string) - How to split: "equal", "exact", or "percentage"
- `splitDetails` (object) - Distribution of expense by member name

#### Settlement History Array

Each item represents a completed settlement between group members.

```json
{
  "id": "SET_1713606900000",
  "date": "2024-04-21T10:35:00.000000",
  "totalSpend": 9750,
  "expenseCount": 3,
  "transactions": [
    {
      "from": "Jane Smith",
      "to": "John Doe",
      "amount": 750
    },
    {
      "from": "Bob Johnson",
      "to": "John Doe",
      "amount": 1000
    }
  ]
}
```

**Fields:**
- `id` (string) - Unique settlement ID (SET_timestamp)
- `date` (string) - ISO 8601 timestamp when settlement was finalized
- `totalSpend` (number) - Total amount spent in this group
- `expenseCount` (number) - Number of expenses cleared
- `transactions` (array) - List of payment transactions to settle balances

---

## Data Types Reference

| Type | Example | Description |
|------|---------|-------------|
| string | `"John Doe"` | Text value |
| number | `3000` | Numeric value (can have decimals) |
| boolean | `true` / `false` | True or false value |
| object | `{...}` | Key-value pairs |
| array | `[...]` | Ordered list of items |

---

## Important Notes

1. **Email as Key**: User email is used as the filename for user data files (with `.json` extension)
2. **Timestamps**: All dates use ISO 8601 format
3. **ID Generation**: IDs are generated using Unix timestamp in milliseconds with a prefix
4. **Currency**: All amounts are in Indian Rupees (₹)
5. **Names**: Member names must be unique within a group
6. **Password Security**: Passwords are hashed using SHA-256 before storage

---

## Accessing Data Programmatically

To access the JSON files with Python:

```python
import json
from pathlib import Path

# Load user data
user_email = "john@example.com"
data_file = Path(f"data/user_data/{user_email}.json")

with open(data_file, 'r') as f:
    user_data = json.load(f)

# Access members
members = user_data['members']

# Access expenses
expenses = user_data['expenses']

# Access settlement history
history = user_data['historyList']
```

---

## Data Export

To export a user's data for backup:

```bash
# Copy user data file
cp data/user_data/john@example.com.json backup_john.json
```

To export all data:

```bash
# Zip the entire data directory
zip -r backup_splitwise.zip data/
```

---

## Resetting Data

To completely reset the application:

```bash
# Delete all data (be careful!)
rm -rf data/
mkdir data
touch data/.gitkeep
```

This will remove all users, expenses, and history. The app will recreate the files on first use.

---

**Last Updated:** April 21, 2024
