/* Python-Unittests des Feedabrufs der lokalen Brücke (tests/terminal_feeds_test.py) im Standardlauf; nur ein lokaler TLS-Server. */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const r = spawnSync('python3', ['-I', path.join(__dirname, 'terminal_feeds_test.py')], { encoding: 'utf8' });
process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '');
if (r.status !== 0) { console.error('FEHLER: meldungen-bruecke'); process.exit(1); }
console.log('OK: meldungen-bruecke (Python-Unittests des Feedabrufs)');
