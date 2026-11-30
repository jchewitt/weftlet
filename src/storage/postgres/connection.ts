import { X509Certificate } from 'node:crypto';
import { isIP } from 'node:net';
import { checkServerIdentity, type PeerCertificate } from 'node:tls';
import type { Options, Sql } from 'postgres';

function verifyDatabaseHost(host: string, cert: PeerCertificate) {
  if (isIP(host)) {
    return new X509Certificate(cert.raw).checkIP(host) ? undefined : Error('PostgreSQL certificate does not match the database IP');
  }
  return checkServerIdentity(host, cert);
}

export function postgresTransport(connection: string) {
  let url: URL;
  try { url = new URL(connection); } catch { throw Error('Invalid PostgreSQL connection URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.hostname.includes(',')) {
    throw Error('Use a PostgreSQL URL with one explicit database host');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const local = ['localhost', '127.0.0.1', '::1'].includes(host.toLowerCase());
  const modes = [...url.searchParams.getAll('ssl'), ...url.searchParams.getAll('sslmode')];
  if (modes.length > 1 || modes.some(mode => mode !== 'verify-full' && !(local && mode === 'disable'))) {
    throw Error('Use verified PostgreSQL TLS (sslmode=verify-full). Loopback connections also support sslmode=disable.');
  }
  const ssl = !local || modes[0] === 'verify-full'
    ? { rejectUnauthorized: true, checkServerIdentity: (_name: string, cert: PeerCertificate) => verifyDatabaseHost(host, cert) }
    : false;
  const port = Number(url.port || process.env.PGPORT || 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PostgreSQL port');
  // postgres.js splits string hosts on ':' and accepts parallel arrays for IPv6.
  // Its runtime and BaseOptions support arrays, while Options narrows both fields.
  const options: Options<{}> = {
    // @ts-expect-error Driver accepts host and port arrays together.
    host: [host],
    // @ts-expect-error See host above.
    port: [port], ssl,
  };
  return options;
}

/** Only the database commands load the optional driver. Connection details stay on the server. */
export async function withPostgres<T>(run: (sql: Sql) => Promise<T>): Promise<T> {
  const connection = process.env.WEFTLET_POSTGRES_URL;
  if (!connection) throw Error('Set WEFTLET_POSTGRES_URL for PostgreSQL storage');
  const transport = postgresTransport(connection);
  const { default: postgres } = await import('postgres').catch(() => {
    throw Error('Install the optional postgres@3 driver alongside @weftlet/toolkit for PostgreSQL storage');
  });
  let sql: Sql;
  try { sql = postgres(connection, { ...transport, max: 1, onnotice: () => {}, connect_timeout: 10 }); }
  catch { throw Error('Invalid PostgreSQL connection configuration'); }
  try { return await run(sql); }
  finally { await sql.end({ timeout: 5 }); }
}
