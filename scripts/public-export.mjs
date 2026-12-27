// Makes the public copy of Lumen Forge: the files of this repo's HEAD, without its history,
// committed in a separate repo beside this one (../lumen-forge-public, or PUBLIC_DIR).
//
//   npm run public:export                     # export and commit; pushing is a separate step
//   PUBLIC_NAME="…" PUBLIC_EMAIL="…" npm run public:export   # the first run, which creates the repo
//
// This repo's history must never go public: its commits carry a personal email address. So the
// public repo gets plain snapshots, committed under GitHub's noreply address, and the export
// refuses to commit if that address isn't a noreply one or if this repo's own email turns up in
// any exported file. Left out: manual/windows-shots/ (personal details there are only pixelated;
// the manual builds without them).

import { execFileSync, execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dest = resolve(process.env.PUBLIC_DIR ?? join(root, "..", "lumen-forge-public"));
const LEAVE_OUT = ["manual/windows-shots"];

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const tryGit = (cwd, ...args) => { try { return git(cwd, ...args); } catch { return ""; } };
const fail = (why) => { console.error(`public:export: ${why}`); process.exit(1); };

if (dest === root || dest.startsWith(root + "\\") || dest.startsWith(root + "/")) fail("the public copy must live outside this repo");

// The public repo, created on the first run.
if (!existsSync(join(dest, ".git"))) {
  const { PUBLIC_NAME: name, PUBLIC_EMAIL: email } = process.env;
  if (!name || !email) fail(`${dest} isn't a repo yet: set PUBLIC_NAME and PUBLIC_EMAIL for the first run`);
  mkdirSync(dest, { recursive: true });
  git(dest, "init", "-q", "-b", "main");
  git(dest, "config", "user.name", name);
  git(dest, "config", "user.email", email);
}
const email = tryGit(dest, "config", "user.email");
if (!/@users\.noreply\.github\.com$/i.test(email)) fail(`the public repo's user.email (${email || "none"}) must be a GitHub noreply address`);
const privateEmail = tryGit(root, "config", "user.email");

// Empty it (all but .git), so files deleted here disappear there too, then unpack HEAD into it.
for (const name of readdirSync(dest)) if (name !== ".git") rmSync(join(dest, name), { recursive: true, force: true });
execSync(`git archive --format=tar HEAD | tar -x -f - -C "${dest.replace(/\\/g, "/")}"`, { cwd: root, stdio: ["ignore", "inherit", "inherit"], shell: true });
for (const p of LEAVE_OUT) rmSync(join(dest, p), { recursive: true, force: true });

// No exported file may hold this repo's email.
if (privateEmail) {
  const needle = privateEmail.toLowerCase();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === ".git") continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (readFileSync(p).toString("latin1").toLowerCase().includes(needle)) fail(`${p} holds the private email; nothing was committed`);
    }
  };
  walk(dest);
}

git(dest, "add", "-A");
if (!tryGit(dest, "status", "--porcelain")) { console.log(`public:export: ${dest} already matches HEAD; nothing to commit`); process.exit(0); }
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const day = git(root, "log", "-1", "--format=%ad", "--date=short");
const message = `Lumen Forge ${version}, as of ${day}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`;
execFileSync("git", ["commit", "-q", "-F", "-"], { cwd: dest, input: message });
console.log(`public:export: committed in ${dest}: ${git(dest, "log", "-1", "--format=%h %s")}`);
console.log(`  files: ${git(dest, "ls-files").split("\n").length}; author: ${git(dest, "log", "-1", "--format=%an <%ae>")}`);
console.log("  push it yourself when it looks right: git -C <that folder> push");
