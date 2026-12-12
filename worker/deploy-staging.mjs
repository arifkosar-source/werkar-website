import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const branch = 'stage-4-project-management';
const worker = 'werkar-management-staging';
const databaseId = 'e54154b3-f3d0-4b86-8761-c1579933ff01';
const configPath = join(root, 'wrangler.staging.jsonc');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const db = config.d1_databases?.find(binding => binding.binding === 'DB');
const callback = 'https://werkar-management-staging.arifkosar.workers.dev/auth/google/callback';

if (config.name !== worker || db?.database_id !== databaseId || db.database_name !== worker ||
    config.workers_dev !== true || config.preview_urls !== false || config.routes?.length ||
    config.route || JSON.stringify(config.triggers?.crons) !== JSON.stringify(["* * * * *"]) ||
    config.vars?.JOB_QUEUE_ENABLED !== "true" ||
    !['/auth/google/*', '/api/*', '/management.html', '/management', '/management/']
      .every(path => config.assets?.run_worker_first?.includes(path))) {
  throw new Error('Wrangler configuration does not match the isolated WERKAR staging target.');
}

function runWrangler(args) {
  const npm = process.platform === 'win32' ? process.execPath : 'npm';
  const npmCli = process.platform === 'win32'
    ? [join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')]
    : [];
  const command = [
    ...npmCli, 'exec', '--yes', '--package=wrangler@4', '--', 'wrangler',
    '--config', configPath, ...args,
  ];
  const result = spawnSync(npm, command, {
    cwd: root, stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Wrangler command failed.');
}

const [mode, ...extra] = process.argv.slice(2);
if (extra.length || !['--check', '--deploy', '--deploy-build'].includes(mode)) {
  throw new Error('Choose --check, --deploy, or --deploy-build for Cloudflare Workers Builds.');
}

const temp = mkdtempSync(join(tmpdir(), 'werkar-staging-'));
try {
  // Include every local dependency referenced by management.html; never publish the private
  // management entry point through the public GitHub Pages workflow.
  const assets = join(temp, 'assets');
  mkdirSync(join(assets, 'js'), { recursive: true });
  mkdirSync(join(assets, 'images', 'flags'), { recursive: true });
  copyFileSync(join(root, 'management.html'), join(assets, 'management.html'));
  copyFileSync(join(root,'project-catalog.css'),join(assets,'project-catalog.css'));
  const catalogDir=join('images','project-catalog');
  mkdirSync(join(assets,catalogDir),{recursive:true});
  const cards=JSON.parse(readFileSync(join(root,'js','project-catalog-data.js'),'utf8').trim().replace(/^window\.werkarCatalog=/,'').replace(/;$/,''));
  for(const {id} of cards){
    if(!/^[a-z]+-\d+$/.test(id))throw Error('Invalid catalog image id');
    const photo=join(catalogDir,id+'.jpg');
    copyFileSync(join(root,photo),join(assets,photo));
  }
  const panelAssets = [
    'project-catalog.js','project-catalog-data.js','project-variants.js','order-costing.js','shipment-board.js','project-results.js',
    'management.js', 'management-help.js', 'management-help-data.js', 'management-cockpit.js', 'management-brand.js', 'management-export-expenses.js', 'management-export-costs.json', 'management-forms.js', 'management-forms.css',
    'management-form-data.js', 'management-form-certifications.json', 'management-form-phone.js', 'management-form-data.LICENSE.txt',
    'language-picker.js', 'language-picker.css',
  ];
  for (const file of panelAssets) {
    copyFileSync(join(root, 'js', file), join(assets, 'js', file));
  }
  for (const file of ['canada.svg', 'france.svg', 'germany.svg', 'turkey.svg']) {
    copyFileSync(join(root, 'images', 'flags', file), join(assets, 'images', 'flags', file));
  }
  mkdirSync(join(assets, 'images', 'brand'), { recursive: true });
  for (const file of ['werkar-logo-acik-yatay.svg','werkar-logo-koyu-yatay.svg','werkar-amblem-kare.svg']) {
    copyFileSync(join(root, 'images', 'brand', file), join(assets, 'images', 'brand', file));
  }
  const stagedAssets = ['--assets', assets];

  if (mode === '--check') {
    runWrangler(['deploy', ...stagedAssets, '--dry-run', '--outdir', join(temp, 'bundle')]);
  } else if (mode === '--deploy-build') {
    // Use the existing staging runtime bindings and secrets. D1 migrations are managed separately.
    runWrangler(['deploy', ...stagedAssets, '--keep-vars', '--var', 'AUTH_PROVIDER:google']);
  } else {
    const git = spawnSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' });
    if (git.status !== 0 || git.stdout.trim() !== branch) throw new Error('Check out the staging branch first.');
    const changes = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
    if (changes.status !== 0 || changes.stdout.trim()) throw new Error('Deploy from a clean staging checkout.');
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_BOOTSTRAP_ADMIN_EMAIL } = process.env;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw new Error('Staging Google OAuth credentials are required.');
    const vars = [
      '--var', 'AUTH_PROVIDER:google',
      '--var', 'GOOGLE_CLIENT_ID:' + GOOGLE_CLIENT_ID,
      '--var', 'GOOGLE_REDIRECT_URI:' + callback,
    ];
    if (GOOGLE_BOOTSTRAP_ADMIN_EMAIL) vars.push('--var', 'GOOGLE_BOOTSTRAP_ADMIN_EMAIL:' + GOOGLE_BOOTSTRAP_ADMIN_EMAIL);

    const secrets = join(temp, 'worker-secrets.json');
    writeFileSync(secrets, JSON.stringify({ GOOGLE_CLIENT_SECRET }), { mode: 0o600 });
    runWrangler(['deploy', ...stagedAssets, '--dry-run', '--outdir', join(temp, 'bundle'), ...vars]);
    runWrangler(['d1', 'migrations', 'apply', worker, '--remote']);
    runWrangler(['deploy', ...stagedAssets, ...vars, '--secrets-file', secrets]);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
