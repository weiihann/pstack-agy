import { readFile, readdir, stat } from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const skillsRoot = join(root, "skills");
const agentsRoot = join(root, "agents");

const requiredSkills = new Set([
  "architect",
  "arena",
  "automate-me",
  "blast-radius",
  "bro",
  "create-verification-skill",
  "figure-it-out",
  "how",
  "interrogate",
  "maintain-verification-skill",
  "no-comments",
  "no-prose",
  "orchestrate-agy",
  "poteto-help",
  "poteto-mode",
  "pstack-agy",
  "recall",
  "reflect",
  "setup-pstack",
  "show-me-your-work",
  "swarm",
  "tdd",
  "teach",
  "technical-writing",
  "typescript-best-practices",
  "unslop",
  "why",
  "reproduce-and-fix-issues",
  "setup-benny",
  "triage-issue-reports",
  "principle-boundary-discipline",
  "principle-build-the-lever",
  "principle-encode-lessons-in-structure",
  "principle-exhaust-the-design-space",
  "principle-experience-first",
  "principle-fix-root-causes",
  "principle-foundational-thinking",
  "principle-guard-the-context-window",
  "principle-laziness-protocol",
  "principle-make-operations-idempotent",
  "principle-migrate-callers-then-delete-legacy-apis",
  "principle-minimize-reader-load",
  "principle-model-the-domain",
  "principle-never-block-on-the-human",
  "principle-outcome-oriented-execution",
  "principle-prove-it-works",
  "principle-redesign-from-first-principles",
  "principle-separate-before-serializing-shared-state",
  "principle-sequence-verifiable-units",
  "principle-subtract-before-you-add",
  "principle-type-system-discipline",
  "rust-best-practices",
]);

const requiredAgents = new Set([
  "poteto-agent",
  "designer",
  "reviewer",
  "security-reviewer",
  "librarian",
  "synthesizer",
  "pstack-explorer",
  "comment-sicko",
]);

const readOnlyAgents = new Set([
  "reviewer",
  "security-reviewer",
  "librarian",
  "synthesizer",
  "pstack-explorer",
  "comment-sicko",
]);

const validAgentModels = new Set(["inherit", "flash_lite", "flash", "pro"]);
const validAgentTools = new Set([
  "read_file",
  "edit_file",
  "write_file",
  "run_command",
  "search_web",
  "send_message",
  "manage_task",
]);

const failures = [];

function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/u);
  if (!match) return { frontmatter: "", body: source };
  return { frontmatter: match[1], body: match[2] };
}

