import type { SnapshotSelector } from './selector.js';
import type { Sql, TransactionSql } from 'postgres';
import { persistedJsonDigest, stableJsonDigest, type GraphFact, type GraphSnapshot } from '@weftlet/core';

export async function initializePostgres(sql: Sql) {
  await sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(923716115)`;
    await tx`CREATE SCHEMA IF NOT EXISTS weftlet_v1`;
    await tx`CREATE TABLE IF NOT EXISTS weftlet_v1.generations (
      generation text PRIMARY KEY, persisted_digest text NOT NULL,
      envelope bytea NOT NULL, fact_count integer NOT NULL CHECK (fact_count >= 0)
    )`;
    await tx`CREATE TABLE IF NOT EXISTS weftlet_v1.assertions (
      generation text NOT NULL REFERENCES weftlet_v1.generations(generation),
      ordinal integer NOT NULL CHECK (ordinal >= 0), record bytea NOT NULL,
      PRIMARY KEY (generation, ordinal)
    )`;
  });
}

const generationKey = (s: SnapshotSelector) => stableJsonDigest([s.repositoryId, s.snapshotId]);
type Header = { persisted_digest: string; envelope: Buffer; fact_count: number };

async function load(tx: TransactionSql, selector: SnapshotSelector) {
  const key = generationKey(selector);
  const [header] = await tx<Header[]>`SELECT persisted_digest, envelope, fact_count FROM weftlet_v1.generations WHERE generation = ${key}`;
  if (!header) throw Error('No PostgreSQL snapshot matches the selected repository and snapshot ID');
  if (header.persisted_digest !== selector.persistedGraphDigest) throw Error('PostgreSQL snapshot conflicts with the pinned digest');
  const meta: Omit<GraphSnapshot, 'facts'> = JSON.parse(header.envelope.toString('utf8'));
  if (meta.manifest.repositoryId !== selector.repositoryId || meta.manifest.snapshotId !== selector.snapshotId) throw Error('PostgreSQL snapshot identity mismatch');
  const facts: GraphFact[] = [];
  for await (const rows of tx<{ ordinal: number; record: Buffer }[]>`SELECT ordinal, record FROM weftlet_v1.assertions
    WHERE generation = ${key} ORDER BY ordinal`.cursor(128)) {
    for (const row of rows) {
      if (row.ordinal !== facts.length) throw Error('PostgreSQL assertion sequence is incomplete');
      facts.push(JSON.parse(row.record.toString('utf8')));
    }
  }
  const snapshot = { ...meta, facts };
  if (facts.length !== header.fact_count || persistedJsonDigest(snapshot) !== selector.persistedGraphDigest) throw Error('PostgreSQL snapshot integrity mismatch');
  return snapshot;
}

export function readPostgresSnapshot(sql: Sql, selector: SnapshotSelector) {
  return sql.begin('isolation level repeatable read read only', tx => load(tx, selector));
}

/** Receives an independently verified committed bundle. A generation becomes visible in one commit. */
export async function writePostgresSnapshot(sql: Sql, snapshot: GraphSnapshot, digest: string) {
  const { facts, ...metadata } = snapshot;
  const selector = { repositoryId: metadata.manifest.repositoryId, snapshotId: metadata.manifest.snapshotId, persistedGraphDigest: digest };
  const key = generationKey(selector);
  return sql.begin(async tx => {
    const inserted = await tx`INSERT INTO weftlet_v1.generations (generation, persisted_digest, envelope, fact_count)
      VALUES (${key}, ${digest}, ${Buffer.from(JSON.stringify(metadata))}, ${facts.length})
      ON CONFLICT (generation) DO NOTHING RETURNING generation`;
    if (!inserted.length) {
      await load(tx, selector);
      return { ...selector, facts: facts.length, reused: true };
    }
    let batch: { generation: string; ordinal: number; record: Buffer }[] = [], bytes = 0;
    const flush = async () => {
      await tx`INSERT INTO weftlet_v1.assertions ${tx(batch, 'generation', 'ordinal', 'record')}`;
      batch = []; bytes = 0;
    };
    for (const [ordinal, fact] of facts.entries()) {
      const record = Buffer.from(JSON.stringify(fact));
      batch.push({ generation: key, ordinal, record }); bytes += record.length;
      if (bytes >= 1024 * 1024 || batch.length === 256) await flush();
    }
    if (batch.length) await flush();
    return { ...selector, facts: facts.length, reused: false };
  });
}
