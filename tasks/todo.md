# Tasks

- [x] Task 1: Define the single-database architecture
  - Acceptance: Bun, one GitHub Secret, public-repository limitation, and safe
    PostgreSQL connection requirements are documented.
  - Verify: Review `SPEC.md` and `tasks/plan.md`.
  - Files: `SPEC.md`, `tasks/plan.md`, `tasks/todo.md`

- [x] Task 2: Bootstrap the Bun project through a failing configuration test
  - Acceptance: Invalid or unsafe database URLs are rejected without I/O.
  - Verify: `bun test` fails before implementation and passes after it.
  - Files: `package.json`, `test/config.test.ts`, `src/config.ts`

- [x] Task 3: Implement and test one database keep-alive query
  - Acceptance: Exactly one read-only query runs and the client always closes.
  - Verify: `bun test`.
  - Files: `src/keep-alive.ts`, `test/keep-alive.test.ts`

- [x] Task 4: Add scheduled execution and operator documentation
  - Acceptance: Daily/manual workflow uses only the GitHub Secret; setup and
    public-repository limitations are documented.
  - Verify: Inspect workflow, run `bun test`, and run a secret scan over the diff.
  - Files: `.github/workflows/keep-alive.yml`, `README.md`, `.gitignore`