const skillDirs = (await readdir(skillsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

for (const name of skillDirs) {
  const path = join(skillsRoot, name, "SKILL.md");
  try {
    const source = await readFile(path, "utf8");
    const { frontmatter, body } = parseFrontmatter(source);
    const fmName = frontmatter.match(/^name:\s*["']?([^"'\r\n]+)["']?/mu)?.[1]?.trim();
    if (!fmName) {
      failures.push(`${relative(root, path)} is missing frontmatter name`);
    } else if (fmName !== name) {
      failures.push(`${relative(root, path)} frontmatter name "${fmName}" does not match folder "${name}"`);
    }
    if (!/^description:\s*\S+/mu.test(frontmatter)) {
      failures.push(`${relative(root, path)} is missing frontmatter description`);
    }
    if (Buffer.byteLength(body, "utf8") > 24000) {
      failures.push(`${relative(root, path)} body exceeds 24,000 bytes`);
    }
  } catch {
    failures.push(`missing ${relative(root, path)}`);
  }
}

for (const name of requiredSkills) {
  if (!skillDirs.includes(name)) {
    failures.push(`missing required skill skills/${name}/SKILL.md`);
  }
}

const agentFiles = (await readdir(agentsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
  .map((entry) => entry.name);

const foundAgents = new Set();
for (const filename of agentFiles) {
  const expectedName = basename(filename, ".md");
  foundAgents.add(expectedName);
  const path = join(agentsRoot, filename);
  const source = await readFile(path, "utf8");
  const { frontmatter } = parseFrontmatter(source);
  const fmName = frontmatter.match(/^name:\s*["']?([^"'\r\n]+)["']?/mu)?.[1]?.trim();
  const fmModel = frontmatter.match(/^model:\s*["']?([^"'\r\n]+)["']?/mu)?.[1]?.trim();
  if (fmName !== expectedName) {
    failures.push(`${relative(root, path)} frontmatter name "${fmName}" does not match filename "${expectedName}"`);
  }
  if (!/^description:\s*\S+/mu.test(frontmatter)) {
    failures.push(`${relative(root, path)} is missing frontmatter description`);
  }
  if (!/^subagent:\s*true$/mu.test(frontmatter)) {
    failures.push(`${relative(root, path)} must set subagent: true`);
  }
  if (!fmModel || !validAgentModels.has(fmModel)) {
    failures.push(`${relative(root, path)} has invalid model tier "${fmModel}"`);
  }
  const toolsBlock = frontmatter.match(/^tools:\r?\n((?:[ \t]+-[ \t]+\S+\r?\n?)+)/mu)?.[1] ?? "";
  const tools = [...toolsBlock.matchAll(/^[ \t]+-[ \t]+(\S+)/gmu)].map((m) => m[1]);
  if (tools.length === 0) {
    failures.push(`${relative(root, path)} must declare an explicit tools allowlist`);
  }
  for (const tool of tools) {
    if (!validAgentTools.has(tool)) {
      failures.push(`${relative(root, path)} declares unsupported Antigravity tool "${tool}"`);
    }
    if (readOnlyAgents.has(expectedName) && (tool === "edit_file" || tool === "write_file")) {
      failures.push(`${relative(root, path)} is read-only and must not declare "${tool}"`);
    }
  }
}

for (const name of requiredAgents) {
  if (!foundAgents.has(name)) {
    failures.push(`missing required agent agents/${name}.md`);
  }
}

const markdownFiles = [];
const collect = async (directory) => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else if (entry.name.endsWith(".md")) markdownFiles.push(path);
  }
};
await collect(skillsRoot);
await collect(agentsRoot);

for (const path of markdownFiles) {
  const source = await readFile(path, "utf8");
  for (const match of source.matchAll(/\]\(([^)#][^)]*)\)/gu)) {
    const target = match[1].split("#", 1)[0];
    if (target === "" || /^[a-z]+[0-9]*$/u.test(target)) continue;
    if (
      target.startsWith("http://") ||
      target.startsWith("https://")
    ) continue;
    const targetPath = resolve(path, "..", target);
    try {
      await stat(targetPath);
    } catch {
      failures.push(`${relative(root, path)} references missing ${target}`);
    }
  }
}

for (const path of [
  join(root, "plugin.json"),
  join(root, "package.json"),
  join(root, "upstream.lock.json"),
]) {
  try {
    JSON.parse(await readFile(path, "utf8"));
  } catch {
    failures.push(`${relative(root, path)} is not valid JSON`);
  }
}

try {
  const pluginManifest = JSON.parse(
    await readFile(join(root, "plugin.json"), "utf8"),
  );
  if (pluginManifest.name !== "pstack-agy") {
    failures.push("plugin.json does not use the pstack-agy plugin name");
  }
  if (!pluginManifest.displayName || !pluginManifest.version || !pluginManifest.description) {
    failures.push("plugin.json is missing required displayName, version, or description");
  }
  if (!pluginManifest.logo) {
    failures.push("plugin.json is missing logo");
  } else {
    try {
      await stat(join(root, pluginManifest.logo));
    } catch {
      failures.push(`plugin.json logo does not exist: ${pluginManifest.logo}`);
    }
  }
  if (!Array.isArray(pluginManifest.suggestedPrompts) || pluginManifest.suggestedPrompts.length === 0 || pluginManifest.suggestedPrompts.length > 3) {
    failures.push("plugin.json suggestedPrompts must have 1 to 3 entries");
  }

  const packageManifest = JSON.parse(
    await readFile(join(root, "package.json"), "utf8"),
  );
  const requiredKeywords = ["pstack", "agent-skills", "coding-agent", "antigravity"];
  if (packageManifest.name !== "pstack-agy") {
    failures.push("package.json does not use the pstack-agy package name");
  }
  if (requiredKeywords.some((keyword) => !packageManifest.keywords?.includes(keyword))) {
    failures.push("package.json is missing discoverability keywords");
  }

  const upstreamLock = JSON.parse(
    await readFile(join(root, "upstream.lock.json"), "utf8"),
  );
  if (
    upstreamLock.repository !== "https://github.com/cursor/plugins.git" ||
    upstreamLock.ref !== "main" ||
    !/^[0-9a-f]{40}$/u.test(upstreamLock.commit) ||
    !Array.isArray(upstreamLock.sourceRoots) ||
    !upstreamLock.protectedPrefixes?.includes("skills/pstack-agy/")
  ) {
    failures.push("upstream.lock.json is missing an authoritative pinned source or pstack-agy protection");
  }
} catch {
  // JSON parse errors above already report the issue.
}

const forbidden = [
  "~/.cursor/",
  ".cursor/skills/",
  ".cursor/plugins/",
  "subagent_type:",
  "AskQuestion",
  'environment: "cloud"',
  "claude-fable-5-thinking-max",
  "gpt-5.6-sol-max",
  "grok-4.6-fast-xhigh",
  "claude-opus-5-thinking-xhigh",
  "pstack-omp",
  "orchestrate-omp",
  "skill://",
  "/skill:",
  "agent://",
  "history://",
  "proc://",
  "omp install",
];

for (const path of markdownFiles) {
  const source = await readFile(path, "utf8");
  for (const token of forbidden) {
    if (source.includes(token)) {
      failures.push(`${relative(root, path)} contains forbidden runtime binding ${token}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `verified ${skillDirs.length} skill directories, ${agentFiles.length} custom agents, and ${markdownFiles.length} markdown files`,
  );
}
