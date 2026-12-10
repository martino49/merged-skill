'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SKILL_DIR = path.join(__dirname, '..', 'skills', 'tastecheck');

function parseFrontmatter(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0].trim() !== '---') return {};
  const meta = {};
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') break;
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    let value = match[2].trim();
    const quoted = /^"(.*)"$/.exec(value);
    if (quoted) value = quoted[1];
    meta[match[1]] = value;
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
    assert.match(description.toLowerCase(), /use when/);
  });

  test('description names the AI-generated trigger', () => {
    const { description } = readSkillMeta(SKILL_DIR);
    assert.match(description, /ai-generated/i);
  });

  test('description covers at least two platform families', () => {
    const { description } = readSkillMeta(SKILL_DIR);
    const stacks = ['SwiftUI', 'Jetpack Compose', 'Flutter', 'React Native'];
    const mentioned = stacks.filter((stack) => description.includes(stack));
    assert.ok(
      mentioned.length >= 2,
      `expected >= 2 native stacks, found: ${mentioned.join(', ') || 'none'}`,
    );
    assert.match(description, /web/i);
  });

  test('skill layout exists', () => {
    assert.ok(fs.statSync(path.join(SKILL_DIR, 'reference')).isDirectory());
    assert.ok(fs.statSync(path.join(SKILL_DIR, 'scripts')).isDirectory());
  });
}

module.exports = { readSkillMeta };