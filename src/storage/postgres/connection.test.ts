import type { PeerCertificate } from 'node:tls';
import postgres from 'postgres';
import { expect, it } from 'vitest';
import { postgresTransport } from './connection.js';

it('selects certificate-verified transport for a remote database and rejects a requested downgrade', () => {
  expect(postgresTransport('postgres://db.example/database').ssl).toMatchObject({ rejectUnauthorized: true });
  expect(() => postgresTransport('postgres://db.example/db?sslmode=require')).toThrow('verified');
  const url = 'postgres://[::1]:5438/db';
  const client = postgres(url, postgresTransport(url));
  expect(client.options).toMatchObject({ host: ['::1'], port: [5438], ssl: false });
  expect(postgresTransport('postgres://localhost/db?sslmode=verify-full').ssl).toMatchObject({ rejectUnauthorized: true });
  expect(() => postgresTransport('invalid-secret')).toThrow(/^Invalid PostgreSQL connection URL$/);
});

it('verifies IPv6 IP subject alternative names against the certificate bytes', () => {
  // Public test certificate with one IP SAN. No private key is needed to check its identity.
  const raw = Buffer.from('MIIBpTCCAUqgAwIBAgIUJKP8R8YwtGXN08Pw2+bAvfjEjrQwCgYIKoZIzj0EAwIwGTEXMBUGA1UEAwwOcHVibGljLWZpeHR1cmUwHhcNMjYxMTMwMTYyMzUzWhcNMjYxMjAxMTYyMzUzWjAZMRcwFQYDVQQDDA5wdWJsaWMtZml4dHVyZTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABAoagejA5XtaaXCbd0E9frT3rmcZnn99a/oyWBd4qo2iV6zbBjCWTzh/0SFWuzuqHAc9487CIhQ2FDDfzQR3jRmjcDBuMB0GA1UdDgQWBBRpMBQAgliGyU5GA69ZO1KJN1fB4zAfBgNVHSMEGDAWgBRpMBQAgliGyU5GA69ZO1KJN1fB4zAPBgNVHRMBAf8EBTADAQH/MBsGA1UdEQQUMBKHECABDbgAAAAAAAAAAAAAAAEwCgYIKoZIzj0EAwIDSQAwRgIhANcXeuuXFxa8Mpudmc+eSDiwaYYWVqzdWx5ne0UXZJhsAiEA7siS0ZnDABplMWmIl0j1FKBoEUSQQrHLspbitcZvpWQ=', 'base64');
  const cert = { raw } as PeerCertificate;
  for (const [address, matches] of [['2001:db8::1', true], ['2001:db8::2', false]] as const) {
    const { ssl } = postgresTransport(`postgres://[${address}]/db`);
    if (typeof ssl !== 'object' || !ssl.checkServerIdentity) throw Error('Expected verified TLS');
    expect(ssl.checkServerIdentity(address, cert) === undefined).toBe(matches);
  }
});
