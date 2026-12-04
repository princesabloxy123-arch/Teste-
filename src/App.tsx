import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Database,
  Flame,
  FolderTree,
  GitBranch,
  Globe,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  Server,
  X,
} from 'lucide-react';
import type {
  DatabaseItem,
  DeployStepState,
  DnsRecord,
  DnsRecordType,
  ItemStatus,
  RecordId,
  ServerHealth,
  SiteConfig,
} from './types';
import { OverviewAndDbView } from './components/OverviewAndDbView';
import { RegistroBrDnsView } from './components/RegistroBrDnsView';
import { DirectoryAndHostingView } from './components/DirectoryAndHostingView';
import { StepByStepGuideView } from './components/StepByStepGuideView';
import { PlatformsView } from './components/PlatformsView';
import { FirebaseGuideView } from './components/FirebaseGuideView';
import {
  auth,
  FIREBASE_PROJECT_INFO,
  googleProvider,
  testFirestoreConnection,
} from './lib/firebase';
import {
  addUserDnsRecordFirestore,
  createUserItemFirestore,
  deleteUserDnsRecordFirestore,
  deleteUserItemFirestore,
  ensureUserWorkspaceSeeded,
  saveUserConfigFirestore,
  subscribeUserConfig,
  subscribeUserDnsRecords,
  subscribeUserItems,
  subscribeUserSteps,
  syncUserDnsDefaultsFirestore,
  toggleUserStepFirestore,
  updateUserItemFirestore,
} from './lib/firestoreService';

type SectionKey = 'overview' | 'dns' | 'directories' | 'platforms' | 'firebase' | 'guide';

const NAV_ITEMS: Array<{ key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Servidor e Banco', icon: Database },
  { key: 'dns', label: 'Registro.br e CNAME', icon: Globe },
  { key: 'directories', label: 'Diretórios e Hospedagem', icon: FolderTree },
  { key: 'platforms', label: 'Plataformas GitHub', icon: GitBranch },
  { key: 'firebase', label: 'Firebase (Com Imagens)', icon: Flame },
  { key: 'guide', label: 'Passo a Passo e Configs', icon: ListChecks },
];

