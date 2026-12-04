import React, { useState } from 'react';
import { Folder, FileCode, Database, Shield, Server, HardDrive } from 'lucide-react';
import type { SiteConfig } from '../types';

interface DirectoryAndHostingViewProps {
  config: SiteConfig | null;
}

interface TreeNode {
  id: string;
  path: string;
  label: string;
  kind: 'folder' | 'file' | 'database' | 'system';
  summary: string;
  details: string;
  permission: string;
}

export const DirectoryAndHostingView: React.FC<DirectoryAndHostingViewProps> = ({ config }) => {
  const baseDir = config?.app_directory ?? '/var/www/meu-servidor';
  const domain = config?.domain ?? 'meudominio.com.br';
  const port = config?.port ?? 3000;

  const nodes: TreeNode[] = [
    {
      id: 'root',
      path: `${baseDir}/`,
      label: `${baseDir}/`,
      kind: 'folder',
      summary: 'Pasta raiz onde você hospeda todo o projeto no servidor',
      details:
        'Em servidores Linux (Ubuntu/Debian), o padrão profissional é criar esta pasta dentro de /var/www/. É aqui que você envia os arquivos (via Git, SFTP ou SCP) e roda npm install.',
      permission: 'drwxr-xr-x (usuário do sistema)',
    },
    {
      id: 'data',
      path: `${baseDir}/data/servidor.sqlite`,
      label: 'data/servidor.sqlite',
      kind: 'database',
      summary: 'Pasta e arquivo oficial do seu banco de dados SQLite',
      details:
        'Fica separada da pasta dist/ de propósito: quando você atualizar o código do site e rodar npm run build de novo, os dados gravados no banco permanecem intactos aqui dentro.',
      permission: 'rw-r--r-- (nunca apagar no deploy)',
    },
    {
      id: 'server',
      path: `${baseDir}/server.ts`,
      label: 'server.ts + server/db.ts',
      kind: 'file',
      summary: 'Servidor web Express e conexão com o banco SQLite',
      details:
        `Arquivo principal que abre a porta interna ${port}, responde às rotas /api/*, lê/grava no arquivo data/servidor.sqlite e entrega a interface web compilada da pasta dist/.`,
      permission: 'rw-r--r-- (executado via PM2)',
    },
    {
      id: 'dist',
      path: `${baseDir}/dist/`,
      label: 'dist/',
      kind: 'folder',
      summary: 'Pasta gerada pelo comando npm run build (site pronto para produção)',
      details:
        'Contém o HTML, CSS e JavaScript otimizados da sua aplicação. Você não edita arquivos aqui manualmente; o comando npm run build cria e atualiza esta pasta automaticamente.',
      permission: 'drwxr-xr-x (servida pelo Express)',
    },
    {
      id: 'env',
      path: `${baseDir}/.env`,
      label: '.env',
      kind: 'file',
      summary: 'Variáveis de ambiente do servidor em produção',
      details:
        `Define PORT=${port}, NODE_ENV=production e DATA_DIR=data. Nunca suba este arquivo para repositórios públicos no GitHub.`,
      permission: 'rw------- (somente leitura do dono)',
    },
    {
      id: 'nginx',
      path: `/etc/nginx/sites-available/${domain}`,
      label: `/etc/nginx/sites-available/${domain}`,
      kind: 'system',
      summary: 'Proxy reverso que liga seu domínio (portas 80/443) à porta 3000',
      details:
        `Quando alguém digita https://${domain}, o Nginx recebe a requisição na porta 443 com certificado SSL e repassa internamente para http://127.0.0.1:${port} onde o seu Express está rodando.`,
      permission: 'root (gerenciado via sudo)',
    },
  ];

  const [selectedId, setSelectedId] = useState<string>('root');
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  const renderIcon = (kind: TreeNode['kind']) => {
    if (kind === 'database') return <Database className="w-4 h-4 text-emerald-700 shrink-0" />;
    if (kind === 'system') return <Shield className="w-4 h-4 text-blue-700 shrink-0" />;
    if (kind === 'file') return <FileCode className="w-4 h-4 text-slate-600 shrink-0" />;
    return <Folder className="w-4 h-4 text-amber-600 shrink-0" />;
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-5 border-b border-slate-100">
          <h2 className="text-xl font-semibold text-slate-900">
            Onde Vai Ficar o Diretório e o Banco de Dados
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Clique em qualquer pasta ou arquivo abaixo para ver exatamente onde ele é colocado no servidor, qual a função dele e como o banco de dados fica protegido.
          </p>
        </div>

        <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-1.5">
            {nodes.map((node, index) => {
              const isSelected = node.id === selectedNode.id;
              const indent = index === 0 || index === 5 ? 'pl-3' : 'pl-8';
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  className={`w-full text-left flex items-center justify-between gap-3 py-2.5 pr-3 ${indent} rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-200 text-slate-900'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderIcon(node.kind)}
                    <span className="font-mono text-xs font-medium truncate">{node.label}</span>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                    {node.kind === 'database'
                      ? 'Banco SQLite'
                      : node.kind === 'system'
                        ? 'Sistema Linux'
                        : node.kind === 'folder'
                          ? 'Pasta'
                          : 'Arquivo'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              {renderIcon(selectedNode.kind)}
              <div className="font-mono text-sm font-semibold text-slate-900 break-all">
                {selectedNode.path}
              </div>
            </div>

            <div className="text-sm font-medium text-slate-900">{selectedNode.summary}</div>

            <p className="text-sm text-slate-600 leading-relaxed">{selectedNode.details}</p>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>Permissão recomendada:</span>
              <span className="font-mono text-slate-900">{selectedNode.permission}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-5 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">
            Onde Hospedar Seu Servidor + Banco de Dados
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Escolha um dos dois caminhos abaixo de acordo com o quanto você quer gerenciar manualmente o servidor.
          </p>
        </div>

        <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-blue-700 shrink-0" />
              <h4 className="text-base font-semibold text-slate-900">
                Opção 1: VPS Linux Ubuntu (Recomendado para SQLite)
              </h4>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Provedores como <strong>Hostinger VPS, DigitalOcean, Contabo, AWS Lightsail ou Magalu Cloud</strong> dão um servidor Ubuntu com IP fixo e disco permanente.
            </p>
            <ul className="space-y-2 text-sm text-slate-700 pt-1">
              <li>• Diretório do projeto: <span className="font-mono text-xs">{baseDir}</span></li>
              <li>• Banco de dados persistente: <span className="font-mono text-xs">{baseDir}/data/servidor.sqlite</span></li>
              <li>• Registro.br: você cria um registro <strong>A (@)</strong> para o IP da VPS e <strong>CNAME (www)</strong> apontando para <span className="font-mono text-xs">{domain}</span>.</li>
              <li>• HTTPS gratuito automático usando Nginx + Certbot (Let&apos;s Encrypt).</li>
            </ul>
          </div>

          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-slate-700 shrink-0" />
              <h4 className="text-base font-semibold text-slate-900">
                Opção 2: Plataforma Cloud PaaS (Railway, Render ou Fly.io)
              </h4>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Você envia o código para o GitHub e a plataforma faz o build sozinha sem precisar configurar Nginx manualmente.
            </p>
            <ul className="space-y-2 text-sm text-slate-700 pt-1">
              <li>• Pasta de dados: obrigatório anexar um <strong>Persistent Volume</strong> montado em <span className="font-mono text-xs">/app/data</span> para não perder o SQLite ao reiniciar.</li>
              <li>• Registro.br: a plataforma fornece um endereço (ex: <span className="font-mono text-xs">meu-site.onrender.com</span>) para você colocar no campo <strong>CNAME (www)</strong>.</li>
              <li>• Comando de build: <span className="font-mono text-xs">npm install && npm run build</span></li>
              <li>• Comando de início: <span className="font-mono text-xs">npm start</span></li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
