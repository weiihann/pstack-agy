import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmod, mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";

import { isProtectedPath, normalizeContent } from "./sync-upstream.mjs";

test("normalization removes supported Cursor runtime bindings", () => {
  const source = [
    "config: ~/.cursor/rules/pstack-models.mdc",
    "agent: Task subagent",
    "question: AskQuestion",
    "model: claude-fable-5-thinking-max",
  ].join("\n");

  const normalized = normalizeContent(source);

  assert.doesNotMatch(normalized, /~\/\.cursor\/|AskQuestion|claude-fable/u);
  assert.match(normalized, /\$PSTACK_CONFIG/u);
  assert.match(normalized, /subagent runner/u);
  assert.match(normalized, /ask_question/u);
});

test("protected paths remain outside automatic upstream ownership", () => {
  assert.equal(isProtectedPath("skills/poteto-mode/SKILL.md"), true);
  assert.equal(isProtectedPath("skills/pstack-agy/SKILL.md"), true);
  assert.equal(isProtectedPath("skills/orchestrate-agy/SKILL.md"), true);
  assert.equal(isProtectedPath("skills/how/SKILL.md"), true);
  assert.equal(isProtectedPath("skills/arena/SKILL.md"), true);
  assert.equal(isProtectedPath("skills/why/references/sources/slack.md"), false);
});

test("apply updates an upstream-owned file, preserves executable bits, and advances the lock", async () => {
  const fixture = await mkdtemp(join(tmpdir(), "pstack-agy-sync-test-"));
  const source = join(fixture, "source");
  const target = join(fixture, "target");
  try {
    await mkdir(join(source, "pstack/skills/blast-radius"), { recursive: true });
    await mkdir(
      join(source, "pstack/automations/benny/skills/setup-benny"),
      { recursive: true },
    );
    await mkdir(join(target, "skills"), { recursive: true });
    await writeFile(
      join(source, "pstack/skills/blast-radius/SKILL.md"),
      "---\nname: blast-radius\ndescription: source\n---\nagent: Task subagent\n",
    );
    await writeFile(
      join(source, "pstack/automations/benny/skills/setup-benny/SKILL.md"),
      "---\nname: setup-benny\ndescription: protected\n---\n",
    );
    execFileSync("git", ["init", "-q", "-b", "main"], { cwd: source });
    execFileSync("git", ["config", "user.email", "test@example.invalid"], { cwd: source });
    execFileSync("git", ["config", "user.name", "pstack test"], { cwd: source });
    execFileSync("git", ["add", "."], { cwd: source });
    execFileSync("git", ["commit", "-q", "-m", "baseline"], { cwd: source });
    const baseline = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: source,
      encoding: "utf8",
    }).trim();

    await writeFile(
      join(source, "pstack/skills/blast-radius/SKILL.md"),
      "---\nname: blast-radius\ndescription: updated\n---\nagent: Task subagent\n",
    );
    await mkdir(join(source, "pstack/skills/blast-radius/scripts"), { recursive: true });
    await writeFile(join(source, "pstack/skills/blast-radius/scripts/run"), "#!/bin/sh\n");
    await chmod(join(source, "pstack/skills/blast-radius/scripts/run"), 0o755);
    await mkdir(join(target, "skills/blast-radius/scripts"), { recursive: true });
    await writeFile(join(target, "skills/blast-radius/scripts/run"), "#!/bin/sh\n", { mode: 0o644 });
    execFileSync("git", ["add", "."], { cwd: source });
    execFileSync("git", ["commit", "-q", "-m", "update"], { cwd: source });

    await writeFile(
      join(target, "upstream.lock.json"),
      `${JSON.stringify({
        repository: "local",
        ref: "main",
        path: "pstack",
        commit: baseline,
        protectedPrefixes: [],
        protectedPaths: ["skills/setup-benny/SKILL.md"],
        sourceRoots: [
          { source: "pstack/skills", destination: "skills" },
          { source: "pstack/automations/benny/skills", destination: "skills" },
        ],
      })}\n`,
    );

    execFileSync(
      process.execPath,
      [join(process.cwd(), "scripts/sync-upstream.mjs"), "--apply", "--source", source],
      { cwd: target, env: { ...process.env, PSTACK_SYNC_ROOT: target } },
    );

    const synced = await readFile(
      join(target, "skills/blast-radius/SKILL.md"),
      "utf8",
    );
    assert.match(synced, /subagent runner/u);
    const runMode = (await stat(join(target, "skills/blast-radius/scripts/run"))).mode;
    assert.equal(runMode & 0o111, 0o111);
    const lock = JSON.parse(await readFile(join(target, "upstream.lock.json"), "utf8"));
    assert.notEqual(lock.commit, baseline);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("apply fails closed with exit code 2 when upstream modifies a protected file", async () => {
  const fixture = await mkdtemp(join(tmpdir(), "pstack-agy-sync-conflict-"));
  const source = join(fixture, "source");
  const target = join(fixture, "target");
  try {
    await mkdir(join(source, "pstack/skills/how"), { recursive: true });
    await mkdir(join(target, "skills/how"), { recursive: true });
    await writeFile(
      join(source, "pstack/skills/how/SKILL.md"),
      "---\nname: how\ndescription: v1\n---\n",
    );
    await writeFile(
      join(target, "skills/how/SKILL.md"),
      "---\nname: how\ndescription: local adapted\n---\n",
    );
    execFileSync("git", ["init", "-q", "-b", "main"], { cwd: source });
    execFileSync("git", ["config", "user.email", "test@example.invalid"], { cwd: source });
    execFileSync("git", ["config", "user.name", "pstack test"], { cwd: source });
    execFileSync("git", ["add", "."], { cwd: source });
    execFileSync("git", ["commit", "-q", "-m", "baseline"], { cwd: source });
    const baseline = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: source,
      encoding: "utf8",
    }).trim();

    await writeFile(
      join(source, "pstack/skills/how/SKILL.md"),
      "---\nname: how\ndescription: v2\n---\n",
    );
    execFileSync("git", ["add", "."], { cwd: source });
    execFileSync("git", ["commit", "-q", "-m", "change protected"], { cwd: source });

    await writeFile(
      join(target, "upstream.lock.json"),
      `${JSON.stringify({
        repository: "local",
        ref: "main",
        path: "pstack",
        commit: baseline,
        protectedPrefixes: [],
        protectedPaths: ["skills/how/SKILL.md"],
        sourceRoots: [{ source: "pstack/skills", destination: "skills" }],
      })}\n`,
    );

    let exitCode = 0;
    try {
      execFileSync(
        process.execPath,
        [join(process.cwd(), "scripts/sync-upstream.mjs"), "--apply", "--source", source],
        { cwd: target, env: { ...process.env, PSTACK_SYNC_ROOT: target }, stdio: "pipe" },
      );
    } catch (error) {
      exitCode = error.status;
    }

    assert.equal(exitCode, 2);
    const localContent = await readFile(join(target, "skills/how/SKILL.md"), "utf8");
    assert.match(localContent, /local adapted/u);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
