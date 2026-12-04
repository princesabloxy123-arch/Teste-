import React, { useState } from 'react';
import { Check, Copy, ExternalLink, GitBranch, HardDrive, Layers } from 'lucide-react';
import type { SiteConfig } from '../types';

interface PlatformsViewProps {
  config: SiteConfig | null;
}

type PlatformCategory = 'Todos' | 'Express + Banco' | 'Open Source (VPS)' | 'Frontend / Edge';

interface PlatformItem {
  id: string;
  name: string;
  category: Exclude<PlatformCategory, 'Todos'>;
  url: string;
  githubRepoUrl?: string;
  summary: string;
  sqliteSupport: string;
  freeTier: string;
  buildCommand: string;
  startCommand: string;
  volumePath: string;
  registroBrSetup: string;
  steps: string[];
  caveat: string;
}

const PLATFORMS: PlatformItem[] = [
  {
    id: 'render',
    name: 'Render',
    category: 'Express + Banco',
    url: 'https://render.com',
    summary:
      'Muito parecida com a Vercel: você conecta sua conta do GitHub, escolhe o repositório e todo git push publica automaticamente com HTTPS.',
    sqliteSupport: 'Suporta Express contínuo + Disco Persistente (plano pago para disco fixo)',
    freeTier: 'Plano Free para Web Service (dorme após 15 min sem acesso e apaga disco ao reiniciar)',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/opt/render/project/src/data (anexando Disk no painel)',
    registroBrSetup:
      'No painel do Render em Settings → Custom Domains, adicione www.seudominio.com.br. Ele vai te dar um endereço tipo meu-app.onrender.com para colocar no CNAME (www) do Registro.br.',
    steps: [
      'Suba este projeto para um repositório no seu GitHub.',
      'Crie uma conta no Render e clique em New → Web Service → Connect GitHub.',
      'Configure Build Command: npm install && npm run build e Start Command: npm start.',
      'Para manter o arquivo servidor.sqlite salvo entre deploys, adicione um Persistent Disk apontado para data.',
      'Copie o endereço .onrender.com gerado e cadastre como CNAME (www) no Registro.br.',
    ],
    caveat:
      'No plano gratuito do Render o disco é temporário (o SQLite reseta ao reiniciar). Para banco fixo gratuito lá, use PostgreSQL externo ou assine o Disk ($0.25/GB).',
  },
  {
    id: 'railway',
    name: 'Railway',
    category: 'Express + Banco',
    url: 'https://railway.app',
    summary:
      'Interface moderna estilo Vercel focada em backend e bancos de dados. Conecta direto no GitHub, sobe Express na porta 3000 e cria Volume persistente em 2 cliques.',
    sqliteSupport: 'Total — basta adicionar um Volume montado na pasta data/',
    freeTier: 'Crédito inicial de teste ($5) · plano Hobby a partir de $5/mês',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/app/data (definir variável DATA_DIR=/app/data)',
    registroBrSetup:
      'Em Settings → Networking → Custom Domain, informe www.seudominio.com.br. A Railway exibe o registro CNAME exato (ex: xxxxx.up.railway.app) para colar no Registro.br.',
    steps: [
      'Suba o projeto para o GitHub e acesse railway.app.',
      'Clique em New Project → Deploy from GitHub repo.',
      'Em Volumes, clique em Add Volume e monte no caminho /app/data.',
      'Em Variables, adicione DATA_DIR=/app/data e PORT=3000.',
      'Em Networking, gere o domínio customizado e copie o CNAME para o Registro.br.',
    ],
    caveat:
      'Não tem plano gratuito infinito (após o crédito inicial exige plano pago barato por uso), porém é uma das mais fáceis para Node.js + SQLite.',
  },
  {
    id: 'flyio',
    name: 'Fly.io',
    category: 'Express + Banco',
    url: 'https://fly.io',
    summary:
      'Roda sua aplicação em containers próximos do Brasil (região São Paulo - gru) com IP dedicado e Volumes persistentes ideais para SQLite.',
    sqliteSupport: 'Nativo e rápido — servidor em São Paulo (gru) com Volume local',
    freeTier: 'Tem cota gratuita inicial (exige cartão para verificação)',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/data (montado via fly.toml)',
    registroBrSetup:
      'Você recebe um IPv4 compartilhado/dedicado para usar no registro A (@) do Registro.br e pode apontar www via CNAME para seu-app.fly.dev.',
    steps: [
      'Suba o código no GitHub e instale o flyctl ou configure o deploy via GitHub Actions.',
      'Crie o volume persistente em São Paulo: fly volumes create data_vol --region gru --size 1.',
      'No fly.toml, monte o volume em /data e defina DATA_DIR=/data.',
      'Rode fly certs add seudominio.com.br e cadastre o A e CNAME no Registro.br.',
    ],
    caveat:
      'Exige cadastrar cartão de crédito na conta para ativar, mesmo usando limites baixos, e a configuração inicial usa CLI ou arquivo fly.toml.',
  },
  {
    id: 'coolify',
    name: 'Coolify (Open Source)',
    category: 'Open Source (VPS)',
    url: 'https://coolify.io',
    githubRepoUrl: 'https://github.com/coollabsio/coolify',
    summary:
      'A alternativa open-source mais famosa à Vercel/Netlify. Você instala na sua própria VPS Ubuntu com 1 comando e ganha um painel visual completo conectado ao seu GitHub.',
    sqliteSupport: 'Total — cria volumes persistentes automáticos no disco da sua VPS',
    freeTier: '100% gratuito e open-source no GitHub (você só paga sua VPS)',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/var/lib/coolify/volumes/... → /app/data',
    registroBrSetup:
      'No Registro.br, aponte A (@) para o IP da sua VPS e CNAME (www) para o domínio principal. O Coolify gera o SSL Let’s Encrypt automaticamente pelo Traefik.',
    steps: [
      'Contrate qualquer VPS Ubuntu simples (Hostinger, Contabo, Hetzner, DigitalOcean).',
      'Instale o Coolify com o script oficial deles no terminal da VPS.',
      'Conecte sua conta GitHub App dentro do painel web do Coolify.',
      'Escolha o repositório, adicione Persistent Storage para /app/data e informe seu domínio .com.br.',
    ],
    caveat:
      'Precisa de uma VPS com pelo menos 2 GB de RAM para rodar o painel Coolify + seus projetos com folga.',
  },
  {
    id: 'dokploy',
    name: 'Dokploy (Open Source)',
    category: 'Open Source (VPS)',
    url: 'https://dokploy.com',
    githubRepoUrl: 'https://github.com/Dokploy/dokploy',
    summary:
      'Painel open-source no GitHub muito leve, parecido com a Vercel/Railway, para gerenciar deploys via GitHub, bancos de dados, volumes e domínios na sua VPS.',
    sqliteSupport: 'Total — suporte nativo a Volumes na aba Advanced → Mounts',
    freeTier: '100% gratuito e open-source no GitHub (roda na sua VPS)',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/app/data (Volume Mount no painel)',
    registroBrSetup:
      'Aponte o registro A (@) para o IP da VPS e o CNAME (www) no Registro.br; na aba Domains do Dokploy ative HTTPS (Let’s Encrypt) em 1 clique.',
    steps: [
      'Instale o Dokploy na VPS Ubuntu com o comando oficial.',
      'Conecte seu GitHub na aba Git Providers.',
      'Crie uma Application apontando para o repositório e porta 3000.',
      'Em Mounts, vincule uma pasta persistente em /app/data e adicione seu domínio .com.br.',
    ],
    caveat:
      'Como o Coolify, exige uma VPS Linux própria (a partir de 2 GB de RAM recomendada).',
  },
  {
    id: 'koyeb',
    name: 'Koyeb',
    category: 'Express + Banco',
    url: 'https://www.koyeb.com',
    summary:
      'Plataforma cloud simples com deploy direto de repositório GitHub, suporte nativo a Node.js/Express, SSL automático e CNAME customizado.',
    sqliteSupport: 'Apenas com Volumes nos planos pagos; no plano free use Postgres externo',
    freeTier: '1 Web Service gratuito ativo + banco Postgres gratuito limitado',
    buildCommand: 'npm install && npm run build',
    startCommand: 'npm start',
    volumePath: '/app/data (requer plano com Volumes)',
    registroBrSetup:
      'Em Domains no painel da Koyeb, adicione www.seudominio.com.br e copie o alvo CNAME (cname.koyeb.app) para cadastrar no Registro.br.',
    steps: [
      'Conecte seu GitHub ao criar um novo App na Koyeb.',
      'Selecione Buildpack Node.js, porta 3000 e comando npm start.',
      'Para persistir dados no plano free, conecte um Postgres gratuito (Neon/Supabase/Koyeb DB).',
      'Adicione o CNAME da Koyeb no painel DNS do Registro.br.',
    ],
    caveat:
      'O plano gratuito da Koyeb não possui disco persistente fixo para SQLite local; ideal se você migrar a camada de dados para PostgreSQL.',
  },
  {
    id: 'netlify',
    name: 'Netlify / Cloudflare Pages',
    category: 'Frontend / Edge',
    url: 'https://www.netlify.com',
    summary:
      'As duas mais próximas da Vercel para sites estáticos (React/Vite), deploy instantâneo via GitHub e configuração de CNAME muito simples.',
    sqliteSupport: 'Não roda servidor Express contínuo nem SQLite em arquivo local (Cloudflare oferece banco D1)',
    freeTier: 'Planos gratuitos generosos para frontend e funções serverless',
    buildCommand: 'npm run build',
    startCommand: 'Publica apenas a pasta dist/ (sem server.ts contínuo)',
    volumePath: 'Sem disco persistente (use Supabase, Firebase ou Cloudflare D1)',
    registroBrSetup:
      'No Registro.br, crie um CNAME (www) apontando para seu-site.netlify.app ou seu-site.pages.dev.',
    steps: [
      'Conecte o repositório do GitHub na Netlify ou Cloudflare Pages.',
      'Informe Build Command: npm run build e Publish Directory: dist.',
      'Substitua o banco local por API externa (Supabase, Turso ou Cloudflare D1).',
      'Configure o CNAME (www) no Registro.br.',
    ],
    caveat:
      'Como a própria Vercel, elas NÃO mantêm um processo server.ts ligado 24h com arquivo servidor.sqlite no disco. Use esta opção só para frontend + banco na nuvem.',
  },
];

