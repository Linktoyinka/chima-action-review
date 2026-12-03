# Chi Nexus action review (concept)

A review console for the account actions that Chi Nexus agents propose in customer support: refunds, payroll re-runs, tax form corrections, bank account and benefits changes.

Chi Nexus already performs actions on a customer's account and promises regulatory and data compliance. This adds the step a compliance team asks for: a policy decides which actions an agent may run on its own and which wait for a person, and the reviewer sees the agent's reasoning, its sources, and the run's cost and time against the process baseline before approving, editing or rejecting.

Next.js (App Router, static export), React, TypeScript, Vitest and Testing Library, Playwright.

Concept build. Sample data. Not affiliated with Chima.

## Run it

```
npm install
npm run dev        # http://localhost:4640
npm test           # Vitest
npm run build      # static export to out/
npm run test:e2e   # Playwright against the built app
```