const FALLBACK_CONFIG: SiteConfig = {
  id: 'default',
  domain: 'meudominio.com.br',
  cname_target: 'meudominio.com.br',
  server_ip: '203.0.113.10',
  hosting_type: 'vps_ip',
  app_directory: '/var/www/meu-servidor',
  port: 3000,
  ssl_enabled: 1,
  updated_at: new Date().toISOString(),
};

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionKey>('firebase');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasExpressBackend, setHasExpressBackend] = useState<boolean | null>(null);

  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(FALLBACK_CONFIG);
  const [dnsRecords, setDnsRecords] = useState<DnsRecord[]>([]);
  const [items, setItems] = useState<DatabaseItem[]>([]);
  const [steps, setSteps] = useState<DeployStepState[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const notify = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserWorkspaceSeeded(nextUser.uid);
        } catch {
          notify('err', 'Falha ao inicializar workspace no Firestore.');
        }
      }
    });
    return () => unsubAuth();
  }, [notify]);

  const fetchExpressHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as Omit<ServerHealth, 'mode'>;
        setHasExpressBackend(true);
        setHealth({ ...data, mode: 'express-sqlite' });
        return true;
      }
      setHasExpressBackend(false);
      return false;
    } catch {
      setHasExpressBackend(false);
      return false;
    }
  }, []);

  const loadExpressData = useCallback(async () => {
    setLoading(true);
    try {
      const ok = await fetchExpressHealth();
      if (!ok) {
        setHealth({
          status: 'online',
          mode: 'firebase-cloud',
          uptimeSeconds: 0,
          nodeVersion: 'Browser',
          cwd: 'dist/ (Firebase Hosting)',
          dbPath: 'Cloud Firestore',
          dbSizeBytes: 0,
          requestHost: window.location.host,
          protocol: window.location.protocol.replace(':', ''),
          counts: {
            dnsRecords: dnsRecords.length,
            databaseItems: items.length,
            completedSteps: steps.filter((s) => s.completed === 1).length,
          },
        });
        return;
      }

      const [cRes, dRes, rRes, sRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/dns'),
        fetch('/api/records'),
        fetch('/api/checklist'),
      ]);

      if (cRes.ok) setConfig((await cRes.json()) as SiteConfig);
      if (dRes.ok) setDnsRecords((await dRes.json()) as DnsRecord[]);
      if (rRes.ok) setItems((await rRes.json()) as DatabaseItem[]);
      if (sRes.ok) setSteps((await sRes.json()) as DeployStepState[]);
    } catch {
      notify('err', 'Falha ao carregar dados do servidor.');
    } finally {
      setLoading(false);
    }
  }, [fetchExpressHealth, notify]);

  useEffect(() => {
    if (!authReady) return;

    if (user) {
      setLoading(true);
      const unsubConfig = subscribeUserConfig(user.uid, (next) => {
        if (next) setConfig(next);
        setLoading(false);
      });
      const unsubDns = subscribeUserDnsRecords(user.uid, (list) => {
        setDnsRecords(list);
      });
      const unsubItems = subscribeUserItems(user.uid, (list) => {
        setItems(list);
      });
      const unsubSteps = subscribeUserSteps(user.uid, (list) => {
        setSteps(list);
      });

      return () => {
        unsubConfig();
        unsubDns();
        unsubItems();
        unsubSteps();
      };
    } else {
      loadExpressData();
    }
  }, [authReady, user, loadExpressData]);

  useEffect(() => {
    if (user) {
      setHealth({
        status: 'online',
        mode: 'firebase-cloud',
        uptimeSeconds: 0,
        nodeVersion: 'Firebase SDK',
        cwd: 'dist/ (Firebase Hosting)',
        dbPath: FIREBASE_PROJECT_INFO.projectId,
        dbSizeBytes: 0,
        requestHost: window.location.host,
        protocol: window.location.protocol.replace(':', ''),
        counts: {
          dnsRecords: dnsRecords.length,
          databaseItems: items.length,
          completedSteps: steps.filter((s) => s.completed === 1).length,
        },
      });
    }
  }, [user, dnsRecords.length, items.length, steps]);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('ok', 'Conectado ao Firebase Firestore com sua conta Google.');
    } catch {
      notify('err', 'Login Google cancelado ou bloqueado pelo navegador.');
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    notify('ok', 'Sessão encerrada.');
  };

  const handleSaveConfig = async (next: Partial<SiteConfig>) => {
    if (user) {
      await saveUserConfigFirestore(user.uid, next);
      notify('ok', 'Configuração salva no Firebase Firestore.');
      return;
    }
    if (!hasExpressBackend) {
      setConfig((prev) => ({ ...(prev ?? FALLBACK_CONFIG), ...next } as SiteConfig));
      notify('ok', 'Entre com Google para salvar permanentemente no Firestore.');
      return;
    }
    const res = await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Erro ao salvar configuração.');
      return;
    }
    setConfig(data as SiteConfig);
    notify('ok', 'Configuração de domínio e diretório salva no banco.');
    fetchExpressHealth();
  };

  const handleSyncDefaultDns = async () => {
    if (user && config) {
      await syncUserDnsDefaultsFirestore(user.uid, config);
      notify('ok', 'Tabela DNS sincronizada no Firebase Firestore.');
      return;
    }
    if (!hasExpressBackend) {
      notify('err', 'Entre com Google para salvar a zona DNS no Firestore.');
      return;
    }
    const res = await fetch('/api/dns/sync-defaults', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Erro ao gerar registros DNS.');
      return;
    }
    setDnsRecords(data as DnsRecord[]);
    notify('ok', 'Tabela DNS sincronizada com seu domínio e IP.');
    fetchExpressHealth();
  };

  const handleAddDnsRecord = async (payload: {
    record_type: DnsRecordType;
    host: string;
    value: string;
    ttl: number;
    notes: string;
  }) => {
    if (user) {
      await addUserDnsRecordFirestore(user.uid, payload);
      notify('ok', 'Entrada DNS salva no Firestore.');
      return;
    }
    if (!hasExpressBackend) {
      notify('err', 'Entre com Google para salvar registros DNS no Firestore.');
      return;
    }
    const res = await fetch('/api/dns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Erro ao adicionar registro DNS.');
      return;
    }
    setDnsRecords((prev) => [...prev, data as DnsRecord]);
    notify('ok', 'Entrada DNS adicionada ao plano de zona.');
    fetchExpressHealth();
  };

  const handleDeleteDnsRecord = async (id: RecordId) => {
    if (user) {
      await deleteUserDnsRecordFirestore(user.uid, String(id));
      notify('ok', 'Entrada DNS removida do Firestore.');
      return;
    }
    if (!hasExpressBackend) return;
    const res = await fetch(`/api/dns/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      notify('err', 'Erro ao remover entrada DNS.');
      return;
    }
    setDnsRecords((prev) => prev.filter((r) => r.id !== id));
    notify('ok', 'Entrada DNS removida.');
    fetchExpressHealth();
  };

  const handleCreateItem = async (payload: {
    name: string;
    category: string;
    details: string;
    status: ItemStatus;
  }) => {
    if (user) {
      await createUserItemFirestore(user.uid, payload);
      notify('ok', 'Registro salvo no Firebase Firestore.');
      return;
    }
    if (!hasExpressBackend) {
      notify('err', 'Entre com Google para gravar registros no Firestore.');
      return;
    }
    const res = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Erro ao gravar registro no SQLite.');
      return;
    }
    setItems((prev) => [data as DatabaseItem, ...prev]);
    notify('ok', 'Registro salvo no banco SQLite.');
    fetchExpressHealth();
  };

  const handleUpdateItem = async (
    id: RecordId,
    payload: { name: string; category: string; details: string; status: ItemStatus }
  ) => {
    if (user) {
      await updateUserItemFirestore(user.uid, String(id), payload);
      notify('ok', 'Registro atualizado no Firestore.');
      return;
    }
    if (!hasExpressBackend) return;
    const res = await fetch(`/api/records/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Erro ao atualizar registro.');
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === id ? (data as DatabaseItem) : item)));
    notify('ok', 'Registro atualizado no banco SQLite.');
  };

  const handleDeleteItem = async (id: RecordId) => {
    if (user) {
      await deleteUserItemFirestore(user.uid, String(id));
      notify('ok', 'Registro excluído do Firestore.');
      return;
    }
    if (!hasExpressBackend) return;
    const res = await fetch(`/api/records/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      notify('err', 'Erro ao excluir registro.');
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    notify('ok', 'Registro removido do banco SQLite.');
    fetchExpressHealth();
  };

  const handleToggleStep = async (stepKey: string, completed: boolean) => {
    if (user) {
      await toggleUserStepFirestore(user.uid, stepKey, completed);
      return;
    }
    if (!hasExpressBackend) {
      notify('err', 'Entre com Google para salvar seu checklist no Firestore.');
      return;
    }
    const res = await fetch(`/api/checklist/${encodeURIComponent(stepKey)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (!res.ok) {
      notify('err', 'Erro ao atualizar checklist.');
      return;
    }
    const updated = (await res.json()) as DeployStepState;
    setSteps((prev) => {
      const exists = prev.some((s) => s.step_key === stepKey);
      if (exists) return prev.map((s) => (s.step_key === stepKey ? updated : s));
      return [...prev, updated];
    });
    fetchExpressHealth();
  };

  const currentNav = NAV_ITEMS.find((n) => n.key === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <Server className="w-5 h-5 text-blue-700 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              HostBR Painel
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveSection(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700 truncate">
            {user ? user.email : config?.domain ?? 'meudominio.com.br'}
          </div>
          <div className="font-mono truncate">
            {user ? `Firestore · ${FIREBASE_PROJECT_INFO.projectId}` : config?.app_directory ?? '/var/www/meu-servidor'}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>HostBR</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{currentNav.label}</span>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={handleGoogleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair do Google
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar com Google
            </button>
          )}
        </header>

        {feedback && (
          <div
            className={`px-4 sm:px-8 py-2.5 text-xs font-medium border-b ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewAndDbView
              health={health}
              config={config}
              items={items}
              loading={loading}
              onSaveConfig={handleSaveConfig}
              onCreateItem={handleCreateItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onRefreshHealth={async () => {
                await fetchExpressHealth();
              }}
            />
          )}

          {activeSection === 'dns' && (
            <RegistroBrDnsView
              config={config}
              dnsRecords={dnsRecords}
              onSyncDefaults={handleSyncDefaultDns}
              onAddDnsRecord={handleAddDnsRecord}
              onDeleteDnsRecord={handleDeleteDnsRecord}
            />
          )}

          {activeSection === 'directories' && <DirectoryAndHostingView config={config} />}

          {activeSection === 'platforms' && <PlatformsView config={config} />}

          {activeSection === 'firebase' && <FirebaseGuideView config={config} />}

          {activeSection === 'guide' && (
            <StepByStepGuideView
              config={config}
              steps={steps}
              onToggleStep={handleToggleStep}
            />
          )}
        </main>
      </div>
    </div>
  );
}
