# Split-Trip

Friends log shared trip expenses. The app calculates who owes whom and suggests a short list of payments to settle up.

## Features
- Create trips with a list of people
- Add expenses: who paid and who shared it (equal split)
- Live balances per person
- Settle-up suggestions (at most people − 1 payments)
- Payment checklist: tick a payment to mark it paid, untick to undo
- Edit an expense's description and amount (PATCH API)
- Delete expenses and trips, with validation and error messages
- Boarding-pass style interface with automatic dark mode

## Screenshots
![Create trip screen](docs/screenshots/create-trip.jpg)
![Creating a new trip](docs/screenshots/new-trip.jpg)
![Adding an expense](docs/screenshots/add-expense.jpg)
![Payments and balances](docs/screenshots/settle-up.jpg)
![Settling an uneven split](docs/screenshots/rounding-split.jpg)

## Technologies
MongoDB, Express.js, React (Vite), Node.js

## Architecture
React → `/api/trips` (Express routes) → Mongoose `Trip` model (expenses embedded) → MongoDB.

Money logic lives in `server/utils/settle.js`, kept separate so it can be unit tested.

## How settle-up works
1. Amounts are stored as integers in the smallest unit (paise) to avoid rounding errors.
2. Each expense is split equally. Leftover paise go to the first people in the list.
3. Balance = total paid − total owed. Positive means the person is owed money.
4. Greedy matching: the biggest debtor pays the biggest creditor until everyone is at zero.

## Setup and run
Needs Node 20+ and MongoDB (local or Atlas).

```bash
cd server
npm install
cp .env.example .env   # then set your MongoDB connection string
npm run dev
```

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Run tests with `npm test` inside `server`.

## Known limitations
- Equal splits only, single currency (₹)
- No login
- Member names must be unique within a trip
- Unticking an old payment recalculates suggestions, so line order can change
- Greedy matching does not always give the mathematically smallest number of payments

## AI development experience (Code0)
I used Code0 as an AI pair programmer inside my editor. It could read the workspace, search code, run shell commands, edit files and run tests, and it had a dedicated test-writing agent. I used it mainly to understand logic, write tests and find edge cases, and I reviewed and verified every change myself.

**What worked well**
- It inspected the actual routes, models and tests before answering, so suggestions matched the code's conventions.
- It ran the test suite after editing, so I got results instead of untested code.

**Where I had to step in**
- It needed the project folder path (it first found an empty scratch workspace).
- It flagged that the folder had no Git metadata, so I set up version control.
- Its first answer about settlement was generic, so I pointed it at the real function.

### Task 1: Understanding the settlement algorithm
**How it helped:** Explained the settle function step by step with an example: A is owed ₹6000, B owes ₹1500 and C owes ₹4500, giving 2 payments.

**Verified:** I calculated the balances by hand and compared them with `settle.js`.

**Outcome:** Both gave 2 payments (B pays A ₹1500, C pays A ₹4500), and I can explain the logic.

![Task 1](docs/screenshots/task-1.jpg)

### Task 2: Writing unit tests
**How it helped:** The Test Writer agent added `node:test` cases in `server/tests/settle.test.js` for `splitEqually` (100 among 3, and a single person) and `getBalances` with a partial payment.

**Verified:** I ran `npm test` and checked the expected values by hand.

**Outcome:** All 8 tests passed.

![Task 2](docs/screenshots/task-2.jpg)

### Task 3: Edge cases and bug hunting
**How it helped:** Reviewed the create-trip and add-expense routes and suggested three probes: case-variant names (Alice vs alice), a 101-character description (model limit 100, no form limit) and ₹0.01 split three ways.

**Verified:** I tried "Alice, alice", a 101-character description and ₹0.01 shared by three people.

**Outcome:**  Alice/alice was initially accepted, so I added a case-insensitive check. The long description was rejected. The ₹0.01 went to the first sharer, so no money was lost.

![Unique names](docs/screenshots/task-3-same-name.jpg)
![Unique names-lowercase](docs/screenshots/task-3-same-names-lower.jpg)
![Description limit](docs/screenshots/task-3-length.jpg)
![One paisa split](docs/screenshots/task-3-split.jpg)



### Task 4: Building a feature end to end
**How it helped:** Added `PATCH /api/trips/:id/expenses/:expenseId`, reusing the POST validation and returning recalculated balances and settlements, with tests for success, validation failures and missing trips or expenses.

**Verified:** I ran `npm test` and sent PATCH requests with valid data, a negative amount and a made-up expense ID.

**Outcome:** The suite grew from 8 to 15 passing tests, using stubbed model reads so MongoDB isn't required. Valid edits updated the balances, and invalid requests returned errors.

![Task 4](docs/screenshots/task-4.jpg)
