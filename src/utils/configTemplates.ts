import type { SiteConfig } from '../types';

export function buildUbuntuCommands(config: SiteConfig): string {
  const dir = config.app_directory || '/var/www/meu-servidor';
  const domain = config.domain || 'meudominio.com.br';
  const port = config.port || 3000;

  return `# 1. Atualizar servidor e instalar Node.js 22 + Nginx + Certbot
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx build-essential

# 2. Instalar gerenciador de processos PM2
sudo npm install -g pm2

# 3. Criar o diretório onde o site e o banco SQLite vão ficar
sudo mkdir -p ${dir}/data
sudo chown -R $USER:$USER ${dir}

# 4. Entrar no diretório, instalar dependências e compilar o frontend
cd ${dir}
npm install
npm run build

# 5. Iniciar o servidor Express + SQLite em segundo plano com PM2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup

# 6. Liberar portas HTTP (80), HTTPS (443) e SSH (22) no firewall
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable

# 7. Ativar SSL HTTPS gratuito após configurar o DNS no Registro.br
sudo certbot --nginx -d ${domain} -d www.${domain}`;
}

export function buildNginxConfig(config: SiteConfig): string {
  const domain = config.domain || 'meudominio.com.br';
  const port = config.port || 3000;

  return `# Salvar em: /etc/nginx/sites-available/${domain}
# Ativar com: sudo ln -s /etc/nginx/sites-available/${domain} /etc/nginx/sites-enabled/
# Testar com: sudo nginx -t && sudo systemctl reload nginx

server {
    listen 80;
    listen [::]:80;
    server_name ${domain} www.${domain};

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:${port};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}`;
}

export function buildCaddyConfig(config: SiteConfig): string {
  const domain = config.domain || 'meudominio.com.br';
  const port = config.port || 3000;

  return `# Salvar em: /etc/caddy/Caddyfile
# O Caddy gera e renova o certificado SSL HTTPS automaticamente

${domain}, www.${domain} {
    encode gzip
    reverse_proxy 127.0.0.1:${port}
}`;
}

export function buildPm2Config(config: SiteConfig): string {
  const dir = config.app_directory || '/var/www/meu-servidor';
  const port = config.port || 3000;

  return `// Salvar em: ${dir}/ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'servidor-web-db',
      script: 'server.ts',
      interpreter: 'node',
      cwd: '${dir}',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: ${port},
        DATA_DIR: 'data'
      }
    }
  ]
};`;
}

export function buildEnvProduction(config: SiteConfig): string {
  const dir = config.app_directory || '/var/www/meu-servidor';
  const domain = config.domain || 'meudominio.com.br';
  const port = config.port || 3000;
  const protocol = config.ssl_enabled ? 'https' : 'http';

  return `# Salvar em: ${dir}/.env
NODE_ENV=production
PORT=${port}
DATA_DIR=data
APP_URL=${protocol}://${domain}`;
}
