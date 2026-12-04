import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Archive,
  Database,
  Plus,
  Trash2,
  Pencil,
  Save,
  X,
  Search,
  RefreshCw,
} from 'lucide-react';
import type {
  DatabaseItem,
  HostingType,
  ItemStatus,
  RecordId,
  ServerHealth,
  SiteConfig,
} from '../types';

interface OverviewAndDbViewProps {
  health: ServerHealth | null;
  config: SiteConfig | null;
  items: DatabaseItem[];
  loading: boolean;
  onSaveConfig: (next: Partial<SiteConfig>) => Promise<void>;
  onCreateItem: (payload: { name: string; category: string; details: string; status: ItemStatus }) => Promise<void>;
  onUpdateItem: (
    id: RecordId,
    payload: { name: string; category: string; details: string; status: ItemStatus }
  ) => Promise<void>;
  onDeleteItem: (id: RecordId) => Promise<void>;
  onRefreshHealth: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const OverviewAndDbView: React.FC<OverviewAndDbViewProps> = ({
  health,
  config,
  items,
  loading,
  onSaveConfig,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
  onRefreshHealth,
}) => {
  const [domain, setDomain] = useState(config?.domain ?? 'meudominio.com.br');
  const [serverIp, setServerIp] = useState(config?.server_ip ?? '203.0.113.10');
  const [cnameTarget, setCnameTarget] = useState(config?.cname_target ?? 'meudominio.com.br');
  const [hostingType, setHostingType] = useState<HostingType>(config?.hosting_type ?? 'vps_ip');
  const [appDirectory, setAppDirectory] = useState(config?.app_directory ?? '/var/www/meu-servidor');
  const [port, setPort] = useState(String(config?.port ?? 3000));
  const [savingConfig, setSavingConfig] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ItemStatus>('Todos');

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Infraestrutura');
  const [newDetails, setNewDetails] = useState('');
  const [newStatus, setNewStatus] = useState<ItemStatus>('Ativo');
  const [creatingItem, setCreatingItem] = useState(false);

  const [editingId, setEditingId] = useState<RecordId | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDetails, setEditDetails] = useState('');
  const [editStatus, setEditStatus] = useState<ItemStatus>('Ativo');

  React.useEffect(() => {
    if (config) {
      setDomain(config.domain);
      setServerIp(config.server_ip);
      setCnameTarget(config.cname_target);
      setHostingType(config.hosting_type);
      setAppDirectory(config.app_directory);
      setPort(String(config.port));
    }
  }, [config]);

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onSaveConfig({
        domain,
        server_ip: serverIp,
        cname_target: cnameTarget,
        hosting_type: hostingType,
        app_directory: appDirectory,
        port: Number(port) || 3000,
        ssl_enabled: 1,
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDetails.trim()) return;
    setCreatingItem(true);
    try {
      await onCreateItem({
        name: newName.trim(),
        category: newCategory.trim() || 'Geral',
        details: newDetails.trim(),
        status: newStatus,
      });
      setNewName('');
      setNewDetails('');
    } finally {
      setCreatingItem(false);
    }
  };

  const startEdit = (item: DatabaseItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditDetails(item.details);
    setEditStatus(item.status);
  };

  const saveEdit = async (id: RecordId) => {
    await onUpdateItem(id, {
      name: editName.trim(),
      category: editCategory.trim(),
      details: editDetails.trim(),
      status: editStatus,
    });
    setEditingId(null);
  };

