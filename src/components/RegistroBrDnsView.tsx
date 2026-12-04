import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type { DnsRecord, DnsRecordType, DnsVerifyResult, RecordId, SiteConfig } from '../types';

interface RegistroBrDnsViewProps {
  config: SiteConfig | null;
  dnsRecords: DnsRecord[];
  onSyncDefaults: () => Promise<void>;
  onAddDnsRecord: (payload: {
    record_type: DnsRecordType;
    host: string;
    value: string;
    ttl: number;
    notes: string;
  }) => Promise<void>;
  onDeleteDnsRecord: (id: RecordId) => Promise<void>;
}

export const RegistroBrDnsView: React.FC<RegistroBrDnsViewProps> = ({
  config,
  dnsRecords,
  onSyncDefaults,
  onAddDnsRecord,
  onDeleteDnsRecord,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [recordType, setRecordType] = useState<DnsRecordType>('CNAME');
  const [host, setHost] = useState('subdominio');
  const [value, setValue] = useState(config?.domain ?? 'meudominio.com.br');
  const [ttl, setTtl] = useState('3600');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);

  const [verifyDomain, setVerifyDomain] = useState(config?.domain ?? '');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<DnsVerifyResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  React.useEffect(() => {
    if (config?.domain) {
      setVerifyDomain((prev) => (prev ? prev : config.domain));
    }
  }, [config]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncDefaults();
    } finally {
      setSyncing(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!host.trim() || !value.trim()) return;
    setAdding(true);
    try {
      await onAddDnsRecord({
        record_type: recordType,
        host: host.trim(),
        value: value.trim(),
        ttl: Number(ttl) || 3600,
        notes: notes.trim() || 'Registro DNS personalizado',
      });
      setHost('');
      setNotes('');
    } finally {
      setAdding(false);
    }
  };

  const queryGoogleDns = async (targetDomain: string): Promise<DnsVerifyResult> => {
    const fetchType = async (typeName: string, expectedTypeCode: number): Promise<string[]> => {
      const r = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(targetDomain)}&type=${typeName}`
      );
      if (!r.ok) return [];
      const payload = (await r.json()) as {
        Answer?: Array<{ type: number; data: string }>;
      };
      return (payload.Answer ?? [])
        .filter((a) => a.type === expectedTypeCode)
        .map((a) => a.data.replace(/^"|"$/g, '').replace(/\.$/, ''));
    };

    const [aRecords, cnameRecords, nsRecords, txtRecords] = await Promise.all([
      fetchType('A', 1),
      fetchType('CNAME', 5),
      fetchType('NS', 2),
      fetchType('TXT', 16),
    ]);

    return {
      domain: targetDomain,
      checkedAt: new Date().toISOString(),
      aRecords,
      cnameRecords,
      nsRecords,
      txtRecords,
      errors: {},
      propagated: aRecords.length > 0 || cnameRecords.length > 0 || nsRecords.length > 0,
    };
  };

  const handleVerifyDns = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = verifyDomain.trim().toLowerCase();
    if (!target) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetch(`/api/dns/verify?domain=${encodeURIComponent(target)}`);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          setVerifyError(data.error || 'Não foi possível consultar este domínio.');
          setVerifyResult(null);
        } else {
          setVerifyResult(data as DnsVerifyResult);
        }
      } else {
        const dohResult = await queryGoogleDns(target);
        setVerifyResult(dohResult);
      }
    } catch {
      try {
        const dohResult = await queryGoogleDns(target);
        setVerifyResult(dohResult);
      } catch {
        setVerifyError('Erro de conexão ao consultar DNS.');
      }
    } finally {
      setVerifying(false);
    }
  };

  const activeDomain = config?.domain ?? 'meudominio.com.br';

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-5 border-b border-slate-100 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Configuração de DNS e CNAME no Registro.br
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-3xl">
              Depois de comprar o domínio <span className="font-mono text-slate-900">{activeDomain}</span> no Registro.br, acesse o painel do domínio, clique em <strong className="font-medium text-slate-900">Configurar Zona DNS (Modo Avançado)</strong> e cadastre exatamente as entradas abaixo.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Sincronizando...' : 'Gerar Tabela para Meu Domínio/IP'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-5 border-b border-slate-100 text-sm">
          <div>
            <div className="font-semibold text-slate-900">01. Como liberar o DNS no Registro.br</div>
            <p className="mt-1.5 text-slate-600 leading-relaxed">
              Ao comprar o domínio, mantenha os servidores DNS padrão do próprio Registro.br (<span className="font-mono text-xs">a.dns.br</span> / <span className="font-mono text-xs">b.dns.br</span>) e clique em <strong>Configurar Endereçamento</strong> → <strong>Modo Avançado (Editar Zona)</strong>.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">02. Regra importante da CNAME no .br</div>
            <p className="mt-1.5 text-slate-600 leading-relaxed">
              O Registro.br aceita <span className="font-mono text-xs">CNAME</span> em subdomínios (<span className="font-mono text-xs">www</span>, <span className="font-mono text-xs">app</span>, <span className="font-mono text-xs">api</span>). Na raiz (<span className="font-mono text-xs">@</span> ou vazio), use um registro tipo <span className="font-mono text-xs">A</span> apontando para o IP do seu servidor.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">03. Tempo para liberar e propagar</div>
            <p className="mt-1.5 text-slate-600 leading-relaxed">
              Após salvar a zona DNS no Registro.br, clique em <strong>Salvar Alterações</strong> no fim da página deles. A propagação leva em média de <strong>15 minutos a 2 horas</strong> (máximo 24h).
            </p>
          </div>
        </div>

        <div className="pt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 pr-4">Tipo</th>
                <th className="py-3 pr-4">Nome / Host (no Registro.br)</th>
                <th className="py-3 pr-4">Valor / Destino</th>
                <th className="py-3 pr-4">TTL</th>
                <th className="py-3 pr-4">Finalidade</th>
                <th className="py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dnsRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                    {rec.record_type}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-900 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <span>{rec.host === '@' ? `@ (ou deixe em branco)` : rec.host}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(rec.host === '@' ? '' : rec.host, `h-${rec.id}`)}
                        className="p-1 text-slate-400 hover:text-slate-800 rounded"
                        title="Copiar host"
                      >
                        {copiedKey === `h-${rec.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-900">
                    <div className="inline-flex items-center gap-2">
                      <span>{rec.value}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(rec.value, `v-${rec.id}`)}
                        className="p-1 text-slate-400 hover:text-slate-800 rounded"
                        title="Copiar valor"
                      >
                        {copiedKey === `v-${rec.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.ttl}s
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 max-w-sm">
                    {rec.notes}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteDnsRecord(rec.id)}
                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded"
                      title="Remover entrada DNS"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleAdd} className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-2">
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as DnsRecordType)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="CNAME">CNAME</option>
              <option value="A">A</option>
              <option value="TXT">TXT</option>
              <option value="MX">MX</option>
              <option value="AAAA">AAAA</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="Host (ex: painel)"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Valor destino"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <div className="md:col-span-1">
            <input
              type="number"
              min={60}
              max={86400}
              value={ttl}
              onChange={(e) => setTtl(e.target.value)}
              placeholder="3600"
              className="w-full px-2 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observação"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={adding}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar DNS
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-700 shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Verificador Real de Propagação DNS (Consulta Direta na Internet)
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Digite seu domínio ou subdomínio (ex: <span className="font-mono text-slate-800">www.{activeDomain}</span>) para verificar se o Registro.br já liberou os apontamentos A, CNAME, NS e TXT.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerifyDns} className="pt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={verifyDomain}
              onChange={(e) => setVerifyDomain(e.target.value)}
              placeholder="www.seudominio.com.br"
              className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>
          <button
            type="submit"
            disabled={verifying}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4" />
            {verifying ? 'Consultando DNS...' : 'Verificar DNS Agora'}
          </button>
        </form>

        {verifyError && (
          <div className="mt-4 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2.5 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}

        {verifyResult && (
          <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {verifyResult.propagated ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">
                      Domínio respondendo no DNS global: {verifyResult.domain}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span className="text-amber-700">
                      Nenhum registro encontrado ainda para {verifyResult.domain} (não comprado ou ainda propagando)
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Consultado em {new Date(verifyResult.checkedAt).toLocaleTimeString('pt-BR')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-700 mb-1.5">Registros A (IPv4)</div>
                {verifyResult.aRecords.length > 0 ? (
                  <ul className="space-y-1 font-mono text-slate-900 tabular-nums">
                    {verifyResult.aRecords.map((ip) => (
                      <li key={ip}>{ip}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">Sem resposta A</span>
                )}
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-700 mb-1.5">Registros CNAME</div>
                {verifyResult.cnameRecords.length > 0 ? (
                  <ul className="space-y-1 font-mono text-slate-900">
                    {verifyResult.cnameRecords.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">Sem CNAME direto</span>
                )}
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-700 mb-1.5">Servidores NS</div>
                {verifyResult.nsRecords.length > 0 ? (
                  <ul className="space-y-1 font-mono text-slate-900">
                    {verifyResult.nsRecords.map((ns) => (
                      <li key={ns}>{ns}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">Sem NS retornado</span>
                )}
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="font-semibold text-slate-700 mb-1.5">Registros TXT</div>
                {verifyResult.txtRecords.length > 0 ? (
                  <ul className="space-y-1 font-mono text-slate-900 break-all">
                    {verifyResult.txtRecords.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">Sem TXT</span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
