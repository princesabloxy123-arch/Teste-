import React, { useState } from 'react';
import { Check, CheckSquare, Copy, Square, Terminal } from 'lucide-react';
import type { DeployStepState, SiteConfig } from '../types';
import {
  buildCaddyConfig,
  buildEnvProduction,
  buildNginxConfig,
  buildPm2Config,
  buildUbuntuCommands,
} from '../utils/configTemplates';

interface StepByStepGuideViewProps {
  config: SiteConfig | null;
  steps: DeployStepState[];
  onToggleStep: (stepKey: string, completed: boolean) => Promise<void>;
}

interface GuideStepDefinition {
  key: string;
  number: string;
  title: string;
  description: string;
  tip: string;
}

type ConfigTab = 'ubuntu' | 'nginx' | 'caddy' | 'pm2' | 'env';

export const StepByStepGuideView: React.FC<StepByStepGuideViewProps> = ({
  config,
  steps,
  onToggleStep,
}) => {
  const [activeTab, setActiveTab] = useState<ConfigTab>('ubuntu');
  const [copied, setCopied] = useState(false);

  const dir = config?.app_directory ?? '/var/www/meu-servidor';
  const domain = config?.domain ?? 'meudominio.com.br';
  const ip = config?.server_ip ?? '203.0.113.10';
  const port = config?.port ?? 3000;

  const definitions: GuideStepDefinition[] = [
    {
      key: 'step_domain_buy',
      number: '01',
      title: 'Comprar o domínio no Registro.br',
      description: `Acesse registro.br, pesquise a disponibilidade de ${domain}, faça o cadastro com seu CPF ou CNPJ e conclua o pagamento (R$ 40/ano). Assim que compensar, o domínio aparece em "Meus Domínios".`,
      tip: 'Dica: não compre hospedagem extra no momento da compra; você só precisa do domínio.',
    },
    {
      key: 'step_hosting_choose',
      number: '02',
      title: 'Contratar a hospedagem (VPS Linux ou PaaS)',
      description: `Contrate uma VPS Ubuntu 24.04 (Hostinger, DigitalOcean, Contabo ou AWS Lightsail) para receber o IP fixo (${ip}) ou crie um serviço Node.js no Railway/Render com disco persistente.`,
      tip: 'Se usar VPS, anote o IPv4 público fornecido pelo painel da hospedagem.',
    },
    {
      key: 'step_directory_upload',
      number: '03',
      title: `Criar o diretório ${dir} e enviar os arquivos`,
      description: `Conecte via SSH na VPS e crie a pasta ${dir} e a subpasta ${dir}/data. Envie os arquivos deste projeto (server.ts, server/, src/, package.json, index.html, vite.config.ts, tsconfig.json) para dentro de ${dir}.`,
      tip: `O banco SQLite será criado automaticamente dentro de ${dir}/data/servidor.sqlite.`,
    },
    {
      key: 'step_build_pm2',
      number: '04',
      title: 'Instalar dependências, compilar e ligar o servidor',
      description: `Dentro de ${dir}, execute npm install e npm run build (que gera a pasta ${dir}/dist). Em seguida, crie o arquivo ecosystem.config.cjs e inicie com pm2 start ecosystem.config.cjs para o servidor rodar 24h na porta ${port}.`,
      tip: 'Rode pm2 save && pm2 startup para o servidor religar sozinho se a máquina reiniciar.',
    },
    {
      key: 'step_nginx_ports',
      number: '05',
      title: 'Configurar Nginx na porta 80/443 e liberar o Firewall',
      description: `Crie o arquivo /etc/nginx/sites-available/${domain} apontando para http://127.0.0.1:${port}, ative o link simbólico em sites-enabled e libere o firewall com sudo ufw allow 'Nginx Full'.`,
      tip: 'Isso garante que quem acessar seu domínio sem digitar :3000 caia direto no seu servidor.',
    },
    {
      key: 'step_registrobr_dns',
      number: '06',
      title: 'Liberar e configurar CNAME e A no Registro.br',
      description: `No Registro.br, entre em Domínios → ${domain} → DNS → "Configurar Endereçamento" → "Modo Avançado (Editar Zona)". Crie o registro A (@ -> ${ip}) e o registro CNAME (www -> ${config?.cname_target || domain}), depois clique em Salvar Alterações.`,
      tip: 'Se você não clicar em "Editar Zona / Modo Avançado", o Registro.br não mostra os campos A e CNAME.',
    },
    {
      key: 'step_ssl_verify',
      number: '07',
      title: 'Verificar propagação DNS e ativar cadeado HTTPS (SSL)',
      description: `Use a aba "Registro.br e CNAME" aqui do painel para confirmar que o domínio já responde ao seu IP. Em seguida, rode sudo certbot --nginx -d ${domain} -d www.${domain} para emitir o certificado HTTPS gratuito.`,
      tip: 'O Certbot renova o certificado SSL automaticamente a cada 90 dias.',
    },
  ];

  const isCompleted = (key: string): boolean => {
    const found = steps.find((s) => s.step_key === key);
    return Boolean(found && found.completed === 1);
  };

  const completedCount = definitions.filter((d) => isCompleted(d.key)).length;

  const getActiveCode = (): string => {
    if (!config) return '';
    if (activeTab === 'ubuntu') return buildUbuntuCommands(config);
    if (activeTab === 'nginx') return buildNginxConfig(config);
    if (activeTab === 'caddy') return buildCaddyConfig(config);
    if (activeTab === 'pm2') return buildPm2Config(config);
    return buildEnvProduction(config);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(getActiveCode());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Passo a Passo Completo até Publicar no Ar
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Marque cada etapa conforme for concluindo. Seu progresso fica salvo no banco de dados SQLite.
            </p>
          </div>
          <div className="text-sm font-semibold text-slate-900 tabular-nums">
            {completedCount} de {definitions.length} concluídas
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {definitions.map((step) => {
            const done = isCompleted(step.key);
            return (
              <div key={step.key} className="py-5 flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => onToggleStep(step.key, !done)}
                  className={`mt-0.5 p-1 rounded transition-colors shrink-0 ${
                    done ? 'text-emerald-700 hover:bg-emerald-50' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  }`}
                  aria-label={`Marcar etapa ${step.number}`}
                >
                  {done ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      {step.number}.
                    </span>
                    <h3
                      className={`text-base font-semibold ${
                        done ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{step.description}</p>
                  <p className="mt-1.5 text-xs text-slate-500">{step.tip}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-700 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Arquivos e Comandos Prontos para Seu Servidor
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Gerados automaticamente com seu domínio (<span className="font-mono">{domain}</span>) e diretório (<span className="font-mono">{dir}</span>).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado!' : 'Copiar Arquivo'}
          </button>
        </div>

        <div className="pt-4 flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              { id: 'ubuntu', label: 'Comandos Ubuntu' },
              { id: 'nginx', label: 'Nginx (sites-available)' },
              { id: 'caddy', label: 'Caddyfile (Alternativo)' },
              { id: 'pm2', label: 'PM2 (ecosystem)' },
              { id: 'env', label: '.env Produção' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <pre className="mt-4 p-4 bg-slate-950 text-slate-100 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
          <code>{getActiveCode()}</code>
        </pre>
      </section>
    </div>
  );
};
