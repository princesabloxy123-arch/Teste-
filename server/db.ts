import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.cwd());
const requestedDir = process.env.DATA_DIR ? process.env.DATA_DIR.trim() : 'data';
const resolvedCandidate = path.resolve(rootDir, requestedDir);
const dataDir = resolvedCandidate.startsWith(rootDir + path.sep)
  ? resolvedCandidate
  : path.join(rootDir, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const DB_FILE_PATH = path.join(dataDir, 'servidor.sqlite');

export const db = new Database(DB_FILE_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS site_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    domain TEXT NOT NULL,
    cname_target TEXT NOT NULL,
    server_ip TEXT NOT NULL,
    hosting_type TEXT NOT NULL,
    app_directory TEXT NOT NULL,
    port INTEGER NOT NULL,
    ssl_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS dns_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_type TEXT NOT NULL,
    host TEXT NOT NULL,
    value TEXT NOT NULL,
    ttl INTEGER NOT NULL DEFAULT 3600,
    notes TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS database_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Ativo',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS deploy_steps (
    step_key TEXT PRIMARY KEY,
    completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
`);

export function seedDefaultData(): void {
  const now = new Date().toISOString();
  const existingConfig = db.prepare('SELECT id FROM site_config WHERE id = 1').get();

  if (!existingConfig) {
    db.prepare(`
      INSERT INTO site_config (
        id, domain, cname_target, server_ip, hosting_type, app_directory, port, ssl_enabled, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'meudominio.com.br',
      'meudominio.com.br',
      '203.0.113.10',
      'vps_ip',
      '/var/www/meu-servidor',
      3000,
      1,
      now
    );
  }

  const dnsCount = db.prepare('SELECT COUNT(*) as total FROM dns_records').get() as { total: number };
  if (dnsCount.total === 0) {
    const insertDns = db.prepare(`
      INSERT INTO dns_records (record_type, host, value, ttl, notes, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertDns.run('A', '@', '203.0.113.10', 3600, 'Aponta o domínio raiz (sem www) para o IP do seu servidor VPS', 1, now);
    insertDns.run('CNAME', 'www', 'meudominio.com.br', 3600, 'Redireciona www.meudominio.com.br para o domínio principal', 1, now);
    insertDns.run('CNAME', 'app', 'meudominio.com.br', 3600, 'Subdomínio para o painel administrativo ou API', 1, now);
    insertDns.run('TXT', '@', 'v=spf1 ~all', 3600, 'Registro SPF básico para evitar spoofing de e-mail', 1, now);
  }

  const itemCount = db.prepare('SELECT COUNT(*) as total FROM database_items').get() as { total: number };
  if (itemCount.total === 0) {
    const insertItem = db.prepare(`
      INSERT INTO database_items (name, category, details, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertItem.run('Servidor Principal Express', 'Infraestrutura', 'Escutando na porta 3000 com proxy reverso Nginx', 'Ativo', now, now);
    insertItem.run('Banco SQLite Persistente', 'Banco de Dados', 'Armazenado em data/servidor.sqlite com modo WAL ativo', 'Ativo', now, now);
    insertItem.run('Zona DNS Registro.br', 'Domínio e CNAME', 'Aguardando compra do domínio .com.br e inserção da CNAME', 'Pendente', now, now);
  }

  const defaultSteps = [
    'step_domain_buy',
    'step_hosting_choose',
    'step_directory_upload',
    'step_build_pm2',
    'step_nginx_ports',
    'step_registrobr_dns',
    'step_ssl_verify',
  ];

  const insertStep = db.prepare(`
    INSERT OR IGNORE INTO deploy_steps (step_key, completed, updated_at)
    VALUES (?, ?, ?)
  `);

  for (const key of defaultSteps) {
    insertStep.run(key, 0, now);
  }
}

seedDefaultData();
