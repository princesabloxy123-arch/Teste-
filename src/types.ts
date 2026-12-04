export type HostingType = 'vps_ip' | 'paas_cname';

export type DnsRecordType = 'A' | 'CNAME' | 'TXT' | 'MX' | 'AAAA';

export type ItemStatus = 'Ativo' | 'Pendente' | 'Arquivado';

export type RecordId = string | number;

export interface SiteConfig {
  id: RecordId;
  domain: string;
  cname_target: string;
  server_ip: string;
  hosting_type: HostingType;
  app_directory: string;
  port: number;
  ssl_enabled: number;
  updated_at: string;
}

export interface DnsRecord {
  id: RecordId;
  record_type: DnsRecordType;
  host: string;
  value: string;
  ttl: number;
  notes: string;
  is_active: number;
  created_at: string;
}

export interface DatabaseItem {
  id: RecordId;
  name: string;
  category: string;
  details: string;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
}

export interface DeployStepState {
  step_key: string;
  completed: number;
  updated_at: string;
}

export interface ServerHealth {
  status: 'online';
  mode: 'express-sqlite' | 'firebase-cloud';
  uptimeSeconds: number;
  nodeVersion: string;
  cwd: string;
  dbPath: string;
  dbSizeBytes: number;
  requestHost: string;
  protocol: string;
  counts: {
    dnsRecords: number;
    databaseItems: number;
    completedSteps: number;
  };
}

export interface DnsVerifyResult {
  domain: string;
  checkedAt: string;
  aRecords: string[];
  cnameRecords: string[];
  nsRecords: string[];
  txtRecords: string[];
  errors: {
    a?: string;
    cname?: string;
    ns?: string;
    txt?: string;
  };
  propagated: boolean;
}
