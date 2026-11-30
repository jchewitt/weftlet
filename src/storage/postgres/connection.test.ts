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
