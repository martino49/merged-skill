'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SKILL_DIR = path.join(__dirname, '..', 'skills', 'tastecheck');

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
}

module.exports = { readSkillMeta };