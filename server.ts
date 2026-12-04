import 'dotenv/config';
import express from 'express';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';
import { DB_FILE_PATH, db } from './server/db.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const startedAt = Date.now();

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

const DOMAIN_REGEX = /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
const ALLOWED_DNS_TYPES = new Set(['A', 'CNAME', 'TXT', 'MX', 'AAAA']);
const ALLOWED_STATUSES = new Set(['Ativo', 'Pendente', 'Arquivado']);
const ALLOWED_HOSTING_TYPES = new Set(['vps_ip', 'paas_cname']);

function isValidDomain(input: string): boolean {
  const clean = input.trim().toLowerCase();
  if (!DOMAIN_REGEX.test(clean)) return false;
  if (clean === 'localhost' || clean.endsWith('.local') || clean.endsWith('.internal')) return false;
  return true;
}

function isValidIpv4OrHost(input: string): boolean {
  const val = input.trim();
  if (!val || val.length > 253) return false;
  return /^[a-zA-Z0-9._-]+$/.test(val);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms)),
  ]);
}

app.get('/api/health', (req, res) => {
  try {
    let dbSizeBytes = 0;
    if (fs.existsSync(DB_FILE_PATH)) {
      dbSizeBytes = fs.statSync(DB_FILE_PATH).size;
    }

    const dnsCount = (db.prepare('SELECT COUNT(*) as total FROM dns_records').get() as { total: number }).total;
    const itemCount = (db.prepare('SELECT COUNT(*) as total FROM database_items').get() as { total: number }).total;
    const completedSteps = (
      db.prepare('SELECT COUNT(*) as total FROM deploy_steps WHERE completed = 1').get() as { total: number }
    ).total;

    res.json({
      status: 'online',
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      nodeVersion: process.version,
      cwd: process.cwd(),
      dbPath: DB_FILE_PATH,
      dbSizeBytes,
      requestHost: req.get('host') || 'localhost:3000',
      protocol: req.protocol,
      counts: {
        dnsRecords: dnsCount,
        databaseItems: itemCount,
        completedSteps,
      },
    });
  } catch {
    res.status(500).json({ error: 'Falha ao consultar estado do servidor e banco SQLite.' });
  }
});

app.get('/api/config', (_req, res) => {
  try {
    const config = db.prepare('SELECT * FROM site_config WHERE id = 1').get();
    res.json(config);
  } catch {
    res.status(500).json({ error: 'Falha ao carregar configurações do servidor.' });
  }
});