export const PlatformsView: React.FC<PlatformsViewProps> = ({ config }) => {
  const [filter, setFilter] = useState<PlatformCategory>('Todos');
  const [selectedId, setSelectedId] = useState<string>('render');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visiblePlatforms = PLATFORMS.filter(
    (p) => filter === 'Todos' || p.category === filter
  );

  const selected =
    visiblePlatforms.find((p) => p.id === selectedId) ?? visiblePlatforms[0] ?? PLATFORMS[0];

  const domain = config?.domain || 'meudominio.com.br';

  const renderYamlTemplate = `services:
  - type: web
    name: servidor-web-db
    runtime: node
    buildCommand: npm install && npm run build
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATA_DIR
        value: data
    disk:
      name: sqlite-data
      mountPath: /opt/render/project/src/data
      sizeGB: 1`;

  const gitPushCommands = `git init
git add .
git commit -m "Servidor web Express + SQLite pronto para deploy"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main`;

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Plataformas Parecidas com a Vercel com Repositório GitHub
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-3xl">
              Escolha uma plataforma abaixo para testar o deploy conectado ao seu GitHub. Note que a Vercel e a Netlify não mantêm banco SQLite em disco, enquanto Render, Railway, Fly.io, Coolify e Dokploy rodam seu servidor Express + SQLite completo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Todos', 'Express + Banco', 'Open Source (VPS)', 'Frontend / Edge'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {visiblePlatforms.map((platform) => {
              const isSelected = platform.id === selected.id;
              return (
                <button
                  key={platform.id}
                  type="button"
                  onClick={() => setSelectedId(platform.id)}
                  className={`w-full text-left p-4 transition-colors block ${
                    isSelected ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {platform.name}
                    </span>
                    <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      {platform.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                    {platform.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500">
                  {selected.category}
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>Integração nativa com GitHub</span>
                </div>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">
                  {selected.name}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selected.githubRepoUrl && (
                  <a
                    href={selected.githubRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    Repositório GitHub
                  </a>
                )}
                <a
                  href={selected.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Abrir Plataforma
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{selected.summary}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">Suporte a Express + SQLite</div>
                <div className="mt-1 text-slate-600 leading-relaxed">{selected.sqliteSupport}</div>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">Custo / Plano para Testar</div>
                <div className="mt-1 text-slate-600 leading-relaxed">{selected.freeTier}</div>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">Build & Start Commands</div>
                <div className="mt-1 font-mono text-slate-800">
                  <div>Build: {selected.buildCommand}</div>
                  <div className="mt-0.5">Start: {selected.startCommand}</div>
                </div>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-900">Onde Fica a Pasta do Banco</div>
                <div className="mt-1 font-mono text-slate-800 break-words">
                  {selected.volumePath}
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Como configurar o CNAME no Registro.br para {selected.name} ({domain})
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{selected.registroBrSetup}</p>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-900 mb-2">
                Passo a passo rápido para testar com seu GitHub
              </div>
              <ol className="space-y-1.5 text-sm text-slate-700">
                {selected.steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums mt-0.5">
                      0{i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-slate-200 text-xs text-amber-800">
              <strong>Atenção:</strong> {selected.caveat}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-700 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Subir este Projeto para o GitHub e Testar Agora
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Use os comandos abaixo para enviar seu servidor para um repositório no GitHub e conectar no Render, Railway, Coolify ou Dokploy.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-slate-500" />
                1. Enviar pasta do projeto para o GitHub
              </span>
              <button
                type="button"
                onClick={() => handleCopy(gitPushCommands, 'git')}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copiedId === 'git' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'git' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
              <code>{gitPushCommands}</code>
            </pre>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                2. Exemplo de render.yaml (Deploy automático no Render)
              </span>
              <button
                type="button"
                onClick={() => handleCopy(renderYamlTemplate, 'render')}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copiedId === 'render' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'render' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
              <code>{renderYamlTemplate}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
