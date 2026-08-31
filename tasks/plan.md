# Implementation Plan: The Regret Wall Database Keep-Alive

## Overview

Build a dependency-free Bun command that validates one Supabase PostgreSQL URL,
runs a single read-only health query, and is invoked daily by GitHub Actions.

## Architecture Decisions

- Use `Bun.SQL` to avoid adding a PostgreSQL package and supply-chain surface.
- Keep URL validation separate from database I/O so security rules are unit tested.
- Inject the database client into the query function so tests never need a network.
- Store only `SUPABASE_DATABASE_URL` in GitHub Secrets.
- Use a public repository with an explicit warning about GitHub's 60-day
  scheduled-workflow inactivity rule.
- Prefer the Supavisor transaction pooler URL for the short-lived runner.

## Task List

### Phase 1: Foundation

- [ ] Update the approved specification for one database and Bun.
- [ ] Initialize Git on `main` and create an English Conventional Commit.
- [ ] Add the Bun project manifest and failing configuration tests.

### Checkpoint: Foundation

- [ ] The test suite fails for missing implementation, for the expected reason.
- [ ] No real credential exists in tracked files.

### Phase 2: Core Feature

- [ ] Implement strict Supabase PostgreSQL URL validation.
- [ ] Add failing keep-alive behavior tests.
- [ ] Implement the `SELECT 1` query and guaranteed connection cleanup.
- [ ] Add the scheduled/manual GitHub Actions workflow.

### Checkpoint: Core Feature

- [ ] `bun test` passes.
- [ ] The workflow references only a GitHub Secret.
- [ ] Errors cannot reveal the connection string.

### Phase 3: Documentation and Review

- [ ] Document password rotation, Supavisor setup, secret setup, and operation.
- [ ] Review the complete diff for correctness, security, and scope.
- [ ] Commit each completed increment with English Conventional Commits.

### Checkpoint: Complete

- [ ] All success criteria in `SPEC.md` are satisfied.
- [ ] The working tree is clean.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Exposed database password | High | Rotate before use; never copy it into the repository |
| Direct endpoint requires IPv6 | High | Use the Supavisor transaction pooler URL |
| Secret leaks into logs | High | Sanitize errors and never log config values |
| Public scheduled workflow is disabled | Medium | Document the 60-day rule and manual re-enable path |
| Supabase still pauses the project | Medium | Run daily; state clearly that this is not an SLA guarantee |

## Open Questions

- The final Supavisor URL is intentionally left for the repository owner to place
  directly into GitHub Secrets after rotating the database password.