app.put('/api/config', (req, res) => {
  try {
    const body = req.body ?? {};
    const domain = typeof body.domain === 'string' ? body.domain.trim().toLowerCase() : '';
    const cnameTarget = typeof body.cname_target === 'string' ? body.cname_target.trim().toLowerCase() : '';
    const serverIp = typeof body.server_ip === 'string' ? body.server_ip.trim() : '';
    const hostingType = typeof body.hosting_type === 'string' ? body.hosting_type.trim() : 'vps_ip';
    const appDirectory = typeof body.app_directory === 'string' ? body.app_directory.trim() : '/var/www/meu-servidor';
    const port = Number(body.port ?? 3000);
    const sslEnabled = body.ssl_enabled ? 1 : 0;

    if (!isValidDomain(domain)) {
      res.status(400).json({ error: 'Informe um domínio válido (ex: suaempresa.com.br).' });
      return;
    }
    if (!isValidIpv4OrHost(cnameTarget)) {
      res.status(400).json({ error: 'O destino CNAME informado é inválido.' });
      return;
    }
    if (!isValidIpv4OrHost(serverIp)) {
      res.status(400).json({ error: 'Informe um endereço IPv4 ou host válido.' });
      return;
    }
    if (!ALLOWED_HOSTING_TYPES.has(hostingType)) {
      res.status(400).json({ error: 'Tipo de hospedagem inválido.' });
      return;
    }
    if (!appDirectory.startsWith('/') || appDirectory.length > 180 || /\s/.test(appDirectory)) {
      res.status(400).json({ error: 'Diretório deve começar com "/" e não conter espaços (ex: /var/www/meu-servidor).' });
      return;
    }
    if (!Number.isInteger(port) || port < 80 || port > 65535) {
      res.status(400).json({ error: 'Porta deve estar entre 80 e 65535.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE site_config
      SET domain = ?, cname_target = ?, server_ip = ?, hosting_type = ?, app_directory = ?, port = ?, ssl_enabled = ?, updated_at = ?
      WHERE id = 1
    `).run(domain, cnameTarget, serverIp, hostingType, appDirectory, port, sslEnabled, now);

    const updated = db.prepare('SELECT * FROM site_config WHERE id = 1').get();
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Erro ao salvar configuração no banco de dados.' });
  }
});

app.post('/api/dns/sync-defaults', (_req, res) => {
  try {
    const config = db.prepare('SELECT * FROM site_config WHERE id = 1').get() as {
      domain: string;
      cname_target: string;
      server_ip: string;
      hosting_type: string;
    };

    const now = new Date().toISOString();
    const resetTx = db.transaction(() => {
      db.prepare('DELETE FROM dns_records').run();
      const insertDns = db.prepare(`
        INSERT INTO dns_records (record_type, host, value, ttl, notes, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      if (config.hosting_type === 'paas_cname') {
        insertDns.run(
          'CNAME',
          'www',
          config.cname_target,
          3600,
          'Aponta www para o endereço CNAME fornecido pela sua hospedagem (Render, Railway, Fly.io)',
          1,
          now
        );
        insertDns.run(
          'A',
          '@',
          config.server_ip,
          3600,
          'No Registro.br a raiz (@) não aceita CNAME puro: use o IP da plataforma ou redirecionamento para www',
          1,
          now
        );
        insertDns.run(
          'CNAME',
          'app',
          config.cname_target,
          3600,
          'Subdomínio alternativo apontando via CNAME para o servidor web',
          1,
          now
        );
      } else {
        insertDns.run(
          'A',
          '@',
          config.server_ip,
          3600,
          'Aponta o domínio principal (sem www) diretamente para o IP do seu servidor',
          1,
          now
        );
        insertDns.run(
          'CNAME',
          'www',
          config.domain,
          3600,
          'Aponta www.' + config.domain + ' via CNAME para o domínio principal',
          1,
          now
        );
        insertDns.run(
          'CNAME',
          'api',
          config.domain,
          3600,
          'Subdomínio de API apontando via CNAME para o mesmo servidor Express',
          1,
          now
        );
      }
      insertDns.run('TXT', '@', 'v=spf1 ~all', 3600, 'Registro SPF básico de proteção DNS', 1, now);
    });

    resetTx();
    const rows = db.prepare('SELECT * FROM dns_records ORDER BY id ASC').all();
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Erro ao gerar registros DNS padrão.' });
  }
});

app.get('/api/dns', (_req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM dns_records ORDER BY id ASC').all();
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Erro ao listar registros DNS.' });
  }
});

app.post('/api/dns', (req, res) => {
  try {
    const body = req.body ?? {};
    const recordType = typeof body.record_type === 'string' ? body.record_type.trim().toUpperCase() : '';
    const host = typeof body.host === 'string' ? body.host.trim() : '';
    const value = typeof body.value === 'string' ? body.value.trim() : '';
    const ttl = Number(body.ttl ?? 3600);
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 240) : '';

    if (!ALLOWED_DNS_TYPES.has(recordType)) {
      res.status(400).json({ error: 'Tipo DNS inválido. Use A, CNAME, TXT, MX ou AAAA.' });
      return;
    }
    if (!host || host.length > 100 || /\s/.test(host)) {
      res.status(400).json({ error: 'Host/Entrada inválido (use @, www, api, etc.).' });
      return;
    }
    if (!value || value.length > 255) {
      res.status(400).json({ error: 'Valor de destino DNS é obrigatório.' });
      return;
    }
    if (!Number.isInteger(ttl) || ttl < 60 || ttl > 86400) {
      res.status(400).json({ error: 'TTL deve estar entre 60 e 86400 segundos.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(`
        INSERT INTO dns_records (record_type, host, value, ttl, notes, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
      `)
      .run(recordType, host, value, ttl, notes, now);

    const created = db.prepare('SELECT * FROM dns_records WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch {
    res.status(500).json({ error: 'Erro ao adicionar registro DNS.' });
  }
});

app.delete('/api/dns/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const info = db.prepare('DELETE FROM dns_records WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Registro DNS não encontrado.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch {
    res.status(500).json({ error: 'Erro ao excluir registro DNS.' });
  }
});

app.get('/api/dns/verify', async (req, res) => {
  const rawDomain = typeof req.query.domain === 'string' ? req.query.domain.trim().toLowerCase() : '';
  if (!isValidDomain(rawDomain)) {
    res.status(400).json({ error: 'Domínio inválido para consulta DNS (ex: meudominio.com.br).' });
    return;
  }

  const errors: Record<string, string> = {};
  let aRecords: string[] = [];
  let cnameRecords: string[] = [];
  let nsRecords: string[] = [];
  let txtRecords: string[] = [];

  const [aRes, cnameRes, nsRes, txtRes] = await Promise.allSettled([
    withTimeout(dns.resolve4(rawDomain), 4000),
    withTimeout(dns.resolveCname(rawDomain), 4000),
    withTimeout(dns.resolveNs(rawDomain), 4000),
    withTimeout(dns.resolveTxt(rawDomain), 4000),
  ]);

  if (aRes.status === 'fulfilled') aRecords = aRes.value;
  else errors.a = aRes.reason instanceof Error ? aRes.reason.message : 'Sem registro A';

  if (cnameRes.status === 'fulfilled') cnameRecords = cnameRes.value;
  else errors.cname = cnameRes.reason instanceof Error ? cnameRes.reason.message : 'Sem CNAME';

  if (nsRes.status === 'fulfilled') nsRecords = nsRes.value;
  else errors.ns = nsRes.reason instanceof Error ? nsRes.reason.message : 'Sem NS';

  if (txtRes.status === 'fulfilled') txtRecords = txtRes.value.map((chunks) => chunks.join(''));
  else errors.txt = txtRes.reason instanceof Error ? txtRes.reason.message : 'Sem TXT';

  res.json({
    domain: rawDomain,
    checkedAt: new Date().toISOString(),
    aRecords,
    cnameRecords,
    nsRecords,
    txtRecords,
    errors,
    propagated: aRecords.length > 0 || cnameRecords.length > 0 || nsRecords.length > 0,
  });
});

app.get('/api/records', (_req, res) => {
  try {
    const items = db.prepare('SELECT * FROM database_items ORDER BY id DESC').all();
    res.json(items);
  } catch {
    res.status(500).json({ error: 'Erro ao consultar registros do banco de dados.' });
  }
});

app.post('/api/records', (req, res) => {
  try {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const details = typeof body.details === 'string' ? body.details.trim() : '';
    const status = typeof body.status === 'string' ? body.status.trim() : 'Ativo';

    if (!name || name.length > 120) {
      res.status(400).json({ error: 'O campo Nome é obrigatório (máx. 120 caracteres).' });
      return;
    }
    if (!category || category.length > 80) {
      res.status(400).json({ error: 'O campo Categoria é obrigatório (máx. 80 caracteres).' });
      return;
    }
    if (!details || details.length > 400) {
      res.status(400).json({ error: 'O campo Detalhes é obrigatório (máx. 400 caracteres).' });
      return;
    }
    if (!ALLOWED_STATUSES.has(status)) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(`
        INSERT INTO database_items (name, category, details, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(name, category, details, status, now, now);

    const created = db.prepare('SELECT * FROM database_items WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch {
    res.status(500).json({ error: 'Erro ao gravar registro no banco SQLite.' });
  }
});

app.put('/api/records/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM database_items WHERE id = ?').get(id) as
      | { name: string; category: string; details: string; status: string }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Registro não encontrado.' });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : existing.name;
    const category = typeof body.category === 'string' ? body.category.trim() : existing.category;
    const details = typeof body.details === 'string' ? body.details.trim() : existing.details;
    const status = typeof body.status === 'string' ? body.status.trim() : existing.status;

    if (!name || !category || !details || !ALLOWED_STATUSES.has(status)) {
      res.status(400).json({ error: 'Dados inválidos para atualização.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE database_items
      SET name = ?, category = ?, details = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(name, category, details, status, now, id);

    const updated = db.prepare('SELECT * FROM database_items WHERE id = ?').get(id);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Erro ao atualizar registro no banco SQLite.' });
  }
});

app.delete('/api/records/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const info = db.prepare('DELETE FROM database_items WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Registro não encontrado.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch {
    res.status(500).json({ error: 'Erro ao excluir registro do banco SQLite.' });
  }
});

app.get('/api/checklist', (_req, res) => {
  try {
    const steps = db.prepare('SELECT * FROM deploy_steps').all();
    res.json(steps);
  } catch {
    res.status(500).json({ error: 'Erro ao carregar checklist.' });
  }
});

app.put('/api/checklist/:stepKey', (req, res) => {
  try {
    const stepKey = req.params.stepKey.trim();
    if (!/^[a-z0-9_]{3,50}$/.test(stepKey)) {
      res.status(400).json({ error: 'Chave de etapa inválida.' });
      return;
    }
    const completed = req.body?.completed ? 1 : 0;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO deploy_steps (step_key, completed, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(step_key) DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at
    `).run(stepKey, completed, now);

    const updated = db.prepare('SELECT * FROM deploy_steps WHERE step_key = ?').get(stepKey);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Erro ao salvar progresso da etapa.' });
  }
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota de API não encontrada.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Web Express + SQLite ativo em http://0.0.0.0:${PORT}`);
    console.log(`Banco de dados SQLite: ${DB_FILE_PATH}`);
  });
}

startServer().catch((err) => {
  console.error('Erro fatal ao iniciar servidor:', err);
  process.exit(1);
});
