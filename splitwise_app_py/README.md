# SplitWise Pro - Python Flask Application

## Overview
SplitWise Pro is a beautiful group expense management application built with Flask and vanilla JavaScript. Track shared expenses, manage group members, and settle up with minimal transactions.

## Features
- 👥 **Group Management**: Add and manage group members
- 🧾 **Expense Tracking**: Log expenses with flexible split options (equal, exact amounts, percentages)
- 💰 **Balance Calculation**: Real-time balance tracking
- ⚡ **Smart Settlement**: Calculates optimal payment routes to settle all debts
- 📋 **History**: View past settlements
- 🎨 **Beautiful UI**: Modern, responsive design
- 🔐 **Secure**: Password hashing with SHA-256
- 💾 **Server-side Storage**: All data persists in JSON files on the server

## Directory Structure
```
splitwise_app_py/
├── app.py                 # Main Flask application
├── data_manager.py        # Data management utility script
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── data/
│   └── data.json         # Single JSON file containing all application data
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── css/
    │   └── style.css     # Application styles
    └── js/
        └── app.js        # JavaScript logic
```

## Installation & Setup

### Prerequisites
- Python 3.7+
- pip (Python package manager)

### Step 1: Install Dependencies
```bash
cd splitwise_app_py
pip install -r requirements.txt
```

### Step 2: Run the Application
```bash
python app.py
```

The app will start on `http://localhost:5000`

## Usage

### 1. Create Account
- Click "Create an account" on the login page
- Enter your name, email, and password
- Choose an avatar
- Click "Sign Up"

### 2. Add Group Members
- Click the "👥 People" button
- Enter a member's name
- Click "Add"
- Repeat for each group member

### 3. Log Expenses
- Click "🧾 Add Expense"
- Enter expense details:
  - **Description**: What was the expense for?
  - **Amount**: How much did it cost?
  - **Category**: Choose from Food, Travel, Stay, Fun, or Other
  - **Who Paid**: Select who paid for the expense
  - **How to Split**: Choose equal, exact amounts, or percentages
- Click "Save Expense"

### 4. View Balances
- Current balances appear in the right sidebar
- Green shows who gets money back
- Red shows who owes money

### 5. Settle Up
- Click "⚡ Settle Up"
- Review the suggested transactions
- Click "✅ Mark as Settled & Save"
- Settlement is saved to history and all expenses are cleared

### 6. Quick Split (Bonus)
- Click "⚡ Quick Split"
- Enter total bill amount
- Click "Calculate"
- See how much each person should pay

## Features Explained

### Split Types
1. **Equal**: Divides expense equally among all members
2. **Exact Amounts**: Specify exact amount each person owes (must total the expense amount)
3. **Percentage**: Specify percentage for each person (must total 100%)

### Settlement Algorithm
- Calculates who owes whom based on all expenses
- Uses an efficient algorithm to minimize the number of transactions needed
- Groups payments intelligently

## Data Persistence
- All data is stored in a **single JSON file** on the server
- Data location: `data/data.json`
- Contains all application data:
  - `users` - All user accounts with hashed passwords
  - `login_logs` - Login history for all users
  - `user_data` - Object containing each user's data (members, expenses, settlement history)
- Data structure is automatically created on first use
- To reset data, delete `data/data.json` and restart the app

## Data Management
Use the included `data_manager.py` script to view and manage data:

```bash
# View all registered users
python data_manager.py view-users

# View data for a specific user
python data_manager.py view-data user@example.com

# List all user data entries
python data_manager.py list-users

# Create a backup of all data
python data_manager.py backup

# Show application statistics
python data_manager.py stats

# Remove empty user data entries
python data_manager.py cleanup-empty
```

## Offline Mode
- If you go offline, play "Catch the Coins" game!
- The app will resume when you're back online

## Customization

### Change Port
Edit `app.py` and change the port number:
```python
app.run(debug=True, host='localhost', port=8080)
```

### Change Currency
Edit `static/js/app.js` and modify the `fmt()` function to use a different currency symbol.

## Troubleshooting

### Port Already in Use
Change the port in `app.py` from 5000 to another available port (e.g., 5001, 8000, 8080)

### Data Not Persisting
- Check the `data/` directory exists and has proper permissions
- Check console/terminal for error messages when saving
- Make sure the Flask app is running

### CSS/JS Not Loading
- Make sure the Flask app is running
- Check browser cache (Ctrl+Shift+Delete)
- Check browser console for errors (F12)

### API Endpoints Reference

#### Authentication
- `POST /api/register` - Create new user account
- `POST /api/login` - Login user and get data
- `GET /api/login-history?email=user@example.com` - Get login history

#### Data Management
- `GET /api/data/<email>` - Get all user data
- `POST /api/data/<email>` - Save all user data

#### Members
- `GET /api/members/<email>` - Get all members
- `POST /api/members/<email>` - Add new member
- `DELETE /api/members/<email>/<member_id>` - Remove member

#### Expenses
- `GET /api/expenses/<email>` - Get all expenses
- `POST /api/expenses/<email>` - Add new expense
- `DELETE /api/expenses/<email>/<expense_id>` - Delete expense

#### Settlement
- `GET /api/history/<email>` - Get settlement history
- `POST /api/settlement/<email>` - Save settlement record

## Security Notes
- This is a frontend-heavy application with client-side data storage
- Passwords are hashed with SHA-256 before storage
- For production use, implement a backend database
- Never store sensitive financial data in localStorage for real applications

## Future Enhancements
- Backend database integration (MongoDB, PostgreSQL)
- User authentication API
- Multi-device sync
- Currency conversion
- Receipt upload and OCR
- Expense categorization reports

## JSON File Structure

### users.json
```json
[
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "sha256_hashed_password",
    "avatar": "avatar_url_or_none"
  }
]
```

### login_logs.json
```json
[
  {
    "email": "john@example.com",
    "time": "2024-04-21T10:30:00.000000",
    "device": "Mozilla/5.0... (first 50 chars)"
  }
]
```

### user_data/{email}.json
```json
{
  "members": [
    {
      "id": "MEM_1234567890",
      "name": "John Doe",
      "isOwner": true
    },
    {
      "id": "MEM_1234567891",
      "name": "Jane Smith",
      "isOwner": false
    }
  ],
  "expenses": [
    {
      "id": "EXP_1234567890",
      "desc": "Dinner",
      "amount": 1500,
      "cat": "🍽️ Food",
      "paidBy": "John Doe",
      "date": "2024-04-21T10:30:00.000000",
      "splitType": "equal",
      "splitDetails": {
        "John Doe": 750,
        "Jane Smith": 750
      }
    }
  ],
  "historyList": [
    {
      "id": "SET_1234567890",
      "date": "2024-04-21T10:35:00.000000",
      "totalSpend": 1500,
      "expenseCount": 1,
      "transactions": [
        {
          "from": "Jane Smith",
          "to": "John Doe",
          "amount": 750
        }
      ]
    }
  ]
}
```

## License
Free to use and modify

## Support
For issues or questions, check the console (F12) for error messages.

---

**Happy Splitting! 💰**
