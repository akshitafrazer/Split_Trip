# Split-Trip
Friends log shared trip expenses. The app calculates who owes whom and settles up in the fewest payments.

## Features
- Create trips with a list of people
- Add expenses: who paid and who shared it (equal split)
- Live balances, per person
- Payment checklist: tick a suggested payment to mark it paid (balances update, untick to undo)
- Boarding-pass style interface with automatic dark mode
- Settle-up suggestions (at most people - 1 payments)
- Delete expenses and trips, with validation and error messages

## Technologies
MongoDB, Express, React (Vite), Node.js

## Architecture
React -> /api/trips (Express routes) -> Mongoose `Trip` model (expenses embedded) -> MongoDB.
Money logic lives in `server/utils/settle.js`, kept separate so it can be unit tested.

## How settle-up works
1. All amounts are stored in whole cents (integers) to avoid rounding errors.
2. Each expense is split equally. Leftover cents go to the first people in the list.
3. Balance = total paid minus total owed. Positive means owed money.
4. Greedy matching: the biggest debtor pays the biggest creditor until everyone is at zero.

## Setup and run
Needs Node 20+ and MongoDB (local or Atlas).

    cd server && npm install && cp .env.example .env && npm run dev
    cd client && npm install && npm run dev   # second terminal

Open http://localhost:5173. Run tests with `npm test` inside `server`.

## Known limitations
Equal splits only. Unticking an old payment recalculates suggestions, so line order can change. No login. Member names must be unique within a trip. Single currency (₹).

## AI development experience (Code0)
I used Code0 as an AI pair programmer inside my editor. It could read the workspace, search the code, run shell commands, edit files, and run the tests, and it also had a dedicated test-writing agent. I used it mainly to understand logic, write tests, and find edge cases, and I reviewed and verified every change myself.

What worked well:

It inspected the actual routes, models, and existing tests before answering, so suggestions matched the code's conventions.
It ran the test suite after editing, so I got results instead of untested code.

Where I had to step in:

Code0 needed the project folder path before it could work (it first found an empty scratch workspace).
It flagged that the folder had no Git metadata, so I set up version control properly.
Its first answer to my settlement question was generic, so I pointed it at the real function.

Specific Tasks

Task 1: Understanding the settlement algorithm: asked it to explain the settle function step by step and walk through A owed ₹6000, B owing ₹1500 and C owing ₹4500, and why that gives the fewest payments (2, one per debtor).
![Task 1](Task 1.png) 
![Task 1](image-7.png)
Task 2
Writing unit tests: used the Test Writer agent to add node:test cases in server/tests/settle.test.js for splitEqually (100 among 3 people, and a single person) and getBalances with a partial recorded payment. All 8 tests pass.
![Task 2](image-6.png)

Task 3
Edge-case and bug hunting: asked it to review the create-trip and add-expense routes; it found three things to probe: case-variant member names (Alice vs alice), a 101-character description (model limit 100, no form limit), and a ₹0.01 split among three people (rounding).
![Task 3 resilts](image-5.png)

Task 4
Building a feature end to end: asked Code0 to add a PATCH /api/trips/:id/expenses/:expenseId route to edit an expense's description and amount, reusing the POST route's validation and returning the trip with recalculated balances and settlements. Code0 read the existing routes and tests, delegated test planning to its Test Writer sub-agent, implemented the handler, and added route tests for successful edits, validation failures, and missing trips or expenses. The suite grew from 8 to 15 passing tests, using stubbed model reads so MongoDB isn't required.
