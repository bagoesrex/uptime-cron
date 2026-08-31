import { describe, expect, test } from "bun:test";

type Workflow = {
  on?: {
    schedule?: Array<{ cron?: string }>;
    workflow_dispatch?: unknown;
    push?: unknown;
    pull_request?: unknown;
  };
  permissions?: { contents?: string };
  jobs?: Record<
    string,
    {
      'timeout-minutes'?: number;
      steps?: Array<{
        uses?: string;
        env?: Record<string, string>;
      }>;
    }
  >;
};

async function readWorkflow(path: string): Promise<Workflow> {
  const source = await Bun.file(path).text();
  return Bun.YAML.parse(source) as Workflow;
}

describe("GitHub Actions workflows", () => {
  test("runs the keep-alive every three days and manually with minimal permissions", async () => {
    const workflow = await readWorkflow(".github/workflows/keep-alive.yml");
    const pingJob = workflow.jobs?.ping;
    const keepAliveStep = pingJob?.steps?.at(-1);

    expect(workflow.on?.schedule).toEqual([{ cron: "37 2 */3 * *" }]);
    expect(workflow.on).toHaveProperty("workflow_dispatch");
    expect(workflow.permissions).toEqual({ contents: "read" });
    expect(pingJob?.['timeout-minutes']).toBe(5);
    expect(keepAliveStep?.env?.SUPABASE_DATABASE_URL).toBe(
      "${{ secrets.SUPABASE_DATABASE_URL }}",
    );
  });

  test("runs tests for changes to main", async () => {
    const workflow = await readWorkflow(".github/workflows/ci.yml");

    expect(workflow.on).toHaveProperty("push");
    expect(workflow.on).toHaveProperty("pull_request");
    expect(workflow.permissions).toEqual({ contents: "read" });
  });

  test("pins every external action to a full commit SHA", async () => {
    for (const path of [
      ".github/workflows/keep-alive.yml",
      ".github/workflows/ci.yml",
    ]) {
      const workflow = await readWorkflow(path);

      for (const job of Object.values(workflow.jobs ?? {})) {
        for (const step of job.steps ?? []) {
          if (step.uses) {
            expect(step.uses).toMatch(
              /^[a-z0-9_.-]+\/[a-z0-9_.-]+@[a-f0-9]{40}$/i,
            );
          }
        }
      }
    }
  });
});
