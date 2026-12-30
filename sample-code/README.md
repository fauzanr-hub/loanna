# Loan portal sample

How can an employee get a staff loan approved without walking a paper form from door to door?

This is a small, working sample of an answer: one web app with five pages, built with Google Apps Script and Google Sheets.

> **About this code.** It is a new sample, written for a portfolio. It follows the idea of a system that I designed and built at work, but it is not the code of that system. The names, rates, form questions and sheets here are made up.

## What it does

| Page | Question it answers | Code to read |
|---|---|---|
| Calculator | How much can I borrow? | [`Calculator.js`](src/Calculator.js) |
| Loan form | What do I need to fill in? | [`FormPlan.js`](src/FormPlan.js), [`SendForm.js`](src/SendForm.js) |
| Approval | Do both bosses say yes? | [`Approval.js`](src/Approval.js) |
| HR desk | What is the next step? | [`HrDesk.js`](src/HrDesk.js) |
| Status | Where is my loan? | [`Status.js`](src/Status.js) |

## How one loan moves

```mermaid
flowchart LR
  A[Calculator] --> B[Loan form]
  B -->|one click, eight jobs| C[First boss]
  C -->|yes| D[Second boss]
  D -->|yes| E[HR: up to seven steps]
  E --> F[Money paid]
  C -->|no| X[Stopped]
  D -->|no| X
```

One loan is one row in one sheet. The approval, HR and status pages all use that row, so nobody types it again.

## Five decisions worth a look

1. **The server decides who you are.** The approval code asks Google who is signed in. It never trusts a name sent by the browser. See `decide` in [`Approval.js`](src/Approval.js).
2. **The form is data, not code.** A part can say `onlyIf: { married: 'yes' }`. The page and the server read the same plan. See [`FormPlan.js`](src/FormPlan.js).
3. **Check first, save later.** The form is checked and both bosses are found before anything is saved. See `sendForm` in [`SendForm.js`](src/SendForm.js).
4. **A slow staff list is not an error.** The list can be a live import. The code waits and tries again before it gives up. See [`Bosses.js`](src/Bosses.js).
5. **A double click counts once.** Only one person can write at a time. See `oneAtATime_` in [`Table.js`](src/Table.js).

## Run the tests

You need Node.js 20 or newer. There is nothing to install.

```
npm test
```

The tests use a small stand-in for the Google services ([`fake-google.js`](tests/fake-google.js)), so they run on any computer.

## Try it in your own Google Workspace

1. Make an empty Google Sheet and an empty Drive folder.
2. Make an Apps Script project and copy the files from `src` into it. Name each page with its folder, such as `pages/form`. The [`clasp`](https://github.com/google/clasp) tool can do this for you.
3. Add three script properties:
   - `SHEET_ID`: the id of the sheet
   - `FOLDER_ID`: the id of the folder
   - `HR_TEAM`: the email addresses of the HR team, with commas between them
4. Run `setUpSample` once. Then replace the example people in the `Staff` sheet with test accounts from your own Workspace.
5. Deploy it as a web app that runs as you and is open to your organization. Open it with `?page=form`.

## Limits

- It is a sample, not a finished product. The tests cover the server code with stand-in services, not a live Google account.
- The sign-in check needs one Google Workspace organization. It does not work for visitors from outside.

Made by Fauzan Rachmansyah.