  const filteredItems = items.filter((item) => {
    const matchesStatus = statusFilter === 'Todos' || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.details.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const renderStatusLabel = (status: ItemStatus) => {
    if (status === 'Ativo') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Ativo
        </span>
      );
    }
    if (status === 'Pendente') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          Pendente
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Archive className="w-3.5 h-3.5 shrink-0" />
        Arquivado
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Servidor Web Express e Banco SQLite em Execução
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Este servidor já está configurado com rotas API e banco de dados SQLite local pronto para ir ao ar em sua hospedagem.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar leitura
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-5">
          <div>
            <div className="text-xs font-medium text-slate-500">Estado do Servidor</div>
            <div className="mt-1.5 flex items-center gap-2 text-base font-semibold text-emerald-700 tabular-nums">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {health
                  ? health.mode === 'firebase-cloud'
                    ? 'Online (Firebase Firestore)'
                    : `Online (${formatUptime(health.uptimeSeconds)})`
                  : 'Carregando...'}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {health?.mode === 'firebase-cloud'
                ? 'Modo Nuvem · Sem servidor local'
                : `Node ${health?.nodeVersion ?? 'v22'} · Porta ${config?.port ?? 3000}`}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">
              {health?.mode === 'firebase-cloud' ? 'Banco na Nuvem' : 'Arquivo do Banco SQLite'}
            </div>
            <div className="mt-1.5 text-sm font-semibold text-slate-900 font-mono truncate" title={health?.dbPath}>
              {health?.mode === 'firebase-cloud' ? 'Cloud Firestore' : 'data/servidor.sqlite'}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {health?.mode === 'firebase-cloud'
                ? 'Persistência em tempo real'
                : `Tamanho atual: ${health ? formatBytes(health.dbSizeBytes) : '—'}`}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Diretório de Hospedagem</div>
            <div className="mt-1.5 text-sm font-semibold text-slate-900 font-mono truncate" title={config?.app_directory}>
              {config?.app_directory ?? '/var/www/meu-servidor'}
            </div>
            <div className="mt-1 text-xs text-slate-500 truncate font-mono" title={health?.cwd}>
              Atual: {health?.cwd ?? 'dist/ (Firebase Hosting)'}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Registros Persistidos</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900 tabular-nums">
              {health ? `${health.counts.databaseItems} itens · ${health.counts.dnsRecords} DNS` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              Etapas concluídas: {health?.counts.completedSteps ?? 0} de 7
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-5 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">
            Parâmetros do Seu Domínio e Hospedagem
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Preencha os dados abaixo para que o sistema gere automaticamente sua tabela DNS do Registro.br, caminhos de diretório e arquivos Nginx/Caddy/PM2.
          </p>
        </div>

        <form onSubmit={handleConfigSubmit} className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="cfg-domain" className="block text-xs font-medium text-slate-700 mb-1.5">
              Domínio que você vai comprar no Registro.br
            </label>
            <input
              id="cfg-domain"
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="suaempresa.com.br"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label htmlFor="cfg-hosting" className="block text-xs font-medium text-slate-700 mb-1.5">
              Modelo de Hospedagem Escolhido
            </label>
            <select
              id="cfg-hosting"
              value={hostingType}
              onChange={(e) => setHostingType(e.target.value as HostingType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="vps_ip">Servidor VPS Linux (IP Dedicado + Nginx)</option>
              <option value="paas_cname">Plataforma Cloud PaaS (CNAME direto)</option>
            </select>
          </div>

          <div>
            <label htmlFor="cfg-ip" className="block text-xs font-medium text-slate-700 mb-1.5">
              IP Público do Servidor (Registro A)
            </label>
            <input
              id="cfg-ip"
              type="text"
              value={serverIp}
              onChange={(e) => setServerIp(e.target.value)}
              placeholder="203.0.113.10"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label htmlFor="cfg-cname" className="block text-xs font-medium text-slate-700 mb-1.5">
              Destino CNAME (para www e subdomínios)
            </label>
            <input
              id="cfg-cname"
              type="text"
              value={cnameTarget}
              onChange={(e) => setCnameTarget(e.target.value)}
              placeholder={hostingType === 'paas_cname' ? 'meu-app.onrender.com' : domain}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label htmlFor="cfg-dir" className="block text-xs font-medium text-slate-700 mb-1.5">
              Pasta do Diretório no Servidor
            </label>
            <input
              id="cfg-dir"
              type="text"
              value={appDirectory}
              onChange={(e) => setAppDirectory(e.target.value)}
              placeholder="/var/www/meu-servidor"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              required
            />
          </div>

          <div className="flex items-end gap-3">
            <div className="w-28 shrink-0">
              <label htmlFor="cfg-port" className="block text-xs font-medium text-slate-700 mb-1.5">
                Porta Interna
              </label>
              <input
                id="cfg-port"
                type="number"
                min={80}
                max={65535}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                required
              />
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              {savingConfig ? 'Salvando...' : 'Salvar Configuração'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-700 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Teste Ao Vivo do Banco de Dados (SQLite)
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Tudo o que você criar ou editar abaixo é gravado diretamente no arquivo <span className="font-mono text-slate-800">data/servidor.sqlite</span> via API REST.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar no banco..."
                className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Todos', 'Ativo', 'Pendente', 'Arquivado'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleAddItem} className="grid grid-cols-1 md:grid-cols-12 gap-3 py-4 border-b border-slate-100">
          <div className="md:col-span-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome do registro (ex: Cliente Alpha)"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Categoria"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <div className="md:col-span-4">
            <input
              type="text"
              value={newDetails}
              onChange={(e) => setNewDetails(e.target.value)}
              placeholder="Descrição ou valor salvo no banco"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <div className="md:col-span-1">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as ItemStatus)}
              className="w-full px-2 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Ativo">Ativo</option>
              <option value="Pendente">Pendente</option>
              <option value="Arquivado">Arquivado</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creatingItem}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {creatingItem ? 'Gravando...' : 'Gravar no Banco'}
            </button>
          </div>
        </form>

        {loading ? (
          <div className="py-8 space-y-3">
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-900">Nenhum registro encontrado</p>
            <p className="mt-1 text-xs text-slate-500">
              Use o formulário acima para inserir um novo registro no banco SQLite.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Nome</th>
                  <th className="py-3 pr-4">Categoria</th>
                  <th className="py-3 pr-4">Detalhes</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                        {typeof item.id === 'number' ? `#${item.id}` : item.id.slice(0, 6)}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          item.name
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          item.category
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-600 max-w-md">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDetails}
                            onChange={(e) => setEditDetails(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-slate-300 rounded"
                          />
                        ) : (
                          item.details
                        )}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {isEditing ? (
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as ItemStatus)}
                            className="px-2 py-1 text-xs border border-slate-300 rounded"
                          >
                            <option value="Ativo">Ativo</option>
                            <option value="Pendente">Pendente</option>
                            <option value="Arquivado">Arquivado</option>
                          </select>
                        ) : (
                          renderStatusLabel(item.status)
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
                              title="Salvar alteração"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
                              title="Cancelar"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                              title="Editar"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
