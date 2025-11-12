## Backend (Django + DRF)

### Setup
1. Create and activate a virtual environment (recommended).
2. Install dependencies:
   ```bash
   python3 -m pip install -r requirements.txt --user
   ```
   Or with virtual environment:
   ```bash
   pip install -r requirements.txt
   ```
3. Run migrations:
   ```bash
   bash scripts/migrate.sh
   ```
   Or directly:
   ```bash
   python3 manage.py migrate
   ```
4. Start the server:
   ```bash
   python3 manage.py runserver 0.0.0.0:8000
   ```

### Testing
Run the test suite:
```bash
python3 manage.py test -v 2
```

This will test all API endpoints:
- Creating and listing customers
- Creating and listing loan offers

### Endpoints
- POST `/customers`: Create a new customer
  - Body: `{ "name": "John Doe", "email": "john@example.com" }`
- GET `/customers`: List all customers
- POST `/loanoffers`: Create a loan offer
  - Body: `{ "customer": 1, "loan_amount": "10000.00", "interest_rate": "5.5", "term_months": 36 }`
- GET `/customers/{id}/loanoffers`: Get all loan offers for a customer

### Manual Testing with curl
Test the endpoints manually:
```bash
# Create a customer
curl -i -H 'Content-Type: application/json' -d '{"name":"Test User","email":"test@example.com"}' http://127.0.0.1:8000/customers

# List all customers
curl -s http://127.0.0.1:8000/customers

# Create a loan offer (replace 1 with actual customer ID)
curl -i -H 'Content-Type: application/json' -d '{"customer":1,"loan_amount":"10000.00","interest_rate":"5.50","term_months":24}' http://127.0.0.1:8000/loanoffers

# List loan offers for a customer
curl -s http://127.0.0.1:8000/customers/1/loanoffers
```

### Database
- SQLite (file: `db.sqlite3`)

## Frontend (Vite + React + TS + TanStack + Tailwind)

### Setup
1. Install Node.js (>=18)
2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
   The app runs at `http://localhost:5173`

### Pages
- Create Customer: `/customers/create`
- List Customers: `/customers/list`
- Create Loan Offer: `/loanoffers/create`
- Loan Offers for Customer: `/loanoffers/customer/:id`

The frontend expects the backend API at `http://localhost:8000`.

## Important: Port Alignment for API Service

The backend must be running on port **8000** (typically at `http://localhost:8000`) and the frontend (Vite dev server) on port **5173** (`http://localhost:5173`).

The frontend expects all API calls to go to the backend at `http://localhost:8000`.

If you change the backend port, make sure to update the frontend configuration so it points to the correct API URL, and vice versa. Both must match for the app to function correctly.

### Assumptions
- User authentication

### Improvements
- form can be managed by third party form to simplify the code
- design system. less tailwind verbosity
- e2e tests
- clarify validation logic
- allow edit of offer? perhaps changing of the status of the offer? acceted | rejected | ammended
