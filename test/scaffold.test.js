'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SKILL_DIR = path.join(__dirname, '..', 'skills', 'tastecheck');
const PKG_JSON = path.join(__dirname, '..', 'package.json');
const CLI = path.join(SKILL_DIR, 'scripts', 'cli.js');

const BLOCK_SCALAR = /^[|>][+-]?$/;

function parseFrontmatter(text) {
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Error('SKILL.md starts with a BOM: the frontmatter must begin with ---');
  }
  const lines = text.split(/\r?\n/);
  if (lines[0].trim() !== '---') {
    throw new Error('SKILL.md is missing its leading --- frontmatter fence');
  }
  const meta = {};
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') break;
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();
    if (BLOCK_SCALAR.test(value)) {
      throw new Error(`frontmatter key "${key}" uses a YAML block scalar (| or >): not supported, use a single-line value`);
    }
    if (value === '') {
      throw new Error(`frontmatter key "${key}" has an empty value`);
    }
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }
  return meta;
}

function toCamelCase(key) {
  return key.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
}

function readSkillMeta(skillDir) {
  const text = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const meta = {};
  for (const [key, value] of Object.entries(parseFrontmatter(text))) {
    meta[toCamelCase(key)] = value;
  }
  return meta;
}

if (require.main === module) {
  test('SKILL.md declares the tastecheck frontmatter', () => {
    const meta = readSkillMeta(SKILL_DIR);
    assert.equal(meta.name, 'tastecheck');
    assert.ok(meta.description, 'description is present');
    assert.ok(meta.argumentHint, 'argument-hint is present');
  });

  test('description states when to load the skill, not just what it is', () => {
    const { description } = readSkillMeta(SKILL_DIR);
    assert.match(description.trim(), /^use when/i);
  });

  test('description names the AI-generated trigger', () => {
    const { description } = readSkillMeta(SKILL_DIR);
    assert.match(description, /ai-generated/i);
  });

  test('description names every native stack and the web', () => {
    const { description } = readSkillMeta(SKILL_DIR);
    for (const stack of ['SwiftUI', 'Jetpack Compose', 'Flutter', 'React Native']) {
      assert.ok(
        description.includes(stack),
        `expected description to name "${stack}" exactly`,
      );
    }
    assert.ok(description.includes('websites'), 'expected description to name websites');
    assert.match(description, /\bweb\b/i, 'expected description to name the web');
  });

  test('skill layout exists', () => {
    assert.ok(fs.statSync(path.join(SKILL_DIR, 'reference')).isDirectory());
    assert.ok(fs.statSync(path.join(SKILL_DIR, 'scripts')).isDirectory());
  });

  test('frontmatter parser rejects missing fences, BOM and block scalars', () => {
    assert.throws(() => parseFrontmatter('name: tastecheck\n'), /missing its leading ---/);
    assert.throws(() => parseFrontmatter('\uFEFF---\nname: tastecheck\n---\n'), /BOM/);
    assert.throws(
      () => parseFrontmatter('---\ndescription: |\n  multi line\n---\n'),
      /block scalar/,
    );
    assert.throws(
      () => parseFrontmatter('---\ndescription: >\n  folded\n---\n'),
      /block scalar/,
    );
  });

  test('frontmatter parser strips double and single quotes', () => {
    const meta = parseFrontmatter('---\nname: "tastecheck"\nalias: \'ui\'\n---\n');
    assert.equal(meta.name, 'tastecheck');
    assert.equal(meta.alias, 'ui');
  });

  // The version pin (Task V4-3).
  //
  // The skill folder ships on its own: an install, a zip, a vendored copy. Someone
  // holding only that folder has no package.json to ask which copy they have, so
  // SKILL.md's frontmatter carries the version for them. Two places then hold the
  // same fact - package.json's version and the frontmatter's - and the release
  // script (V4-4) rewrites both in one commit. A release with one bumped and the
  // other stale is the failure this hunts, so the two are held equal here, with
  // both file paths named on failure, and the front door's printed version is held
  // equal too: it is the surface a person actually reads a version off. The engine
  // keeps its own copy of it, because the engine is required without the root
  // package.json present (cli-contract.test.js pins that copy to package.json),
  // and this pins it to the frontmatter, so all three move together.

  test('SKILL.md carries the package version in its frontmatter', () => {
    const meta = readSkillMeta(SKILL_DIR);
    const pkg = JSON.parse(fs.readFileSync(PKG_JSON, 'utf8'));
    assert.equal(
      meta.version,
      pkg.version,
      `skills/tastecheck/SKILL.md's frontmatter version is ${JSON.stringify(meta.version)} and package.json's version is ${JSON.stringify(pkg.version)}: a release must rewrite both together`,
    );
  });

  test('the front door prints the same version the frontmatter carries', () => {
    const meta = readSkillMeta(SKILL_DIR);
    const run = spawnSync(process.execPath, [CLI, '--version'], { encoding: 'utf8' });
    assert.equal(run.status, 0, `tastecheck --version failed: ${run.stderr}`);
    assert.equal(
      run.stdout.trim(),
      meta.version,
      `tastecheck --version (printed by skills/tastecheck/scripts/engine/detect.js) prints ${JSON.stringify(run.stdout.trim())} but skills/tastecheck/SKILL.md declares ${JSON.stringify(meta.version)}: two version surfaces that disagree ship a release nobody can name`,
    );
  });

  test('SKILL.md states its version on exactly one line', () => {
    const text = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
    const lines = text.split(/\r?\n/).filter((line) => /^version:/.test(line));
    assert.equal(
      lines.length,
      1,
      `expected exactly one "version:" line in skills/tastecheck/SKILL.md for the release script to rewrite, found ${lines.length}: ${JSON.stringify(lines)}`,
    );
  });
}

module.exports = { readSkillMeta };