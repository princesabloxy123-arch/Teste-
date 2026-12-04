import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  DatabaseItem,
  DeployStepState,
  DnsRecord,
  DnsRecordType,
  HostingType,
  ItemStatus,
  SiteConfig,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function tsToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export async function ensureUserWorkspaceSeeded(userId: string): Promise<void> {
  const configPath = `users/${userId}/config/main`;
  const configRef = doc(db, 'users', userId, 'config', 'main');

  try {
    const snap = await getDoc(configRef);
    if (!snap.exists()) {
      await setDoc(configRef, {
        ownerId: userId,
        domain: 'meudominio.com.br',
        cname_target: 'meudominio.com.br',
        server_ip: '203.0.113.10',
        hosting_type: 'vps_ip',
        app_directory: '/var/www/meu-servidor',
        port: 3000,
        ssl_enabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const batch = writeBatch(db);
      const dnsCol = collection(db, 'users', userId, 'dnsRecords');
      const defaults: Array<{
        record_type: DnsRecordType;
        host: string;
        value: string;
        ttl: number;
        notes: string;
      }> = [
        {
          record_type: 'A',
          host: '@',
          value: '203.0.113.10',
          ttl: 3600,
          notes: 'Aponta o domínio raiz (sem www) para o IP do seu servidor',
        },
        {
          record_type: 'CNAME',
          host: 'www',
          value: 'meudominio.com.br',
          ttl: 3600,
          notes: 'Redireciona www.meudominio.com.br para o domínio principal',
        },
        {
          record_type: 'TXT',
          host: '@',
          value: 'v=spf1 ~all',
          ttl: 3600,
          notes: 'Registro SPF básico de proteção DNS',
        },
      ];

      for (const rec of defaults) {
        const ref = doc(dnsCol);
        batch.set(ref, {
          ownerId: userId,
          ...rec,
          is_active: true,
          createdAt: serverTimestamp(),
        });
      }

      const itemsCol = collection(db, 'users', userId, 'items');
      const itemRef = doc(itemsCol);
      batch.set(itemRef, {
        ownerId: userId,
        name: 'Projeto Conectado ao Firebase',
        category: 'Firebase Cloud',
        details: 'Dados sincronizados no Firestore e prontos para Firebase Hosting',
        status: 'Ativo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }
}

export function subscribeUserConfig(
  userId: string,
  onChange: (config: SiteConfig | null) => void
): Unsubscribe {
  const path = `users/${userId}/config/main`;
  return onSnapshot(
    doc(db, 'users', userId, 'config', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      const d = snap.data();
      onChange({
        id: snap.id,
        domain: String(d.domain ?? 'meudominio.com.br'),
        cname_target: String(d.cname_target ?? 'meudominio.com.br'),
        server_ip: String(d.server_ip ?? '203.0.113.10'),
        hosting_type: (d.hosting_type as HostingType) ?? 'vps_ip',
        app_directory: String(d.app_directory ?? '/var/www/meu-servidor'),
        port: Number(d.port ?? 3000),
        ssl_enabled: d.ssl_enabled ? 1 : 0,
        updated_at: tsToIso(d.updatedAt),
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeUserDnsRecords(
  userId: string,
  onChange: (records: DnsRecord[]) => void
): Unsubscribe {
  const path = `users/${userId}/dnsRecords`;
  const q = query(
    collection(db, 'users', userId, 'dnsRecords'),
    where('ownerId', '==', userId),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DnsRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          record_type: d.record_type as DnsRecordType,
          host: String(d.host ?? ''),
          value: String(d.value ?? ''),
          ttl: Number(d.ttl ?? 3600),
          notes: String(d.notes ?? ''),
          is_active: d.is_active ? 1 : 0,
          created_at: tsToIso(d.createdAt),
        };
      });
      onChange(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeUserItems(
  userId: string,
  onChange: (items: DatabaseItem[]) => void
): Unsubscribe {
  const path = `users/${userId}/items`;
  const q = query(
    collection(db, 'users', userId, 'items'),
    where('ownerId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DatabaseItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          category: String(d.category ?? ''),
          details: String(d.details ?? ''),
          status: (d.status as ItemStatus) ?? 'Ativo',
          created_at: tsToIso(d.createdAt),
          updated_at: tsToIso(d.updatedAt),
        };
      });
      onChange(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeUserSteps(
  userId: string,
  onChange: (steps: DeployStepState[]) => void
): Unsubscribe {
  const path = `users/${userId}/steps`;
  const q = query(
    collection(db, 'users', userId, 'steps'),
    where('ownerId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DeployStepState[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          step_key: String(d.step_key ?? docSnap.id),
          completed: d.completed ? 1 : 0,
          updated_at: tsToIso(d.updatedAt),
        };
      });
      onChange(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveUserConfigFirestore(
  userId: string,
  next: Partial<SiteConfig>
): Promise<void> {
  const path = `users/${userId}/config/main`;
  const ref = doc(db, 'users', userId, 'config', 'main');
  try {
    const snap = await getDoc(ref);
    const domain = clampString(next.domain ?? 'meudominio.com.br', 253).toLowerCase();
    const cnameTarget = clampString(next.cname_target ?? domain, 253).toLowerCase();
    const serverIp = clampString(next.server_ip ?? '203.0.113.10', 253);
    const hostingType: HostingType = next.hosting_type === 'paas_cname' ? 'paas_cname' : 'vps_ip';
    const appDirectory = clampString(next.app_directory ?? '/var/www/meu-servidor', 180);
    const port = Math.min(65535, Math.max(80, Math.trunc(Number(next.port ?? 3000))));
    const sslEnabled = Boolean(next.ssl_enabled ?? true);

    if (snap.exists()) {
      await updateDoc(ref, {
        domain,
        cname_target: cnameTarget,
        server_ip: serverIp,
        hosting_type: hostingType,
        app_directory: appDirectory,
        port,
        ssl_enabled: sslEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        domain,
        cname_target: cnameTarget,
        server_ip: serverIp,
        hosting_type: hostingType,
        app_directory: appDirectory,
        port,
        ssl_enabled: sslEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncUserDnsDefaultsFirestore(
  userId: string,
  config: SiteConfig
): Promise<void> {
  const path = `users/${userId}/dnsRecords`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'users', userId, 'dnsRecords'), where('ownerId', '==', userId))
    );
    const batch = writeBatch(db);
    for (const d of existingSnap.docs) {
      batch.delete(d.ref);
    }

    const col = collection(db, 'users', userId, 'dnsRecords');
    const recordsToCreate: Array<{
      record_type: DnsRecordType;
      host: string;
      value: string;
      ttl: number;
      notes: string;
    }> =
      config.hosting_type === 'paas_cname'
        ? [
            {
              record_type: 'CNAME',
              host: 'www',
              value: clampString(config.cname_target, 255),
              ttl: 3600,
              notes: 'Aponta www para o CNAME fornecido pela plataforma',
            },
            {
              record_type: 'A',
              host: '@',
              value: clampString(config.server_ip, 255),
              ttl: 3600,
              notes: 'Aponta o domínio raiz (@) no Registro.br',
            },
          ]
        : [
            {
              record_type: 'A',
              host: '@',
              value: clampString(config.server_ip, 255),
              ttl: 3600,
              notes: 'Aponta o domínio principal (sem www) para o IP do seu servidor',
            },
            {
              record_type: 'CNAME',
              host: 'www',
              value: clampString(config.domain, 255),
              ttl: 3600,
              notes: `Aponta www.${config.domain} via CNAME para o domínio principal`,
            },
          ];

    recordsToCreate.push({
      record_type: 'TXT',
      host: '@',
      value: 'v=spf1 ~all',
      ttl: 3600,
      notes: 'Registro SPF básico de proteção DNS',
    });

    for (const r of recordsToCreate) {
      batch.set(doc(col), {
        ownerId: userId,
        ...r,
        is_active: true,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addUserDnsRecordFirestore(
  userId: string,
  payload: {
    record_type: DnsRecordType;
    host: string;
    value: string;
    ttl: number;
    notes: string;
  }
): Promise<void> {
  const path = `users/${userId}/dnsRecords`;
  try {
    await addDoc(collection(db, 'users', userId, 'dnsRecords'), {
      ownerId: userId,
      record_type: payload.record_type,
      host: clampString(payload.host, 100),
      value: clampString(payload.value, 255),
      ttl: Math.min(86400, Math.max(60, Math.trunc(payload.ttl))),
      notes: clampString(payload.notes, 240),
      is_active: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserDnsRecordFirestore(
  userId: string,
  recordId: string
): Promise<void> {
  const path = `users/${userId}/dnsRecords/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'dnsRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createUserItemFirestore(
  userId: string,
  payload: { name: string; category: string; details: string; status: ItemStatus }
): Promise<void> {
  const path = `users/${userId}/items`;
  try {
    await addDoc(collection(db, 'users', userId, 'items'), {
      ownerId: userId,
      name: clampString(payload.name, 120),
      category: clampString(payload.category, 80),
      details: clampString(payload.details, 400),
      status: payload.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserItemFirestore(
  userId: string,
  itemId: string,
  payload: { name: string; category: string; details: string; status: ItemStatus }
): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'items', itemId), {
      name: clampString(payload.name, 120),
      category: clampString(payload.category, 80),
      details: clampString(payload.details, 400),
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserItemFirestore(userId: string, itemId: string): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleUserStepFirestore(
  userId: string,
  stepKey: string,
  completed: boolean
): Promise<void> {
  const path = `users/${userId}/steps/${stepKey}`;
  const ref = doc(db, 'users', userId, 'steps', stepKey);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        completed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        step_key: clampString(stepKey, 50),
        completed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
