# Orbit Supply · Playwright practice

Write browser tests that pass on a working shop but catch four independent regressions.
This is a standalone repository template, not part of the course website.

**Mentor setup:** Copy the **contents** of this folder (including `.github/`, `.gitignore`
and `package-lock.json`, excluding ignored files) to the root of a separate GitHub
repository. Enable Actions and invite learners or accept forks. The nested workflow
does not run in the course repository. Use a fresh copy per learner if merging solutions.

## Start locally

Use Node.js 24 and npm. From the template root:

```sh
npm ci
npx playwright install chromium --only-shell
npm test
```

On Linux, use `npx playwright install --with-deps chromium --only-shell` if browser
system libraries are missing. `npm start` opens a local server for manual exploration
at http://127.0.0.1:4173. Stop it with Ctrl+C before testing; Playwright starts a fresh
server for each run. Reloading the page clears the cart.

## Your assignment

Read `tests/catalog.spec.js` and extend `tests/cart.spec.js` or add new `.spec.js`
files under `tests/`. The cart starter adds a Star pin before each test. Verify:

1. A Moon mug costs $20.00 and a Star pin costs $5.00. Adding the same product
   twice gives one line with quantity two and charges for both units.
2. Remove deletes the whole selected line and leaves other products intact.
3. Applying `ORBIT10` discounts the subtotal by 10%. An invalid code resets the discount.
4. Checkout confirms the order, clears the cart and discount, and disables Checkout
   until another item is added.

Use role or label locators and Playwright's auto-retrying `expect` assertions.
Check observable results, not just clicks. Avoid sleeps, conditional tests, inspecting
the variant, or changing the shop or grader.

## Grade and submit

Run `npm run grade`. The starter intentionally scores **0/4**. All tests must pass
on the healthy shop first. A failed baseline receives no grade. The same tests then
run against each regression separately. A failing assertion catches that variant
once, even if several tests fail. Red Playwright output on broken shops is expected.
Skipped tests, expected failures, timeouts and infrastructure errors invalidate a run.
Only **4/4** passes the grading command.

Create a branch in your practice copy, commit only your tests, push and open a pull
request. Fill in the PR template and request your mentor's review. Open **Checks →
Shop practice → Summary** for the score. Push fixes to the same branch to rerun CI.

**Mentor review:** Verify the diff is tests only, check locator stability, independent
setup and meaningful assertions, and ask the learner to explain a caught failure.
The score is feedback, not tamper-proof validation. Request changes or approve after
review; close rather than merge if sharing a common starter branch.
