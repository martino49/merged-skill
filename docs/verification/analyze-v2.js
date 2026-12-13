const fs = require('fs');

// Helper to extract rule IDs from tastecheck JSON
function extractTastecheckIds(json) {
  return [...new Set(json.findings.map(f => f.rule))].sort();
}

// Helper to extract rule IDs from impeccable JSON
function extractImpeccableIds(json) {
  return [...new Set(json.map(f => f.antipattern))].sort();
}

// Load all files
const files = {
  'repo-source': {
    tastecheck: JSON.parse(fs.readFileSync('docs/verification/v2-repo-source.tastecheck.json', 'utf8')),
    impeccable: JSON.parse(fs.readFileSync('docs/verification/v2-repo-source.impeccable.json', 'utf8')),
  },
  'repo-source-include-tests': {
    tastecheck: JSON.parse(fs.readFileSync('docs/verification/v2-repo-source-include-tests.tastecheck.json', 'utf8')),
    impeccable: JSON.parse(fs.readFileSync('docs/verification/v2-repo-source.impeccable.json', 'utf8')),
  },
  'slop': {
    tastecheck: JSON.parse(fs.readFileSync('docs/verification/v2-slop.tastecheck.json', 'utf8')),
    impeccable: JSON.parse(fs.readFileSync('docs/verification/v2-slop.impeccable.json', 'utf8')),
  },
  'clean': {
    tastecheck: JSON.parse(fs.readFileSync('docs/verification/v2-clean.tastecheck.json', 'utf8')),
    impeccable: JSON.parse(fs.readFileSync('docs/verification/v2-clean.impeccable.json', 'utf8')),
  },
  'port-fixtures': {
    tastecheck: JSON.parse(fs.readFileSync('docs/verification/v2-port-fixtures.tastecheck.json', 'utf8')),
    impeccable: JSON.parse(fs.readFileSync('docs/verification/v2-port-fixtures.impeccable.json', 'utf8')),
  },
};

console.log('| Target | tastecheck IDs | impeccable IDs | Superset | Notes |');
console.log('|---|---|---|---|---|');

for (const [target, data] of Object.entries(files)) {
  const tcIds = extractTastecheckIds(data.tastecheck);
  const impIds = extractImpeccableIds(data.impeccable);

  // Check superset: every impeccable ID should be in tastecheck
  const missing = impIds.filter(id => !tcIds.includes(id));
  const superset = missing.length === 0 ? 'yes' : 'no';
  const notes = missing.length > 0 ? 'Missing in tastecheck: ' + missing.join(', ') : '';

  console.log('| ' + target + ' | ' + tcIds.length + ' (' + tcIds.join(', ') + ') | ' + impIds.length + ' (' + impIds.join(', ') + ') | ' + superset + ' | ' + notes + ' |');
}

// Also print detailed counts per target
console.log('\n\n## Detailed counts per target\n');
for (const [target, data] of Object.entries(files)) {
  const tcIds = extractTastecheckIds(data.tastecheck);
  const impIds = extractImpeccableIds(data.impeccable);
  console.log('### ' + target);
  console.log('- Files scanned (tastecheck): ' + data.tastecheck.filesScanned);
  console.log('- Findings (tastecheck): ' + data.tastecheck.findings.length);
  console.log('- Distinct rule IDs (tastecheck): ' + tcIds.length);
  console.log('- Findings (impeccable): ' + data.impeccable.length);
  console.log('- Distinct rule IDs (impeccable): ' + impIds.length);
  console.log('');
}

// Registry counts
const tcRegistry = JSON.parse(fs.readFileSync('docs/verification/v2-tastecheck-registry.json', 'utf8'));
const impCatalog = JSON.parse(fs.readFileSync('docs/verification/v2-impeccable-rule-catalog.json', 'utf8'));

console.log('## Registry counts\n');
console.log('tastecheck registry: ' + tcRegistry.length + ' total rules');
// All rules in the registry are implemented: ported rules have implemented: true, fork rules lack the field entirely (all implemented), browser-dependent rules have implemented: true + browserDependent: true
const tcImplemented = tcRegistry.filter(r => r.implemented !== false).length;
const tcTodo = tcRegistry.length - tcImplemented;
console.log('- Implemented: ' + tcImplemented);
console.log('- TODO: ' + tcTodo);
console.log('impeccable catalog: ' + impCatalog.length + ' rules');