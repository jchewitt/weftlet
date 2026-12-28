# Validation evidence

## Hosted reader recovery candidate after 0.18.2

On Linux, the Fuseki 5.6.0 `scripts/agent-read-study/run.sh --budget-volume` study
restored 15,206 public quads, started the packed reader and verified authenticated
readiness. With B pinned and E current, forced expiry of both reader grants
preserved both exact assertions during concurrent requests. A second expiry of
B recovered through readiness and kept the default viewer on B. The restored
reader checks also exercised stdio MCP and Chromium. Focused tests in
`tests/hosted-recovery.test.ts`, `tests/hosted-check.test.ts` and
`tests/hosted-read-mcp.test.ts` passed (12 tests). They cover identity drift,
bounded retry, concurrent shutdown, transport errors and independent diagnostics
after failed references. The study uses disposable public data. Private deployment
replay and the cause of earlier unlogged outages remain unverified.

## Storage lifecycle candidate after 0.18.2

Public fixtures on Linux, Node 24.19.0 and pnpm 10.18.2. The frozen install and build passed. Across 18 focused storage, retention, inspection, delivery, coordination and recovery suites, 158 tests passed with the native Windows open-writer check skipped. A second run of clean comparison, retention maintenance and snapshot lifecycle passed all 25 tests after hardening reconstruction against an existing file with altered facts and an unchanged manifest. Architecture checks passed with advisory findings. No consumer cache, private dataset, model service or credentials were used.

### Repeated local publication

From the source checkout, run `WEFTLET_SNAPSHOT_FORMAT=brotli-v1 pnpm exec tsx scripts/storage-study/lifecycle.ts 800 100`, replacing 800 with 0 or 80 for the smaller fixtures. These measurements exercise the established 0.18.2 local policy path in three separate caches. Each started with a 103-byte managed root descriptor (4,096 allocated bytes), excluding package installation. Each used one declared scope, a zero history target to select every eligible generation, shared SCIP storage, companion retirement and one independent clean comparison on the last revision. A zero target deliberately exposes the protected floor.

Each run made 101 real commits with real SCIP, strict validation and a saved-graph read after every maintenance cycle. The initial six extractions used a deterministic fixture provider. All 100 successors reused six artifacts each. Changes alternate between validation notes and generated TypeScript. Every notes-only change produced a separate snapshot and reused the same index digest. Each maintained cache held two snapshots after the first successor, with one shared index blob after notes changes or two after code changes. All three final independent comparisons passed. Table values are file bytes. The last column is the highest allocation sampled immediately before maintenance through that revision.

| Facts | Revision | Logical total | Allocated total | Snapshot lengths | SCIP blob lengths | Highest pre-maintenance sample |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 552 | 0 | 107,894 | 131,072 | 51,029 | 37,281 | 131,072 |
| 552 | 10 | 211,046 | 270,336 | 101,368 | 74,565 | 319,488 |
| 552 | 50 | 271,345 | 434,176 | 101,304 | 74,568 | 483,328 |
| 552 | 100 | 350,900 | 643,072 | 101,770 | 74,571 | 692,224 |
| 792 | 0 | 176,062 | 196,608 | 75,736 | 80,742 | 196,608 |
| 792 | 10 | 348,178 | 401,408 | 151,578 | 161,487 | 475,136 |
| 792 | 50 | 407,760 | 565,248 | 150,797 | 161,490 | 638,976 |
| 792 | 100 | 487,543 | 774,144 | 151,491 | 161,493 | 847,872 |
| 2952 | 0 | 824,714 | 847,872 | 325,815 | 479,315 | 847,872 |
| 2952 | 10 | 1,643,558 | 1,703,936 | 649,793 | 958,633 | 2,027,520 |
| 2952 | 50 | 1,706,028 | 1,867,776 | 651,820 | 958,636 | 2,191,360 |
| 2952 | 100 | 1,782,664 | 2,076,672 | 649,263 | 958,639 | 2,400,256 |

| Facts | Median prepare + maintain | Median full head read | Process CPU | Process max RSS | Wall time |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 552 | 358 ms | 24 ms | 176 s | 690 MiB | 305 s |
| 792 | 472 ms | 31 ms | 244 s | 760 MiB | 376 s |
| 2,952 | 1,300 ms | 109 ms | 812 s | 949 MiB | 849 s |

The synthetic runs overlapped on a shared host. CPU and RSS measure the parent only. Full head reads measure graph loading. For bounded query times see the separate [compact reader comparison](guides/COMPACT-SNAPSHOTS.md). Allocation sums regular file blocks. Within-operation peaks, directories, recovery reserve and installation size require separate measurement. Graph and index lengths levelled off. Other files, including maintenance journals, continued to grow. On the 2,952-fact fixture, logical bytes outside snapshots and blobs rose from 35,132 at revision 10 to 174,762 at revision 100. This leaves durable metadata retention open. These fixtures are much smaller than a full production monorepo.

Separate regressions cover PR closure, worktree removal, active readers, pins, changed and recreated bookmarks, grace boundaries, interrupted writes, insufficient estimated reserve, real killed coordination owners, unchanged quarantine, cache-only reconstruction, missing artifacts and preserved current evidence. Multiple simultaneous development teams and sustained PR throughput need additional scale runs.

### Five hosted publications

Ran `FUSEKI_JAR=/path/to/jena-fuseki-server-5.6.0.jar WEFTLET_BROWSER_EXECUTABLE=/usr/bin/chromium bash scripts/agent-read-study/run.sh --budget-volume` against a fresh private loopback TDB2 database. The installed-command handler ran in the source test with real queries, a changed review, a simulated impossible reserve and actual retirement. Two scopes shared one current generation. Independent RDF term counting matched. Logical review protected the current, rollback and pinned generations while retiring two others.

| Phase | Published term bytes | Allocated TDB2 bytes |
| --- | ---: | ---: |
| Five generations | 4,392,693 | 22,884,352 |
| Three retained | 2,981,581 | 29,962,240 |
| Offline compaction | 2,981,581 | 5,541,888 |

A live backup was refused. Offline dump and restore into a new database recovered all 15,206 public quads from a 276,809-byte gzip archive. The restarted reader retained the expected proof, protected history and logical total. This measures a disposable database with old files removed during compaction. Production backups and retained old directories require additional space. Full-volume fault injection, large authenticated deployments, many concurrent scopes, and production capacity targets remain unverified.

## 0.18.2 file classification release verification

The [trusted release](https://github.com/jchewitt/weftlet/actions/runs/51266121379) published both packages and dispatched the documentation update. Both release tags resolve to `1db3333fecb807134bdaaa2365b479215a067947`. The npm downloads matched the prepared archives byte for byte and by SHA-512. [Extraction change](https://github.com/jchewitt/weftlet/pull/173) · [Mixed rollup regression](https://github.com/jchewitt/weftlet/pull/175) · [Version PR](https://github.com/jchewitt/weftlet/pull/174)

| Package release | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| [`@weftlet/core@0.18.2`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.18.2) | 23,026 | `sha512-DHva9MkhpW2kVipKMwLstVAlxtr6F+BvisgTasHcNz5CRQBvlZ6uwQ6ObKnQWoBOOJnYHTNZiIet/qvAuV6eXA==` |
| [`@weftlet/toolkit@0.18.2`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.18.2) | 1,145,513 | `sha512-05mTGRL7KGigiYOclP8fwajQhh2yUMWAB2WZ+jm9vDBv0flsEeOYDWku0LkaqbUS9dFgTqtabdVbn2TzFUawaw==` |

A fresh Linux install on Node 24.19.0 with install scripts disabled matched both integrities. CLI help, initialization and configuration validation passed. With simulated Codex responses, the installed toolkit rejected an explicit helper kind mismatch at positions 12 and 13 without exposing file paths. The valid mixed rollup yielded 14 assertions with the expected test, helper and Markdown kinds. The 0.18.1 artifact remained byte-identical. The new artifact used a distinct key and was reused on repeat. See the [upgrade guide](PROVIDERS.md#how-repository-files-get-their-kinds) for the one-time extraction refresh.

[Hosted reader qualification](https://github.com/jchewitt/weftlet/actions/runs/51266123242) ran separately. Live provider extraction and private consumer recovery remain unverified.

## 0.18.1 semantic extraction release verification

The [trusted release](https://github.com/jchewitt/weftlet/actions/runs/51217343978) published both packages, recorded the GitHub releases and dispatched the documentation update. Both tags point to `f9f8add42dc794298f73a67ce49434dcc422593b`. The registry downloads matched the prepared archives byte for byte and by SHA-512. [Extraction changes](https://github.com/jchewitt/weftlet/pull/170) · [Version PR](https://github.com/jchewitt/weftlet/pull/171) · [Standalone checks](https://github.com/jchewitt/weftlet/actions/runs/51217344031)

| Package release | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| [`@weftlet/core@0.18.1`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.18.1) | 23,024 | `sha512-cbr6BIEVgAWS/X9RfzpnWzXTmoIk7dwONwNcVVCuHMcpf5Fnb+kIcvWaa7b1W2M+rrOShAkemTHTYCpmWyXZUA==` |
| [`@weftlet/toolkit@0.18.1`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.18.1) | 1,141,306 | `sha512-M6JWp0xwRICtFiAFsiFgPI7z82rmCIj+j6R70E/CnrnpvZPwnM3+7oHLnZzJPCmMHDKSVx/orvwsxNJT8DkmAQ==` |

A fresh Linux install on Node 24.19.0 with install scripts disabled matched both integrities. CLI help, initialization and configuration validation passed. The installed toolkit reproduced the [controlled rejection checks](#semantic-extraction-rejection-diagnostics), including missing and stale retry output, an unexpected citation path and missing diagnostics. It reused public 0.17.2 and 0.18.0 semantic artifacts before and after a stable-ID rename with unchanged bytes and no provider authentication.

The [Fuseki qualification](https://github.com/jchewitt/weftlet/actions/runs/51217343959) passed. A separate disposable Fuseki 5.6.0 test restored 15,206 public quads. Two MCP clients read their respective pinned assertions through the published toolkit and Chromium verified the historical assertion in the viewer. Private cutover, live model behavior and the original rejected response remain unverified.

## 0.18.0 shared reader release verification

Both npm archives matched the prepared files byte for byte and the SHA-512 values below. Both package tags resolve to `e161ced0b832c90b7e089af3268ea54304e65ac5`. The trusted workflow published the pair, created the GitHub releases and dispatched the documentation update. Website deployment runs separately. [Reader change](https://github.com/jchewitt/weftlet/pull/167) · [Version PR](https://github.com/jchewitt/weftlet/pull/168) · [Release workflow](https://github.com/jchewitt/weftlet/actions/runs/50891846398)

| Package release | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| [`@weftlet/core@0.18.0`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.18.0) | 23,017 | `sha512-xMVreSs4xCaKG7Yxzng1wIr2V5me8OpRkHhx8aRVDwxr/NalOcqjw+03IeDBDVSG9Kc8wdauTMWULsIuwMsw9A==` |
| [`@weftlet/toolkit@0.18.0`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.18.0) | 1,133,557 | `sha512-d2suCN7wZLP32442eJys77d9dZ/8gXFniVQOfPapjbOHPkmqMW/RNmtAupoFqqMPyC91A1bjw30sMK7ZFy7k6Q==` |

A fresh npm install with exact versions and install scripts disabled on Linux Node 24.19.0 matched both integrities. CLI help, initialization and configuration validation passed. The [release commit qualification](https://github.com/jchewitt/weftlet/actions/runs/50891846591) passed shared reads, low-space refusal and Compose recovery. The [operator guide](guides/HOSTED-FUSEKI.md#check-two-reviews-before-switching-traffic) covers permission boundaries, testing and rollback for a private deployment.

The public recovery fixture used the freshly installed npm CLI and MCP server in place of locally packed archives. After restoring 15,206 public quads on Fuseki 5.6.0, two concurrent MCP clients recovered their respective original assertions from one URL. Chromium opened a selected historical proof. An unknown ID, a retired ID and a request outside the configured scope all failed. This exercise leaves private deployment, real proxy routing and consumer-scale memory use for field testing.

## 0.17.2 fresh installation release verification

Both npm downloads matched the prepared workflow archives byte for byte and matched the registry SHA-512 values. Both package tags point to `f9c949b89fbf075416e10c0d25598fd42114e3a3`. GitHub completed trusted publication, release records and the downstream documentation dispatch. The website deployment is tracked separately. [Fix](https://github.com/jchewitt/weftlet/pull/163) · [Version PR](https://github.com/jchewitt/weftlet/pull/164) · [Release workflow](https://github.com/jchewitt/weftlet/actions/runs/50122760249)

| Package release | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| [`@weftlet/core@0.17.2`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.17.2) | 23,016 | `sha512-oJdQZ3MGm6/A+tcxkl+o6gUn10XFa4xcPsRRLu30hK+Tg6hzUBXMTKSnXFJWTI0E/pv3/h48T7+NkM4Y46Gi8w==` |
| [`@weftlet/toolkit@0.17.2`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.17.2) | 1,128,702 | `sha512-sedb16Ii3BplwY8G8KiBX7bQ4/k8AxHQtv7RFJP+UuqtIWFqFJ9pWKE2CLv5n4HrNAtAetkYvuPfb5dhezJc3Q==` |

A fresh public npm install on Linux Node 24.2.0 with `--save-exact --ignore-scripts` matched both archive integrities. CLI help, initialization, config validation, discovery of nine stdio MCP tools and a local SELECT passed. The engine and SPARQL source actor both resolved to 5.6.0. Native Windows startup and onboarding passed in GitHub Actions. A native Windows consumer replay of these public archives remains separate.

### Regression and scope

A fresh 0.17.1 npm install failed at CLI and MCP startup on native Windows and Linux. The generated Comunica 5.4.1 engine constructed the newly resolved SPARQL source actor 5.6.0 without its required HTTP invalidator. On Linux, changing just that actor to 5.5.1 restored CLI help. Frozen installs could miss this regression.

Weftlet now loads Comunica only after a local SELECT passes query checks. The simulated engine failure test covers access to saved evidence, SHACL and remote-query rejection. Linux Node 24.19.0 passed 38 core and 1,317 toolkit tests with four skips. The packed-consumer smoke included real TypeScript indexing, SPARQL, strict validation and MCP. This patch leaves snapshot formats, configuration and hosted storage unchanged.

## 0.17.1 consumer storage follow-up

The Windows field replay with a working dependency lock published the 586,923-assertion graph and checked selected evidence through hosted readers and restart. The separate offline TDB2 compaction study measured about 36.97 GiB allocated before compaction, 39.23 GiB at peak and 2.26 GiB after compaction. The selected proofs survived. These measurements describe one dataset and include no promise of universal savings or exhaustive equivalence. Fuseki remains optional.

## 0.17.1 hosted publication release verification

Both public npm downloads matched their prepared workflow archives byte-for-byte and matched npm's SHA-512 integrity. Both package tags resolve to `d99f1db77caadd11e6a155b397d7d0501d7b5c19`. The release preparation, registry publication, tagged release records and documentation update dispatch passed. [Version PR](https://github.com/jchewitt/weftlet/pull/160) · [Publication workflow](https://github.com/jchewitt/weftlet/actions/runs/48636085881)

| Package release | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| [`@weftlet/core@0.17.1`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.17.1) | 23,012 | `sha512-vv+wPxuZwT4ITmhfcxeMg4SKpsLTgoDzgUucA1yUbrtUYMxm/tBrqxcp8Xjj0Sj3EPeJP58gWCtoiHqFCnZm0Q==` |
| [`@weftlet/toolkit@0.17.1`](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.17.1) | 1,127,150 | `sha512-xTg9nLTOUow070LOjlHh96kpQ0ALVb6eCL2hmWztIRJlcMh71TAEuaC2vcr0sm3oB5B9I6yfiEMQQgS3E20DXg==` |

The measured storage and metadata results below use public Linux fixtures. See the [Windows consumer follow-up](#0171-consumer-storage-follow-up) for the subsequent field replay. [Field-test procedure](guides/HOSTED-FUSEKI.md#first-live-test-on-an-existing-project)

## Bounded assertion writes on a single saved export

On December 10, two fresh Linux overlayfs TDB2 datasets received the same public 15,537-assertion export (manifest SHA-256 `87ee42a474d4a6712fa0d09cf93503269bdd3fce5939d0c8eb378f5fda677ca7`). The control used the single-checkpoint writer at `9e989ce`. The candidate sent 31 assertion update requests. Both submitted the same 174 total checkpoints, verified the complete generation, and returned the same scoped revision and full cited assertion after offline compaction and restart. The replay used the saved bundle and original receipt.

| Allocated bytes | Single-checkpoint writer | Grouped writer |
| --- | ---: | ---: |
| Regular files immediately before assertions | 446,464 | 446,464 |
| Regular files after assertion staging | 290,377,728 | 125,775,872 |
| Regular files after ranking uploads | 306,069,504 | 141,467,648 |
| Regular files after seal | 308,506,624 | 143,757,312 |
| Database directory after publication and shutdown | 309,198,848 | 144,457,728 |
| Database directory after offline compaction | 54,222,848 | 54,222,848 |

On this export the grouped writer reduced post-assertion allocation by 56.7% and settled pre-compaction allocation by 53.3%. These boundary samples leave transient peaks unmeasured. The Windows partial import and its primary timeout remain separate field findings. [Reproduce the allocation study](../scripts/agent-read-study/README.md#measure-one-generation-by-publication-phase)

A separate synthetic public bundle exercised a large metadata envelope. It carried 12,288 coverage strings alongside the small public explorer graph. The single-literal update request was 12,582,600 bytes and exceeded the existing 30-second request timeout in the metadata phase. The candidate bound shorter string tokens within the same guarded update. The same envelope then passed full import verification and publication. A subsequent read recovered every coverage string and the original cited assertion, and a repeat reused the existing seal. This isolates one public failure mode. The field run did not identify its first failing request.

The combined fixes also published a public 64-module TypeScript corpus on Linux. Strict hydration with real SCIP produced 124,532 assertions. Staging the verified export and publishing its scoped head took 427.295 seconds. After shutdown the database directory occupied 5,697,757,184 allocated bytes and the export directory occupied 231,256,064 bytes. Restarting Fuseki returned the original scoped revision and exact cited assertion. This run used one writer and one generation and measured the database before compaction. There is no matched 0.17.0 measurement on this larger corpus. [Qualification results](https://github.com/jchewitt/weftlet/pull/161)

## December 10 native Fuseki publication field test

TradePilot reported that 0.17.0 verified the saved export and its selected citations. The first hosted publication failed after 53m54s on Windows with Fuseki 5.6.0. For 586,923 assertions and 181,496 nodes the dedicated TDB2 directory grew from 0.19 GiB to 48.42 GiB allocated. All 4,586 assertion batches were staged. The last observation showed ranking uploads, an absent metadata checkpoint, zero seals and zero published heads. The visible timeout came from writer-lease cleanup. The first failing request and the relative contributions of indexes and intermediate writes remain unknown. The original snapshots remained byte-identical. The consumer subsequently removed the dedicated partial database and recovered 48.30 GiB of free space. The size inventory, export and diagnostic records survived. Six node/index files accounted for 34.84 GiB and the journal was empty at capture. Hosted reader parity, impact replay, restart and hosted query latency remain open.

A separate public Linux run started with an empty TDB2 directory and published one 15,537-assertion generation. Allocated directory bytes were 212,992 initially, 308,731,904 after publication and shutdown, and 54,255,616 after offline compaction removed the old generation of TDB2 files. Reopening the compacted store returned the original scoped revision and cited assertion. This shows measurable amplification for a single publication without retained graph history. The public fixture does not establish the compacted size or failure cause of the partial Windows import. Reproduce with `bash scripts/agent-read-study/run.sh --single-volume` using the [study prerequisites](../scripts/agent-read-study/README.md).

A repeat on Linux overlayfs measured regular-file allocation at the boundaries between transactions for the same 15,537-assertion fixture. The runner measured 0.43 MiB before the first fact write. Values below are MiB, rounded independently.

| Completed stage | All files | nodes.dat | POS.dat | OSP.dat | nodes-data.obj | journal.jrnl |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Assertion writes | 277.10 | 89.24 | 43.62 | 47.89 | 25.00 | 0 |
| Ranking uploads | 292.06 | 90.45 | 43.62 | 47.89 | 27.96 | 0 |
| Metadata, verification and seal | 294.38 | 90.52 | 43.62 | 47.89 | 29.54 | 0 |

About 94% of the pre-seal file growth occurred during assertion staging on this fixture. The samples measure allocated space between transactions. Neither transient peaks nor the Windows phase breakdown can be inferred from them.

Real Fuseki fault-injection checks committed a fact batch, simulated loss of its acknowledgement, and then simulated a timeout during writer cleanup. The publisher reported the staging error first and retained both causes. An identical input reused the committed checkpoint. A separate test lost the cleanup acknowledgement following a successful seal, confirmed that the scope had no head, and published from the existing seal.

## 0.17.0 self-hosted release verification

Both package tags point to `55d5aea3c54947fcc06c5268b3820de05a562f7a`. Each npm download matched its reviewed workflow archive byte for byte and matched the registry SHA-512. [Version PR](https://github.com/jchewitt/weftlet/pull/141) · [Publication and documentation dispatch](https://github.com/jchewitt/weftlet/actions/runs/48149576605)

| Package | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.17.0` | 23,011 | `sha512-Xc+7cwdtYLD4raXG/bUL0Cp2RJRb1mC1+vjX8T2/cOr3oZvnXeM7jadUeHMGQzAI0GLIilGOblOa7wBaKiEJFg==` |
| `@weftlet/toolkit@0.17.0` | 1,122,257 | `sha512-J6zCBjrLTK/yhgfa7eVdObCByf5YrsJ3YrB54RjbJ+SxolbC50DEYIxnNhdUFPr99XMzjxGy+s4eCbsdZdNc2w==` |

A fresh installation of this registry-verified pair published a public snapshot to private Fuseki/TDB2 and read its scoped revision. Independent installed reader processes tested authenticated access, inspected the exact saved proof through stdio MCP with the producer manifest content digest, and opened the same citation in sandboxed Chromium. The run used a saved bundle and zero model calls. TradePilot-scale cold and warm query latency, volume use and private deployment are open field checks. [Operator guide and live test](guides/HOSTED-FUSEKI.md#first-live-test-on-an-existing-project)

## Installed Fuseki reader and deployment qualification

The installed CLI served a restored, private Fuseki 5.6.0/TDB2 dataset with all 15,206 public fixture quads. The producer's manifest content digest pinned a fresh stdio MCP client. That client and sandboxed Chromium each returned the full original assertion, including its citation and review status. The service required a project credential on API, metadata and asset routes in authenticated mode and refused another snapshot. No project checkout or model provider was used on the reader host.

Two real TypeScript-indexed commits produced 15,537 facts apiece. For the pinned first generation, every catalog facet, its first continuation when present, and three literal searches matched the filesystem responses. The same run returned the four expected cross-domain proof steps, read twelve full proofs for its first 12-fact impact page and resumed two committed staging batches.

The optional Compose test built images from the candidate archives, published a public bundle, queried its cited proof, recreated both services with the existing named volume and verified the exact same scoped revision and assertion. The local image build used the cloud executor's HTTPS proxy and its public CA trust bundle for npm downloads. TLS ingress, Portainer UI deployment, production sizing and private consumer acceptance require separate checks. [Operator and field guide](guides/HOSTED-FUSEKI.md)

## Persistent RDF reader qualification

On November 30, 2026, two independent Node API processes served the public explorer fixture from the same on-disk Fuseki 5.6.0/TDB2 dataset. Sandboxed Chromium opened the viewer and selected Reserve inventory. A fresh stdio MCP client queried the same workflow. Both returned the complete filesystem neighborhood in the same order with matching citations, directions, coverage and frontier. A one-assertion continuation from the first API process resumed in the second. Exact fact, direction/predicate filters and absent node checks also passed. The same harness also passed on the Fluree 4.2.9 ledger-scoped HTTP route after a two-batch load. The largest complete-record response from either engine was three out of 308 facts. The harness uses a precomputed default catalog page to enter the viewer. Historical head switching and production-size request costs remain open. [Run the study](https://github.com/jchewitt/weftlet/blob/main/scripts/hosted-graph-study/README.md) · [Fluree HTTP history results and GraphDB assessment](GRAPH-BACKEND-EVALUATION.md)

## Fuseki/TDB2 storage sizing probe

On November 30, 2026, two successive public synthetic explorer fixtures were exported with Weftlet's N-Quads serializer. The fixture calls were `explorerFixture(10000)` and `explorerFixture(10001)`, with distinct generation IDs on the manifest and facts. Each export was posted as an RDF dataset to Fuseki 5.6.0 using a fresh TDB2 directory. A SPARQL count verified the saved assertion count in each generation. Both directories were retained on the same Linux overlay filesystem. The table measures the database volume after the respective Fuseki process stopped.

| Generations retained | Assertions in new generation | Export bytes for new generation | Quads accepted | Total allocated volume bytes | Total apparent volume bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| First | 10,006 | 35,091,582 | 220,152 | 41,795,584 | 225,691,146 |
| First and second | 10,007 | 35,095,110 | 220,174 | 83,578,880 | 451,383,060 |

Allocated figures use `du -s -B1`; apparent figures add `--apparent-size`. Sparse/preallocated files can produce a large difference. The input exports and server logs were outside the measured volume. Each generation had its own indexes. The result demonstrates the cost of retaining two nearly identical datasets in this layout. Production evidence density, bulk-load peaks, compaction, backups and reclamation under the proposed hosted policy remain to be measured. [Hosted sizing plan](SELF-HOSTED-GRAPH-PLAN.md#how-much-storage-to-provision)


## Self-hosted MCP reads candidate

A fresh stdio MCP client in a directory without project configuration queries a pinned HTTP service. The test compares the first two impact pages, including rank, citations, authority, Markdown and continuation, to the filesystem impact service with the same parsed MCP request. It compares catalog, fact, neighborhood and path results to the JavaScript client and checks foreign snapshot rejection and service unavailability. The packed installation also connects MCP to its detached bundle reader. A local TLS reverse proxy and a new stdio agent process also returned an exact saved impact fact using a bearer token. Incorrect credentials and a mismatched pinned content digest returned tool errors. These public fixtures exercise saved evidence without model calls. Private deployment and consumer-scale impact latency remain separate qualifications.

## Checkout-independent graph service candidate

A real TypeScript-indexed public snapshot was exported and opened through the bundle reader. Two clients and a restarted instance returned the same catalog, exact fact, cited neighborhood, path, and catalog continuation as the source reader. The bundle has its saved commit and scope. Checkout state is unavailable. Tests reject a different requested snapshot, untrusted manifest digest, oversized input, semantic-cache bundle and altered payload. Two-client reads still return the pinned facts after an invalid on-disk replacement. The HTTP access suite exercises credentials, public Host and browser Origin, including metadata and static assets. An independent packed installation served the exported bundle from a temporary directory outside any checkout. A local TLS reverse proxy accepted browser Basic and programmatic bearer credentials, rejected anonymous metadata reads, and served the same catalog snapshot. Sandboxed Chromium 154 opened the authenticated viewer, displayed its detached checkout state and queried its catalog. This used a public fixture. Production ingress and consumer-scale memory remain to be qualified. Remote MCP and PostgreSQL qualification are tracked in the [deployment plan](SELF-HOSTED-GRAPH-PLAN.md).

## Versioned graph read client candidate

The local HTTP regression compares catalog, exact fact, neighborhood and path responses with the underlying snapshot readers, including a second neighborhood page. It checks rejected snapshot IDs, digest mismatches, invalid bounds and the original HTTP route. Client tests cover a URL deployment prefix, a mismatched response identity and a non-JSON HTTP error. The installed-package smoke imports the public client from an independent consumer. Self-hosted deployment, PostgreSQL and remote MCP qualification have their own [acceptance cases](SELF-HOSTED-GRAPH-PLAN.md).

## 0.16.0 release verification

Both npm archives matched the trusted workflow downloads byte for byte. Both Git tags resolved to release commit `adf5199ffb4a77073574ca316343803dbaa44d48`. [Viewer PR](https://github.com/jchewitt/weftlet/pull/138) · [Version PR](https://github.com/jchewitt/weftlet/pull/139) · [Publication and docs dispatch](https://github.com/jchewitt/weftlet/actions/runs/45269301426)

| Package | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.16.0` | 23,009 | `sha512-P0bKgUKuT1WWMB7GttFmajpQvHoA2Ras83u9VcNl0C8jH99Gz4Qg8hG6gKeO4VXHd1QHG+1n04lZiRVlYO/+oQ==` |
| `@weftlet/toolkit@0.16.0` | 1,061,876 | `sha512-1PHkN14BLnbpcrINS7gwhxkzcCtZ1D7nvy6fhOhiTylJsOeYzSxdojUnY9GVI3NFWqaF0FnxpoUnCzV+Pj2Stg==` |

A fresh npm consumer installed the exact 0.16.0 pair. Its CLI exported a focused public report from a saved snapshot. In sandboxed Chromium 154 the report opened the shipping rule, its implementation and an incoming caller with the saved `src/worker.ts:4` citation. This exercises the registry-distributed assets. Consumer-specific evidence selection remains a separate field check.

## 0.15.0 release verification

The trusted workflow published both packages from commit `5290b50c2e0f646b5f0050a93f99bac1886e3286`. Both registry downloads matched the reviewed workflow archives and the independent release rehearsal byte for byte. Both package tags resolved to that commit. [Feature PR](https://github.com/jchewitt/weftlet/pull/136) · [Version PR](https://github.com/jchewitt/weftlet/pull/137) · [Publication and docs dispatch](https://github.com/jchewitt/weftlet/actions/runs/45234243645)

| Package | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.15.0` | 23,005 | `sha512-3sOrAxIN/NTVaJyQ/CAIaVq5V/xox2J394150l3doTnot5NuXw4cWPaKqFRdRmRSc7//polfD01Q5f9+DBvt5w==` |
| `@weftlet/toolkit@0.15.0` | 1,059,247 | `sha512-C+DaShIpMN8ezM9kbgH60A7ELPir6q3q76C9K7LMbag1LfHe3GLrm2T+2sWZA2puxE9k0G+t3rIYwlUuXjpKiA==` |

A fresh Linux npm consumer opened two previously hydrated public snapshots. Given only the upstream file at a three-fact budget, the installed CLI returned the three cited steps to the execution workflow where the handoff existed. Removing the documented handoff eliminated the suggestion. The follow-up neighborhood opened on the same snapshot, and both stored snapshot fingerprints survived the reads. The feature publication check passed 1,304 toolkit and 38 core tests, with four optional or platform-specific skips, and a packed-consumer smoke. Private adoption of the new ranking remains a separate replay.

## Focused viewer navigation candidate

Sandboxed Chromium 154 exercised the public reservation fixture in the local explorer and a focused export served from a static subdirectory. Searching for “after reservation” opened the rule by label. Its implementation filter led to `dispatchShipment`, where the incoming `calls` filter returned `consumeReservation` with its saved line citation. The named breadcrumb restored the rule and implementation filter. The test also checks drag/pan/zoom and layout restoration, authority filters, empty results, and a portable frontier that identifies the missing neighborhood while keeping the selected worker visible. The fixture supplies saved facts for browser interaction. A second test hydrates the cross-service business fixture with real TypeScript indexing and an offline semantic provider. It takes the three steps returned by impact.scan and follows each in its recorded direction in the local and portable neighborhood services. All three facts, including their citations, match the agent response.

## First-page impact handoffs candidate

Base release 0.14.0. The public business-context fixture queries the collection task and file on two independently hydrated commits. The only source change between commits is a documented handoff. The query checks its cited implementation path at a fixed page budget, CLI/stdio MCP agreement, provenance and continuation. The public obligation fixture exercises both a stored-data path and a queue path using the producer file alone. The tests use an offline semantic fixture and real TypeScript indexing. The focused business-context, contract-obligation and handoff suites passed 16 tests. The exact-owner, worker and same-group ranking controls also passed. The consumer replay remains outstanding.

## 0.14.0 release verification

Both npm packages carried the `latest` tag at verification. Their downloads matched the trusted workflow archives byte for byte. Both Git tags resolved to release commit `344ee9d17038a63cabd82155f2026864c00d42b9`. The release contains one minor changeset. [Feature PR](https://github.com/jchewitt/weftlet/pull/133) · [Version PR](https://github.com/jchewitt/weftlet/pull/134) · [Publication and docs dispatch](https://github.com/jchewitt/weftlet/actions/runs/45091708299)

| Package | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.14.0` | 22,614 | `sha512-MjQ4MK9J57hcwzC2BrI7WXxMq+gxMaBndNkNxkmXu9mraPTSwbq6ijTT0eahiwAijwVvORBAGrUAvU7bqL7iSQ==` |
| `@weftlet/toolkit@0.14.0` | 1,053,736 | `sha512-VEfAUjtNBMgEvc/4yiho11Zzl72K5eQP2lXGsSntua4SaWZc09DTcjqQbnSURWCiwTcaOndfcireeMVemQ9QWQ==` |

Immediately after publication, npm briefly returned ETARGET for the toolkit. A fresh Linux consumer retried successfully, installed the exact registry pair and ran coordinated retention preparation against a disposable cache. Both text and JSON identified the uncovered profile with four snapshots and one index totaling 2,699 logical bytes. A separate candidate policy selected only the superseded snapshot and preserved the current, rollback and pinned generations. All fixture evidence files retained their original SHA-256 values. The consumer's production policy and enrollment decision remain with its owner.

The release rehearsal passed 1,300 toolkit and 38 core tests, with four optional or platform-specific skips, plus architecture, notices, inventory and the packed-consumer smoke. The version PR matched the independently reviewed release tree. Native NTFS and Linux qualification ran on the feature PR. The [separate documentation deployment](https://github.com/jchewitt/weftlet-docs/actions/runs/45093881691) verifies the hosted site marker.

## Unmanaged profiles in retention reports

The 0.14.0 candidate builds on `73c009b`. The retention regression exercises a declared profile alongside two uncovered profiles, compares a second candidate policy with the original, and checks the exact snapshot and index bytes in the report. It uses disposable local files. The [retention guide](guides/CACHE-RETENTION.md#preview-enrollment-of-a-recently-used-profile) documents the text and JSON summaries. The change is confined to retention reporting, so the setup tutorial, extraction providers, viewer and skills continue to use their existing contracts. Consumer qualification of the new summary remains open.

## 0.13.0 TradePilot storage replay

The November 22 consumer report verified the exact frozen-install npm pair against its SHA-512 digests and all 46 core and 769 toolkit archive members. On native Windows, the direct-RDF task graph passed strict validation with 591,289 facts and 182,834 nodes. An independent clean rebuild reproduced the digest, removed its temporary output and left zero new compiler workspaces. A separate explicit RDF export remained readable with the same compiler digest. On hosted Linux the consumer compiled its ontologies and uploaded a nonempty artifact. CI uploaders that need RDF should request a standalone [compiler export](guides/CACHE-HISTORY.md#compiler-workspace-lifetime).

The default CLI, fresh stdio server and restarted Codex desktop host returned the same historical digest and four ordered facts from saved evidence. The desktop distinguished the historical configuration mismatch from the matching current task snapshot.

Both native NTFS prepares used the same 10,000,000,000-byte history target and 12 pins. Each completed with zero issues and zero eligible bytes.

| Observation | Logical bytes observed | Bytes over target |
| --- | ---: | ---: |
| Before the task build | 14,208,346,175 | 4,208,346,175 |
| After task and feature comparisons | 14,997,188,619 | 4,997,188,619 |

The 788,842,444-byte increase was classified as `profile-not-managed`, predominantly ordinary snapshots and SCIP indexes in the new direct-RDF profile. An issue-free prepare can therefore leave a recently used profile outside the retention policy. See [previewing profile enrollment](guides/CACHE-RETENTION.md#preview-enrollment-of-a-recently-used-profile). The consumer kept its policy and evidence intact. Real-item eviction, index migration, scheduled maintenance and a private viewer deployment remain outside this replay.

A separate disposable Linux fixture checked the guide with the published 0.13.0 CLI. The original policy retained all four snapshots in an undeclared profile. A preview with a separate candidate policy selected only the superseded snapshot and preserved the current, rollback and pinned generations. All fixture evidence files kept their original hashes.

## 0.13.0 release verification

Both public npm packages carried the `latest` tag at verification. Their registry downloads matched the trusted workflow archives byte for byte. Both Git tags resolved to release commit `3742f4317ecde8834f2d4ce62ecd1b782ceb6254`. The fixed-pair release incorporated six changesets. [Version PR](https://github.com/jchewitt/weftlet/pull/125) · [Trusted publishing and documentation dispatch](https://github.com/jchewitt/weftlet/actions/runs/44956528303)

| Package | Archive bytes | Verified SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.13.0` | 22,613 | `sha512-nuhh7UGNkwAz9UB+Qx6VvyHLrkEtkRY3lWv0ZoIyRbo49Wtr6fNWDQnC5uhWBeqcWM7RHH4XmiClSi1wQxEquw==` |
| `@weftlet/toolkit@0.13.0` | 1,050,238 | `sha512-0C5rUj+BIfIk8QetbAiLcdjcIGqEtE8vTScQI1MrgRyTo8XzbbmS2u1XGyaetttu7saI75BThAo2+MkXlZwIvA==` |

A fresh Linux npm consumer installed the exact registry pair and hydrated the public TypeScript pipeline using real SCIP, direct RDF, strict SHACL and an offline semantic provider. Its saved catalog contained 481 facts and 182 nodes. It archived 5 files, restored the compact graph and shared index, checked cutover and returned the identical catalog from a fresh CLI process on the new root. Repeating hydration preserved the snapshot identity and content digest and reused the semantic artifact with zero fresh extractions.

The release workflow dispatched the [separate docs update](https://github.com/jchewitt/weftlet-docs/actions/runs/44957950011).

Native NTFS and Ubuntu retention, real openCAESAR, low-disk recovery and migration measurements are in the [storage qualification](assessments/history-plateau.md#hosted-results). The private consumer replay and any decision to reclaim historical directories remain with the cache owner.

## Compiler workspace lifecycle after 0.12.0

Based on `e07d357`. Linux public fixtures exercised repeated strict hydration with the built-in RDF compiler and a mocked openCAESAR Docker command, downstream failure, cancellation, standalone RDF exports and an overlapping managed-cache operation. A separate child process exited with a registered workspace. Offline recovery and explicit reclamation removed it after matching ownership; a changed marker blocked deletion. A mocked disconnected client with a surviving container retained its workspace. The ordinary graph and semantic stores stayed queryable.

The optional real Docker integration reached Gradle but Maven dependency resolution failed in this environment. Successful real-host compilation and NTFS consumer acceptance remain separate. The operator procedure is in the [cache guide](guides/CACHE-HISTORY.md#compiler-workspace-lifetime).

## Shared SCIP retirement and historical transfer

On Linux, cross-profile retirement removed each generation reference and released the blob after the final owner. An initial native Windows qualification exposed POSIX basename handling for hashed physical names. Retirement now derives that basename with the host path API and tests long logical generation IDs. Tests cover raw/shared mixtures, indefinite retention, reuse of a logical ID, interrupted collection, offline recovery and publication during recovery. A separate native Windows contention run reported EPERM during exclusive head-lock creation. The acquisition now retries within the existing deadline and retains the original error for persistent denial. The snapshot delivery suite uses a real shared-backed producer, strictly validates the transferred graph, queries the restored evidence and reuses semantic artifacts.

An independent public run at `e07d357` migrated two matching legacy indexes among three generations. Index allocation fell from 946,176 to 638,976 bytes on Linux overlayfs. Whole-cache regular-file allocation fell by 303,104 bytes including journal overhead. A compact receiver preserved the historical 60-fact page and reused all 18 semantic artifacts during independent hydration. These measurements cover the public fixture.

## User-cache relocation and recovery

A deterministic Linux fixture restored two separately named compact snapshots from one commit, a shared TypeScript index, semantic artifacts, the current and previous head, a pin and an empty declared profile. A saved query preserved the historical identity, and the restored user cache supported a repeat with zero extractions. Corrupt payloads stopped restore before destination publication. A forced process exit left the final destination absent and preserved the transfer ownership record. Retrying into a fresh directory passed. A detached index reference stopped whole-cache cutover; an unrelated profile could not supply a missing semantic artifact. The check used a local private directory and a public source repository.

## Reviewed SCIP index migration after 0.12.0

Implementation starts from `ec651ae`. On a disposable Linux cache the CLI migrated three verified legacy copies across two profiles, preserving current, previous and pinned graphs and their SCIP bytes. A unique index remained in place. The test ran prepare and apply with external policy and plan files, then confirmed a fresh prepare selected zero groups. Stale and edited plans, active readers, unresolved locks and insufficient recovery capacity have separate checks.

Two child processes in separate fixtures exited at the first real unlink, just before or just after filesystem removal. Offline recovery reconciled the two outcomes, refused corrupted replacements, and allowed a freshly reviewed migration to finish. Run `pnpm exec vitest run tests/scip-index-migration.test.ts`. These checks use public fixtures and the actual filesystem. Consumer allocated-byte measurements, power-loss testing and last-reference collection remain open. [Operator procedure](guides/CACHE-HISTORY.md#apply-a-reviewed-index-migration)

## Legacy SCIP sharing preview after 0.12.0

The candidate based on `2c713d3` adds the read-only `cache retention preview-index-sharing` command. A Linux fixture with three saved generations across two declared repositories verified both legacy filename forms, a pinned generation and an active head. The measured savings increased by exactly one index payload plus one reference file when those destinations already existed. A singleton group reported the cost of its new reference. The CLI and programmatic report agreed. The graph bytes, head and legacy indexes remained readable.

Focused checks exercised ambiguous names, a mismatched index, hard links, undeclared profiles, an orphan, invalid shared destinations, incomplete scans and nested ownership. Run `pnpm exec vitest run tests/scip-migration-preview.test.ts tests/companion-index-retention.test.ts tests/cache-inspection.test.ts`. These fixtures exercise file identity and accounting with public bytes. Measuring authenticated generations and allocated space on the consumer cache remains open. [Operator guide](guides/CACHE-HISTORY.md#preview-sharing-for-existing-indexes)

## Shared index publication after 0.12.0

The opt-in implementation starts from main `ab404dd`. On Linux the public TypeScript fixture ran real SCIP and strict graph validation. Three committed generations produced three references and two distinct index payloads. The unchanged repeat reused semantic extraction. A documentation-only edit shared the original index, and deleting a function changed the index while the first generation retained its definition, citations and snapshot bytes. Independent comparison removed its temporary output.

Three child processes published identical bytes into two profiles under one coordinated root. Scoped reads verified both legacy filename forms and shared content. Corrupt references prevented head advancement under either writer setting. A corrupt blob and a dangling reference-directory link both failed closed. The test also checks that maintenance waits during an active index read. Run `pnpm exec vitest run tests/shared-scip.test.ts` for these public regressions.

The [cache guide](guides/CACHE-HISTORY.md#share-index-bytes-across-new-generations) describes the operational setting. The [production milestones](assessments/shared-scip-indexes.md#production-implementation-order) track migration, retirement and consumer measurement. This fixture has no private cache or live provider dependency.

## 0.12.0 first TradePilot NTFS retention replay

**Historical workspace recognition passed.** TradePilot ran one coordinated prepare with core and toolkit 0.12.0 (both tags at `5377075`). The verified NTFS root, policy digest and scan limits matched the previous run. The policy contained no historical workspace declarations.

| Historical directory group | Directories | All four locks verified idle | All four blocked |
| --- | ---: | ---: | ---: |
| Exact same-profile snapshot ID | 162 | 162 | 0 |
| Same-profile snapshot ID with one trailing UUIDv4 | 32 | 32 | 0 |
| No same-profile snapshot match | 71 | 0 | 71 |

The whole-cache idle count rose from 772 to 1,548. All 284 remaining blockers came from the original activity paths. The reported lock reasons were `unresolved-profile-owner` (12) and `unverified-historical-workspace` (272). Every original lock-file revision was unchanged.

**Cleanup remains blocked.** Prepare reported `canApply: false` and identified 60 candidate files totaling 27,509,181,265 logical bytes. Actual removals were zero. This run exercised prepare only. It included no apply, recurring maintenance or hydration.

## 0.12.0 release verification

Both packages were published from `537707598b64c3ac07d10746b4dfa600b117c6f8`. Their package-specific Git tags resolve to that commit. Both registry downloads matched the SHA-512 values in the trusted workflow’s archive manifest and the independently prepared version-PR archives. [Release workflow](https://github.com/jchewitt/weftlet/actions/runs/44868869206)

| Package | Download bytes | SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.12.0` | 22,609 | `sha512-c0VJL5+R7vdloha44g6uZ40nt5c2UGp89P0eZljaLQs0UVgy3svasvrscmXZLgWkTNkNbkQ+f/ND5M9x8+t2aA==` |
| `@weftlet/toolkit@0.12.0` | 1,008,008 | `sha512-Pm7JYrl37oxIakpCZUek/P4xBN5tUQgn6wlLrNKbgO7P0reJXza06FmNxbgjSYO+MvjYF8YVRxBH4Jq5yT/Ugw==` |

The release tree matched the independently reviewed tree `d71b269d895db4f190deb03b2b68f126b332f0f1`. Linux publication checks passed, including inventory, licensing and packed-consumer validation. Native Windows checks exercised legacy names, long paths, an actively held handle and an exact directory attestation after snapshot retirement. A pre-release run hit an intermittent `EPERM` in an independent head-writer contention test. Its rerun and all checks on the merged fix passed. [Native Windows qualification](https://github.com/jchewitt/weftlet/actions/runs/44867484914/job/136734301245)

A fresh Linux consumer installed the two exact registry archives and ran the published CLI on a disposable coordinated cache. Partial completion preserved the bookmark, an advanced generation stayed protected, and final completion returned a retirement receipt while the explicit replay pin preserved its original snapshot. The source workflow also triggered the [documentation deployment](https://github.com/jchewitt/weftlet-docs/actions/runs/44870591343).

## 0.11.1 consumer prepare on Windows NTFS

The consumer verified both published archives and a frozen install. A fresh MCP client returned the same 30 saved facts and citations. Two strict exact-commit validations and two independent rebuilds passed with matching digests within each pair. Both comparison workspaces were removed. Normal task and feature publication retained 2.435 GB of snapshot and companion-index files for this case.

With the same conservative policy, coordinated prepare verified 772 idle scratch files, clearing 764 previously reported paths and recognizing eight new paths. The remaining 1,060 blockers were four lock files in each of 265 older compiler directories. The preview was inapplicable. It observed 183.437 GB, identified 30 snapshot/index pairs totaling 27.509 GB, and projected 155.927 GB retained. No cleanup ran. A consumer-specific viewer check expected a runtime suffix on static evidence; the consumer owns that check.

Historical source at `479f3f5` allocated `ontology-<snapshotId>`. At `dc785d1` the compiler appended a UUIDv4. The current compiler uses a UUIDv4 alone. The consumer matched 194 of the 265 parent names to a verified snapshot in the same profile. Removing only `ontology-` matched 162. Removing one additional trailing UUIDv4 matched 32. The other 71 lacked this witness. Name matching supplies an ownership lead. Each file still requires revision, filesystem, activity and exclusive-read checks. The subsequent 0.12.0 replay is recorded above. Leave unmatched workspaces blocked unless independent build records establish ownership for the exact physical directory.

The historical compiler regression in `tests/retention-removal.test.ts` covers both previous naming forms, an absolute lock path longer than 260 characters, a missing or ambiguous snapshot, an undeclared profile and retained lock bytes. The operator-declaration regression checks recognition after removing the original snapshot and rejects a different directory at the same path. Native handle exclusion is exercised only on Windows.

## Consumer external-volume and cold recovery observation

The consumer attributed 848 snapshot, index, reference and receipt paths. Its deduplicated compressed cold archive occupied 18.98 GB for 182.73 GB logical input. All 612 distinct payloads round-tripped, and a sample restore succeeded. The live cache remained intact. These figures describe the consumer’s external archive.

Separately, an absolute workspace storage path on another NTFS volume accepted one fresh exact graph. The compact snapshot was approximately 123 MB. Existing semantic bytes were validated and reused without new extraction. This used a different local profile and says nothing about the footprint of older snapshots. The [storage operations and migration queue](CACHE-RETENTION-PLAN.md#storage-location-and-recovery) tracks the four operations separately.

## Owner completion qualification

Public cache fixtures exercise partial and final owner completion, generation changes between prepare and apply, pinned snapshots, retained peer heads, active workspace leases, hard-linked heads, indefinite retention, the 100-owner boundary, invalid declarations and scheduled maintenance boundaries. The 0.11.1 Gradle replay and its outstanding historical-workspace blockers are recorded above.

## 0.11.1 release verification, November 20, 2026 (US Central)

The [release workflow](https://github.com/jchewitt/weftlet/actions/runs/44850826227) published both packages from `af8164510df9c2441065a19a66c09d3db4f30e68`. Both GitHub tags point to that commit. The downloaded npm tarballs matched the prepared GitHub artifacts byte for byte.

| Package | Download bytes | SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.11.1` | 22,603 | `sha512-WXjcjC3LNSUmjVzuWt9b6+1+BbsBW+tgDy/WbS7OaEd5ZmL1kC68nT/6TJG3yHc9qpftaFXktYd16ijQuZqp2A==` |
| `@weftlet/toolkit@0.11.1` | 999,173 | `sha512-PnyUPjRlhKmNvOuXfFocOlyhHhRiaKXPyVQyqb+qgxcEILfDed/xIsNUn5T8wn33V97UvVWaFnTxE6GvNJ14Ww==` |

The [native Windows regression](https://github.com/jchewitt/weftlet/actions/runs/44847404224/job/136670408688) passed on local NTFS. Four idle Gradle scratch files stayed retained. A real write-capable handle blocked both a new preview and application of the previous plan. Closing the handle allowed the original plan to run on the disposable fixture and preserved the scratch contents. A separate fresh Linux consumer installed both published versions and prepared an empty-cache preview with planner v4.

The source workflow dispatched the [0.11.1 documentation update](https://github.com/jchewitt/weftlet-docs/actions/runs/44852354283). The private legacy-cache acceptance step remains a preview on the same Windows cache with the existing policy. No consumer removal is required.

## 0.11.1 Gradle scratch qualification

The patch candidate starts at `2a4d1ab`. The Windows regression uses four ordinary Gradle files, holds a real write-capable handle open during a second preview and apply attempt, then checks retention of the scratch bytes after the handle closes. Separate controls cover the observational planner, unknown ownership, hard links and unrecognized names. The private 181 GB cache still requires a preview using the published patch and its existing policy.

## 0.11.0 consumer decision, November 20, 2026

**Graph compatibility passed. Legacy-cache retention remains a 1.0 blocker.** TradePilot reported the following on Windows/NTFS, Node 24.2.0, with the official core and toolkit archives verified against their published SHA-512 values.

| Check | Consumer result |
| --- | --- |
| Installation | Frozen install matched the release. Three service-image frozen-install checks passed. |
| Exact-source graph comparison | With the same commit, scope and Docker/openCAESAR backend, 0.9.0 and 0.11.0 passed strict SHACL and produced the same digest for 587,034 facts and 181,557 nodes. All 19 semantic artifacts were reused. |
| Independent clean comparison | Original snapshot, SCIP index and head hashes were preserved. The comparison added a receipt and zero permanent snapshots or indexes. |
| Retrieval and invariants | All 30 ranked facts at depth three matched with citations, coverage and diagnostics. Four invariants passed and one remained inconclusive. A fresh MCP process exposed nine read-only tools and matched the CLI. |
| Consumer suite | 64 tests passed with one pre-existing Windows skip. |

Coordination activation succeeded on the existing approximately 181 GB cache. One 44-minute preparation for a **10,000,000,000-byte** target returned exit 1 and `canApply: false`. It listed 30 superseded snapshots and 30 companion indexes totaling 27,509,181,265 logical bytes. The projected remainder was 153.49 GB. Actual removal was zero. Recovery, archive restoration and scheduled maintenance were outside this run.

All 1,824 issues had code `activity-requires-coordination`: four persistent Gradle lock filenames under each of 456 ontology scratch directories. The consumer reported unchanged revisions and no detected writer after the preview. Those observations alone do not establish OS lock ownership. In 0.11.0 the [evaluator](../src/storage/retention/evaluate.ts) treats every inventoried `.lock` suffix as activity, including retained temporary files.

A separate Linux check used the 0.11.0 release checkout and a disposable managed root. The empty-work control produced an applicable preview. Adding four empty files at the reported Gradle paths under one synthetic ontology workspace changed it to exit 1 with exactly four activity issues. All four files were classified as retained temporary data. This isolates the filename trigger without running Gradle or applying a plan. The [work queue](1.0-WORK-QUEUE.md#storage-acceptance-after-the-0110-consumer-run) gives the retest and the two follow-ups.

## 0.11.0 published storage candidate, November 19, 2026

The [release workflow](https://github.com/jchewitt/weftlet/actions/runs/44618981512) published both packages from `0ad6ae7bd2cbf350ea1329464188079ef0835597` after the [version PR](https://github.com/jchewitt/weftlet/pull/102). The [exact-head checks](https://github.com/jchewitt/weftlet/actions/runs/44616462770) covered Linux, the browser explorer, Windows storage, onboarding and relationship retrieval. The [companion-index change](https://github.com/jchewitt/weftlet/pull/112) and version PR each received independent review.

| Package | npm tarball bytes | SHA-512 integrity |
| --- | ---: | --- |
| `@weftlet/core@0.11.0` | 22,582 | `sha512-Dk6dFrW7nrBUWkfWWDmlysLWGWjTLlBM9zrbnUSK2l5aT79qrGhYNpgI1AUaGtT1naU81vxVgNG2AFMPKrkIHg==` |
| `@weftlet/toolkit@0.11.0` | 994,179 | `sha512-JO/0S3QXGr89aYUBS3Ee7Uw9craGq5lRTpoNjSuQ8E+LOpmldlIHVp+HcuqCEdHJAh/t2EF8lJuJ7fLCLQz+uQ==` |

The downloaded npm archives matched the prepared GitHub artifact byte for byte. A fresh consumer installed the public toolkit and resolved its matching core dependency. Both package tags point to the release commit. Consumer cache measurements and the official 1.0 decision remain open.

GitHub dispatched the documentation event. The [initial website run](https://github.com/jchewitt/weftlet-docs/actions/runs/44621776957) stopped when the toolkit tarball still returned HTTP 404 after its registry metadata became visible. Both archives downloaded and passed verification subsequently. The website team can replay the same release payload.

## Coordinated retention removal candidate, November 19, 2026

R3b3a begins at merged PR 104 commit `f7796194a69dad3b1e17ade1938571b9638f0480`.
It separates prepared removal plans from observational reports, revalidates under
exclusive maintenance, retires heads before snapshots and syncs intents/results.
No private cache, provider, automatic retention or npm publication is involved.
Explicit interrupted-owner/journal recovery is R3b3b, not claimed by this slice.
Configurable history targets/indefinite retention remain R4 without a graph-size cap.

Initial 28 focused Linux tests passed (12 removal, 8 coordination,
5 observational planning, 3 CLI). They include actual separate-process admission,
retained evidence bytes/query identity, stale/old plans, policy/expiry changes,
partial failure/cancellation, uncertain journal completion and the source CLI.
The expanded suite passes 39 tests including 14 removal regressions, hashed long
identities, root ownership/directory replacement and unchanged head generation tests.
Build passes after correcting TypeScript narrowing in the new CLI formatter.
Final full/publication/Windows results are recorded with the implementation PR after
execution. Mocked disk failures check
ordering and honest outcomes, not real power-loss recovery.

Review identified apply limit overrides that were silently ignored and CLI alias
normalization before the root guard. Apply now rejects scan overrides (prepared
limits bind), and CLI/API both reject linked roots before canonicalization.
Independent final review approved the implementation and docs, independently
running 39 focused tests plus the final 17 CLI/removal checks. CLI operation flags
now use a shared required/optional table; governance passes with the same 23 advisory
findings as the base. No policies, baseline exceptions or strict graph checks were
weakened. Documentation/version checks, relative links and extraction inventory pass.

Docs add ADR 059 and a removal guide; update the coordination/retention guides,
index, storage plan and queue. README remains a concise entrypoint to detailed
Markdown/site docs. Provider/client setup, authority, examples and version blocks
are unchanged. A changeset records candidate behavior; no manual version bump.

### Prior atomic-generation qualification

PR 104 merged after independent review at `f7796194a69dad3b1e17ade1938571b9638f0480`.
Reviewed head `6def81bde0d8f2c576ccf77773acfcd036e5d2a2` passed full local publication
and hosted runs [44390926705](https://github.com/jchewitt/weftlet/actions/runs/44390926705)
and [44390915810](https://github.com/jchewitt/weftlet/actions/runs/44390915810): 1,198 toolkit
+38 core tests, three optional skips, packing/tutorial/browser, Windows storage,
retrieval and onboarding (34 coordination plus 27 comparison/inspection tests).
Governance passed with 23 advisory findings; the additional reference-resolver
complexity signal was independently reviewed without a policy/baseline change.
Not yet published.

## Atomic head generations candidate, November 18, 2026

R3b2b starts from merged lifecycle commit `1ca2d5981e3cded57a3917bd7c80700e839532f1`.
One atomic head record retains current/previous distinct published IDs; same-ID
publication preserves bytes. Legacy reads, scoped public inspection, inventory and
retention-plan reference accounting preserve historical snapshot bytes and semantic
identities. No pruning, configurable target runtime setting or npm release is
included. Configurable/indefinite retention remains R4, with no necessary-graph cap.

Independent review caught a full old-snapshot parse under the head lock; this was
replaced with a bounded ordinary-file existence check. The target manifest remains
verified before lock acquisition. Linux / Node 24.19.0 / pnpm 10.18.2: build and 27 focused tests passed across
head generations, retention reviews, inspection, scoped access and existing snapshot
lifecycles (including nine new generation regressions). Independent review approved
the final diff and independently reran those 27 checks. Documentation/version
checks, relative destinations, original source identities and `git diff --check`
passed. Full publication and hosted Linux/Windows outcomes are recorded in the
candidate PR after execution; focused tests alone are not those acceptance results.
The initial full local run passed 1,196 toolkit and 38 core tests but found two old
expectations: exact head JSON omitted the new schema version, and a rename-failure
test attempted a same-ID publication that is now intentionally a no-op. Tests were
updated to check the versioned record and fail a distinct-target publication,
retaining old head bytes and both snapshots. No runtime correction was required;
19 focused tests covering those cases and generation tracking pass. Superseded CI
runs are not acceptance; final checks qualify the corrected test suite.

Documentation updates ADR 058, coordination/retention guides, the storage plan and
1.0 queue. README stays concise and links to the detailed docs; provider setup,
source authority, tutorials and version blocks need no behavioral changes. The
changeset records release behavior. No model calls or private consumer actions.

### Prior lifecycle merge qualification

PR 103 merged as `1ca2d5981e3cded57a3917bd7c80700e839532f1` after independent review.
Exact reviewed head `314d18323af4c2eb161a7064bb55da2f8fb235ca` passed all four jobs in
[runs 44381798360](https://github.com/jchewitt/weftlet/actions/runs/44381798360) and
[44382332323](https://github.com/jchewitt/weftlet/actions/runs/44382332323): 1,189 toolkit
and 38 core tests, 3 optional skips; full Linux packaging/browser; native Windows
storage/startup, retrieval and onboarding, including 27 comparison/inspection tests
and 25 coordination tests. The Windows physical-path fixture correction below is
therefore qualified. Governance passed with 22 advisory findings. Not yet published.

## Managed cache lifecycle candidate, November 18, 2026

R3b2a is based on merged foundation commit `b314553e20c28b4be35e7ace0b7e998698753955`.
Explicit root activation is separate from graph configuration and requires quiesced,
upgraded clients. Application operations and raw store I/O adopt coordination;
filename-producing methods require caller-owned scopes. No removal, automatic
recovery, head-format migration, retention limit or npm publication is enabled.

Linux / Node 24.19.0 / pnpm 10.18.2: build and 14 new focused tests passed across
managed access, full lifecycles and raw producer lifetimes. Tests include separate
processes declaring roots in opposite order, external aliases, malformed/overlapping
roots, cancelled admission, delayed child work, synchronous invariant failure and
complete HTTP query/export scopes. The public pipeline exercises real SCIP,
strict RDF/SHACL, unchanged hydration reuse, independent clean comparison,
provider-free saved queries, plan/adoption, profile and verified export/import.
Saved snapshot/artifact fingerprints and configuration remain unchanged; successful
comparisons add only their existing compact receipt. Compiler/indexer lifetime
failure tests mock external process boundaries, not validation results.

Independent review identified and resolved six lifetime/ownership gaps, followed
by a Windows path-casing idempotence correction with a native-only regression.
A cloud environment restart interrupted the aggregate deterministic and initial
packaging commands; neither interrupted command is recorded as a pass. Focused
checks passed after recovery: 25 tests across five files (14 lifecycle/activation
regressions plus 11 foundation/scoped-store checks). Build, documentation, inventory,
licenses, relative links and governance (22 advisory findings) passed. Full
Linux/Windows outcomes will be recorded with the candidate PR. The recovered fresh
packed-consumer run passed, including the managed CLI/public helpers and complete
tutorial/receiving checkout. Initial hosted Linux qualification caught a synchronous
invalid-ID rejection changed into a promise rejection; the store now validates IDs
before asynchronous admission, retaining the existing regression unchanged. That
failed run is not acceptance. The independently reviewed correction passes build
and 28 focused tests, including the unchanged identifier regression; fresh hosted
checks qualify the corrected candidate. The corrected production code then passed
hosted Linux (1,189 toolkit + 38 core tests, three optional skips), packaging,
browser interaction and Windows storage/retrieval. Windows onboarding passed the
packaged tutorial and 27 comparison/inspection/retention checks, then exposed three
fixture expectations comparing an 8.3 temp alias (`RUNNER~1`) with the returned
physical path. Expectations now use the physical filesystem path; alias admission,
escape rejection and uppercase-path assertions remain. No runtime code changed in
that test-only correction, which requires a fresh hosted Windows pass. No live provider, real Docker/SELinux or private consumer run
is claimed. Existing filesystem coordination assumptions remain cooperative and
local; parent-wide inventory/retention reports remain observational.

Documentation adds the activation/custom-integration guide and ADR 057, updates
the retention plan and 1.0 queue, and leaves the concise README pointing to the
docs index. Detailed Markdown remains packaged/site source. Provider/client setup,
evidence authority, examples, graph identities and release versions are unchanged;
the changeset supplies the next generated release entry.

## Cache coordination foundation and retention direction, November 18, 2026

Candidate work based on `66ea5f6` after independently reviewed navigation PR 100
merged. ADR 056 introduces an internal shared-activity/exclusive-maintenance
protocol and scoped snapshot access. Existing production storage paths remain
unchanged; this does not enable pruning, crash recovery or automatic retention.

Linux / Node 24.19.0 / pnpm 10.18.2: build and 38 focused tests across eight files
passed. Actual independent processes exercise concurrent admission, maintenance
draining and killed owners; filesystem checks cover marker ownership, links,
changed roots, unknown records, separate roots and saved-byte preservation.
Independent review found no correctness blocker and requested active-cancellation
coverage. Added passing regressions verify that shared/exclusive callbacks and
pending snapshot-file consumers retain protection after abort until they settle.
Full deterministic/packaging and hosted Windows outcomes are recorded with the PR.

The maintainer clarified retention policy: configurable history targets and an
explicit indefinite mode, rather than a hard per-graph/build cap. Current and pinned
evidence survives a target overage, with clear accounting; real disk constraints
remain separate. Updated the storage plan, work queue, guides, roadmap and 2.0
archive direction. These remain design requirements, not new runtime settings.

The README is reduced to purpose, quick start, agent connection, viewer and
documentation links. Detailed Markdown guides/tutorials/ADRs remain in GitHub;
the docs index now points directly to the advanced contracts formerly summarized
in the README. Generated release-version blocks remain unchanged. Provider/client
contracts, example code, authority guidance and release history require no behavior
change. No model calls, private cache access, deletion or publication occurred.

## Documentation website navigation, November 18, 2026 (UTC)

The root README now links directly to the published documentation website,
getting-started guide, order-store tutorial and API reference. Existing repository
guides and release-version blocks remain available and unchanged.

All four website destinations returned HTTP 200. The release-documentation check
and whitespace check passed. This is a navigation-only edit; runtime, packaging
and provider checks were not rerun, and no package release was triggered.

The earlier docs-receiver failure recorded below was subsequently recovered in
the separately maintained docs repository. [Receiver run 44231549121](https://github.com/jchewitt/weftlet-docs/actions/runs/44231549121)
validated and published 0.10.0 and committed its verified completion record.
The [public release marker](https://weftlet.crowdpigeon.org/weftlet-release.json)
identifies source commit `402c9f898330fff79f7ca8fad2f1bae1dcbd4ec0` and both
0.10.0 packages. The receiver uses the existing ChatGPT-authenticated Codex CLI
on the private Fedora runner; its initial API-key failure is historical.

## 0.10.0 integration and release qualification, November 17, 2026 (Central)

PRs [87–98](https://github.com/jchewitt/weftlet/pulls?q=is%3Apr+is%3Amerged)
received independent agent reviews and merged sequentially with their reviewed
integration trees and passing current-head qualification. PR 93's inherited
workflow-environment finding was fixed in `ee87965`; the Windows CLI fixture's
aggregate timeout/child-close cleanup fix was backported in `22104df` and reviewed
independently. Product timeouts and assertions were unchanged. Redundant and
superseded CI runs were cancelled; their results are not counted as passes.

The bot-generated [release PR 86](https://github.com/jchewitt/weftlet/pull/86)
received a separate independent review at
`fae64a64bcc4675e1a0ccf331b7b0b541dc3f516`. Both packages advance to 0.10.0,
consuming exactly 11 changesets. Release plan, changelogs, generated documentation
and extraction inventory agree; original source-attribution hashes are unchanged.
No uncommitted storage-coordination implementation is included. The release merged
as `402c9f898330fff79f7ca8fad2f1bae1dcbd4ec0`.

[Candidate qualification 44199904855](https://github.com/jchewitt/weftlet/actions/runs/44199904855)
passed all four jobs. Linux passed 1,164 toolkit tests and 38 core tests, with three
optional integration skips, architecture checks (22 advisory findings), inventory,
licenses and fresh packed-consumer smoke using real TypeScript indexing and strict
RDF/SHACL. The sandboxed browser test passed local/portable navigation, filters,
paths, layout restoration and assertion parity. Native Windows passed storage,
startup, provider lifecycle, setup, fixed-budget relationship retrieval and
packaged onboarding/comparison checks. This is deterministic/public-fixture
qualification, not live Claude/OpenCode authentication, semantic quality, actual
client UI loading or new TradePilot acceptance.

[Release run 44201809568](https://github.com/jchewitt/weftlet/actions/runs/44201809568)
passed preparation and npm accepted both archives using trusted publishing. Attempt 1
stopped after 21 visibility checks for toolkit; both exact versions subsequently
became public. Independent downloads match the prepared archives byte for byte
(core 22,587 bytes; toolkit 920,400 bytes) and the registry SHA-512 values:

```text
@weftlet/core@0.10.0
sha512-p6e/+J6Wvo4mwn5Ic6NNc+i3g5bd6P6ZBfCV7Toyk0B74MnfHF3io+jSlQrX1lBnB1LDgOYe4CQdTRm2ErI6Hg==
@weftlet/toolkit@0.10.0
sha512-ZQ9UMWpti3pE47CKMLPcu57rWtYj5vq4v1eF4hY5xXNPDuvF+PpH6hjC6H0Q0rJSjBIuXWKGE4sExk3m5TU0ZQ==
```

Saved acceptance receipts preserve those same package/integrity identities. Only
failed jobs were rerun on the original workflow at the same source commit, restoring
the original archives and receipts; no new version or preparation run was started.
Attempt 2 passed publication verification, records and source-side docs dispatch.
Both package tags and GitHub Releases resolve to the exact release commit above.
The receiver accepted the combined release key
`9611f0a14ea5fac324b6044218e60ec25b092bee69b19da40e14b7f5c1eb0999`.
Its [run 44204740388](https://github.com/jchewitt/weftlet-docs/actions/runs/44204740388)
passed intake but failed the updater-authentication preflight: `OPENAI_API_KEY`
was unavailable and `CODEX_DOCS_MODEL` was empty. Generation, validation and website
publication did not run. The separately owned docs environment needs configuration
and recovery; no credentials were read or changed, no duplicate dispatch was sent,
and this is not a new npm release failure.

The post-merge [main qualification 44201809589](https://github.com/jchewitt/weftlet/actions/runs/44201809589)
also passed all four jobs. The closing documentation-only record passed 39
release-documentation/version tests, generated-documentation and inventory checks,
and whitespace checks, with independent review. This publication does not complete the remaining storage
milestones or authorize the official 1.0 release.

## Integrated 0.10.0 release-documentation review, November 17, 2026 (Central)

Reviewed the integrated source at `de415eb` and pending changesets using the
repository release-documentation skill. Updated the README, documentation index,
provider reference, release overview, setup/CI/storage/delivery guides and public
tutorial to describe the 0.10.0 release scope without claiming npm publication.
Removed stale future-MCP and document-traversal wording and aligned two pending
changeset descriptions before bot-generated changelogs. Versioned/generated boxes,
manifests and historical release/validation records remain unchanged. Existing
evidence-authority guidance, the packaged agent skill and public example code need
no change for this availability correction. Manual 0.9 setup remains documented;
live Claude/OpenCode authentication, actual client loading and semantic quality
remain separate qualifications. R3a stays review-only, with no pruning or byte cap.

Independent static reviews of PRs 87–98 completed. The sole blocking finding was
PR 93's inherited workflow environment: `ee87965` fixes that isolation boundary,
passed 10 focused tests and received independent re-review. The same three-file
fix was propagated to PRs 93–98. PR 89 merged as `a39ab08`; the remaining PRs are
subject to sequential CI/merge checks. Static review is distinct from execution
evidence; this entry does not claim every PR merged or the release published.

Documentation-only checks: `docs:release:check` passed; 36 release-documentation
and three version-package tests passed. The 15 changed guide/index/README pages
passed 224 local link/anchor checks and 14 JSON example parses; illustrative
Markdown inside fenced examples was excluded from navigation checks. Whitespace
checks passed. Inventory regeneration and the complete publication gate remain
part of final integration/release qualification. No model calls, provider logins,
npm publication or docs-site dispatch occurred during this review.

## R3a declared retention reviews, November 17, 2026 (Central)

Implemented for review; [ADR 055](ADR-055-declared-retention-reviews.md) and
[operator guide](guides/CACHE-RETENTION.md). The separate policy declares managed
profiles, active/previous generations, exact-target released heads and historical
pins. Planning and stale-plan checking are read-only; every report has
`canApply: false`. No collector, global byte cap or coordinated deletion is claimed.

Linux / Node 24.19.0 / pnpm 10.18.2: build and 41 focused tests passed across
retention, inventory, real SCIP corpus inspection, snapshot delivery and independent
comparison. After duplicate-key rejection was added to policy/report parsing,
the build and 19 inspection/retention tests passed again. Cases cover preserved
bytes, current/previous/pinned/legacy references, expired pins, advanced heads,
edited/stale reports, scan bounds, hardlinks, symlinks and possible lease activity.

The fresh packed-consumer onboarding tutorial passed with two independent npm
installations, real SCIP/strict validation, repeated snapshot preservation,
temporary clean comparison and verified delivery. Installed retention init/plan/check
ran from another cwd, protected the active head and preserved snapshot bytes.
No model calls occurred. Inventory, license and release-documentation checks passed;
architecture passed with 21 advisory findings and no baseline update. Native Windows
retention checks are added to hosted onboarding; their result remains pending.
Reader/writer/GC coordination, actual removal and enforced budget/compact-storage
acceptance remain subsequent milestones.

## R2 read-only inventory and representation profiling, November 17, 2026 (Central)

Implemented for review; [ADR 054](ADR-054-cache-inventory-profile.md),
[guide](guides/CACHE-INSPECTION.md) and [public measurements](assessments/storage-profile-r2.md).
A generated public 64-module / 160-function corpus passed real SCIP hydration,
strict validation and publication: 124,532 facts / 231,213,517 snapshot bytes.
A streamed profile took 16,960 ms; verified inventory and full file hashes matched
before/after, and the saved snapshot reloaded. The 100,000-entry provenance/string
fingerprint bounds were reached and reported; every fact still contributed to byte
totals. No private graph, provider request, pruning or storage-format change occurred.

Linux / Node 24.19.0 / pnpm 10.18.2: build passed. The full deterministic run
passed 1,153 toolkit tests and 38 core tests, with three optional integration
skips. Follow-up checks after the CLI dispatch/read-boundary refinements passed
11 inspection/CLI/real-corpus tests and nine existing document-guard/cache-adoption
tests. The initial packed tutorial exposed a real `--root` dispatch collision
with document planning; cache inspection now dispatches first, with an actual
source-CLI regression. Its smoke helper also no longer appends a conflicting config.

Architecture passed with the existing 22 advisory findings and no new baseline.
Inventory, license and release-documentation checks passed. The final complete
packed-consumer harness passed with fresh npm/npx and pnpm consumers: no-model
setup, real SCIP, RDF/SPARQL/strict SHACL, viewer/MCP and the installed tutorial.
The tutorial exercised `cache usage --root --verify` and `cache profile --snapshot`
from another cwd, preserved snapshot bytes, then completed clean comparison and
verified delivery to an independently installed receiving checkout. No model calls
were made. The earlier package failure is resolved by this final run.
Native Windows R2 checks are configured in the existing onboarding workflow;
hosted R2 Linux, Windows onboarding (including the new inspection commands), and
retrieval jobs passed at `a4553c2`. Both existing Windows storage jobs failed in
`document-coverage.test.ts`: multiple CLI invocations exceeded a shared 30-second
case deadline, and cleanup raced the remaining child. The fixture now allows
120 seconds per multi-invocation case while retaining the 20-second per-process
bound; teardown aborts and awaits child close before removing its workspace.
All six tests pass locally. Hosted requalification follows; product/model timeouts
and validation requirements are unchanged. There is no R2 npm release or global budget claim.


## R1 independent temporary clean comparisons, 2026-11-17 UTC

Hosted qualification at `dc6231f`: both Linux publication jobs and both existing
Windows storage/retrieval jobs passed. Both complete Windows installed tutorials
passed, as did all six comparison lifecycle tests. The new workspace test alone
failed while arranging a directory swap: Windows returned EPERM because the
operation's lease handle was still open. The fixture now asserts this native
protection and successful owned cleanup on Windows; POSIX still exercises actual
swapped-root rejection. This changes no production lease/cleanup behavior and is
not a claim that a swapped-root scenario ran on Windows. Requalification at `8543be5` passed all eight hosted checks: both Linux
publication jobs and both Windows onboarding, storage/startup and retrieval jobs
(runs `44123251788` and `44123272758`).
PR 95's two duplicate-job reruns also passed; all of its checks are now green.


Implemented for review; see [ADR 053](ADR-053-temporary-clean-comparison.md).
Comparison performs independent indexing/assembly/strict validation in an owned
workspace, reuses validated semantic artifacts without model calls, and keeps a
compact receipt after removing temporary graph/index/compiler output. Normal
heads, earlier snapshots, source files and semantic artifacts remain intact.

Linux / Node 24.19.0 / pnpm 10.18.2: build and the full deterministic suite passed
**38 core + 1,143 toolkit tests**, with the three optional integrations skipped
(openCAESAR, enforcing SELinux, real OpenCode). Final workspace-initialization
cleanup and receipt-status clarification were followed by a rebuild and **9 focused
comparison/storage tests**, including an additional legacy-cache read-only test.
The full suite count is the earlier run, not a claimed rerun after that final test.
Architecture review then identified a type dependency cycle and coordinator
complexity warning. Shared contracts and receipt construction were separated;
rebuild and **22 focused comparison/storage/compatibility tests** passed afterward.

Public real-SCIP checks rebuild three times (including concurrently), complete
strict SHACL, compare exact digests and preserve every preexisting storage-file
fingerprint. No permanent comparison head/snapshot/index remains; three bounded
receipts do. Separate tests cover actual strict SHACL rejection, compiler failure,
digest drift, missing cache, cancellation, concurrent normal head publication,
legacy reuse without promotion/provider access, atomic immutable receipts and
linked/swapped workspace rejection. Existing large-graph lifecycle, traversal,
file-name bounds and explicit document-binding comparisons also passed.

Architecture checks passed with **22 advisory findings**, with neither new warning
remaining. Inventory, license and release-documentation checks passed. The full
fresh npm/npx and pnpm packed-consumer harness passed, including real indexing,
RDF/SPARQL/strict SHACL, semantic traversal/reuse, viewer/MCP, and the installed
CLI clean comparison/receipt in the no-model tutorial. The final shared-contract
refactor also passed the standalone packed tutorial: frozen installs, fresh real
SCIP/strict validation, comparison receipt/cleanup, unchanged snapshot, transfer
and fresh receiving-checkout MCP. All tutorial runs made zero model calls.
Native Windows R1 qualification passed at `8543be5` as recorded above. No live provider, Docker/SELinux,
private consumer action, cache eviction, global budget or npm release is claimed.

## S7 guided onboarding and packaged qualification, 2026-11-17 UTC

Implemented for review; see the rewritten [Document Search tutorial](tutorials/DOCUMENT-SEARCH.md)
and [qualification matrix](ONBOARDING-QUALIFICATION.md). Candidate instructions now
lead with automatic skill/MCP/CI setup and verified delivery, with manual paths
retained for 0.9/customization. No release is claimed by this record.

Linux / Node 24.19.0 / pnpm 10.18.2: the independent `test:onboarding` run passed.
The final full packed-consumer check also passed with the tutorial embedded:
prepared core/toolkit archives, fresh npm/npx and pnpm consumers, frozen npm
installation in two independent checkouts, real TypeScript indexing, strict graph
validation, saved queries and fresh MCP probes. The tutorial copies shipped demo
assets, installs the skill/server and selected CI checks, runs the exact test
snippet from the packaged guide, queries while dirty, commits/refreshes, repeats
without changing identity/digest, and imports into the second checkout with guarded
activation. Original snapshot bytes, existing workflows and customized skill bytes
are retained. The recorded tutorial used **zero model calls**, two committed
snapshots, and a verified receiving checkout. Semantic intent quality/reuse is
not inferred from this code-only branch; existing packed semantic traversal/reuse
checks passed separately in the same publication harness.

The initial fresh demo type check exposed newer ambient Node declarations
incompatible with TypeScript 5.5. The demo now explicitly selects `types: []`,
appropriate to its standard-library-only source. Strict source checking remains
enabled; the fix is confined to the public example. The subsequent walkthrough
passed. The **45 focused tests** for portable fixtures, real indexing/RDF,
package-manager invocation and release documentation passed. Build, inventory,
release-documentation and license checks passed, as did local Markdown target
and workflow-YAML checks. This is targeted S7 validation; the full 1,134-test
toolkit suite is recorded under S6 below, not relabeled as a new S7 run.

The initial native Windows onboarding jobs exposed two separate failures: PR run
44025446190 reached the smoke harness's four-minute npm-install deadline; push run
44025331471 reached the receiving checkout and rejected the Git-CRLF-converted
launcher as customized. Launcher comparison now tolerates only CRLF/LF conversion,
keeps the actual bytes in plan/CAS checks, and still rejects real edits. Cold
install/ci operations have a bounded ten-minute deadline; test/type-check commands
retain two minutes. All **11 focused MCP setup tests** passed locally, including
CRLF preservation and customized-code rejection. Build and the complete fresh
installed tutorial passed again on Linux, including the receiving-checkout MCP
probe (zero model calls); inventory and release-documentation checks passed.
Native Windows requalification passed at `f296c84` in
[job 134100002269](https://github.com/jchewitt/weftlet/actions/runs/44100812712/job/134100002269)
(12m21s): the complete packaged tutorial, including receiving-checkout MCP.
The same PR run's Linux deterministic suite passed but its fresh `npm exec`
packaging subprocess hit its existing three-minute install deadline; that job
requires a rerun before the PR is ready. The duplicate Windows storage run
also hit an existing 30-second document-coverage test deadline (904 other checks
passed); its matching push job passed. Both failed PR jobs were rerun without
changing those checks or deadlines. The matching push run
[44100800723](https://github.com/jchewitt/weftlet/actions/runs/44100800723)
passed all four jobs at the same `f296c84` source (Linux publication gate and all
three Windows jobs, including the second complete onboarding pass). Existing client setup tests and the now-successful S6 Windows run remain
separate evidence. Actual Codex/Claude/OpenCode client loading, live authentication,
model usefulness and dispatched consumer artifact delivery remain explicitly
manual qualification. No paid/provider request, private consumer mutation,
publication, global cache cap or storage cleanup occurred in S7.

## S6 verified snapshot delivery, 2026-11-16 UTC

Implemented for review, not merged or published. [ADR 052](ADR-052-snapshot-delivery.md)
and the [delivery guide](guides/SNAPSHOT-DELIVERY.md) describe the directory-bundle,
trusted manifest hash, canonical persisted-graph digest and explicit head-selection
contract. The producer's pre-persistence `contentDigest` is retained, not falsely
reported as recomputed from persisted JSON. Extraction/cache identities are unchanged.

Linux / Node 24.19.0 / pnpm 10.18.2: build and full deterministic suite passed
**38 core + 1,134 toolkit tests**, with **3 optional integrations skipped**
(openCAESAR, enforcing SELinux and real OpenCode). All 15 new transfer/CLI tests
passed, including real public TypeScript/SCIP and semantic extraction through strict
hydration, bundle export/import, exact stored-byte equality, saved queries, repeat
import, cache validation and independent repeat hydration with **0 extracted / 1
reused** artifact. Existing cross-process head readers/writers also passed after
head compare-and-swap coordination was added.
The final focused transfer/CLI/head-lifecycle rerun passed **18 tests**, including
the strengthened assertion that strict-validation failure preserves a preexisting
head and its exact snapshot bytes.

Negative cases cover trusted-manifest and payload corruption, strict graph/type
failure, wrong repository/configuration, unsafe bundle names, symlinks/junctions,
hardlinked payloads, unsupported overlays, semantic contract mismatch, immutable
byte collision, stale head expectations, competing imports, cancellation, byte
limits and preservation of operation-external files. Dry runs install no evidence
or heads; temporary copies are removed. Historical/dirty saved evidence retains
freshness metadata and `eligibleForCurrentDiffValidation: false`.

Fresh npm/npx and pnpm packed-consumer smoke passed, including installed CLI export
and repeat import of the real traversal-hydrated fixture, unchanged snapshot bytes,
canonical digests, saved queries and configuration-mismatch reporting. The receiving
configuration points at an unavailable adapter/provider: transfer succeeds without
loading either. Existing installed MCP/viewer/SPARQL/strict-SHACL checks passed.
Release-documentation and license checks passed. Architecture checks passed with
**21 advisory findings**: the 3 added complexity signals are in bundle validation,
snapshot validation and import orchestration. They remain visible review items;
no rule was disabled, exception added or baseline expanded.

November 17 update: PR 94 at `b44556a08c49ff14b9436d4b958862c608e0dc5b`
passed all Linux and Windows push/PR checks. One duplicate Windows run was cancelled
near its 15-minute job limit after tests but before inventory/license checks ended.
Its [rerun](https://github.com/jchewitt/weftlet/actions/runs/43969119773/job/133836645957)
completed successfully, including those checks; no timeout or validation setting
was changed. No private graph transfer, hosted artifact delivery, live provider call,
power-loss recovery, hostile-local-writer sandbox or full-scale >1 GiB transfer is
claimed. Existing large-graph lifecycle/canonical hashing regressions passed in
the full suite. Global storage reservation, retention/GC and compact representation
remain R1–R5; this milestone enforces only its explicit transfer payload allowance
and performs a free-disk preflight. macOS remains unqualified.

## S5 optional assisted integration, 2026-11-16 Central

Implemented for review; [ADR 051](ADR-051-assisted-setup.md) and the
[assisted setup guide](guides/ASSISTED-SETUP.md) describe the contract. Selected
inputs are previewed before one explicit Codex/Claude/OpenCode request. Typed
recommendations become deterministic source-array, skill/MCP and CI additions.
Saved plans are reviewed/applied without another provider request. Existing
source authority is preserved unless an exact reviewed change is explicitly
accepted; graph assertions, snapshots and semantic artifacts are not edited.

Linux / Node 24.19.0 / pnpm 10.18.2: final build and full frozen-source rerun passed
**38 core + 1,119 toolkit tests**, with **3 optional integrations skipped**
(openCAESAR, enforcing-SELinux compiler, and real OpenCode CLI integration).
The final focused planner/CLI/provider/shared-Codex regression run passed 17 tests.
The full rerun supersedes an earlier run whose diagnostic test was edited while
an older module remained loaded; no failure from that run is counted as a pass.

The new public cases cover selected-input consent, manifest-body exclusion,
credential-pattern/type/size/link checks, strict output fields and source-path
membership, preserved config/authentication, separate authority acceptance,
existing workflow jobs/triggers/permissions/comments, customized targets,
stale inputs/lockfiles, changes during model execution and tampered proposals.
Disk-round-trip identity includes absent optional sections; a fresh CLI process
reviews/applies a saved proposal from another cwd. Repeat planning after a
completed setup produces no changes. Private existing MCP settings remain
unchanged and absent from the proposal's public fields.

Mocked provider boundaries cover independent Codex account and Claude login
requests, isolated OpenCode API credentials, disabled tools, selected provider
only, cancellation/deadlines, failure propagation and no automatic retry/fallback.
The existing mapping-provider tests also pass after sharing its isolated Codex
request implementation. Semantic extraction/assembly/cache identities are
unchanged. These checks do **not** establish live model usefulness, actual login
acceptance, development-client loading, or a dispatched consumer workflow.

Fresh npm/npx and pnpm archive consumers passed, including assisted input preview
from another cwd with no model/module loading, generated CI steps, skill/MCP
setup and the existing real TypeScript/SCIP, RDF/SPARQL/strict-SHACL, saved-query,
viewer and MCP smoke checks. No package was published by these archive tests.
Architecture passes with **18 advisory findings** and no policy/baseline change.
Inventory, licensing, release-documentation consistency and local guide links
were checked. No private consumer source, hydration or paid/provider request was
used in this qualification.

### S5 Windows CLI harness correction

The original `d641397` hosted Linux checks and Windows relationship checks
passed. Windows setup qualification failed before the assisted CLI could start:
the new test supplied a drive-letter path to Node's ESM `--import` option,
which requires a file URL (`ERR_UNSUPPORTED_ESM_URL_SCHEME`, protocol `d:`).
The other 42 tests in that setup step passed. See the
[original failed run](https://github.com/jchewitt/weftlet/actions/runs/43930078165).

The test now resolves the installed `tsx` entry and converts it with
`pathToFileURL`, matching the existing cross-platform CI setup test launcher.
The focused CLI lifecycle test passes locally. Product code and test assertions
are unchanged; no Windows test is skipped or weakened. Native Windows
qualification is recorded by the updated [PR 93 checks](https://github.com/jchewitt/weftlet/pull/93/checks),
separately from this Linux test result.

### S3 hosted follow-up

The CI scaffolding source at `f95e6dd` in [PR 92](https://github.com/jchewitt/weftlet/pull/92)
passed hosted Linux deterministic/packed/browser checks and Windows
storage/startup/setup and relationship-retrieval checks. See
[the PR run](https://github.com/jchewitt/weftlet/actions/runs/43925156315).
Those results qualify S3; S5's hosted results are separate from the local results
above. Source-side docs dispatch remains draft PR 87 when checked; the maintainer
reports the receiver is configured and authorizes reviewed publication, with an
end-to-end docs-agent check after release. No release is claimed by this record.

## S3 managed CI scaffolding, 2026-11-12 UTC

Implemented for review; see [ADR 050](ADR-050-ci-scaffolding.md) and
[CI setup](guides/CI-SETUP.md). `setup ci` previews/applies standalone GitHub
workflows, retains existing jobs/settings, and supports npm/pnpm root installs,
nested packages, selected build/test scripts and an explicit architecture policy.
Optional generation preserves the configured Codex/Claude/OpenCode provider and
requires a selected runner, environment, CLI pin and document/byte budgets. It
uses manual/default-branch dispatch with an explicit model checkbox; no workflow
is dispatched by setup and no credentials are provisioned or authentication changed.
Existing package-manager settings are read privately for stale-plan guards; their
contents are omitted from public previews.

Linux / Node 24.19.0 / pnpm 10.18.2: build and the full suite passed **38 core +
1,106 toolkit tests**, with the same three optional integrations skipped.
Focused tests cover all three provider profiles, hosted API versus self-hosted
account/saved authentication, secrets limited to the hydration step, YAML parsing,
large read-only lockfile guards, root/nested package selection, existing workflow
and config preservation, stale inputs, managed/CRLF updates, customized targets,
unsafe paths, linked directories and selected-script validation. The final nine
CI-planner cases also passed after making their policy fixture canonical.

Fresh packed npm/npx and pnpm consumers passed. The CI smoke uses a nested package
resolving the installed toolkit through the ancestor dependency layout, executes
the generated build/test/config-validation/no-model-plan commands, and checks
repeat setup and existing-workflow byte preservation in both npm and pnpm fixtures.
Frozen install steps are structurally checked; these smoke fixtures use the
existing independent archive-install checks rather than replaying package-manager
installation from YAML. Existing real SCIP, strict RDF/SHACL, saved queries,
viewer and MCP smoke also passed. The first CI smoke attempt correctly rejected
a fixture with an unpinned pnpm manager; the final fixtures explicitly cover the
intended npm layout and pinned pnpm project instead of relaxing the requirement.

Architecture passed with **18 advisory findings**; two new setup complexity
signals were resolved by factoring project inspection and provider checks, without
policy/baseline changes. Release-documentation, inventory, generated license
notices, changed local guide links, workflow YAML and whitespace checks passed.

Windows CI includes the new planner/CLI cases. Actual generated consumer workflow
dispatch, provider login/model usage, self-hosted provisioning and environment
protection remain target-project checks. No graph/cache upload is generated;
verified snapshot delivery remains S6, and local retention remains R1–R5. No
private consumer change, model call, GitHub generation dispatch, website change
or npm publication occurred. Publication is still held.

### S2/S4 hosted follow-up

For commit `0ce05172231f3a3f1e8b2be790c29f56fd369bfa`,
[hosted run 43104016367](https://github.com/jchewitt/weftlet/actions/runs/43104016367)
passed Linux deterministic/packed/browser checks, Windows storage/startup (including
the generated MCP launcher) and Windows relationship retrieval. The PR-event run
43104069050 also passed those three jobs. This closes the pending hosted platform
qualification for that increment; actual development-client trust/discovery and
live authentication remain distinct checks.


## S2/S4 managed MCP registration and verification, 2026-11-11 UTC

Implemented for review on the S1 foundation; see [ADR 049](ADR-049-project-mcp-setup.md)
and the [MCP setup guide](guides/MCP-SETUP.md). The candidate adds project Codex,
Claude Code and OpenCode 1.x registration, managed-entry updates, portable/absolute
launchers and a bounded fresh stdio verification command. MCP initialization now
reports the installed toolkit version rather than hardcoded 0.1.0. Publication
remains on hold; this is source/candidate evidence, not a published 0.10 claim.

Linux / Node 24.19.0 / pnpm 10.18.2:

- Build and the final uninterrupted full suite passed: **38 core + 1,096 toolkit
  tests**, with three optional integrations skipped. The 17 focused skill/MCP
  configuration/CLI checks passed after the setup helpers were factored. A new
  real-MCP launcher test also passed separately and in the final suite.
- Generated client entries preserve unrelated JSON/TOML settings, comments and
  credentials. Tests cover duplicate/malformed configs, managed updates, CRLF,
  stale config-bound plans, customized entries/launchers, missing installations,
  ambiguous OpenCode config files, symlink/junction refusal and POSIX permission
  preservation. Config plans expose hashes rather than existing credential values.
- Fresh packed npm/npx consumer smoke passed with all three registration shapes:
  preview/apply/repeat, nested cwd, relocated checkout and an absolute launcher
  started outside the project. Real protocol initialization advertises the
  installed version and tools. Verification distinguishes readable and missing
  saved snapshots, rejects noisy/failed adapter startup and keeps private sentinel
  stdout/stderr/error content out of reports. Existing real SCIP, strict RDF/SHACL,
  persistence/query/viewer and no-model setup checks also passed.
- Architecture passed with **18 advisory findings**, unchanged in count. Five new
  setup complexity findings prompted separating parsing, config editing and plan
  preparation helpers; no policy or baseline was changed. Generated license notices,
  release documentation, changed guide links, workflow YAML, extraction inventory
  and whitespace checks passed.

An initial suite overlapped an output-cleaning rebuild and reported four missing
compiled-core errors. The affected eight checks passed after rebuilding, and the
final full suite above ran without concurrent rebuilds and passed.

Windows CI now includes the generated-launcher test as well as configuration and
preservation checks; hosted execution is pending. Actual Codex/Claude/OpenCode
client trust/discovery and authenticated sessions remain separate from launching
their configured commands through the MCP SDK. Codex project config and OpenCode
1.x upstream reference formats were checked; Claude's documentation site remained
inaccessible from this environment. OpenCode v2 schema is detected for manual
review, not advertised as supported. No live model, private consumer checkout/graph modification, hosted deployment
or npm publication was performed by this increment.


## S1 automatic project skill setup, 2026-11-11 Central

Implemented for review on the accepted onboarding queue; see
[ADR 048](ADR-048-project-skill-setup.md) and [project setup](guides/PROJECT-SETUP.md).
Init installs the selected provider's project skill by default, with explicit
client selection/opt-out and bulk governing-source patterns. Existing projects
can preview/apply setup, bind application to a plan ID, and update unchanged
managed copies while preserving customized instructions. No model is used.

Linux/Node 24.19.0/pnpm 10.18.2: build and full deterministic run passed
**38 core + 1,082 toolkit tests**, with three optional integrations skipped.
Two interactive confirmation/cancellation cases and one configuration-path
collision case were added after full-suite discovery and passed separately.
The affected init/interactive suite (7 tests) passed again after extracting the
skill preflight helper; typechecking also passed. Earlier focused setup coverage
includes three client destinations, alternate cwd/spaces, stale-plan refusal,
managed upgrades, CRLF, junction/symlink refusal, lock contention and preservation
of existing configuration/instructions. Hosted Windows qualification is pending.

Architecture passed with 18 advisory findings. A temporary 19th complexity
finding in the initializer prompted factoring skill preflight into its own
helper; no policy or baseline was relaxed. License, release-documentation,
changed-guide links, workflow YAML, extraction inventory and whitespace checks
passed. Fresh packed npm/npx smoke passed, including default init installation
and explicit second-client preview/apply, alongside existing SCIP/RDF/SHACL,
saved-query and MCP checks. A rebuilt final helper-refactor archive passed that
same full packed-consumer smoke before the review handoff.

The shared writer checks current bytes and coordinates toolkit writers, but
multiple files/init steps are not one transaction. Interrupted-process recovery
and customization conflicts are documented. Actual client-session skill
discovery, automatic MCP registration (S2), and broader setup diagnostics (S4)
remain separate. Publication is held; no live provider, private consumer,
website deployment or npm publishing action was performed.

## Accepted onboarding queue and publication hold, 2026-11-10 Central

The maintainer accepted S1–S7 from the setup audit and requested a publication
hold while the separate documentation site is reviewed and its release-update
automation is prepared. The current 1.0 queue now records task status, next S1
increment, remaining provider/storage work and final candidate acceptance;
the 0.10 plan and roadmap point to that queue. Provider implementation is
correctly marked merged in PR 85; setup tasks remain unimplemented.

Read-only GitHub inspection found release PR 86 open with no auto-merge and no
active publication among the latest release runs. No workflow configuration,
release dispatch, merge or website change was made. Documentation links,
release-documentation, inventory and whitespace checks pass. These planning
changes introduce no runtime behavior or new consumer acceptance evidence.

## Setup and capability documentation audit, 2026-11-10 Central

[Audit and proposed tasks](1.0-ONBOARDING-GAP-AUDIT.md) compare 16 public live
documentation pages with implementation at `9231050cecfda3923984c69c23fef90764a5f5b6`.
The separate documentation repository was inspected read only; only public-page
claims and toolkit evidence enter the report. npm metadata returned latest
0.9.0 for both packages at inspection. Manual skill/MCP/CI setup is confirmed;
existing mappings, runtime ingestion, overlays and local API behavior are
distinguished from broader future features. Proposed S1–S7 tasks link to the
existing 0.10/1.0 plans and do not claim implementation or acceptance.

Changed local links, release-documentation, extraction inventory and whitespace
checks pass. No runtime code changed, so no new behavioral tests were added or
live provider/consumer tests run. No website mutation, hydration, publication or
private workflow execution occurred.
## Maintainer release-documentation skill, 2026-11-10 Central

Based on merged onboarding commit `9231050cecfda3923984c69c23fef90764a5f5b6`.
The repository-only `.agents/skills/release-documentation/SKILL.md` now describes
release-scope review across README, multi-page guides, tutorial, agent skill,
provider/CI examples and changelogs. Root `AGENTS.md`, contributing instructions
and the release guide route maintainers to it. The stale contributing statement
that no publishing workflow exists is corrected. Scripted checks retain their
explicit scope; skill instructions are not an automated semantic documentation
gate or proof that a downstream documentation website has been deployed.

Release-documentation checking and all 36 existing documentation tests pass on
Linux/Node 24. Changed local Markdown links and skill frontmatter were checked;
inventory and whitespace checks pass. This is instruction/documentation work;
no runtime behavior, package version, publication, model request or consumer
acceptance is claimed. No new test suite was added for prose instructions.

## Merge preparation and documentation navigation, 2026-11-10

Added direct Documentation/Guide/Tutorial/Changelog links under the README title.
GitHub's branch overview identifies four License tabs from LICENSE,
reviewed-licenses.json, docs/licenses/REVIEW.md and the BlueOak review document;
these supplementary compliance files are retained. A sidebar/search documentation
site is recorded separately; guides and the example tutorial are already split
into files.

Head ee833ba passed both Linux and relationship-retrieval jobs plus one Windows
storage run; the other Windows run failed at a 60-second local npm fixture install.
That log establishes an install timeout, not its underlying cause. The fixture
now explicitly uses offline mode with its dependency-free local package, retaining
actual npm launcher creation and every discovery/authentication assertion. No
runtime timeout or production behavior was relaxed. Final-head checks follow.


## Evidence decision guide and agent workflow, 2026-11-10

Added scenario guidance for source authority/roles, contextual plans/references,
conflicts, extraction errors, missing/stale evidence, viewer inspection and the
correct source/config/refresh action. Updated the packaged skill to report
relevant unresolved decisions without silently promoting sources or claiming
queries create logs/approval tasks. Manual installation/update remains explicit;
no automatic agent compliance, acceptance UI or universal contradiction detection
is claimed. Checked current labels, query diagnostics, read-only viewer and cache
partition behavior. **99 existing classification/documentation/inventory tests
passed**, plus release consistency, relative links and whitespace checks. Runtime
code is unchanged; no live agent/provider or private consumer run was performed.


## Source-authority setup clarification, 2026-11-10

Checked the built-in authority assignment in hydrator, hydration-plan and document
classification against source patterns. Documented bulk `approvedIntentSources`,
the empty default, no interactive/per-assertion acceptance mechanism, preview's
`approvedBy`/`sourceAuthority`, and the separation of source authority from model
interpretation. Existing consumer owner evidence was declared in the supplied
handoff; no new claim about every private document is made. Documentation checks
passed; no private configuration, model or snapshot was modified.

## Relatable source workflows, 2026-11-10

Added README/project-guide examples for AI planning Markdown, maintained product
specifications and committed generated/mirrored documentation. Clarified that chat
history is not ingested, generated plans/summaries do not confer approval, and CI
working files cannot be attributed to an earlier committed input. Existing source
selection and future external-connector boundaries are unchanged. Release-doc,
relative-link, inventory and whitespace checks passed; no runtime/model action
was needed for these prose changes.

## Source-input clarification, 2026-11-10

README/project/tutorial guidance now distinguishes built-in committed `.md`,
`.mdx`, `.txt` semantic inputs from TypeScript/contract/test/runtime evidence.
Checked against GitRepository.semanticSources, adapter/core interfaces and the
existing 2.0 source-adapter plan. Clarifies document purpose/approval, arbitrary
repository locations, current fact/check extensions and planned external-source
connectors. Relative documentation links (excluding illustrative code blocks),
release consistency and inventory checks passed; two stale README storage links
were corrected during checking. Runtime behavior is unchanged; no provider or
consumer operation was run for this edit.

## Guided documentation and packaged release history, 2026-11-10

Added a documentation home, project guide, independent Document Search tutorial,
manual Codex/Claude/OpenCode MCP and skill setup, CI scenarios and two inert
`.yml.example` consumer workflows. The README now surfaces release history and
both package archives include CHANGELOG.md. Existing Changesets records remain
canonical; no version or release publication is claimed by this increment.

Linux Node 24.19.0: an independent temporary Git repository copied the packaged
public example, selected zero semantic documents, and passed config/plan → real
SCIP hydration → strict SHACL → catalog/coverage/impact → unchanged repeat → final
invariant evidence check. Its demo test passed, a fresh stdio MCP session exposed
nine tools and answered impact.scan, and tracked source stayed clean. This smoke
used existing built toolkit/dependencies; it was not a fresh npm install or live
model test. The prose/model branch is documented but was not rerun with paid
inference. An initial harness symlink was accidentally tracked; correcting the
fixture ignore rule made it ordinary untracked dependency infrastructure, without
changing product source or the committed-hydration boundary.

Both actual packed archives were inspected: changelogs are included, along with
all new toolkit guides and CI examples. Relative guide file links, YAML syntax,
release-documentation consistency and extraction inventory checks passed;
**41 release-documentation/inventory tests passed**. Runtime code is unchanged,
so the complete provider suite was not repeated for this documentation increment.
Codex reference pages were read; Claude/OpenCode doc sites returned HTTP 403.
Their manual profiles require current-client verification. Hosted consumer
workflow dispatch, protected environment/secrets, artifact delivery and actual
client/authenticated model sessions remain target-project checks, not claimed
passes. No provider request, storage pruning or private cache access occurred.

## 0.10 OpenCode API candidate, 2026-11-10

The maintainer approved API credentials first, with subscription/OAuth refresh
tracked separately. The candidate supports `init --provider opencode-cli --model
provider/model`, local readiness diagnostics, semantic extraction and optional
mapping proposals through OpenCode 1.19.5. Neither Codex nor Claude is required.
Explicit API mode never falls back to saved authentication; saved mode forwards
only the selected backend's API entry, without modifying its credential store.
OAuth entries fail explicitly. No actual credential value is retained in fixtures.

The focused deterministic run passed **21 tests**, including both provider
consumer lifecycles. OpenCode's public subprocess fixture exercises fresh
extraction → real TypeScript SCIP → strict SHACL → publish/read → unchanged
semantic reuse. The repeated snapshot identity/digest and stored bytes are
unchanged; forced malformed output preserves the last valid artifacts/head.
Auth isolation, complete JSON event parsing, provider/cache separation, explicit
retry/cancellation bounds, setup errors and Windows native/npm launcher discovery
are covered. The Claude tests also pass after sharing validation/retry code.

An integrity-verified official native Linux OpenCode **1.19.5** additionally
passed `tests/opencode-cli.integration.test.ts` against a loopback HTTP server:
exactly one `/v1/chat/completions` request, zero tools, valid structured output and
operation-workspace cleanup. It used no remote model, paid request or account
credential. This is protocol/isolation evidence, not live API authentication,
backend/model quality, subscription login or native Windows binary acceptance.
The real-CLI integration is opt-in and skipped in the default suite.

Build, license and release-documentation checks passed. Governance reports **18
advisories**: the prior 17 plus textual similarity between the Claude/OpenCode
public provider tests. That similarity was reviewed as common public fixture and
preservation assertions; production validation/retry behavior is shared. No policy,
baseline or exception was relaxed. The clean Linux Node 24.19.0 / pnpm 10.18.2 full run passed **38 core + 1,074
toolkit tests** (134 toolkit test files); two optional ontology integrations and
the opt-in native OpenCode test were skipped in that run. The native OpenCode
loopback test passed separately against the final parser. Fresh packed-consumer
npm/npx setup, installed TypeScript indexing, RDF/SPARQL/SHACL, viewer and MCP
smoke also passed. Export inventory and diff checks are clean. Hosted checks for
this increment remain pending.

The storage-size handoff is separately recorded in
[CACHE-RETENTION-PLAN.md](CACHE-RETENTION-PLAN.md). Current source confirms permanent
clean-comparison snapshots/heads/indexes, but this candidate does not implement
retention, pruning, compression or a 10 GiB limit. No consumer cache was accessed
or deleted. Provider changes and storage implementation must remain separately
reviewable; npm publication and consumer acceptance remain open.

## 0.10 Claude provider candidate, 2026-11-09

[ADR 047](ADR-047-provider-choice.md) implements independent Claude Code extraction
and optional mapping proposals. `init --provider claude-cli` writes Claude account
login configuration; `doctor` only probes the selected provider. No Codex install,
login or OpenAI API key is required. API authentication is explicitly selected and
never a fallback. This is a development candidate, not an npm publication.

Linux Node 24.19.0 / pnpm 10.18.2: the clean full run passed **38 core + 1,065
toolkit tests**, with two optional ontology integrations skipped. A prior run
mixed a newly added malformed-provider test with an older worker-loaded config
validator; that run was discarded and the full suite rerun. Subsequent small
result-parser/provider-default helper factoring passed a fresh build and all
**62 affected tests**. Governance returned to **17 advisory findings**, with no
baseline or policy relaxation. Release documentation, license inventory, export
inventory and fresh packed-consumer npm/npx installation, SCIP/RDF/SHACL, viewer
and MCP smoke passed. Subsequent hosted runs [42707351454](https://github.com/jchewitt/weftlet/actions/runs/42707351454) and [42707412643](https://github.com/jchewitt/weftlet/actions/runs/42707412643)
passed deterministic Linux and both Windows jobs at `4ce9a922a6c4b911d661e7e1aa754257ce5b1d58`.
Those results qualify the Claude increment, not later OpenCode changes.

The new consumer regression uses a deterministic Claude executable fixture and
actual process dispatch: init/doctor → fresh semantic extraction → real TypeScript
SCIP → strict SHACL → persist/read → unchanged repeat. The repeat extracts zero
and reuses one artifact with identical snapshot ID/digest and stored-byte hashes.
A forced invalid-kind output preserves the last valid head, snapshot and artifact
bytes. Authority stays inferred/unreviewed even for a declared source. Credentials
are not inherited implicitly; neither doctor nor extraction invokes Codex.
Separate tests cover account/API selection, cancellation, output limits, retry
bounds, malformed citations/envelopes, Windows npm/native discovery, provider
cache separation and mapping dispatch. The shared Codex prompt was byte-compared
with the 0.9.0 implementation using a public fixture and is unchanged.

The real integrity-verified Claude Code **2.1.321** binary was used only for help,
version and an unauthenticated status probe. These checks do not establish live
account/API extraction, model access, cost or semantic quality. No paid request,
private consumer hydration, model prompt upload or authentication mutation was
performed. Actual Claude client sessions, authenticated extraction and OpenCode
support remain separately tracked in the [0.10 plan](RELEASE-09-10-PLAN.md).

## 0.9.0 publication receipt and consumer status

Core/toolkit **0.9.0** were published from
`122deea05d33359cef87298a4c1803bc61b4e177`, after PRs 83/84 and successful
hosted qualification. [Release workflow 42628836040](https://github.com/jchewitt/weftlet/actions/runs/42628836040)
completed preparation, trusted publishing and release records. Both npm `latest`
tags and both Git release tags resolved to this version/commit at verification.
The downloaded public archives matched both the registry SHA-512 and the prepared
release archives byte for byte:

- Core: `sha512-rj0j2UVmQN1SvD8p1548+g6ucIRLd1O2E7s40AYtgTm3b/zh8gDTCFoG1AXPKp56gYwBVBlQPAVzB+Hksbyl0Q==`.
- Toolkit: `sha512-78yPLqirSAQsAMGQb3BNFTa1A1pxJpAqvVSLIRygeQQ01WcYcQF7rHDhjTt5LkjMrskPV9xE+ixzBi2wLJkdXA==`.

The maintainer subsequently reported “Tp looks good.” Record that as a consumer
status report; no additional private commit, full-run counts or artifact receipt
was supplied with it. It does not establish live Claude/OpenCode acceptance.
The candidate section below records pre-publication qualification historically.

## Canonical semantic-file validation candidate, 2026-11-09 Central

[ADR 046](ADR-046-semantic-physical-file-validation.md) addresses the newly
reported 0.8.1 physical-file kind conflict. The consumer confirms the omitted
path is canonically Component; its saved semantic `verifiedBy` target is Evidence.
This candidate rejects that inconsistent physical identity at fresh validation,
cache reuse and linker ingress. It does not change the fact's kind to make SHACL
pass, erase assertions or infer a replacement business concept.

On the prior source, all five selected regression cases fail: malformed fresh
outputs are accepted and a digest-valid conflicting cache entry is reusable.
The new public regression retains non-mutating rejection, ordinary logical
document IDs, and the existing explicit document-path migration. Correctly typed
two-document extraction composes with real TypeScript SCIP, passes strict SHACL,
persists/reloads and repeats with zero extraction and two reused artifacts.
A later invalid forced extraction leaves the last valid head and stored bytes
unchanged. These are deterministic provider tests, not live model-quality proof.

Linux, Node 24.19.0 / pnpm 10.18.2: final build and full suite passed **38 core +
1,055 toolkit tests**, with two optional ontology integrations skipped. An initial
run caught an overbroad treatment of logical `document:` IDs; the guard was narrowed
to the existing physical-file contract and the full suite rerun passed. The 65-test
affected rerun also passed. Governance passed with the existing 17 advisory
findings after factoring the boundary check; no baseline or policy was relaxed.
License, release-documentation, local documentation links, export inventory and
whitespace checks passed. Fresh packed-consumer install/index/hydration/reuse,
viewer export and MCP smoke passed. The existing large-graph lifecycle regression
passed; no new private or full-scale performance claim follows.

The new regression is included in hosted Windows checks; exact-head hosted
results, release publication and consumer recovery remain separate. Artifact
policy 2 and graph assembly 13 preserve old stored evidence but require new
extraction for selected sources with only policy-1 artifacts. Inspect the no-model
plan and budget first. A provider still returning the wrong kind still fails;
the new failure occurs before reusable artifact publication. No private run,
model request, cache rewrite or package publication was performed for this work.
The [two-release task list](RELEASE-09-10-PLAN.md) keeps 0.10 onboarding separate.

## 0.8.1 indirect-worker consumer replay, 2026-11-08 UTC

**The two-assertion PM-worker ranking ticket is closed by this consumer replay.**
The [sanitized receipt](assessments/consumer-pm-0.8.1-2026-11-08.json) is the
maintainer-supplied result for core/toolkit **0.8.1**, from 16:57:26.892 to
16:59:16.041 UTC. Upstream has not loaded or independently queried the private
graph. The original depth **3**, **three pages × 60 facts**, **360 direct matches**
and **420,837 reachable assertions** are unchanged on the same 561,777-fact
snapshot. Both exact stored relationships now fit within the fixed 180 slots:

| Predicate | 0.7.3 rank | Reported 0.7.4 rank | 0.8.1 rank / page |
| --- | ---: | ---: | ---: |
| `references` | 3,364 | 125 | **125 / 3** |
| `consumes` | 456 | 22 | **22 / 1** |

The entire returned order matches the reported 0.7.4 order; this confirms the
earlier ranking correction survives 0.8.1, rather than a new improvement in 0.8.1.
All **180 stored fact objects** and **20 fingerprints** are preserved. The
snapshot content digest remains
`53e2e3a024125389685d5bc9183f428b4e749dc7021df87623f54e32af4c7f56`, and its
stored-file SHA-256 remains
`e92e3c2c4b6ec65a4767fe20697657cd566c15fbdff9732af58999d8ff09554d`.
The receipt retains both exact assertion IDs. No assertion is promoted to a
`calls` relationship or runtime evidence.

The pages cover **41 distinct provenance sources** and all **4/4** expected
files as both suggestions and citations. No named noise control or TypeScript
standard-library target reference appears. This four-file check is not the
earlier three-case twelve-file denominator. No fourth page was fetched;
depth limits, truncation and continuation remain explicit, with further results
available and 5,196 reported unexpanded code targets (that list is truncated).

Page timings are **31,642 / 30,712 / 31,201 ms**. Record the roughly 31-second
page latency as a performance concern; these timings do not isolate loading,
traversal or ranking cost, or create a new acceptance gate for this ticket.
No private hydration or model calls occurred, and the checkout and 40 stashes
were preserved. Configuration and extraction compatibility pass, while evidence
correctly remains **stale and ineligible for current-diff validation**.

All three pages report zero product-intent and runtime-evidence coverage. This
code-relationship replay neither replaces nor contradicts the separate exact-owner
EQT result below. It provides no new direct-path, MCP-parity, other-case or
universal-recall acceptance. Together the two consumer reports close the two
reported retrieval tickets; the [work queue](1.0-WORK-QUEUE.md) retains the final
1.0 scope/limitations and release decision, with hosted deployment separate.

## 0.8.1 original owner-intent consumer replay, 2026-11-06 Central

**The reported original-page missing-intent regression is resolved in this
consumer replay.** The [sanitized acceptance record](OWNER-INTENT-081-ACCEPTANCE.md)
contains the maintainer-supplied evidence from 2026-11-07 00:58 UTC; upstream has
not rerun the private graph. Official core/toolkit 0.8.1 and all 528 installed
archive files were independently verified by the consumer. The original owner,
task, three checklist items, eight changed files, depth 3 and 60-result first
page were retained on the unchanged producing config and saved snapshot.

Four semantic owner-cited assertions now lead the page, with source authority
declared and claims still inferred/unreviewed. Owner-cited retrieval increases
from **1 to 4**; primary-lane intent increases **0 to 2**. Applying the new
source-intent definition to both pages gives **3 before / 6 now**, not six newly
retrieved facts. The reachable count stays **459,338**; the 56 non-priority
results retain their original relative order, and all 60 facts exactly match
stored objects. Full-graph source-intent accounting is 165 owner facts including
54 semantic assertions; the earlier primary-intent subset remains 15 semantic
plus 65 document-linker facts.

Fresh CLI/MCP agree on ordered IDs, snapshot and coverage. The consumer reports
56 tests passed and one existing Windows symlink skip. All 116 fingerprints,
including the 1,116,685,237-byte snapshot and 112 semantic artifacts, match.
No rehydration or model call occurred; runtime evidence is still empty. The open
desktop reader needs reconnecting. This closes the specific query report, not
full recall, semantic correctness, current-diff/review acceptance, hosted
deployment or the overall 1.0 decision. The separate indirect-worker ticket was
subsequently closed by the November 8 replay above, not by this EQT result.

## Exact-owner intent evidence candidate, 2026-11-06

[ADR 045](ADR-045-owner-intent-retrieval.md) addresses both reproduced public
findings: intent-source contracts omitted from intent coverage, and exact-owner
semantic assertions displaced beyond a bounded impact page. A public 965-fact
fixture includes 165 owner facts (65 generated document links, 15 conceptual
assertions, 83 contracts and two code mappings), eight changed files and task/
checklist competition. With legacy and explicit source roles, the exact target
assertion moves into the first **60** results at depth **3**, while all 965 facts
remain reachable and paginatable exactly once. Source/review authority, citations,
strict SHACL and saved bytes are preserved. This is synthetic query evidence,
not model extraction quality or private consumer acceptance.

Linux Node 24.19.0: the full suite passed **38 core + 1,048 toolkit tests**, with
two optional ontology integrations skipped. Existing real-SCIP caller/worker,
indirect-consumer and symmetric-witness controls retained their budgets and
denominators. The aggregate command then caught an unmapped example fixture;
moving it into the canonical examples module resolved that failure. After this
move, a Windows-separator validation-evidence guard and factoring report text,
the rebuild and **49 affected tests** passed. Governance passed with the existing
17 advisory findings; no policy or baseline was relaxed.

Sandboxed Chromium 154.0.8037.57 passed all 19 existing interaction checks,
including intent navigation, code-to-intent return, dragging, bounded exploration
and portable/live evidence parity. Inventory, license and release-documentation
checks passed. Fresh packed-consumer installation, real TypeScript indexing,
strict RDF/SHACL, repeat hydration, viewer export and MCP checks passed, including
exact CLI/MCP equality for owner facts and their selection report. Exact-head
hosted results are recorded separately on the change PR.

This candidate subsequently shipped as core/toolkit **0.8.1**, source
`ce3d5320a4539382ca61ef8a2492efb23b3f1a90`, through
[release run 42315084899](https://github.com/jchewitt/weftlet/actions/runs/42315084899).
Exact release-PR and main Linux/Windows checks passed. Public npm archives matched
the prepared archives byte-for-byte, with matching release tags. A fresh public
npm consumer passed strict saved-fixture validation, unchanged-byte/repeat/full
pagination checks and complete CLI/MCP equality for identical request shapes.
The separate consumer replay is recorded above; upstream has not replayed the
private graph. Intent coverage remains nonexclusive evidence reporting, not
assertion approval or task completeness. Restart impact/catalog pagination after
upgrading; no extraction refresh is required.

## Focused portable explorer, 2026-11-05

Public regressions compare every included neighborhood across directions, predicate filters and
multiple page sizes with the full saved-query service, including exact facts, coverage, diagnostics
and global neighbor degrees. Catalog entries equal the full catalog restricted to expanded nodes.
Tests retain immutable source bytes, unchanged repeat shard/read-table hashes, separate source and
assertion authority, and explicit errors for frontier neighborhoods and unavailable path search.
A 350-edge public hub exercises four fact shards and six fixed 60-fact pages without pruning.
Other checks cover concurrent exports, existing output preservation, failed-budget cleanup,
corrupt read tables, byte/digest checks and query-bound UTF-8 continuations. Linux qualification
passed **38 core + 1,034 toolkit tests**, with two optional ontology integrations skipped; the
subsequent four-test export rerun also passed after adding the multi-shard hub/byte-preservation
assertions. Governance passed with 17 advisory findings. Exact-head hosted checks remain separate.

The sandboxed Chromium test opens the same application from a static subdirectory with only
GET requests, follows intent into code, compares its exact assertions with live queries, reports
frontier boundaries without losing the prior view, and backtracks. No API, provider or external
network request is used by the portable page. The installed-consumer smoke also exercises the
export CLI and loader over real public TypeScript extraction; qualification is recorded on its PR.

Portable search is report-scoped, full-snapshot path search remains local, and checkout status
is captured at export. These public results do not prove private-graph usability, remote-host
security or whole-repository product-intent completeness. See [portable limits](PORTABLE-EXPLORER.md).

## Local explorer application, 2026-11-05

The bundled Cytoscape 3.34.4 application uses the saved-evidence discovery/neighborhood/path
services through a loopback HTTP reader. Public synthetic order evidence exercises intent →
workflow → code and reverse navigation; this is not a private consumer acceptance result.

Sandboxed Chromium **154.0.8037.57**, Linux Node **24.19.0**: actual application checks pass for
intent-first startup, canvas drill-down, code-to-intent return, physical dragging and panning,
zoom, back navigation restoring positions, keyboard entry, authority/predicate/direction filters,
bounded path search, catalog continuation, empty results, collapsed assertion groups and separate
source/review authority. No page errors or external network requests were observed. The executable
is configurable with `WEFTLET_BROWSER_EXECUTABLE`; `pnpm test:viewer:browser` never disables its
sandbox. These checks use loopback HTTP because this cloud browser blocks file URLs.

HTTP tests compare exact catalog/neighborhood/path/fact payloads with the shared services,
preserve snapshot bytes, keep dirty changes excluded, reject replaced evidence and load no
repository adapter. They also check packaged assets, Host/Origin restrictions, method/parameter
bounds, oversized requests and forbidden filesystem routes. Browser assets total approximately
471 KB uncompressed, including the Cytoscape MIT license; no runtime CDN is used.

The full deterministic suite passed: **38 core + 1,028 toolkit tests**, with the two optional
ontology integrations skipped. After the final UI factoring and read-pinning checks, the rebuild,
12 affected API/discovery/legacy-rendering tests, browser interaction, governance (17 advisory
findings), inventory and license checks passed. Fresh packed-consumer validation exercises the
installed server and its browser assets. Exact-head hosted results are recorded on the source PR.
Focused portable
loader parity, authenticated hosting, private graph responsiveness, full accessibility review and
consumer usefulness remain separate gates. The existing legacy `visualize` output is unchanged.

## Explorer discovery/index increment, 2026-11-05

The [discovery contract](EXPLORER-DISCOVERY.md) adds snapshot-wide catalogs and exact assertion
reads. Public tests find intent outside an unrelated impact page, retain mixed authority/review
states, compare exact facts with RDF, and exercise unchanged shortest-first paths. The actual
public pipeline hydration/SCIP test now checks catalog discovery and exact detail provenance too.
Filesystem tests share a read across concurrent services, retain saved bytes, reject stale cursors
after an out-of-band edit preserving the manifest digest, and detect deletion/load races.

Linux Node 24.19.0: full suite **38 core + 1,025 toolkit tests passed**, with the two optional
ontology integrations skipped. The aggregate command then stopped at a missing canonical module
mapping for the new fixture. Moving that fixture into the existing public examples module and
factoring MCP response handling resolved it; rebuild, nine affected discovery/index/MCP-startup
checks and governance passed (17 advisory findings, no failed rule). Packaging, inventory,
licenses and exact-head CI are recorded separately on the source PR.

The public 20,006-fact / 20,009-node synthetic filesystem benchmark measured 787.7 ms for first
catalog load and 0.44 ms median / 5.21 ms maximum for 20 repeated catalog-plus-neighborhood pairs,
with exactly one snapshot read and unchanged stored bytes. RSS at the final measurement was
379.2 MiB, including fixture construction and the in-memory index. This is a mostly disconnected
synthetic fixture, not private-graph, browser, path-index or database acceptance.

Sandboxed Chromium browser automation is available in this restored environment. A separate
public Cytoscape 3.34.4 prototype exercised initial intent scope, physical node drag, pan/zoom,
canvas-node drill-down into code, keyboard entry, collapsed evidence and back navigation that
restores positions, without page errors. That prototype is not yet the packaged explorer or
proof of portable/live-loader parity. File-URL navigation is blocked by the browser policy;
these checks used a loopback static HTTP server with the browser sandbox enabled.

## Optional compiler SELinux compatibility, 2026-11-05

The same 0.7.4 compiler ticket and the new patched-consumer enforcing-Fedora recovery evidence
are recorded in [OPENCAESAR-SELINUX.md](OPENCAESAR-SELINUX.md). The upstream correction labels
only the unique disposable ontology copy on Linux and rejects a copied root symlink before
generated writes or mounting. No semantic/cache identity, SHACL, provider budget or default
backend changes are part of this fix.

On this Linux workspace, all six real-filesystem/mocked-process compiler regressions and all
four existing ontology unit tests pass. The opt-in real enforcing-SELinux test is separate;
this workspace does not expose `/sys/fs/selinux/enforce`, so that validation is deferred.
The consumer's real Fedora pass belongs to its tracked patch, not an upstream release.
Full qualification, independent review, publication and consumer upgrade remain distinct gates.

The narrow fix subsequently shipped as core/toolkit **0.7.5**, release source
`334b8b9f5e07c5c61553979d08327d6674b551b6`, through [release run 42101428251](https://github.com/jchewitt/weftlet/actions/runs/42101428251).
Published archives matched the workflow archives byte-for-byte and a fresh public npm consumer
setup passed. Actual upstream enforcing-SELinux and consumer upgrade/removal of the temporary
patch remain separate acceptance evidence.

## Shared-symbol candidate: public evidence, 2026-11-03

[ADR 043](ADR-043-shared-symbol-specificity.md) and its
[frozen within-group comparison](../evaluations/same-group-retrieval/README.md) address the
newly supplied chain evidence without changing extraction. On one unchanged 6,417-fact saved
graph, both round-two targets move from 3,074 / 323 to **141 / 10** at depth three / 3 × 60.
All reachable facts, exact citations/authority and four stored files remain unchanged. Source
diversity changes from 63 to 38; two of all 136 predeclared pairs are returned together.
The symmetric control still misses the targets at 2,892 / 309 and retrieves zero complete pairs.
That negative result is retained; equal witnesses cannot guarantee universal bounded recall.

The built CLI and a fresh stdio MCP server reproduce all 180 candidate IDs in order across
three pages, including both exact stored target facts. No hydration/model calls or saved-byte
changes occur during that comparison. Focused ranking, projection-mismatch, strict hydration,
repeat, prior relationship and shortest-first path checks pass; full release qualification is
recorded separately on the change PR. Repeat hydration creates a fresh identical RDF work file
while preserving every prior evidence file. **The private two-assertion ticket remains open.**

## 0.7.3 private replay: same indirect-ranking ticket remains open, 2026-11-03

Maintainer-reported, sanitized evidence. At the original depth three / three pages of 60,
the same `references` and `consumes` assertions improve from ranks 23,052 / 3,447 in 0.7.2
to **3,364 / 456** in 0.7.3 (calculated pages 57 / 8). Both still miss the predeclared 180
slots. This is the same ranking ticket, not another extraction, scale or authority failure.
The earlier public two-target pass does not transfer to this larger graph.

Snapshot digest remains `53e2e3a024125389685d5bc9183f428b4e749dc7021df87623f54e32af4c7f56`;
360 direct matches and 420,837 reachable facts are unchanged. Both targets are reached in
round two. The released ranker reproduces all 180 CLI fact IDs in order; later ranks were
calculated without fetching additional pages. Neither target has a hub penalty or belongs
to the context-only phase. No saved call in the reachable set cites the reference as target proof.

| Target group | Assertions / sources | Target group rank / source ordinal | Slots in first 180 | Target wave |
| --- | ---: | ---: | ---: | ---: |
| Weighted distance 2, `references` | 1,038 / 136 | 284 / 5 | 10 | 141 |
| Weighted distance 3, `consumes` | 284 / 47 | 29 / 1 | 10 | 14 |

These measurements locate displacement within populated groups and their turn allocation;
they do not establish a universally better weighting scheme. Across the three original cases,
page-one expected file suggestion/citation changes from 12/12 / 12/12 in 0.7.2 to 10/12 / 11/12;
through three pages it is 11/12 / 12/12. Library-target references remain 0/540 and no named
noise control appears. The PM first 180 cover 63 provenance sources, versus 158 previously.
File discovery and source diversity are separate measurements from exact relationship recall.

The direct-path report stays closed: both exact one-hop assertions retain their predicates,
citations and original 1,000-step budget. The MCP description is now accurate. Fresh MCP agrees
with the released CLI; all 35 consumer checks and all 20 stored-byte fingerprints pass, without
private rehydration or model calls. The 0.7.1 capacity fix remains accepted for the reported run.

The subsequent saved-chain handoff distinguishes the targets from preselected median peers.
Both targets have a producer → indexed shared symbol ← indexed worker witness, with **three
distinct production referrer symbols**. The reference's sampled peer instead approaches through
file-scope symbols; the consumer's peer also has no such shared-symbol witness. Peers were chosen
as the fifth of ten first-page results in their respective groups, before comparing paths.
This establishes pairwise structural specificity, not a universally optimal ranking or execution.
There is no all-forward indexed reference/call path within four approach hops in that diagnostic.

Native and legacy projections have no explicit identity edge. Matching usage/definition file and
start line are corroboration only; they must not become graph joins or fabricated calls. The
stored-byte SHA-256 in the handoff is
`e92e3c2c4b6ec65a4767fe20697657cd566c15fbdff9732af58999d8ff09554d`.
The query-only candidate and its positive/ambiguous public controls are tracked in
[ADR 043](ADR-043-shared-symbol-specificity.md). **Private acceptance remains open.**

## Indirect-ranking patch: public comparison, 2026-11-03

[ADR 042](ADR-042-indirect-local-relationships.md) and the
[frozen comparison](../evaluations/indirect-retrieval/README.md) cover the remaining query-only
ranking change. Actual TypeScript extraction produces both second-hop assertions without a
saved call proof for the reference. At unchanged depth three / 3 × 60 facts, their ranks move
from 3,704 / 1,760 to **17 / 15**. The 9,038 stored/reachable assertions and 150 direct matches
are unchanged. All 180 results remain in the denominator; source diversity changes from 178
to 71 files. The four saved evidence files retain exact bytes during the comparison. No private
source, semantic/model calls, new extraction or larger query budgets enter that comparison.

The prior 36-target call-backed regression and direct-path/exhaustive-oracle/viewer parity tests
pass locally. The MCP path description now reflects shortest-first traversal with exact-target
priority and retains the warning that static paths are not causality. Full release qualification
is recorded separately on the change PR. **Private two-target ranking acceptance stays open.**
Existing snapshots and caches need no refresh; impact continuation must restart after upgrading.

## 0.7.2 private replay: paths closed, indirect ranking open, 2026-11-03

The maintainer reports that the same saved endpoints now return two exact stored single-edge
paths (`references` and `calls`) on page one at outgoing depth three / 1,000 steps. The CLI and
fresh stdio MCP agree, and truncation/continuation remains truthful. **Close the direct-path
consumer report.** This establishes cited static paths, not exhaustive discovery or runtime causality.

The remaining ranking ticket concerns second-hop local `references` and legacy file `consumes`
assertions without a saved call whose target-occurrence proof cites the reference. Both still
exist and are reachable in expansion round two. Neither receives the unindexed-symbol penalty.
Do not invent a `calls` fact or change extraction to address this query-order finding.

On unchanged private inputs and budgets, 0.7.1 → 0.7.2 improves page-one file suggestion/source
citation from 11/12 to 12/12 and library assertions from 378/540 to 0/540. The two target
assertions remain absent from the first 180 PM results. Their calculated ranks improve from
24,801 / 69,207 to 23,052 / 3,447; v2 scores are 34 / 9, relationship-order values 1 / 0, and
22,791 / 3,295 assertions have strictly lower scores. The first 180 cover 158 provenance files.
These measurements implicate the interaction of distance, relationship category and source
diversity under broad local competition; they do not identify one scoring term as the sole cause.

The consumer reproduced all 180 CLI fact IDs in order, with 360 direct matches and 420,837
reachable assertions. All three queries retain their prior reachable counts. All 20 stored-file
fingerprints match; no rehydration, model calls or extra pages were used. This private two-target
case is distinct from the earlier public 36-relationship denominator, which remains valid for its
call-backed fixture. A new public regression must include broad anchors, many local competitor
files, and both exact second-hop assertions without call proof at depth three / 3 × 60 facts.

## 0.7.1 consumer follow-up and bounded retrieval patch, 2026-11-03

**Maintainer-reported consumer pass:** the published 0.7.1 toolkit hydrates, strictly validates,
persists and reloads TradePilot's 561,777 facts / 174,710 nodes. Unchanged repeat preserves the
snapshot and all 18 semantic artifacts. This closes the reported whole-string capacity blocker
for that workload; it is not general query-usefulness or official 1.0 acceptance.

**Maintainer-reported remaining defect:** a direct connection was absent from a work-limited
path page, and relevant worker `references`/`consumes` assertions were absent from three 60-fact
impact pages at depth three. A read-only consumer diagnostic independently reproduced all
180 query IDs and the 420,837 reachable count. Both assertions exist in that same snapshot,
are reached in expansion round two, and were ranked at 24,801 and 69,207. This establishes
ranking displacement for those assertions. No private source or graph was accessed here.

**Public patch evidence:** [ADR 041](ADR-041-bounded-relationship-retrieval.md) and the
[frozen comparison](../evaluations/relationship-retrieval/README.md) record query-only changes.
On the same strictly validated 15,549-fact public TypeScript snapshot, both policies retain
5,128 reachable assertions per case and the full 540 returned-assertion denominator. Expected
call, callsite-reference and legacy-consumer retrieval improves from **0/36 to 36/36**;
12/12 file discovery is unchanged. TypeScript standard-library references change from
450/540 to 0/540 on those bounded pages. Library facts remain stored/reachable, and explicit
library-symbol queries pass. Seven evidence files, including all three semantic artifacts,
retain their exact byte digests after rescoring. No hydration or model calls occur in comparison.

A fresh public extraction/strict-publication test passes with all 36 targets, exact repeated
page IDs and unchanged evidence bytes. The high-branching query-service regression returns the
same cited direct edge as impact.scan on page one at depth three, three paths and 1,000 steps,
with explicit pending/omitted frontier counts. Exhaustive four-node path and shared viewer
parity checks pass. Extraction/assembly identities, canonical hashing, storage and strict SHACL
constraints are unchanged. Old query cursors require restart; old snapshots need no refresh.

Exact-head release qualification and hosted platform results are recorded on
[PR 67](https://github.com/jchewitt/weftlet/pull/67); the evidence above records the local focused checks.
Private fixed-budget retrieval acceptance remains open; the public comparison is not a claim
about TradePilot's new result positions. Browser interaction and live provider quality retain
their existing separate validation status.

## 0.7.0 large-graph field blocker follow-up, 2026-11-02

Status: public capacity qualification and hosted Linux/Windows checks pass; patch release pending.
Private consumer acceptance remains open.
[ADR 040](ADR-040-bounded-graph-io.md) records the encoding, storage and strict SHACL boundaries.
The consumer's reported 561,777-fact failure occurs before SHACL at whole-graph canonical
string construction. Its prior snapshots remain readable; no private inputs were imported here.

Local Linux checks currently establish:

- Production build and 38 core tests pass, including an independently checked canonical hash
  larger than V8's actual string ceiling. Existing encoding and persisted-JSON digest semantics
  are retained, including optional fields and Unicode boundaries.
- 65 focused lifecycle, RDF parity, streaming-storage and release-documentation tests pass.
  The frozen 0.7.0 reference verifies named/union quad sets, strict positive/negative verdicts,
  cross-subject proof checks, SPARQL aggregates and lossless traversal projection. A separate
  100,001-fact test removes the old projection ceiling without truncation.
- Fresh packed-consumer installation passes setup, preview/cache adoption, traversal hydration
  and reuse, real SCIP, RDF/SPARQL/SHACL, HTML/DOT/SVG assets and MCP.
- Inventory and license checks pass; all 79 original source import path/SHA pairs are unchanged.
  Architecture passes with 15 advisory findings: two additional complexity advisories in the
  canonical digest visitor and RDF matching function. No baseline, exception or gate changed.

The full suite exposed a corrupt-JSON error-class compatibility regression. The streaming
reader now preserves SyntaxError classification for malformed/truncated input while retaining
I/O errors as infrastructure failures; cache-adoption CLI and strict parser regressions pass.
The full local pass before those fixes completed with 977 passes / 8 failures / 1 optional skip.
All corrupt-artifact cases pass on rerun (44 cache/preview/storage tests plus 3 CLI cases).
An overlapping local rebuild interrupted a compiled benchmark subprocess; its 6 tests pass after
the build. Seven sequential CLI launches exceeded the old aggregate 30-second setup-test budget;
the test now bounds each process to 30 seconds and the sequence to 180 seconds, retaining all
assertions (3 setup tests pass). A subsequent 29-test RDF/setup run passes. These corrections
do not change production operation deadlines. At `85361dbb` both hosted runs
[41532316889](https://github.com/jchewitt/weftlet/actions/runs/41532316889) and
[41532326444](https://github.com/jchewitt/weftlet/actions/runs/41532326444) pass Linux and Windows.
Linux passes 38 core + 985 toolkit tests (1 optional ontology integration skipped), architecture,
inventory, licenses and fresh packed-consumer smoke. Windows passes 38 core + 878 selected tests,
inventory and licenses. The final local packed-consumer rerun also passes.

At `d1498a4`, hosted push run
[41542970652](https://github.com/jchewitt/weftlet/actions/runs/41542970652) passes both platforms.
The duplicate PR run
[41542976891](https://github.com/jchewitt/weftlet/actions/runs/41542976891) passes Linux; Windows
passes 877 selected tests but times out in the four-command failure-reporting test at its
30-second aggregate deadline, then encounters cleanup EBUSY with the child still using its cwd.
The harness now retains each 20-second command limit, allows 100 seconds for the combined
sequence and fixture setup, and aborts/waits for child closure before cleanup. All four local
failure-reporting tests pass; this changes no production timeout or assertion.
At `4bc41fd1`, both subsequent hosted runs
[41545800490](https://github.com/jchewitt/weftlet/actions/runs/41545800490) and
[41545807452](https://github.com/jchewitt/weftlet/actions/runs/41545807452) pass Linux and Windows,
including the corrected test and fresh packed-consumer installation.

The optional broader test-source TypeScript check still reports existing diagnostics outside
the production build. An isolated archive of the base commit has the same 42 diagnostics after
normalizing checkout paths and ignoring its two absent-build-output errors; this patch adds none.

The [public capacity result](benchmarks/large-graph-2026-11-02/result.json) passes the complete
hydrate → strict validation → persist/read → unchanged repeat → clean comparison lifecycle.
It uses 1,100 TypeScript modules with 40 functions each, actual SCIP, spec files and 18
deterministic prose extractions, with zero live model calls. The run produced **554,516 facts /
143,044 nodes**, a **1,021,806,445-byte snapshot**, and a **5,331,139,680-byte N-Quads export**
containing 21,522,256 quads. Every exported record was parsed and matched by ID and canonical
digest. Bounded real SPARQL and the complete record projection pass without dropping facts.

All three full strict SHACL passes succeed: cold **2,099,768 ms**, repeat **2,225,093 ms**, and
clean **2,096,881 ms** (about 35–37 minutes each). Both repeat and clean reuse all 18 artifacts
with zero further extraction. Snapshot identity on repeat, logical/content digests, exact
provenance, extractor versions, cache keys, original snapshot bytes and all semantic artifact
bytes are retained. The complete harness took 8,841,003 ms, including three indexing/validation
runs, large-file round trips, independent assertions and fixture cleanup. This establishes
capacity/correctness, **not a 30-minute hydration budget** or private-workload performance.
Other local checks overlapped part of the run; it is not an isolated comparative benchmark.

An independent read of the saved 554,516 facts confirms that 938,267,270 characters of logical
canonical encoding hash to
`e6965407b8a8d76ed6d2d7ef8d2daa0297059b5fb327723cd49e73233865c001`
under both the legacy per-record encoding with exact array separators and `stableJsonDigest`.
That assertion is now also in the lifecycle harness; its scaled CI fixture passes.
The long-running capacity process predates the final negative-path shape/error guards and
harness corrections. Those changes pass separately in the hosted checks above; this is not
claimed as an exact-final-head large-corpus rerun. Native Windows field acceptance, live provider
quality and optional openCAESAR runtime remain separate checks.

## 0.7.0 acceptance release disposition, 2026-11-02

The maintainer authorized publishing the accumulated B1–B5 implementation for live TradePilot
acceptance before running the new optional proposal integration. Its live model accuracy and
usefulness validation are **tentative and deferred**. Earlier HDesk and reported consumer Codex
hydration remain evidence for the established extraction flow at their recorded versions; they
do not establish a live pass for the new proposal operation or this candidate.

Implementation commit `ff053c23585809bbee1931c65cd411b70bb1af18` passed hosted Linux/Windows checks
in run [41502699634](https://github.com/jchewitt/weftlet/actions/runs/41502699634). The initial
0.7.0 version PR head `7b20066635547e2bd73dd1d017d3818ba1fdc5ee` also passed both hosted jobs in
run [41502753047](https://github.com/jchewitt/weftlet/actions/runs/41502753047). Final release
documentation, archive preparation, npm publication and exact source tags are verified by the
release PR and publishing workflow; this source checkpoint does not claim their completion.

The public pipeline extraction/SCIP/RDF test was rerun successfully to generate the saved HTML
viewer. No live model request or browser interaction was performed. Candidate consumer
hydration/reuse, agent usefulness and browser inspection remain acceptance work; official 1.0
is not approved by this disposition.

Release PR follow-up: at `8880cbfc3ccc4dce59bbedb4bf7192c1f72c2b0a`, push run
[41508871410](https://github.com/jchewitt/weftlet/actions/runs/41508871410) passed Linux
(988 deterministic tests and packed-consumer smoke) and Windows (35 core + 846 selected tests).
The duplicate PR run [41508881495](https://github.com/jchewitt/weftlet/actions/runs/41508881495)
passed Linux but hit a 30-second aggregate CLI test timeout and cleanup EBUSY on Windows.
Its single failed-job retry passed that test, then hit synchronous frozen-study test deadlines
and a Vitest worker RPC timeout. The harness correction runs the actual Git-backed study checker
and compiler in bounded asynchronous child processes, and gives multi-command cases an aggregate
deadline longer than their individual command budgets. No assertion, frozen input, production
validator, provider timeout or graph behavior is changed. Final hosted results belong to the
corrected release PR head; the earlier failures are retained rather than recorded as passes.
At `39ca29f766563781281a57ff6a2194fa81d01267`, both Linux jobs and the push Windows job passed.
The duplicate PR Windows job passed the corrected suites but exceeded the separate 60-second
aggregate deadline for one hydration plus three indexed/RDF overlays in the traversal lifecycle
case. That case now has a 180-second harness budget with every assertion retained. This is not
a changed runtime deadline or a performance acceptance result; production code remains unchanged.

## Environment and historical evidence

Environment: Linux cloud, Node 24.19.0, pnpm 10.18.2. Source imported from
`fda97e0146099543aeaa6b338ef2b0e9fab0d1d6`. No source application was built or changed.

The milestone entries below record the original cloud checks. Subsequent
[HDesk validation](#hdesk-validation-of-6710e9391a6a01345dab5f5be4ae0656e1c9d1ae)
establishes live Codex success on Windows and the full deterministic checks on WSL,
while identifying remaining native Windows issues.

## B5 monorepo code coverage, 2026-10-30

[ADR 038](ADR-038-monorepo-code-coverage.md) records saved source selection separately from
actual SCIP documents and graph connections. The [public protocol](../evaluations/monorepo-coverage/README.md)
uses real committed multi-package TypeScript/TSX, aliases/barrels, an independent selected service,
an omitted service, an empty source, declaration-only targets and an unresolved external call.
Six integration tests pass, comparing every indexed flag to the normalized binary SCIP document
list and the derived overview to the lossless RDF projection. Source selection differs from code
roots: the real probe did not emit an imported file outside the selected entries, and the report
retains that absence plus references without an indexed definition.

Bounded package/file pagination, cursor binding, unknown legacy coverage, corrupted inventory,
shared query/viewer overview, API/CLI/MCP equivalence, dirty unavailable-provider queries, unchanged
semantic reuse and clean comparison pass. Draft rename/delete and expanded committed scope update
coverage while preserving historical snapshots and current-diff ineligibility. Three inventory
unit tests and 17 strict interface tests complement the six integration tests. The existing
commit-keyed hydration regression also passes after the deliberate assembly 12 bump. Strict test
typechecking passes, and architecture retains the existing 13 advisories without new baselines
or exceptions. Full publication and hosted Linux/Windows results are recorded in the change PR
after execution, including installed coverage API/CLI/MCP checks.

No private application, paid/model request, dependency, inference approval or npm publication is
part of this increment. Scope is regular committed TypeScript-family files grouped by physical
package manifest boundaries, not arbitrary compiler projects, all languages or runtime/business
completeness. B3b's inference decision and B6 qualification/live acceptance remain open.

## B4b selected contract comparison, 2026-10-30

[ADR 037](ADR-037-selected-contract-compatibility.md) adds a read-only exact assertion-pair
assessment through API/CLI/MCP. [The public protocol](../evaluations/contract-compatibility/README.md)
predeclares eleven source cases and retrieval bounds. Fifteen integration tests exercise actual
committed Markdown extraction, real SCIP/RDF/SHACL, numeric compatibility/insufficiency/disjointness,
required revalidation, unknowns, unrelated domains and competing assertions. They retain exact
facts, source authority and endpoint revisions; retrieve consumer symbol/test references; and
execute the public consumer freshness check separately from the graph verdict. Assessment never
claims code fulfillment or CI eligibility. The pure arithmetic suite checks all 81 operator/boundary
combinations against a finite-set oracle plus context negatives; interface tests reject malformed
requests. There are 42 new deterministic tests across these three files.

Unchanged hydration reuses all 23 semantic artifacts with unchanged snapshot identity/content.
API/CLI/MCP JSON agrees while dirty and the configured provider/indexer are unavailable. Draft
edits, document renames and deletions replace/invalidate declarations without changing saved
committed evidence. Strict test typechecking and architecture checks pass (the existing 13
advisories, with no new baseline or exceptions). Full publication and hosted checks are recorded
in the change PR after execution. No private source, model request, new dependency, extraction
identity change or npm publication is part of this increment. B5, the B3b inference decision and
B6 candidate/live acceptance remain open; this is not a product-wide compatibility proof.

## B4a cited contract obligations, 2026-10-30

[ADR 036](ADR-036-contract-obligation-declarations.md) adds optional explicit Markdown declarations
for producer guarantees and consumer requirements. Eight new public extraction/query tests pass
with real committed sources, TypeScript indexing, RDF/SHACL and an empty offline semantic provider.
Fourteen public core-contract tests cover exact scoped identities, unknown fields and invalid input.
The tests retain document fence spans and endpoint revisions, source approval separate from
assertion authority, missing endpoints/counterparts, unrelated scopes and unknown versions. Agent
pagination/paths/impact and SPARQL projection expose the same facts; the viewer retains endpoint
navigation. Strict corruption checks and named/union SHACL parity pass. Repeat hydration reuses
all nine semantic artifacts with unchanged snapshot identity/content; clean comparison, dirty saved
queries and draft document/endpoint edits, deletes and renames pass. Strict test typechecking passes.

At `a070ca68a3354f425cf8b506bdd3d0a76df32f5b`, the full local deterministic suite passes
**886 tests** (35 core + 851 toolkit/example/script),
with one optional OML integration test skipped. Build, release-documentation consistency,
architecture (the existing 13 advisories), inventory, licenses and fresh packed npm/npx consumer
smoke pass. The installed consumer exercises the public obligation extractor and both contract
sides alongside real SCIP/RDF/SHACL/MCP. Hosted Linux/Windows results are recorded in the change PR.
No new architecture baseline/exception, dependency, private consumer input or model request is used.
All 79 original imported path/hash pairs remain unchanged. B4b compatibility acceptance, inference
proposal review, monorepo coverage and candidate/live qualification remain separate queue items.
Structured declaration parsing does not prove fulfillment, delivery, compatibility or model quality.

Final review additionally checks source and endpoint text against the committed Git blob ID,
rejecting lossy non-UTF-8 decoding before recording a digest. A real committed binary negative
raises the focused suite to eight tests; final build, all eight tests, strict typechecking and
architecture checks pass. Final installed-consumer and hosted checks are recorded in PR #61.

## B3c static call evidence, 2026-10-29

[ADR 035](ADR-035-static-call-evidence.md) adds actual TypeScript call/new syntax joined to exact
SCIP identities. The [public observation](../evaluations/static-calls/README.md) records clean
commit `98eafa99375fdd1d37333409e4e666bf7f5b0924`: 237 facts, 33 calls and nine explicit gaps;
one cold semantic extraction, one repeat reuse and unchanged snapshot identity/content. The
caller/callee query returns three callsites in two pages (19,181 bytes); the bounded helper-to-rule
search exhausts its selected space with two paths and 52 candidate-edge examinations.

Eight real-extraction acceptance tests cover private/local functions, recursive/repeated calls,
shadowing, aliases, overloads, TSX, BOM/Unicode, callbacks/value uses, external/bodyless targets,
decorators/initializers/defaults, source/proof validation, shared queries, line shifts, rename/delete
and draft replacement. Negative SHACL/provenance/authority tests reject forged calls. Named and
union shape verdicts agree; full RDF projection preserves assertions. The semantic schema still
rejects call assertions, and its provider/prompt/cache identity remains unchanged. No paid or
private consumer request was used. Strict typechecking passes for the evaluator and tests.

Architecture remains at the existing 13 advisory findings; no new baseline or exception was
accepted. A bounded 10,000-fact synthetic shared-node SHACL smoke completed in about 2.25 seconds
of validation with unchanged serialized evidence. That case contains ordinary facts, not a
large call graph, and is not a comparative benchmark or private workload result. The new call
shapes target call records directly. Complete local publication and hosted Windows/Linux checks
are required before merge; the packed consumer now exercises the shipped parser and call proofs.
All 79 original source path/hash pairs and frozen B2/B3b inputs/results remain unchanged.

B3c subsequently passed the complete local publication gate (865 deterministic tests), final-source
focused/packed checks and [hosted PR Linux/Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40991862219)
at `00643bba3abb5899ed3d0c1ce92d991152bce7aa`. PR #60 merged as `2aaaf6749955162fa4b82a3f6ecfe8f98601e04e`;
[main checks](https://github.com/jchewitt/weftlet/actions/runs/40992894407) also passed. No npm release was made.

## B3b mapping gaps and Windows study reliability, 2026-10-29

[ADR 034](ADR-034-mapping-gaps.md) records ten predeclared public cases, real SCIP/RDF/SHACL
and exact agent queries. The clean evaluator run matches all ten states, publishes 111 facts,
extracts eight documents cold and reuses all eight unchanged with identical snapshot identity
and content digest. No misleading-name mapping or missed direct binding appears. Structural
paths retain explicit truncation; they are not promoted into implementation claims. Public
requests, responses, proofs, limits and measured timings are retained in the linked report.
The provider is a fixed offline grammar; no paid request or model-quality result is claimed.

GitHub PR #58's [retry](https://github.com/jchewitt/weftlet/actions/runs/40966207307) and
[main checks](https://github.com/jchewitt/weftlet/actions/runs/40968675537) passed. Historical
failed attempts remain visible. Their recurring native Windows frozen-study timeout motivated
batched immutable Git reads, immutable fixture-input reuse and yielding between synchronous
cases. All eight frozen-study cases pass locally without increasing the 30-second limit or
changing frozen B2 inputs/results. Three new assessment tests and strict evaluator typechecking
pass. Full local publication and hosted Windows/Linux checks are required for this change.

The release version PR remains open. Browser interaction, live inference evaluation and private
consumer acceptance remain separate; nothing in this assessment publishes an npm release.

## B3a explicit document-to-symbol bindings, 2026-10-29

[ADR 033](ADR-033-document-symbol-bindings.md) adds cited explicit mappings after semantic and
code extraction. Focused public tests pass with real SCIP and an offline deterministic prose
provider: functions/private methods, duplicate names, native qualification, overloads, re-export
aliases, declaration-only targets, UTF-8 BOM offsets and reference-style Markdown. Missing,
ambiguous and stale-byte targets produce gaps rather than guessed links. The public extractor
checks committed source and definition bytes. Named-dataset and union SHACL agree on the new
shape cases; consistency checks reject missing/mismatched proof facts and authority promotion.

Agent neighborhoods/paths, impact scans, SPARQL and the viewer expose the same binding facts.
Bindings retain selected occurrences, all indexed definitions, source citations and original
subject assertion authority/review. Tests verify unchanged semantic reuse and clean comparison,
dirty saved querying, overlay source edits/deletions/renames and invalidation of withdrawn rules.
Traversal-selected validation documents can supply cited test mappings without model extraction
or product-intent promotion. No private consumer or paid/live provider request was used.

The initial full Linux publication gate passed **853 deterministic tests** (21 core + 832 toolkit;
optional OML integration skipped), build, inventory, licenses and fresh packed npm/npx consumer
smoke including real SCIP/RDF/SHACL and MCP. Follow-up review added code-derived contract-subject
coverage, corrected omission of unset optional proof fields for exact JSON projection, and separated
citation/parsing/proof checks into focused helpers. The 23-test selector/integration suite passes;
architecture is back to the existing **13 advisory findings**, with no new baseline or exception.
All 79 original source path/hash pairs remain intact. Final aggregate and hosted Windows/Linux
checks are required on the change PR. Browser interaction, live model quality and private consumer
acceptance remain separate.

## B3a precise SCIP evidence, 2026-10-29

[ADR 032](ADR-032-scip-code-evidence.md) adds typed code entities and exact occurrences to the
existing projection. It does not yet implement explicit intent-to-symbol binding or actual calls.
The new public integration fixture uses real committed TypeScript, SCIP, hydration, strict SHACL
and RDF/SPARQL equivalence. Its 3,000-line file is explicitly padded with comments; the functional
cases cover repeated same-line references, Unicode columns, recursive references, private methods,
local arrow range limits, overload declaration spans, UTF-8 BOM first-line offsets, independent
mocks and cross-file use.
It is a location/isolation regression with a predeclared 300-fact/60-second hydration ceiling,
not a representative monorepo benchmark.

Exact neighbor pagination and paths preserve cited evidence. Shared unresolved external symbols
remain queryable without automatically joining unrelated co-users in impact scans; diagnostic ID
examples are bounded to 100 with total/omitted state. Repeat output is identical, and edited,
renamed/deleted code is replaced in a draft overlay while prior evidence remains unchanged.
New negative checks retain strict kind cardinality and reject malformed source/identity metadata,
role/enclosure inconsistencies and invalid ranges. Native zero-width anchors and arrow initializer
extents are preserved instead of imposing a false name-containment requirement.

Existing coverage and traversal tests now include the additional code facts and follow continuation
when they no longer fit on one page. Static test source remains implemented evidence, not an
execution verdict. Semantic artifact identities are unchanged; extraction/assembly identity requires
a code refresh. The frozen B2 comparison is unchanged and all 79 original source path/hash pairs
remain intact. No private source or live model/provider request was used for this increment.

Before the additional BOM regression, the local aggregate publication gate passes build, **828 deterministic tests** (21 core + 807
toolkit; optional OML integration skipped), architecture with the existing 13 advisory findings,
release documentation, inventory, license checks and fresh packed-consumer smoke. The installed
consumer exercises the public core factory, new runtime modules, real SCIP/RDF/SHACL and MCP.
Hosted Linux passes the same gate. The initial native Windows branch run passes 700 selected
toolkit tests and 21 core tests. The concurrent PR run passes every new SCIP case but hits an
existing timeout-fixture startup race: its 250 ms module deadline expires on the first source,
before the deliberately blocked second source. The test-only deadline is now 2 seconds; timeout,
completed-artifact reuse, privacy and old-snapshot assertions remain unchanged. Hosted results
for that correction are recorded with the change PR. A final real-indexer probe also showed that
TypeScript strips a leading UTF-8 BOM: the new projection now translates first-line columns back
to committed text. Its 18 focused range/hydration tests pass, including first-line names, zero-width
anchors, multiline extents, subsequent lines and unchanged repeat. Final aggregate/hosted results
are recorded with the change PR. Browser interaction, live
provider quality, private large-graph volume/usefulness and the 1.0 acceptance decision remain
separate. Release PR #53 stays open; this increment does not publish npm packages.

## B2b measured extractor decision, 2026-10-29

[ADR 031](ADR-031-code-extractor-selection.md) selects retaining SCIP and exposing richer
code entities/occurrences in B3a. This increment changes research tooling and records only;
no production schema, indexer or dependency change and no npm publication.

The [public evidence record](../evaluations/code-graph-results/2026-10-29/README.md) contains
sealed setup/harness receipts, native bytes, per-case results, corrected projections, query
witnesses and an explicit export inventory. Inputs remain the 72 frozen files at `f1844f3`,
digest `04fa4584bd80a9b1a1d964420dcaf35b5e8c61a67515cc57e2476fd44fa798b3`.
Sixteen fully recorded scenario runs are replayed after two disclosed normalization corrections;
failed/interrupted attempts remain retained, and no scenario exceeds three native extractions.
The 342.50-second total includes those attempts and replay, below the frozen 1,800-second budget.
Extraction runs offline in Docker with 2 GiB cgroup memory enforcement. No paid/model or private
consumer inputs. Graphify is an isolated pinned source-API experiment, not a verified published
Python distribution or a new Weftlet runtime dependency.

Cold labeled results: raw SCIP 15/15 declaration families and 16/16 references; Graphify 14/15
families, 8/16 references and 7/10 native calls. Current Weftlet has coarse candidates for 7/15
families and 12/16 references but lacks exact occurrences. No named false-join negative was
asserted by the exact-track arms; unjudged edges and explicit/silent gaps remain reported.
Calls remain unsupported by SCIP; a reference is not reclassified as a call.

All 96 corrected graph/mode assemblies pass strict SHACL and exact RDF/SPARQL projection parity.
Documented asynchronous business chains, the negative missing-handoff control, shared contracts,
dispatch targets and assertion authority survive. Repeat/dirty normalized outputs are identical;
rename/delete remove old current spans, excluded projects remain explicit, unrelated identities
and historical snapshot hashes stay stable. These are synthetic deterministic retrieval results,
not live semantic quality, deployed queue delivery, compatible rule checks or private acceptance.
All 1,035 allowlisted artifact hashes and all 79 original extraction source path/hash pairs were
verified. The six-megabyte compressed evidence archive is excluded from npm package contents.

Local Linux build and **786 deterministic tests** pass (17 core + 769 toolkit; one optional OML
integration skipped), with the existing 13 advisory architecture findings, inventory and license
checks and fresh packed-consumer smoke. Twelve new scoring regressions join the native Windows
CI selection; the frozen-input verifier retains seven checks. Hosted results are recorded with
the exact change PR. This study does not validate Graphify on Windows/macOS or claim general speed ratios.
Release PR #53 remains open for the later candidate; B3a is next.

## B2a frozen code-extractor comparison, 2026-10-29

The [comparison note](GRAPHIFY-EVALUATION.md) now points to a committed public corpus and
predeclared protocol: current Weftlet SCIP projection, richer raw SCIP and pinned Graphify
static extraction. There are 51 labeled declaration/reference/call cases, three explicit-gap
requirements, three business controls and eight edit/coverage scenarios. The 72 input files
have inventory digest `04fa4584bd80a9b1a1d964420dcaf35b5e8c61a67515cc57e2476fd44fa798b3`.
The measurement receipt must identify the full freeze commit as well as this digest.

Seven focused checks validate both configuration templates and typecheck both public corpora,
reject changed/extra inputs, ambiguous anchors, contradictory labels, unsafe paths and broken
edits/renames, and verify immutable Git blobs while the checkout is dirty. Real Git CRLF
conversion remains supported. No indexer or provider is invoked by these input checks.
Generated output is excluded; all 79 original extraction source path/hash pairs are unchanged.

Local build and 774 deterministic tests pass (17 core + 757 toolkit, one optional OML integration
skipped), along with architecture (the existing 13 advisory findings), inventory and licenses.
Hosted checks and fresh packed-consumer installation are recorded with the exact change PR.
The existing regression suite still exercises real SCIP and hydration on its established
fixtures; that is not a comparative run on the new frozen corpus.

Graphify's pinned manifest/lock project versions differ (0.9.97/0.9.96). The protocol requires an
explicit setup receipt before measurement; no Graphify dependency, source or service was
installed, and no comparative quality, timing, backend-selection or private acceptance result
is claimed. B2b is next. The candidate release PR remains open, with no npm upload for B2a.

## B1b bounded cited paths, 2026-10-29

[ADR 030](ADR-030-bounded-evidence-paths.md) records `graph.paths` through the public API,
CLI and MCP. Cited simple paths use deterministic assertion-ID depth-first order, exact saved
snapshot endpoints, direction/relation filters and explicit page/depth/work bounds. Continuations
reconstruct bounded state; replay and new steps are reported separately. Pending DFS prefixes,
depth-cut examples and omitted counts remain explicit. Search completion only covers selected
saved facts and depth, not unextracted dependencies, causality or business compatibility.

The focused integration run passed 46 tests, including an independent oracle for all 4,096
directed four-node graphs, competing branches/parallel citations, cycles/self-links, twelve-hop
paths, empty work pages, frontier bounds, stale/malformed cursors and a 100,000-step hard ceiling.
RDF projection comparisons retain exact facts. Actual public extraction/SCIP/RDF follows source
files across the collection/execution boundary through real CLI/MCP continuation while dirty
and with unavailable providers/indexers. Real overlays retain draft authority and capture/stale
state, and old snapshots remain readable after deletion. All three original MCP startup tests
remain enabled and pass. Missing targets in an incomplete document scope retain the exact
selection/exclusion record and an explicit INCOMPLETE warning.

Final local checks pass build, 767 deterministic tests (17 core + 750 toolkit; one optional OML
integration skipped), architecture with the existing 13 advisory findings, release documentation,
inventory, licenses and fresh packed-consumer smoke. The installed CLI/MCP exhaust work pages
and preserve both a direct Markdown route and the semantic capability route with every citation.
Shared snapshot metadata and CLI parsing keep neighbors/paths consistent; no architecture rule,
baseline or exception was changed. All 79 original source path/hash pairs remain unchanged.

The offline viewer embeds the same search function and provides next-path, direction, relation
and depth controls. Executing rendered controls in a small DOM harness matches the RDF service's
highlighted assertion IDs and continuation states, including duplicate labels and filtered
evidence. This proves script/projection parity, not interactive browser rendering. The former
viewer-only shortest-path behavior is replaced and labeled as cited deterministic paths.

Hosted results belong to the exact change PR head. No npm publication, live model quality or
private TradePilot acceptance is claimed. B2's frozen comparison protocol is the next task;
the candidate version PR remains open while B2–B5 work accumulates.

## B1a exact-node exploration, 2026-10-28

The maintainer requested the remaining 1.0 items be tasked and started, with TradePilot live
acceptance deferred until the next candidate. [The work queue](1.0-WORK-QUEUE.md) records B1–B6
increments and dependencies. The maintainer believes the 0.6.1 filename issue was the main
consumer blocker; this is not an additional private acceptance result.

[ADR 029](ADR-029-exact-graph-neighborhoods.md) records the additive `graph.neighbors` public
contract, CLI and MCP tool. Exact snapshot/node selection, direction/relation filters, assertion
pagination and frontier counts retain citations, source/assertion authority and node variants.
The shared read-side helper preserves dirty checkout, captured-overlay and subsequent-edit state.
No new extraction, storage identity, backend or model/provider integration is introduced.

Local release checks pass build, 736 deterministic tests (17 core + 719 toolkit; one optional
OML integration skipped), architecture with 13 advisory findings, inventory, licenses and fresh
packed-consumer installation. The existing 79 source path/hash pairs remain unchanged. The
public predicate list is frozen without changing its ordered values. Relevant extraction gaps,
including diagnostics for absent nodes, retain bounded items and explicit omitted counts.
Hosted results belong to the exact change PR head; this source entry does not claim hosted
completion or npm publication.

New focused cases retain multiple citations, cycles and self-links; test exact IDs against
same-label and malicious-looking inputs; exhaust pages against the RDF query; reject changed
snapshots/filters/page sizes and malformed/stale cursors; and preserve old snapshots when newer
ones no longer contain a node. Working-overlay tests cover draft authority, renames/deletions
and stale captures through the new service. The actual public monorepo extraction test follows
collection to execution's obligation and implementing file through real CLI/MCP transport while
the checkout is dirty and configured provider/indexer are unavailable. It uses real SCIP and
RDF/SHACL with a small deterministic prose provider, not a live model. Packed installation tests
exercise the same new CLI/MCP operation and complete its two-page assertion set without loss.

B1b multi-hop paths/viewer parity and B2's Graphify comparison remain open, followed by B3–B6.
No new candidate, live semantic-quality result, browser interaction or private consumer rerun
is claimed. A pending minor changeset accumulates toward the next acceptance candidate.

## Published 0.6.1 physical artifact filename fix, 2026-10-28

Both `@weftlet/core@0.6.1` and `@weftlet/toolkit@0.6.1` are published and verified as
registry `latest`. [Fix PR 49](https://github.com/jchewitt/weftlet/pull/49) merged at
`00e09ace22ea2cbd840d118f177b0508a60da9a7`; [release PR 50](https://github.com/jchewitt/weftlet/pull/50)
committed both package versions to main at `a56e7dca734b40829325cac9f377037bcfdc765d` before
[trusted publication](https://github.com/jchewitt/weftlet/actions/runs/40768151495). Preparation,
both uploads and release records passed on the first attempt. Public provenance and both
package-specific tags identify that release commit; both GitHub Releases exist.

[ADR 028](ADR-028-bounded-artifact-paths.md) records the bounded physical naming policy and
legacy read compatibility. The public traversal → unchanged repeat → clean-comparison regression
reproduced `ENAMETOOLONG` in real SCIP before the fix, after the first hydration/repeat succeeded.
It passes with full logical IDs, cited facts/provenance, cache keys and content digests preserved.
Long physical keys are hashed and staging names are independent; existing immutable files remain
readable without rewriting them. Cross-process publication guarantees and strict validation remain.

Release head `56d2db53ab2a3871d1db72cb2b0d04c99e86c9bc` passed
[hosted Ubuntu and Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40767043720):
698 deterministic tests (17 core + 681 toolkit; one optional OML integration skipped), architecture
with 14 advisory findings, inventory, licenses and fresh packed-consumer smoke on Ubuntu;
571 tests plus inventory/licenses on Windows. The requested Windows traversal/repeat/clean test
passed, alongside 256-character keys, legacy bytes, immutable winners and concurrent heads.
The fix PR also passed both platforms. Local build/release checks and package dry runs passed.
Reviewed exports contain 13 core files and 258 toolkit files, including the runtime naming helper
and license notices. All 79 original source path/hash pairs are unchanged.

Downloaded public npm archives match the reviewed local and workflow-prepared archives byte for
byte. Provenance source and subject digests were checked; independent certificate-chain validation
is not claimed.

| Package | Verified SHA-512 integrity |
| --- | --- |
| `@weftlet/core@0.6.1` | `sha512-xSEjqLulXW052KvPY/Dlu5DS5mTEJQYlHrv0idC3aZIPiuiq+GWA15nJ70T/tf9XE5S4ZbvF4dKJLsom3sIdDA==` |
| `@weftlet/toolkit@0.6.1` | `sha512-S7iTCLWhGziTVbxBbeJIKu24j1FeuJKEnF+EbHFbH9oKRPveDzt0GnsO7s2AZn8PeDBJjUnl5+zB7X8IVL3AxA==` |

An initial install during registry propagation returned `ETARGET`; a fresh-cache retry with
`--prefer-online` passed. The fresh public-registry consumer on Linux / Node 24.19.0 installed
both exact versions and ran configuration validation, traversal hydration, unchanged repeat,
clean comparison and a saved
snapshot query through the packaged CLI. The deterministic public grammar provider extracted
six documents once; the repeat reused all six, and clean comparison made no further provider
calls. Real SCIP and RDF/SHACL produced 230 facts and 200 query facts. The clean snapshot's
226-character logical identity is retained, content digests and all facts/provenance apart from
the containing snapshot ID agree, physical components are bounded, no staging files remain,
and Git stays clean. This uses a public module provider, not a live model or Codex authentication.
The Windows regression separately exercises the unchanged Codex adapter with an offline runner.

This focused consumer blocker ships ahead of [B1–B6](PRE-1.0-BASELINE.md). TradePilot should
upgrade to the patch and rerun its original sequence without clearing compatible semantic artifacts.
No private consumer rerun, paid/model work or live optional OML compilation is claimed. B1 exact
exploration and B2 Graphify/SCIP evaluation remain the next development items; no 1.0 is declared.

## Business-context baseline assessment, 2026-10-28

The maintainer requested checks for business relationships across asynchronous/stored-data
boundaries, progressive agent exploration and multiple service/client projects in a monorepo.
[The assessment and new task list](PRE-1.0-BASELINE.md) explicitly extend the original T01–T10
scope; the historical completion statements below concern that original list.

Against unchanged runtime at `9b4acffe1c4d35f9fd2f91132c576f8934658677`, 24 existing focused
tests and three new public acceptance tests pass on Linux, Node 24.19.0 / pnpm 10.18.2.
[Recorded results](assessments/pre-1.0-2026-10-28.json) identify test files, cases, source hashes
and commands. The new fixture uses real Git, SCIP, semantic-provider plumbing, RDF/SHACL and
the application/MCP facade. Its small deterministic prose parser is not a live model.

The control already reads the two disconnected services' documents. Adding only a documented
stored-data handoff makes downstream implementations and tests reachable while retaining both
freshness rules and excluding a same-label unrelated domain. One changed document is extracted,
four are reused; the next repeat reuses all five with unchanged identity/content. Small result
pages exhaust to the larger scan exactly; focused follow-up works and depth truncation stays
explicit. Workspace aliases resolve a shared re-exported contract across API and TSX files.

These are mechanism passes. They do not establish actual broker/database delivery, automatic
rule compatibility or function binding, autonomous-agent usefulness, Expo/service builds, live
semantic quality or private TradePilot acceptance. Exact-node exploration remains open.
Graphify source/document review is pinned in [the evaluation note](GRAPHIFY-EVALUATION.md);
no comparative benchmark, new runtime dependency or backend replacement is claimed.

## Published 0.6.0 acceptance candidate, 2026-10-28

Both `@weftlet/core@0.6.0` and `@weftlet/toolkit@0.6.0` are published and were verified as
the registry `latest` versions. [Release PR 36](https://github.com/jchewitt/weftlet/pull/36)
merged at `b4c808b9221c5c82f9f7326a310e966d1fee2888`; package versions were committed to main
before publication. [Release run 40742010093](https://github.com/jchewitt/weftlet/actions/runs/40742010093)
completed preparation, both trusted npm uploads and GitHub release records on its first attempt.
No npm token was supplied to this cloud. Public provenance statements and both package-specific
Git tags identify that exact source commit; both GitHub Releases exist.

The version PR's exact head `944b66a7ac9d119b650b7341dc982e12ea45a75b` passed
[hosted Ubuntu and Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40715307427).
Frozen local installation/build, package preparation and dry runs passed before merging. Reviewed
exports contain 13 files in core and 252 in toolkit, including applicable license notices and no
source history, credentials, caches or native benchmark binary. All 79 original source path/hash
pairs remain intact. Downloaded public npm archives match the reviewed local archives and the
workflow's prepared archives byte for byte:

| Package | Verified SHA-512 integrity |
| --- | --- |
| `@weftlet/core@0.6.0` | `sha512-2o2WO4DyhudgcsGQ//j0mXfXBvyqBHoYPnI52ZiqZSr5qqjCayw7njsRqCxOEIL6dseUYoICsnlkSYrRSDHKKw==` |
| `@weftlet/toolkit@0.6.0` | `sha512-d7Q9gNdpwWUdkJLhGtY6xpi+gfg3CsLM5BqJqmVH9xgNwtc5e5kDpTwMSv4jq/+gybiXbQOOSsI7x7c+m1W1xA==` |

A fresh public-registry consumer on Linux / Node 24.19.0 installed both exact versions, ran the
documented npx initialization and config validation, imported public APIs, checked canonical file
nodes, lossless RDF projection, SPARQL and positive/negative strict SHACL, and initialized MCP.
`impact.scan` discovery and honest missing-snapshot reporting passed without model calls. This
registry smoke is separate from the release gate's full deterministic/packed-consumer checks;
neither is a private TradePilot hydration, live model-quality evaluation or browser interaction.

T06, T07 and T10 are now available in the published candidate, alongside the T05 evaluation and
earlier fixes. The planned 1.0 engineering work is complete. TradePilot should use these published
versions for the [consumer acceptance checklist](RELEASE-1.0-PLAN.md#official-10-acceptance);
official 1.0 remains conditional on that acceptance and any resulting blocker fixes. Previously
tentative browser/live-auth work remains explicitly separate. No 1.0 release is claimed.

## T05 validation closeout, 2026-10-28

[ADR 027](ADR-027-validation-closeout.md) records the engineering decision to retain full direct
validation after public cold/repeat/changed-input, worker, exact-key, incremental-dependency and
Rust evaluations. No runtime validation code, shapes, policy, baseline, cache identity or production
dependency changed. No assertion/provenance/authority was dropped or promoted. All 79 original
source path/hash pairs are intact. The original 23-case SHACL corpus is shared with the optional
native probe; its original named-dataset equivalence assertions still pass.

[Raw reports](benchmarks/validation-2026-10-28/README.md) record 258 completed direct/worker cases
and 18 paired sample groups with identical verdicts/canonical input. Three-sample cold direct
medians at 10,000 facts are 2.86 seconds for unique identities and 5.67 seconds for dense source
metadata. Direct whole-process peak RSS reached 1.72 GiB; one worker case reached 2.99 GiB.
These are public fixture measurements, not private consumer performance or capacity guarantees.
The actual six-stage public extraction uses an offline runner through the Codex adapter and real
SCIP; all six semantic sources are reused on repeat. Prototype cancellation returns no accepted
verdict and attempts no publication. Exact-key costs/misses and a changed-facts-only false pass
support the decisions to keep full validation without introducing receipts or incrementality.

Rudof 0.3.35, Apache-2.0, was evaluated from its checksum-verified official Linux GNU binary
outside the repository. All 29 conformance/location cases agree; diagnostic counts differ on two
malformed citation cases, retained explicitly in the report. All 12 native timing cases complete,
with no clear overall file-transfer performance/resource benefit. The probe deliberately exits 1
for the diagnostic mismatch; it is not a passed replacement-equivalence gate. It is optional
development tooling, with no native binary download or dependency in package/CI installation.

The local build and **691 deterministic tests** (17 core + 674 toolkit), one optional OML skip,
architecture (14 advisory findings), inventory, licenses, release-documentation and fresh packed
npm/npx/consumer smoke all passed. Hosted Ubuntu also passed at `10082e2` in the
[push run](https://github.com/jchewitt/weftlet/actions/runs/40710918759) and
[PR run](https://github.com/jchewitt/weftlet/actions/runs/40710994196). Initial native Windows
checks passed the existing 561 tests but could not import the new benchmark: CRLF conversion of
its shebang triggered a Vitest syntax error. The same CRLF failure was reproduced locally;
removing the unnecessary shebangs from these Node-invoked scripts made all six study tests pass
with CRLF content. A final harness correction also preserves the extractor's original content
digest during timestamp-only scenarios. Those six checks pass locally. Corrected-head hosted
outcomes are tracked in [PR 46](https://github.com/jchewitt/weftlet/pull/46/checks).
No paid/live model, private TradePilot run, browser interaction, fresh-cloud restoration, npm upload
or official 1.0 acceptance is claimed. The next gate is the reviewed minor candidate, then genuine
consumer hydration/repeat acceptance and the separate official 1.0 release decision.

## T07c traversal hydration, 2026-10-28

[ADR 026](ADR-026-traversal-hydration.md) connects canonical coverage and source classification to
opt-in `documentTraversal` hydration, its no-model plan, cache adoption and draft overlays.
Direct configurations retain their existing selection and identity. Validation sources receive
presence/reference evidence without model extraction. Coverage/read-limit/role-ambiguity and
semantic-budget failures stop new model work while retaining previous evidence. Ownership gaps
remain explicit diagnostics; neither source classification nor owner mappings approve assertions.

The local publication gate passed **685 deterministic tests** (17 core, 668 toolkit), including
11 added regressions, and one optional OML skip. Inventory, licenses, release documentation and
fresh npm/npx/packed-consumer checks passed. Final small cache-adoption/read-limit-reporting edits
were followed by a rebuilt toolkit, all 32 affected integration/cache-adoption/CLI tests, governance
and inventory checks; the installed-package smoke was repeated against that rebuild. Governance
reports 14 advisory findings at existing finding locations, including the prior fixture-setup
clone signal. No architecture policy, baseline or exception was changed. All 79 original source
path/hash pairs are preserved.

Public tests use the unchanged Codex adapter with an offline prose parser through its real prompt,
JSON and citation checks, plus real SCIP, strict SHACL and lossless RDF projection. The six-stage
queue-boundary pipeline reaches downstream implementation/tests. An unchanged repeat reuses all
six eligible semantic sources, with identical snapshot identity and content digest; two validation
documents remain in the graph. Other regressions cover Codex activation/policy reuse without
artifact rewriting, actual module-provider isolation/reuse in workspace and user storage,
rename/delete/reachability, changed owners, incomplete draft coverage, saved-history queries and
current-diff rejection. Installed CLI hydration/query/repeat tests use a deterministic module,
real indexing and packaged assets; a blocked refresh preserves the committed head.

The chat's managed executor disconnected during development and later reconnected with the
uncommitted work intact. This is recovery of this workspace, not a fresh-cloud restoration test.
No live/paid model request, browser interaction, private TradePilot acceptance or npm publication
is claimed. [PR 44](https://github.com/jchewitt/weftlet/pull/44) merged at
`b44053f08e4342ec1502046acc5b85a0efd08ea1`. Exact feature head
`fd89410108e7be75524b54a4e02d53459afbcd20` passed both the
[push run](https://github.com/jchewitt/weftlet/actions/runs/40690845708) and the
[PR run](https://github.com/jchewitt/weftlet/actions/runs/40690905937). Hosted Ubuntu passed
all 685 deterministic tests and the full publication gate; native Windows passed all 561 selected
tests, inventory and licenses, including all new traversal hydration regressions. These are source
validation results, not a new npm release. Release PR 36 remains unmerged.
T05 performance/validation closeout remains the next engineering workstream, followed by the
reviewed minor candidate, consumer acceptance and the separate official 1.0 decision.

## T07b document classification and evidence, 2026-10-27

[ADR 025](ADR-025-document-classification.md) records explicit document roles and SOT owner
mappings, the operation-level `documents plan --document-policy` input, and the public deterministic
document-evidence extractor. These are prospective APIs: current hydration selection, semantic
artifacts, configuration/extractor/assembly identities and historical snapshots remain unchanged.
Traversal-driven hydration and default validation-document separation remain T07c.

Public fixtures exercise real committed document/file extraction, empty validation documents,
reference definition/use citations, approved validation reports, unapproved owned plans, ambiguous
roles/owners, scope changes, renames/deletes and historical re-extraction. Presence and reference
facts remain inferred structural evidence; neither written “PASS” text nor an owner mapping creates
test-success evidence or approved assertions. Strict SHACL, exact RDF/SPARQL projection, API/MCP,
Markdown and HTML/SVG/DOT preserve per-fact roles, policy identity, ownership and provenance.

Preview and extraction checks use unavailable provider/adapter sentinels and retain source bytes,
Git index, hydration plans and seeded cache artifacts. Classification gaps are separate from the
preview's traversal/budget `ready` field. Independent review found that an approved validation
document must be ineligible as an intent owner, and that a frontier exceeding 10,000 discovered
documents must survive the classifier's per-call bound; both have focused regressions.

Local `pnpm context-graph:publication-check` passed: **674 deterministic tests** (17 core,
657 toolkit), including 111 new regressions, and one optional OML skip. Release documentation,
inventory, licenses and fresh packed-consumer checks passed, including the new public policy and
document-evidence APIs, installed CLI policy loading, real SCIP, RDF/SHACL, rendering and MCP.
All 79 original source path/hash pairs are intact. Architecture checks passed with 14 advisories:
13 existing findings and one new clone signal for independent Git test-fixture setup. Review found
shared setup mechanics, not duplicated product rules; no policy, debt baseline or exception changed.
Independent review found no remaining blocker after the two corrections above.

[PR 42](https://github.com/jchewitt/weftlet/pull/42) merged at
`6c59746118c910d850427c5c6c48e8b52eefcad7`. Exact feature head
`72f554cb9accd32b4b992581d06c685f7e5c0e54` passed hosted Ubuntu/native Windows in
[run 40557348341](https://github.com/jchewitt/weftlet/actions/runs/40557348341) and the
[independent PR run](https://github.com/jchewitt/weftlet/actions/runs/40557375964).
Ubuntu passed all 674 deterministic tests and the full publication gate. Windows passed all
550 selected tests, inventory and licenses, including every new document-classification regression.

The first push-run Windows attempt passed 549/550 tests but hit the existing 60-second timeout
in the routing overlay rename/delete scenario. The independent PR run passed that scenario in
21.9 seconds; the failed-job rerun passed it in 23.1 seconds and passed all 550 checks. Its prior
T10 run took 22.8 seconds. No code or deadline changed between attempts. The first stall's phase
and cause remain undiagnosed; these results do not establish a reproducible SHACL slowdown.

T07b is merged with minor changesets; publication remains separate and npm's last verified release
is 0.5.0. T07c and T05 closeout remain before the reviewed minor candidate and consumer acceptance.
No model/provider request, browser interaction or private consumer acceptance is claimed.

## T10 implementation coverage reporting, 2026-10-27

The consumer reports returned code relationships with zero implementation coverage. The exact
installed version/output was requested; no private source or artifact was accessed. Public
regressions reproduced the defect with actual contract extraction (one production consumer counted
as zero) and real SCIP (eight production relationships counted as zero). [ADR 024](ADR-024-implementation-coverage.md)
records the reporting correction and metadata compatibility. It requires no hydration/model call
and leaves snapshot bytes, extraction/cache identities, evidence authority and ranking unchanged.

Focused public regressions cover real Git/extractors, strict SHACL, exact fact/provenance/authority
round trips, API/MCP/Markdown/HTML consistency, pagination and retained source diagnostics. Negative
cases distinguish document/model/test/runtime/draft facts from production implementation evidence.

Local `pnpm context-graph:publication-check` passed: 563 deterministic tests (17 core, 546 toolkit),
including 26 new coverage regressions, one optional OML skip, 13 existing advisory findings,
release documentation, inventory, licenses and fresh packed-consumer checks. The installed query
counts real SCIP production facts in both implementation and contract coverage; visualization uses
the same actual Context Pack. All 79 original source path/hash pairs are intact. Independent review
found no remaining blocker; Markdown and HTML share the coverage explanation and page-scoped wording.

[PR 40](https://github.com/jchewitt/weftlet/pull/40) merged at
`d3fe532f3c10869eee72a023c4682601559f0f9e`. Exact feature head
`d324a1c56a40d069dca3f5201ceb12b55fceecc2` passed hosted Ubuntu/native Windows in
[run 40541223960](https://github.com/jchewitt/weftlet/actions/runs/40541223960) and the
[PR run](https://github.com/jchewitt/weftlet/actions/runs/40541230905).
Ubuntu passed the full publication gate and all 563 deterministic tests. Windows passed all 439
selected tests plus inventory and licenses, including real SCIP and the new reporting regressions.
T10 is merged with patch changesets; npm publication remains separate. No private consumer
acceptance or model/provider request is claimed.

## T07a prospective document coverage, 2026-10-27

Implemented after T06; no npm publication is claimed here. [ADR 023](ADR-023-document-coverage-preview.md)
records the standalone `documents plan` command/API, committed-link coverage and limits. Current
hydration selection, cache estimates and configuration/extractor/assembly identities are unchanged.

Focused tests exercise actual Markdown, Git objects and a public ten-document discovery → analysis
→ admission → planning → execution → outcomes flow, with shared queue-contract links, cycles,
unapproved drafts and validation references. They distinguish prospective coverage from the actual
hydration plan, retain exact committed digests/citations, preserve authority, and verify no source
bodies, provider/adapter imports, cache/snapshot writes or checkout/index changes. Rename/delete
and historical refs, duplicate definitions, scope boundaries, unsafe paths, symlinks/submodules,
read-limit frontiers and complete closure above extraction budgets are covered. Native file
symlink privileges are not required by the Git boundary fixtures.

Local `pnpm context-graph:publication-check` passed: 537 deterministic tests (17 core,
520 toolkit), including 96 new coverage cases, one optional OML skip, 13 unchanged advisory
architecture findings, release documentation, inventory, licenses and fresh packed-consumer checks.
The installed CLI/API produced matching prospective coverage digests and explicit read-limit
frontiers while the configured provider and adapter were unavailable. Existing real TypeScript
SCIP, RDF/SPARQL/SHACL, visualization and MCP checks also passed. All 79 original source
path/hash pairs are intact. Independent review found a `./` evidence-root labeling edge case;
the fix and both `.`/`./` regressions pass.

The first hosted Windows attempt passed 412 checks and failed one fixture setup: Git for Windows
rejects tab/newline paths even through `update-index`. The fixture now writes those nested Git
tree/commit objects directly, preserving unusual-path coverage without checkout or safety-setting
changes. All seven focused Git tests pass locally after this fixture-only correction.

[PR 38](https://github.com/jchewitt/weftlet/pull/38) merged at
`35de52e42b51728af43d9bb74cb9b338cf3c1ece`. Final feature head
`0969e109409aa6fb86827cb6a70ffdd0bcc34bc7` passed hosted Ubuntu and native Windows in
[run 40537179020](https://github.com/jchewitt/weftlet/actions/runs/40537179020) and the
[PR run](https://github.com/jchewitt/weftlet/actions/runs/40537186133).
Ubuntu passed all 537 deterministic tests and the full publication gate, with one optional OML
skip and 13 advisory findings. Windows passed all 413 selected tests, inventory and license checks,
including the corrected whitespace-path fixture. T07a is merged with a minor changeset;
the verified npm release remains 0.5.0.

A no-model self-repository probe started from `docs/RELEASE-1.0-PLAN.md` at committed source
`6a6a19cd8ba8c22c64c4158e38e0a3a57f350ab2`, with root `.` and the evaluation configuration.
It read the complete supported closure: 28 documents, 332,658 bytes and 208 link occurrences.
It correctly reported `ready: false`: all 28 candidates exceed the six-document budget, and
`docs/VALIDATION.md` exceeds the 65,536-byte per-source budget. No candidate was silently dropped.

This is document selection/coverage evidence, not extracted business-rule quality or new graph
relationships. Validation documents remain candidates in this preview; their separate deterministic
evidence path and traversal-driven extraction remain T07b/T07c. No model/provider request or npm
publication is claimed; the consumer's live ten-minute retry remains unrun.

## T06 release-documentation consistency, 2026-10-27

Implemented after 0.5.0; publication remains separate. [ADR 022](ADR-022-release-documentation.md)
records the generated sections and explicit operational-document scope. The source/packed checks
use Node built-ins and run before publishing either package. Historical records, feature versions,
graph semantics, extraction identities and consumer caches are unchanged.

Focused checks passed: 33 release-documentation cases and three existing release-version cases.
They cover stale source/packed instructions, wrong package/archive/dependency versions, missing
documents, malformed markers, historical and CRLF preservation, multiline/inline examples,
dependency-free CLI operation from another cwd, and real Changesets patch/minor regeneration.
The actual release guide's marker-name explanation has its own regression. Independent review
also identified shared npx-cache reuse in the old smoke; the updated smoke isolates its npm cache,
requires both archive endpoints to be fetched, installs the documented archive pair and verifies
the resulting lockfile SHA-512 values against the prepared bytes.

Local `pnpm context-graph:publication-check` passed: 441 deterministic tests (17 core,
424 toolkit), one optional OML skip, 13 unchanged advisory architecture findings, source and
packed documentation, inventory, licenses and fresh packed-consumer checks. The smoke fetched
both prepared packages through its isolated npm/npx cache, ran the checked setup/config commands,
and installed the documented archive pair with matching lockfile versions and SHA-512 values.
Existing real TypeScript SCIP, RDF/SPARQL/SHACL, visualization and MCP checks also passed.
Independent implementation/integration review found no remaining blocker. All 79 original
source path/hash pairs are intact. No model/provider request, private consumer run or public npm
publication is claimed by this checkpoint.

[PR 35](https://github.com/jchewitt/weftlet/pull/35) merged at
`eb7a234479801ac3bca0b27974b8f729aff1c13a`. Exact feature head
`33b9cd38355e483c11f7fec1fcaf02dfd222da38` passed hosted Ubuntu and native Windows checks in
[run 40528744057](https://github.com/jchewitt/weftlet/actions/runs/40528744057).
Windows includes the new documentation regressions; the full packed-consumer gate ran on Ubuntu.
T06 is merged with a patch changeset; the verified npm release remains 0.5.0.

## 0.5.0 publication and installed-package acceptance, 2026-10-27

Published `@weftlet/core@0.5.0` and `@weftlet/toolkit@0.5.0` include T09
ten-minute timeout support and T05a identity preflight/validation phase timing.
`semantic.timeoutMs: 600000` is accepted; the default remains 120000. Retry limits,
cancellation, five-second authentication/discovery bounds and semantic artifact identities
are unchanged. This does not extend an outer CI/job timeout. The consumer's approved
ten-minute retry has **not run**; no live extraction result is claimed.

[Release PR 31](https://github.com/jchewitt/weftlet/pull/31) merged at
`55770d5ff83737131fcfd17ddba5b87dc22daca3`.
[Trusted publication run 40506053168](https://github.com/jchewitt/weftlet/actions/runs/40506053168)
completed preparation, publication and release records on attempt 1. Both versions are public
and tagged `latest`; downloaded registry archives are byte-identical to the reviewed archives.
npm provenance payloads identify the release commit and workflow attempt and match the archive
digests; this check does not claim separate cryptographic signature verification. The
[core](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.5.0) and
[toolkit](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.5.0)
package tags and GitHub Releases resolve to the same commit. Hosted Ubuntu and Windows also
passed on that merged release commit in
[run 40506053117](https://github.com/jchewitt/weftlet/actions/runs/40506053117).

Completed upstream checks:

- Exact reviewed head `370f18a506a948c3148b50a3c3364383e1b88c32` passed `pnpm release:prepare`:
  408 deterministic tests (17 core, 391 toolkit), one optional OML skip, 13 unchanged advisory
  architecture findings, inventory, licenses and fresh packed-consumer checks. Hosted Ubuntu and
  Windows passed in [run 40504871916](https://github.com/jchewitt/weftlet/actions/runs/40504871916).
- Timeout fix [PR 33](https://github.com/jchewitt/weftlet/pull/33) merged at
  `795c67a24c5fffdb9c5c4d0cd1edab0ea2ae14bf`; exact source head
  `68be50451d522590a7fd9626c1f6d3edd1acf5ca` passed
  [run 40504193435](https://github.com/jchewitt/weftlet/actions/runs/40504193435).
- Independent export review approved both archives: core 13 files/8,215 compressed bytes,
  toolkit 218 files/254,008 compressed bytes. All 229 non-manifest files match reviewed
  source/build bytes; 293 relative module references resolve. Compiled configuration contains
  the 600000 ceiling, and T05a assets and exports are present. Core has no runtime dependencies;
  toolkit requires core `^0.5.0`. Licenses/NOTICE/third-party attribution and all 79 original
  source path/hash pairs are intact. No forbidden local-state entries or credential-signature
  matches were found.
- Hosted artifact `12734837678` from release commit `55770d5ff83737131fcfd17ddba5b87dc22daca3`
  contains package archives byte-identical to those independently reviewed locally.
- An offline Linux/Node 24.19.0 rehearsal installed the exact reviewed archives with lifecycle
  scripts disabled. Its deterministic local provider received timeout 600000, with real SCIP
  and full SHACL. It produced 54 total facts including 24 SCIP facts, and 53 impact-query facts.
  Cold hydration extracted two artifacts; repeat hydration reused both with unchanged snapshot
  identity, content digest and stored bytes. T05a positive/negative preflight and SHACL, exact
  attribution, phase events and provider-unavailable saved queries/preview passed.
- Fresh public-registry installation passed on Linux/Node 24.19.0 with lifecycle scripts disabled.
  Both lockfile registry URLs and SHA-512 values match the reviewed archives. The installed CLI
  accepted 600000 and the deterministic module verified receiving it. The committed public fixture
  produced 54 total facts, including two semantic facts, four contract consumers, 24 real SCIP facts and
  two public adapter facts; the impact query returned 53 facts. Cold hydration extracted two
  artifacts; repeat hydration extracted zero and reused both with identical snapshot identity,
  content digest and stored bytes. Positive/negative preflight and full SHACL, exact attribution
  without mutation, and phase events passed. Removing the provider module preserved no-model
  preview and saved queries with no additional provider calls. Fixture commit:
  `f61e05a8f437097ebc6eeb966f6eda2b8bb12008`; content digest:
  `d975795c1324795ef4d144ca803d225c5059c229063c9f0514c006ed310378c4`.

The fixture does not run Codex/API requests, wait ten minutes or establish private consumer
acceptance. T06/T07 and broader T05 work remain open. Entries below are historical checkpoints;
their publication status and counts describe the time of each check.

| Package | Reviewed and public SHA-512 integrity |
| --- | --- |
| `@weftlet/core@0.5.0` | `sha512-JM+wBBaGQewwlEHtVDW1bBqMdeTNTnoR9JoqRkJ8t2onK4UPZsoEWho65wtX7UlPlIL/tu975VovJps9xmjuhA==` |
| `@weftlet/toolkit@0.5.0` | `sha512-7CgqoFX7qjTtK4SEX3+EYC30L0vE69H1gVGPLqbeSwVp176QIrAMA9qsjFzevdLVyPk/mLMp5of4vUXWyobITQ==` |

## Ten-minute timeout blocker, 2026-10-27

The maintainer reports that published 0.4.0 rejects the approved `semantic.timeoutMs: 600000`.
The consumer's ten-minute retry has **not run**. This is a configuration ceiling defect, separate
from the corrected physical-file kinds and earlier positive consumer update below.

The source patch raises only the accepted maximum from 300000 to 600000 ms. Omitted timeout
still defaults to 120000; finite positive integer validation, retries, cancellation and the
separate authentication/discovery limits are unchanged. No provider/prompt/artifact identity
changes or forced model re-extraction are introduced.

Focused checks pass: config acceptance/boundary rejection, Codex propagation across retries,
per-call override/cancellation, a cancellable module deadline, and real artifact reuse/preview
after an interrupted run switches to 600000. The provider tests use an injected runner/local
module and finish immediately; they are not a live ten-minute extraction. Independent review
found no blocker. Local `pnpm context-graph:publication-check` passed: 408 deterministic tests
(17 core, 391 toolkit), one optional OML skip, 13 unchanged advisory architecture findings,
inventory, licenses and fresh packed-consumer checks. The installed CLI accepts 600000 in
no-model preview and reports the same limit on an immediate missing-provider failure.
All 79 original source path/hash pairs remain intact. Hosted checks and publication are recorded
after completion; the consumer's live ten-minute retry remains unrun.

## Consumer update after 0.4.0, 2026-10-27

The maintainer reports that the consumer updated and appears to be working. This is positive
consumer feedback after the T08 release. No exact consumer commit, graph scope, adapter test
report, full-run timing or repeated-hydration report was supplied with that update, so those
detailed acceptance results remain unrecorded. No private consumer files were inspected or changed.

## T05a identity preflight and validation phase timing, 2026-10-27

Implemented in development source after 0.4.0; no new publication is claimed.
[ADR 021](ADR-021-identity-preflight-and-validation-timing.md) records the bounded scope:
complete identity/kind attribution before compilation/RDF, explicit local diagnostic detail,
and elapsed phase boundaries. Full SHACL shapes, accepted facts and cache identities are unchanged.

- Twelve pure preflight cases pass: both endpoints, cross-source kinds, conceptual IDs,
  duplicates/self-references, all late conflicts, exact copied provenance/authority, absent
  authority preservation and opaque defaults including unknown kinds. A pass explicitly says
  `shaclValidated: false`; it does not infer canonical classification or approved intent.
- Two hydration composition cases pass with actual committed file/contract/document producers
  and a deterministic semantic provider. A kind conflict skips compilation, invariants and RDF;
  previous head/snapshot and completed artifact bytes remain intact. Correcting the fixture
  reuses the artifact and runs full SHACL. Invalid confidence with consistent kinds still fails
  real SHACL. Indexing is stubbed in these scheduling cases; real SCIP is covered separately.
- Four CLI subprocess cases pass with real SCIP and public adapters: default human/JSON privacy,
  explicit exact attribution, empty failure stdout, preserved artifacts/snapshots, overlay detail
  propagation and valid full-validation timing. The existing four semantic-failure CLI cases pass.
- All 26 full SHACL parity/timing cases pass, including original named-dataset positive/negative
  equivalence and the 2,200-fact late failure. Phase events do not change verdicts or serialization;
  completed means the operation returned, not that its graph conformed.
- Local `pnpm context-graph:publication-check` passed: 403 deterministic tests (17 core,
  386 toolkit), one optional OML skip, 13 unchanged advisory architecture findings, inventory,
  licenses and fresh packed-consumer checks. The installed public API detects kind conflicts,
  preserves exact opt-in citations, reports phase timing and still rejects the same pair under
  full SHACL. All 79 original extraction source path/hash pairs remain intact.
- Independent runtime/test review found no blocker. No live model or private consumer
  performance result is implied.

[PR 30](https://github.com/jchewitt/weftlet/pull/30) merged at
`c8db1f0b871f5e6f3d1d2e9eda1b045aa45469df`. Exact feature head
`dc01421aa3953963e411430266b9035f2852cfd8` passed hosted Ubuntu and native Windows checks
in [push run 40451305862](https://github.com/jchewitt/weftlet/actions/runs/40451305862) and
[PR run 40451332221](https://github.com/jchewitt/weftlet/actions/runs/40451332221).
T05a is merged but unpublished; npm 0.4.0 remains the verified public release.

A bounded public profile ran the unique-node fixture in three fresh processes: 500 facts,
the same 500 facts again, then 501 facts. Command: `node scripts/benchmark-shacl.mjs --counts 500
--topologies unique --modes optimized --deadline-ms 15000` (use 501 for the final case), after
`pnpm build`. Linux x64, Node 24.19.0, N3 2.7.2 and rdf-validate-shacl 0.6.5; built RDF module
SHA-256 `8a66e0266d812b742103d42de3572faf4ab9873d0f37424b563962ea7473fae1`.

| Facts / nodes | Preflight ms | RDF construction ms | Union ms | SHACL ms | Process peak RSS KiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 500 / 1,000 | 0.84 | 67.90 | 32 | 186 | 330,496 |
| 500 / 1,000 repeat | 0.74 | 57.15 | 32 | 174 | 334,356 |
| 501 / 1,002 | 0.74 | 59.88 | 54 | 185 | 333,584 |

All three ran full validation and preserved serialization; the repeated input's serialization
digest matched, and the added-fact digest differed. These single-run smoke measurements establish
phase visibility, not a speedup or production capacity. RSS includes imports, fixture and
serialization; no successful-result reuse or dependency-aware incremental validation was used.

## 0.4.0 publication and installed-package checks, 2026-10-26

`@weftlet/core@0.4.0` and `@weftlet/toolkit@0.4.0` ship T03 operational cache reuse,
T04 semantic failure diagnostics and T08 canonical physical-file kinds. This is an upstream
release; private consumer adapter migration and full hydration acceptance remain pending.

[Release PR 23](https://github.com/jchewitt/weftlet/pull/23) merged at
`9c6c2625ce2f5d3a28d2be40610130c745b416d4`. Trusted publishing
[run 40421791942](https://github.com/jchewitt/weftlet/actions/runs/40421791942)
completed preparation, publication and release records on attempt 1. Both versions are public
and tagged `latest`; downloaded registry archives are byte-identical to the independently
reviewed archives. npm provenance identifies that merge commit and workflow attempt. The
[core](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/core%400.4.0) and
[toolkit](https://github.com/jchewitt/weftlet/releases/tag/%40weftlet/toolkit%400.4.0)
package tags and GitHub Releases resolve to the same commit.

- Exact reviewed version head `8ea26c7f538202b4acb67ceeda6adbf220a85e93` passed
  `pnpm release:prepare`: 384 deterministic tests (17 core, 367 toolkit), one optional OML skip,
  13 advisory architecture findings, inventory, licenses and fresh packed-consumer checks.
  Hosted Ubuntu and native Windows checks passed in
  [run 40421253221](https://github.com/jchewitt/weftlet/actions/runs/40421253221).
- Independent source/archive review found no release blocker. Core contains 13 files/8,212 bytes;
  toolkit contains 213 files/244,424 bytes. Archive digests match the reviewed manifest; all
  non-manifest files match the reviewed checkout. Public exports, CLI/runtime assets, Apache-2.0
  licenses and attribution are present. Core has no runtime dependencies; toolkit requires
  core `^0.4.0`. No forbidden local-state entries or credential-signature matches were found.
  All 79 original extraction source path/hash pairs are unchanged.
- A separate offline rehearsal installed those exact archives with lifecycle scripts disabled.
  Its public fixture produced 54 facts, including four contract consumers, 24 SCIP facts and two
  public adapter facts. Strict SHACL, immutable repeat reuse and provider-unavailable saved reads
  passed. This rehearsal is distinct from public-registry acceptance.
- Fresh public-registry installation passed on Linux/Node 24.19.0 with lifecycle scripts disabled.
  Its lockfile registry URLs and SHA-512 values match the reviewed archives. The committed public
  fixture produced 54 total facts, including two semantic facts, four contract consumers, 24 real SCIP facts,
  two public adapter facts and nine document facts; the impact query returned 53 facts.
  Cold hydration extracted two artifacts; repeat hydration extracted zero and reused both with
  identical snapshot identity, content digest and stored bytes. Removing the provider module
  preserved no-model preview and saved queries, with no additional provider invocations.
  Fixture commit: `41d0c4fa68f7a358d52471dbbd2a6186adb22fa5`; content digest:
  `f5a8fbde346d070074164edf970bfd98246c4e34718b43f5850757501daf50ca`.

The installed-package fixture uses a deterministic public provider, actual contract/document
extractors, real TypeScript SCIP and a public adapter that imports only the core file factory.
It checks retained citations, digests and authority, strict RDF/SHACL, projection/query results,
repeat artifact reuse and unchanged snapshot bytes. It makes no live model calls and does not
establish private adapter correctness, semantic quality or the consumer's full-graph performance.
The T03/T04 test checkpoints below remain the evidence for operational Codex cache partitioning
and structured failure handling; ordinary fixture reuse is not a substitute for those tests.

Reviewed and public archive integrity:

| Package | SHA-512 integrity |
| --- | --- |
| `@weftlet/core@0.4.0` | `sha512-hNiLpfFaL/o+uQJlRdW+jN/cdMIY8QxTAgwTA7F1kN8f1KhHWH8qsxc4RgC8mP+4huLsWLk8m0v14xrq5prMdA==` |
| `@weftlet/toolkit@0.4.0` | `sha512-UrHRBuz3v7Olfqk0iaSyvZ1+9xnCHMAjh0ZGj+HWde4zAR0M2zEHjeOxkyC2B2d63gPAqttlQ5kzpauRdfd0Jg==` |

## T08 deterministic physical-file kinds, 2026-10-26

Implemented after 0.3.0; this checkpoint does not claim npm publication or private consumer
acceptance. [ADR 020](ADR-020-canonical-physical-file-producers.md) separates the neutral fix from
the consumer-owned framework adapter migration. The reported 120-ID partition is consumer
evidence; the upstream tests below are independent public reproductions, not that private replay.

- Local `pnpm context-graph:publication-check` passed: 384 deterministic tests (17 core,
  367 toolkit), one optional OML skip, 13 advisory architecture findings, inventory, licenses and
  fresh packed-consumer checks. No rule, baseline, exception or SHACL shape was relaxed.
- Sixteen new core cases verify the exported pure physical-file mapping, exact path spelling,
  document/test/production distinctions and absence of inferred existence or intent. The package
  retains no runtime package dependencies. Its public JS/declaration assets are required in the archive.
- Three public composition cases use actual file and contract extraction from committed Prisma
  schema/production/spec/test/Markdown consumers, actual bundled SCIP indexing and document links.
  They assert exact retained citations/digests, confidence, authority and conceptual contract IDs.
  A kind-only historical control restores the old Component label on an actual test-consumer fact
  and fails strict SHACL; unchanged current producer output conforms. This control is not claimed
  as execution of the installed 0.3.0 package. A public adapter-shaped fixture imports only core's
  factory for its physical nodes; it is not the private framework implementation.
- The overlay case reindexes real source changes without routing configured, retains canonical
  kinds/draft authority, and proves its new identity differs from the frozen 0.3.0 formula.
  A separately labeled retained-inference fixture still fails strict SHACL when incompatible;
  previous heads, snapshots and assertion bytes remain intact. It is neither rewritten nor suppressed.
- Routing and governance regressions compose real producer facts with neutral extraction and
  strict SHACL. They retain routing binding IDs, provenance/authority and architectural attributes;
  document endpoints join canonical Document identities, test files remain Evidence, and business
  module/contract identities stay separate. Governance analyzer 3 differs from the frozen prior ID.
- Twelve compatibility cases reject old/missing assembly, contract, SCIP-fact and configured
  routing metadata for current validation. Production application tests still query historical
  facts unchanged at the same commit/configuration, label extraction incompatibility separately
  from checkout staleness, and invoke no provider, indexer, hydration or graph refresh.
- Existing hydration/reuse/rename/delete tests pass with graph-v7 and preserve older snapshot
  records. Semantic artifact/provider/prompt identity stays unchanged; no model call or private
  cache rewrite is required by this deterministic fix. Non-document model kinds remain unreviewed
  assertions and can still fail strict SHACL; this increment does not silently reinterpret them.
- Fresh packed installation checks a public `@weftlet/core` adapter import against actual neutral
  contract test-consumer facts, strict SHACL, real SCIP, RDF/SPARQL projection, CLI/npx and MCP.
  Independent review found no remaining blocker. All 79 original source path/hash pairs are intact.

[PR 27](https://github.com/jchewitt/weftlet/pull/27) merged at
`7b3b0a4af260a6fa70f1107b3c5c315826c22c0e`. Exact feature head
`493c68faada31f35e4c7dd5d047e70ac5c96b2ad` passed hosted Ubuntu and native Windows checks
in [push run 40420049204](https://github.com/jchewitt/weftlet/actions/runs/40420049204) and
[PR run 40420084937](https://github.com/jchewitt/weftlet/actions/runs/40420084937).
Publication is pending the separately reviewed 0.4.0 release. No private application files
or installed consumer packages were modified. The consumer must upgrade both released packages,
migrate/version its framework extractor, run composed adapter tests, then complete full hydration
and repeat acceptance before its adoption blocker can be declared resolved.

## T04 semantic failure diagnostics, 2026-10-26

Implemented in development source after 0.3.0; no new npm publication is claimed.
[ADR 019](ADR-019-semantic-failure-diagnostics.md) records the safe failure envelope, opaque
source correlation, settled progress and recovery boundaries. T04 does not change prompts,
artifact keys, source/assertion authority, timeout defaults or graph validation.

- Local `pnpm context-graph:publication-check` passed: 351 deterministic tests (1 core,
  350 toolkit), one optional OML skip, inventory, licenses and fresh packed-consumer checks.
- 20 new application cases use committed public fixtures and real artifact/snapshot storage.
  They cover retained completed work, resumed reuse, cache hits, timeout/root-cause ordering,
  synchronous sibling cancellation, late provider results, in-flight writes, late storage failure,
  cancellation between sources and final completed/remaining counts. The previous snapshot/head
  remains intact after failure. An injected Codex runner verifies elapsed time across retries
  is separate from the configured per-attempt limit; no real model is called.
- Unknown provider messages, private abort reasons and unrecognized error codes are excluded
  from public reports. Missing infrastructure, invalid output, unresolved mappings, low confidence
  and cache problems retain distinct safe diagnoses. The existing RDF regression now checks the
  typed unresolved-policy error and unchanged prior head; its positive, missing-link, contradiction
  and full SHACL checks remain in place.
- Four CLI subprocess cases cover actual module timeouts, unknown module errors, missing provider
  infrastructure, source-ID mapping through local preview, progress/error privacy, empty failure
  stdout, JSON-only stderr with `--quiet`, and preserved previous snapshot bytes. The installed
  consumer verifies public error/helper exports, required runtime assets, matching preview IDs and
  safe structured failure from an unavailable provider. Existing installed CLI/npx, real SCIP,
  RDF/SPARQL/SHACL, viewer and MCP initialization/missing-snapshot checks pass.
- Governance reports 13 advisory findings: the 12 prior findings plus a new `semantic.ts` size
  signal (510 nonblank/noncomment lines against the 500-line threshold). Independent review
  considered the addition; scheduling/reporting is separated into its own module. The warning
  remains visible. No rule, baseline or exception was changed; line count is not proof of
  modularity or a product violation.
- Independent review found no remaining blocker. All 79 original source path/hash pairs are
  unchanged. [PR 25](https://github.com/jchewitt/weftlet/pull/25) merged at
  `a919b82eab35808985d5c497bbe59ccfcba8bfcb`. Exact feature head
  `a755dcdd2c0f97a7507f02f64b907a231162bf78` passed hosted Ubuntu and native Windows checks
  in [push run 40417172248](https://github.com/jchewitt/weftlet/actions/runs/40417172248)
  and [PR run 40417209468](https://github.com/jchewitt/weftlet/actions/runs/40417209468).
  Both runs completed successfully; the Windows suite includes the new application/CLI failure
  tests and existing provider/process tests, plus inventory and license checks.

These checks use public deterministic fixtures and local child processes, not live models or
private consumer data. Genuine consumer acceptance remains separate. Native Windows is covered
by the hosted runs above; the local run is Linux/Node 24.19.0/pnpm 10.18.2.
Published packages remain at 0.3.0 at this checkpoint. Broader T05, T06 and T07 remain separate
1.0 increments.

## T03 operational semantic-cache reuse, 2026-10-26

Implemented in development source after 0.3.0; no new npm publication is claimed here.
[ADR 018](ADR-018-operational-semantic-cache.md) records the built-in Codex user-cache partition,
the five operational settings that may share artifacts, and conservative custom-provider behavior.
Snapshot profiles, full configuration digests, workspace paths and the 0.2.1/0.3.0 artifact-key
contract remain unchanged. No credential environment values are read to construct cache identity.

- [PR 22](https://github.com/jchewitt/weftlet/pull/22) merged at
  `5b889854e8a4b3a84653770e3244dee39d4b7d37`. Exact feature head
  `c92689699fb09c80246edd61b692fca086ff6e83` passed hosted Ubuntu and focused native Windows
  checks in [push run 40411921483](https://github.com/jchewitt/weftlet/actions/runs/40411921483)
  and [PR run 40411954882](https://github.com/jchewitt/weftlet/actions/runs/40411954882).
  Both runs completed successfully; Windows includes all four new cache test suites plus
  inventory and license checks. Independent review found no remaining blocker. All 79 original
  source path/hash pairs remain unchanged.
- Local `pnpm context-graph:publication-check` passed: 327 deterministic tests (1 core,
  326 toolkit), one optional OML skip, 12 existing advisory architecture findings, inventory,
  licenses and fresh packed-consumer checks. No new architecture baseline or exception was added.
- 28 configuration cases distinguish supported operational/default settings from model/policy/
  authentication descriptors, unknown fields, repository/checkout and custom-provider changes.
  The full snapshot storage profile still changes when its configuration changes.
- 11 integration/storage cases cover an interrupted run followed by a longer timeout: the
  completed source is reused, the unfinished source is extracted, and the new snapshot records
  the complete current configuration. Old-configuration evidence fails current snapshot checks;
  a saved query can still label it as historical. An actual application hydration uses real
  bundled SCIP and cached semantic artifacts with a tripwire against unexpected Codex calls.
- Legacy fixtures independently reproduce the frozen 0.3.0 profile/key formulas. Planning
  neither copies artifacts nor creates directories; hydration promotes only validated entries
  from the exact compatible legacy profile. Unrelated profiles and incomplete temporary files
  are ignored. Old artifact bytes, raw output and provenance remain intact.
- 21 adoption cases exercise explicit previous-config recovery, dry-run/index/filesystem
  preservation, current and historical agent scope, budgets, source changes and omitted coverage.
  Incompatible policies, authentication descriptors, unknown fields, providers and checkouts are
  refused. Corrupt, unreadable and conflicting entries are reported without overwriting them.
- Concurrent-writer tests cover matching/different outputs and malformed identity metadata with
  a deceptively matching output-digest field. Both adoption and hydration promotion fully inspect
  the retained entry before claiming success. Forced extraction preserves the old artifact.
- Three CLI subprocess cases verify that adoption runs before provider/adapter initialization,
  preserves the active checkout, supports historical refs, rejects malformed invocation, and
  returns structured nonzero results for cache or budget problems. The fresh packed consumer
  checks the public API/runtime helpers and installed adoption command with unavailable provider
  and adapter modules; its dry run selects the committed source without storage writes.

These are public deterministic fixtures, including an injected Codex runner, not live model
extractions or private consumer acceptance. Existing full SHACL and fresh snapshot publication
remain required after cache reuse. Published packages remain at 0.3.0 at this checkpoint;
the minor changeset is pending a separate release. T04 timeout diagnostics and the remaining
1.0 work are separate increments.

## Weftlet 0.3.0 preview and SHACL performance release, 2026-10-26

T02 and the focused cold-validation portion of T05 shipped ahead of the remaining 1.0 work.
Both `@weftlet/core@0.3.0` and `@weftlet/toolkit@0.3.0` are public npm `latest` at this
checkpoint. Core advances with the fixed release group and has no code change in this release.

- [Preview PR 18](https://github.com/jchewitt/weftlet/pull/18) merged at
  `63c70f85b26a6cc60f8bc0615a86f6042a61ecd0`.
  [SHACL PR 20](https://github.com/jchewitt/weftlet/pull/20) merged at
  `e45fda59037293a6ded20da70b812bbd385500a5`. Its final head
  `ec7bb87ea3287a6322eeb09fa72ba53b3f1eec4e` passed hosted Ubuntu and focused Windows
  checks in [run 40402839679](https://github.com/jchewitt/weftlet/actions/runs/40402839679)
  and [run 40402826889](https://github.com/jchewitt/weftlet/actions/runs/40402826889).
- [Release PR 19](https://github.com/jchewitt/weftlet/pull/19) advanced both versions to 0.3.0.
  Exact head `897e731222180cc58ccf8acfe9cc2cd6252245b5` passed local `pnpm release:prepare`
  and [dispatched Ubuntu/Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40403315203).
  The bot's automatic PR run required GitHub approval and ran no jobs; the explicit dispatch
  validated that same head. The version PR contains only generated release metadata/changelogs
  and consumed changesets, with no implementation changes.
- [Trusted-publishing run 40403950446](https://github.com/jchewitt/weftlet/actions/runs/40403950446)
  completed preparation, publication and release records on attempt 1 at merged commit
  `ffc332adb84b8f9e854370ff4799aab32e189356`. Both package-specific tags and GitHub Releases
  identify that commit, and main's package versions agree with npm.
- Local publication checks passed 264 deterministic tests (1 core, 263 toolkit), one optional
  OML skip, 12 existing advisory architecture findings, inventory, licenses and fresh packed-consumer
  CLI/npx/MCP, preview, real SCIP, RDF/SPARQL/SHACL and viewer checks. Independent code review
  found no remaining blocker. No shape, assertion, baseline or exception was removed or added to
  conceal a failure. The 79 original source path/hash pairs remain unchanged.
- Independent archive review covered core's 11 entries and toolkit's 196 entries. Runtime assets,
  declarations, examples, README, Apache license and attribution/notices are present. No Git state,
  credentials, caches, private consumer payloads or compiled tests were included. Toolkit's packed
  core dependency is `^0.3.0`. Public archives match both the hosted prepared archives and locally
  reviewed archives byte for byte. Public SLSA provenance subjects match their SHA-512 hashes and
  identify the expected source, repository, `publish.yml` and workflow attempt. This is a provenance
  content/source check, not a separate cryptographic signature audit.
- A fresh Linux/Node 24.19.0 consumer installed only toolkit 0.3.0 directly from npm with
  `--ignore-scripts`; core resolved transitively to 0.3.0. Both package-lock registry URLs and
  integrity hashes matched the reviewed archives. The public two-document fixture retained
  2 semantic facts within 17 total facts, including 4 real SCIP facts. Impact returned 17 facts;
  SPARQL returned four canonical document references. Cold hydration extracted 2/reused 0;
  the repeat extracted 0/reused 2 with identical snapshot identity, content digest and bytes.
- Installed cold/warm `hydrate --plan --json` worked with the provider module unavailable,
  reported 2 expected extractions then 2 reusable artifacts, preserved source authority and
  performed no preview storage writes or provider calls. Saved queries still worked with the
  provider disabled. Hydration used a deterministic fixture provider; no external model calls
  were made during these checks.

The installed public `RdfEvidenceGraph.validate()` also passed bounded, fresh-process public
synthetic checks, preserving exact canonical serialization:

| Facts / topology | Original quads | Validation including union | Whole-process maximum RSS |
| --- | ---: | ---: | ---: |
| 2,000 unique | 56,003 | 0.632 s | 492 MiB |
| 10,000 unique | 280,003 | 2.903 s | 1,640 MiB |

These are single-run synthetic measurements. Memory includes imports, fixtures and serialization;
the extra union has a material memory cost. This installed-package probe ran on Linux; hosted
Windows covers the new parity tests separately. Neither establishes the private consumer's total
generation time. Full consumer hydration/repeat acceptance, live semantic quality, broader T05
progress/reuse work and the remaining [1.0 tasks](RELEASE-1.0-PLAN.md) remain open. The SHACL
change preserves compatible 0.2.1 semantic artifacts and does not require forced re-extraction.

## T05 cold SHACL validation improvement, 2026-10-26

Pre-release source checkpoint following the T02 preview merge; npm was still at 0.2.1.
The subsequent 0.3.0 publication is recorded above. [ADR 017](ADR-017-shacl-validation-union.md)
records the measured graph-wildcard lookup cost and the temporary all-triples union used by the
unchanged JavaScript SHACL validator. The canonical named dataset and every assertion remain intact.

Public synthetic production measurements use Linux/Node 24.19.0, N3 2.7.2 and
rdf-validate-shacl 0.6.5. Each case ran once in a fresh child process with a 45-second hard deadline:

| Facts / topology | Nodes / original quads | Canonical construction | Production validation, including union | Whole-process maximum RSS |
| --- | --- | ---: | ---: | ---: |
| 2,000 unique | 4,000 / 56,003 | 0.194 s | 0.779 s | 490 MiB |
| 10,000 unique | 20,000 / 280,003 | 1.091 s | 2.920 s | 1,638 MiB |

Both production cases conform and retain the exact before/after serialized dataset digest.
The original-path public experiment measured 31.502 seconds of SHACL for the 2,000-fact unique
case; its 5,000-fact shared case produced no verdict before the 45-second process deadline.
The ADR records those separate prototype measurements and their boundaries. These are single-run
measurements, not latency guarantees or a reproduction of the consumer's complete 30-minute run.
Memory includes libraries, fixture generation and before/after serialization; the production
harness peaked near 1.6 GiB at 10,000 unique facts. Its legacy comparison also reparses a second
named store, so its RSS must not be treated as an old-versus-new production memory comparison.

Reproduce from a built source checkout with
`pnpm benchmark:shacl --counts 2000,10000 --topologies unique --modes optimized`.
The bounded harness records runtime, build hashes, sizes, phase timings, conformance and
serialization preservation. It exercises the public production validator; no private-store mutation,
provider call or private consumer data is used. A small paired legacy/optimized smoke agreed;
a 1 ms deadline probe killed the children and correctly reported no verdict.

Local `pnpm context-graph:publication-check` passes: 264 deterministic tests (1 core,
263 toolkit), one optional OML skip, 12 existing advisory architecture findings, source inventory,
licenses and fresh packed-consumer CLI/npx/MCP, preview, real SCIP, RDF/SPARQL/SHACL and viewer
checks. All 79 original source path/hash pairs remain unchanged. No architecture baseline or
exception was added. The new internal shape module is required in the packed runtime inventory.

The 25 new regressions compare complete normalized diagnostics with direct validation of the
original named dataset. Cases cover empty/duplicate input, kinds, authorities, confidence and
citation bounds/types/order, empty provenance fields and colliding fact IDs. Separate assertions
preserve exact serialization, named-graph attributes/citations/review state and `facts()` through
repeated validation. A 2,200-fact case detects the invalid final assertion without timing gates.
The existing full hydration integration still verifies that failed SHACL preserves the last head.
The shape Turtle is byte-for-byte unchanged from the T02 merge; no shape or assertion was dropped.

Hosted checks and release status were pending at this source checkpoint; their results are above.
Early identity preflight, in-phase progress, validation-result reuse and incremental validation
remain separate work. Each hydration still performs full SHACL before publishing; saved queries
do not repeat validation. Private consumer full hydration/repeat acceptance remains pending.

## T02 no-model hydration preview, 2026-10-26

Pre-release source checkpoint, while npm was still at 0.2.1. Subsequent 0.3.0 publication is above. See
[ADR-016](ADR-016-hydration-preview.md) for source, cache and readiness semantics.

[PR 18](https://github.com/jchewitt/weftlet/pull/18) merged at
`63c70f85b26a6cc60f8bc0615a86f6042a61ecd0`. Its final head
`6711362f9ff234d65ac3101dcf3ec0b0033519ec` passed hosted Ubuntu and Windows checks in
[run 40400487168](https://github.com/jchewitt/weftlet/actions/runs/40400487168) and
[run 40400478490](https://github.com/jchewitt/weftlet/actions/runs/40400478490).
An earlier Ubuntu run exposed a temporary-fixture cleanup race; disabling automatic Git
maintenance in that fixture and bounded cleanup retries resolved it before merge.

- Local `pnpm context-graph:publication-check` passed: 239 deterministic tests (1 core,
  238 toolkit), one optional OML skip, 12 advisory architecture findings, inventory, licenses
  and fresh packed-consumer checks. No additional architecture baseline or exception was added.
- Ten independent-repository planner cases cover exact committed bytes despite dirty/untracked
  files, unchanged Git index and filesystem hashes, approved sources versus unreviewed assertions,
  explicit evidence-root classification, empty selection, cold/warm/forced cache, malformed or
  unreadable artifacts, output-digest corruption, budgets, duplicate IDs, missing selectors and
  historical agent selection with explicit omissions. The warm test independently checks the
  literal released 0.2.1 key formula, then verifies actual SemanticHydrator reuse.
- Two real-process CLI cases cover human/JSON output, blocked and warning-only exit codes,
  historical refs and force preview. Side-effecting provider/adapter modules are never imported;
  unavailable Codex/SCIP/OML configuration does not prevent planning. Source bodies/raw provider
  output are excluded from the plan. No snapshot or artifact directory is created by preview.
- Existing hydration rename/delete tests still pass, including removal of the last document.
  Explicit empty semantic scope now performs zero semantic extraction even with committed docs
  present. New graph-v6 snapshots remain distinct from old assemblies; valid semantic cache keys
  and output digests retain the 0.2.1 contract.
- A fresh packed consumer exercises installed `hydrate --plan --json` with absent provider and
  repository adapter modules, selects its committed document, reports one expected extraction,
  and creates no graph storage. The public planner export and every runtime helper are present.
  The remaining installed smoke covers real SCIP, RDF/SPARQL/SHACL, visualization and MCP.
- Independent review found and resolved an initial selector-gating regression: unmatched selectors
  are warnings, preserving deletion behavior. Incomplete preview scope needs review and exits 1;
  it does not establish a new execution policy. No blocking review finding remains.

No paid/live model call, npm publication or private source-application change was made for T02.
Recursive document coverage and operational-config cache reuse remain separate. This increment
does not optimize SHACL. The maintainer's report that validation pushes generation past a
30-minute timeout makes [T05](RELEASE-1.0-PLAN.md#t05--detect-inexpensive-conflicts-early-and-explain-validation-work)
the next focused release priority; no consumer timing diagnosis is claimed here.

## Weftlet 0.2.1 document identity patch, 2026-10-26

The public reproduction confirms the reported 0.2.0 defect: two unchanged semantic
assertions give one repository document ID different kinds and fail single-kind SHACL.
[ADR-015](ADR-015-repository-document-identity.md) records the canonical identity policy,
cache contract and immutable snapshot migration. The consumer follow-ups are tracked in
the [1.0 plan](RELEASE-1.0-PLAN.md).

[Fix PR 15](https://github.com/jchewitt/weftlet/pull/15) was validated at
`42ba9b79dc0562a412cd5a048e42b77234530d94` by both hosted Ubuntu/Windows runs
[40381728487](https://github.com/jchewitt/weftlet/actions/runs/40381728487) and
[40381772577](https://github.com/jchewitt/weftlet/actions/runs/40381772577).
[Release PR 16](https://github.com/jchewitt/weftlet/pull/16) advanced both package versions
to 0.2.1. Its exact head `da07772110d4c762e3178a7345b426263e14a22f` passed local
`pnpm release:prepare` and the explicitly dispatched
[Ubuntu/Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40382270147).
The bot PR's separate automatic run required GitHub approval; the dispatched run tested
that same commit and completed successfully.

[Trusted-publishing run 40382864083](https://github.com/jchewitt/weftlet/actions/runs/40382864083)
completed on attempt 1 at merged commit `5d1db91bf19ed493a20849b2d0f92d3aeac35dfe`.
Both public npm `latest` tags resolve to 0.2.1. Package tags `@weftlet/core@0.2.1`
and `@weftlet/toolkit@0.2.1`, plus their GitHub Releases, identify that exact commit.
Main's package versions match the publication.

- Local `pnpm context-graph:publication-check` passed: 227 deterministic tests (1 core,
  226 toolkit), one optional OML skip, 12 advisory architecture findings, inventory,
  licenses and a fresh packed-consumer CLI/npx/MCP, real SCIP and RDF/SHACL smoke.
- The new public regression uses two committed source documents and a deterministic
  module provider that reproduces the conflicting classifications. Both semantic facts
  retain their citations, confidence and separate source/assertion authority; deterministic
  document links and SPARQL join the canonical document. Real TypeScript indexing and
  SHACL pass. Fresh extraction reports 2 extracted/0 reused; repeat reports 0/2 with
  identical snapshot identity/content digest. Raw provider output is preserved byte for byte.
- Seeded artifacts using the released 0.2.0 cache-key formula are not reused or overwritten.
  Historical graph-v4 snapshot bytes remain unchanged and readable. Subject references
  normalize too; unrelated concept-kind conflicts still fail SHACL. A missing document
  mentioned in plain prose retains a cited implementation-gap diagnostic.
- Independent review found and resolved that missing-path diagnostic regression. No blocking
  findings remained. All 79 original imported source paths and source hashes are preserved.
- Independent release review inspected the actual core/toolkit archives (11/184 file entries),
  generated versions, changelogs and plan. Runtime assets, public examples and licenses/notices
  are present; no Git history, credentials, caches or private consumer report data were included.
  The packed toolkit dependency is `@weftlet/core: ^0.2.1`.
- Public npm archives match the hosted prepared archives and locally reviewed archives byte
  for byte. Public SLSA provenance subjects match the SHA-512 archive hashes and identify this
  source commit, repository, `publish.yml` and workflow attempt. This checks provenance content
  and source identity, not a separate cryptographic signature audit.
- A fresh Linux/Node 24.19.0 public-registry consumer installed only toolkit 0.2.1 directly
  (`npm install --ignore-scripts`); core resolved transitively to 0.2.1. Both package-lock
  registry URLs and integrity hashes matched the reviewed archives. The installed CLI
  initialized and validated an independent public fixture with two source documents. A
  deterministic provider reproduced the legacy conflicting classifications: hydration retained
  2 semantic facts within 17 total facts, including 4 real SCIP facts, and SHACL conformed.
  Cold hydration extracted 2/reused 0; the repeat extracted 0/reused 2 with unchanged snapshot
  identity, content digest and bytes. Impact returned 17 facts and SPARQL returned the four
  canonical document references. Saved queries still worked after the provider was disabled.
  No live model call was made.

These are deterministic upstream checks, not live semantic-quality or private consumer
acceptance results. The consumer's full hydration was stopped after its isolated reproduction;
no complete consumer SHACL verdict or published snapshot is claimed. Full-graph validation
latency remains a separate investigation. The first refresh requires new semantic extraction;
historical cache/snapshot files should be retained. T01's upstream patch is published, while
genuine consumer acceptance and the remaining T02–T07 work are still pending.

## Weftlet 0.2.0 publication, 2026-10-26

The maintainer authorized publication of both packages. [Release PR 4](https://github.com/jchewitt/weftlet/pull/4)
committed their `0.2.0` versions to main at `ffe7f1d81f0421b35220bd7ba5b1555246c7a0e1`.
[Trusted-publishing run 40344526047](https://github.com/jchewitt/weftlet/actions/runs/40344526047)
completed successfully on attempt 2. Both npm `latest` tags resolve to `0.2.0`.

- Exact release-PR head `a818ee6312f6970015cea66f55cf6bb2cc62e363` passed the
  [dispatched Ubuntu/Windows checks](https://github.com/jchewitt/weftlet/actions/runs/40042137308).
  Local `pnpm release:prepare` also passed 222 deterministic tests, one optional OML skip,
  12 advisory architecture findings, inventory, licenses and fresh packed-consumer checks.
  The publication workflow repeated preparation at the merged source commit.
- Independent review checked the generated release plan, versions/changelogs, all 79 original
  source identities and the actual archives. Core contains 11 entries and toolkit 179;
  runtime assets, public examples and licenses/notices are present. No credentials, Git history,
  caches or generated graph snapshots were included. Toolkit's packed core dependency is `^0.2.0`.
- Both public npm tarballs match the hosted prepared archives byte for byte, and those hashes
  match the locally reviewed archives. Public SLSA provenance subjects match their SHA-512
  digests and reference this exact commit, repository and `publish.yml` workflow. This checks
  provenance content and source identity; it is not a separate cryptographic signature audit.
- Attempt 1 published and verified core, then toolkit's provenance submission failed with
  `TLOG_CREATE_ENTRY_ERROR` / HTTP 409 for an equivalent transparency-log entry. The core
  acceptance receipt and original archives were retained. Registry state was inspected before
  rerunning only failed jobs in the same run. Attempt 2 completed toolkit publication using the
  unchanged version/archives; core was already present. No provenance setting was disabled.
- Package tags `@weftlet/core@0.2.0` and `@weftlet/toolkit@0.2.0`, and their public GitHub
  Releases, point to `ffe7f1d81f0421b35220bd7ba5b1555246c7a0e1`. The release records contain
  the verified archive digests. Main's package versions agree with npm.
- A fresh public-registry consumer on Linux / Node 24.19.0 installed only
  `@weftlet/toolkit@0.2.0` directly (`npm install --ignore-scripts`); core resolved transitively
  to `0.2.0`. Both lockfile registry URLs and integrity hashes match the prepared archives.
  CLI init/configuration and the npm-exec launcher passed. Real TypeScript indexing produced
  15 SCIP facts within 22 total facts; the impact query returned 22 and SHACL conformed.
  Repeat hydration preserved snapshot identity/content. Saved queries preserved snapshot bytes
  and labeled excluded working edits. MCP initialized, discovered `impact.scan`, returned a
  bounded 20-fact response and reported a missing snapshot as an error. No semantic documents
  were selected: both hydrations extracted/reused zero artifacts, so this does not establish
  model extraction or semantic artifact reuse.

Live model/authentication quality, browser interaction and genuine fresh-task cloud restoration
remain separate. No source application was changed and no live model call was made for release.

## Development workspace recovery, 2026-10-23

The existing Codex development workspace became executable again at repository commit
`3617c71e29af869feccec1f5b1390c3082149b12`. Runtime status reported current observations and
connected execution; shell access, the repository identity and its initially clean worktree
were confirmed. The cause of the earlier executor failure was not established. A reported
OAuth 404 from another project was not reproduced or attributed to the executor failure.

Linux, Node 24.19.0, pnpm 10.18.2:

- The existing restoration checkpoint passed `node scripts/check-restoration.mjs --verify`:
  its snapshot digest was retained, ten facts were queried with an intentionally unavailable
  provider, and the historical evidence remained ineligible for current-diff validation.
  No checkpoint or saved evidence was regenerated to obtain that result. A build had already
  run; verification preceded the new governance run.
- The full deterministic publication gate passed again: **222 tests** (1 core + 221 toolkit),
  one optional OML skip, build, 12 advisory architecture findings, inventory, licenses and
  fresh packed-consumer installation/indexing/RDF/SHACL/viewer-generation/MCP checks.
- The new [consumer-trial recipe](CONSUMER-TRIAL.md) was exercised in a separate public
  dispatch Git repository using fresh npm installation of locally packed core/toolkit archives.
  The documented Bash blocks ran with only the sample task/path replaced. The deterministic
  zero-assertion provider produced three artifacts; the repeat extracted zero and reused three
  with unchanged snapshot identity/content. Diagnostics, SHACL and two distinct 60-fact pages
  passed. A deliberate exit-7 child retained its error/status and stopped the shell before a
  subsequent marker could run. Independent review confirmed the corrected fail-fast handling,
  captured-commit pinning and command compatibility. This is a command-recipe check, not a
  live semantic-quality measurement. An initial source-workspace rehearsal stopped at npm's
  `workspace:^` metadata handling; the successful check used the documented installed consumer.

This was recovery within the existing conversation, not the new-task procedure in
[environment validation](ENVIRONMENT-VALIDATION.md). It establishes neither fresh-cloud
restoration nor live model/authentication recovery. No model request, source-application
change or npm publication was part of these checks.

## Explicit routing declarations, 2026-10-23

[ADR 014](ADR-014-routing-declarations.md) adds opt-in committed source mappings for explicit
producer/consumer bindings. Implementation `5b8d49679f48837fe2ea465940b8c852e543cf5d` was
measured on input/protocol commit `e5510479c0545e38a41a902b65839529a3e66e73`, frozen before
measurement. The original 27 dispatch inputs, cases and evaluator/ranking hashes are unchanged.
The public-safe comparison is `evaluations/dispatch/routing-baseline.json`.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- The same-SHA no-routing control retains **15/16 expected files** on page one and within
  three pages, with **0/7 labeled distractions**. Enabling the single authored declaration
  retrieves **16/16 on page one and within three pages**, retaining **0/7 distractions**.
  This measures use of a supplied mapping, not discovery or verification of a deployed route.
- Hydration produces **227 control facts / 229 enabled facts**. Only two inferred,
  deterministic routing facts are added; every non-routing fact field matches except its
  containing snapshot ID. Diagnostics, SCIP digest and semantic artifact keys are unchanged.
  Both runs reuse all three control artifacts with zero extraction/model calls. Repeating
  enabled hydration retains snapshot identity/content and again reuses all three artifacts.
- Full continuation returns **198 unique facts** (60/60/60/18), versus 183 reachable in the
  control. All six archival implementation facts and seven archival test facts are reachable;
  three implementation facts and one test fact appear on page one. A test-file relationship
  does not assert test execution or delivery. No refund/audit distraction facts are returned.
- Direct SPARQL returns the exact producer/binding/consumer pair with inferred authority.
  SHACL conforms and RDF projection matches every fact field. The existing unresolved
  Markdown reference remains a diagnostic; no approved intent or runtime evidence is added.
- The final full publication gate passed **222 deterministic tests** (1 core + 221 toolkit),
  one optional OML skip, build, 12 advisory architecture findings, inventory, licenses and
  fresh packed-consumer installation. The installed smoke extracts a committed routing file
  and includes its consumer in the complete SCIP/RDF/SHACL/query/viewer/MCP path.
- Tests cover strict schemas/duplicate JSON keys, bounds, scoped identity, same-topic binding
  isolation, exact regular Git blobs including Unicode/spaced paths, missing/ambiguous
  endpoints, dirty committed querying, rename/delete, tracked-but-ignored manifests, repeated
  overlays, draft authority, outside-scope endpoint rejection and failed-refresh preservation.
  Secondary review found and resolved diagnostic ordering and draft freshness issues before
  the final full gate. The isolated overlay now preserves all archived tracked inputs even
  when `.gitignore` matches them.
- Five historical snapshot files retain their recorded SHA-256 digests. Saved-only rescoring
  of the latest dispatch and Weftlet graphs preserves their scores and reachability (15/16
  and 24/24 first-page candidates respectively). All 79 original imported source paths/source
  hashes remain intact. No source application was modified.

Hosted Ubuntu/Windows results are attached to the implementation PR. Browser interaction,
live provider authentication, broader semantic quality and actual deployment/runtime routing
validation remain separate. This increment includes a minor changeset but no npm publication.

## Relative module request identities, 2026-10-22

[ADR 013](ADR-013-relative-module-requests.md) scopes generic relative imports to the
importing directory. Implementation `26c47d5b55f9390fe38b4928d1a8274eaf893583` was measured
against the frozen dispatch input and the existing Weftlet document-link input. Cases,
configuration, budgets, evaluator and ranking bytes are unchanged. The public-safe record
is `evaluations/dispatch/relative-imports-baseline.json`.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- Dispatch retains **15/16 expected candidates** on page one and within three pages.
  Three-page labeled distractions fall from **7/7 to 0/7**; page one remains 0/7.
  The reachable component shrinks from 214 to 183 facts. Full continuation returns all
  183 unique facts (60/60/60/3), with no refund/audit distraction or archival consumer.
  The archival file still has six local facts but no extracted operational route.
- The Weftlet input retains **24/24 first-page and three-page candidates**, with 0/4
  first-page and 1/4 three-page distractions. All scans still reach 3,648 facts and stop
  at 180; telemetry remains a later-page distraction for atomic publication. These results
  do not establish exhaustive precision or broader semantic quality.
- Real SCIP/document/RDF/SHACL hydration retains 227 dispatch and 3,648 Weftlet facts.
  SCIP and document facts match their prior versions in every field except containing
  snapshot ID. Dispatch reused three semantic control artifacts and Weftlet reused six,
  extracting zero. A repeated dispatch refresh preserves identity/content and reuses all
  three again. No model calls, approved sources or runtime observations were added.
- Snapshot assembly v4 and file extractor v2 coexist with old saved evidence. Draft
  overlay publication identity also binds the extractor version, while capture-v2 digests
  remain compatible. Tests cover old/new overlay coexistence, immutable committed heads,
  repeated draft identity, rename/delete behavior and manifest versions.
- The full publication gate passed **208 deterministic tests** (1 core + 207 toolkit),
  one optional OML skip, build, 12 advisory architecture findings, inventory, licenses and
  fresh packed-consumer installation. The installed smoke exercises the new relative-request
  module alongside actual SCIP, RDF/SHACL, continuation, visualization and MCP checks.
  Actionlint passed without shellcheck.
- Independent review verified all 27 frozen dispatch input hashes, six evaluator hashes,
  three legacy saved-snapshot byte hashes and their original scores/reachability. All 79
  imported source paths/source hashes are preserved. Code review found no blockers; its
  control-character coverage observation was corrected before the final full gate.

Hosted Ubuntu/Windows results are attached to the implementation PR. Corrected extraction
requires an explicit refresh; saved queries keep their original facts and do not rebuild.
Browser interaction, live authentication and broader semantic quality remain separate.
No npm publication is part of this increment.

## Prospective dispatch evaluation, 2026-10-22

Inputs, labels and protocol were committed at `fa902165a1f212a6d3245c847e1ab9b64a69715b`
before any queries. Production ranking remains byte-identical to `proximity-diversity-v1`.
The [evaluation protocol](IMPACT-EVALUATION.md#prospective-dispatch-evaluation) and
`evaluations/dispatch/baseline.json` record the public-safe measurements and provenance.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- Real SCIP/document/RDF/SHACL hydration produced **227 facts**, with zero model assertions,
  approved intent sources or runtime references. Repeat hydration extracted zero and reused
  three control artifacts, retaining snapshot identity/content digest. Fixture TypeScript
  checking and four exported behavior checks passed separately.
- All three cases use the existing 60-fact/three-page/depth-32 budget. Candidate recall is
  **15/16 on page one and within three pages**. No labeled distraction appears on page one;
  **7/7 case-specific distraction labels** appear within three pages. These are synthetic
  candidate-file measurements, not a quality gate or exhaustive precision result.
- Supplemental full continuation returned 214 unique facts across four pages, with no
  archival-file fact. Its local relationships exist but the expected operational route is
  disconnected. SCIP distinguishes the two domain policy functions; cited generic import
  witnesses show the cross-domain `./policy.js` connection. The intentionally unresolved
  Markdown reference has a diagnostic and no guessed target.
- Original Weftlet snapshots, suite, reachable counts, recall and distraction scores remain
  unchanged. Both saved snapshot files match their recorded SHA-256 digests. All 79 original
  imported source paths and source hashes are preserved.
- Focused evaluator checks pass with a real independent Git repository and an unrelated cwd:
  selected suite/config, separate evaluator/evidence commits, real indexing/document links,
  saved-only scoring, immutable snapshot content, failed-report preservation, missing-snapshot
  refusal and live-provider refresh refusal. Boundary tests also reject impostor modules and
  repository/suite/configuration/draft mismatches. Fixture result scores are not CI thresholds.
- The full publication gate passed **203 deterministic tests** (1 core + 202 toolkit),
  one optional OML skip, build, 12 advisory architecture findings, inventory, licenses and
  fresh packed-consumer installation/indexing/RDF/SHACL/MCP checks. Actionlint passed without
  shellcheck; strict TypeScript checking of the evaluator also passed.

Hosted Ubuntu/Windows outcomes are recorded with the implementation PR.
No ranking/source-extraction change, live model call, browser result, authentication result
or npm publication is part of this increment. Broader real-project and semantic-quality
validation remain separate.

## Impact ranking, 2026-10-22

[ADR 012](ADR-012-impact-ranking.md) describes query ordering by weighted proximity and
source diversity. Implementation `2e4a3bbc55bd3a15cf619f56827963a699a5b56b` was measured
against two existing immutable snapshots, with no hydration or model calls. The public-safe
record is `evaluations/weftlet/ranking-baseline.json`; cases, labels, budgets, configuration,
snapshot bytes and reachable fact counts are unchanged.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- On the document-link snapshot, first-page candidate retrieval improved from **22/24 to
  24/24**, retaining 24/24 within three pages. Labeled distractions fell from 1/4 to 0/4
  on page one and from 3/4 to 1/4 within three pages. The query test and setup doctor now
  appear on page one. Telemetry is a new later-page distraction for atomic publication;
  the aggregate improvement does not mean that every case has less noise.
- On the older source-project control, first-page retrieval improved from 15/24 to 19/24
  and three-page retrieval from 18/24 to 19/24. The five missing document relationships
  remain absent. Labeled distractions worsened from 0/4 to 1/4 within three pages, again
  telemetry. These four cases from one repository do not establish generalization or
  exhaustive precision. Every scan remains truncated after 180 facts with continuation.
- The full publication gate passed: **197 deterministic tests** (1 core + 196 toolkit),
  one optional OML skip, build, 12 advisory architecture findings, inventory, licenses
  and fresh packed-consumer installation. The installed smoke now exhausts ranked
  continuation over actual extracted facts, checking for duplicate or missing results.
- Focused coverage includes large-source consumer diversity, deep asynchronous flows,
  generic shared imports, citation-only anchors, stable ties across commit-derived IDs,
  complete pagination, versioned continuation rejection and evaluator version drift.
  The real TypeScript/RDF pipeline retains field-for-field projection equivalence.
- The first full run omitted the cloud's writable cache/store settings, causing four
  installation-fixture failures. Correcting the command environment produced the passing
  full rerun above; no source workaround was needed. Actionlint passed without shellcheck.
  All 79 original import paths and source hashes remain unchanged.

Hosted Ubuntu/Windows outcomes are attached to the implementation PR. Ranking changes
ordering only, preserving evidence authority, confidence, scope and current-diff eligibility.
Saved snapshots need no refresh; old continuation tokens require restarting the scan.
Browser interaction, live-provider/authentication checks and broader semantic quality remain
deferred. No new source approval, runtime observation or npm publication is claimed.

## Explicit document linkage, 2026-10-22

[ADR 011](ADR-011-explicit-document-links.md) describes committed Markdown references,
precise citations, authority boundaries, and the new snapshot assembly identity. Implementation
`90726be3751cf23de7f1cdd595d1e9ddb151b139` is measured separately from the evidence inputs.
The six documents' source mappings were committed at
`dcef64001d8d47cd1aeb4c1434992612158a104a`, before the linker implementation.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- Full publication gate: **192 deterministic tests** (1 core + 191 toolkit), one optional
  OML skip, build, 12 advisory architecture findings, inventory, licenses and fresh packed
  consumer. The installed smoke now parses committed Markdown and combines its references
  with real SCIP facts before RDF/SHACL validation. Actionlint passed without shellcheck.
- Focused cases cover relative/root/reference-style/encoded Markdown destinations, CRLF
  source citations, duplicate basenames without guessing, missing/deleted/renamed paths,
  directories, URLs, code examples, and distinct source approval/assertion review. Real
  pipeline hydration links a test using SCIP's Evidence identity, passes SHACL and retains
  field-for-field RDF projection equivalence. Cached prose is rechecked against target
  deletion, while the preceding immutable snapshot stays readable.
- The original saved v2 evidence was queried without hydration: its digest and 15/24
  first-page, 18/24 three-page scores remain unchanged. Fresh assembly uses a different
  identity, binds the linker version, and reuses the existing semantic artifacts.
- The fixed old-source control still returns 15/24 first-page and 18/24 three-page candidates.
  With the new explicit source mappings, the measurement returns **22/24 first-page and
  24/24 three-page candidates**. All five expected intent-document paths are retrieved.
  This new input also contains the intervening source-indexing implementation; it is not
  an isolated model-quality or ranking experiment. The original case labels and budgets
  are unchanged. `evaluations/weftlet/document-links-baseline.json` records the evidence
  identities, provenance witnesses, scores, noise and limitations.
- Three of four labeled distractions appear within three pages, including one on the first
  page. All scans remain truncated at 180 facts. Better candidate recall does not establish
  precision, complete product understanding, or a safe change. Ranking is measured separately
  in the subsequent increment above.
- An initial real-document run caught false missing-file diagnostics for slash-separated
  prose and package names. The final linker diagnoses unresolved explicit Markdown links;
  unresolved literal mentions are ignored. Regression cases include the observed examples.
  All 79 original import paths and source hashes remain unchanged.

Hosted Ubuntu/Windows outcomes are attached to the implementation PR. No live model call,
new source approval, browser interaction, runtime behavior or authentication result is claimed.
The control provider returns no assertions. Browser and live-provider validation remain deferred.

## Committed source-project indexing, 2026-10-22

[ADR 010](ADR-010-committed-source-indexing.md) records the opt-in profile and its limits.
Toolkit implementation `1c2c699` was evaluated against the same evidence commit
`eeaaa342d62c11eeef44bfdf81fa8dedcfeb205d`, unchanged case labels and query budgets.
`evaluations/weftlet/source-project-baseline.json` records the full implementation SHA,
snapshot/configuration/index digests, scores, remaining misses and source coverage.

Linux cloud, Node 24.19.0, pnpm 10.18.2:

- First-page candidate retrieval improved from 13/24 to 15/24; three-page retrieval
  improved from 16/24 to 18/24. Typed SCIP relationships now cover 33 test files, including
  the lifecycle test, and link the shared core contract. Five expected intent documents
  remain unlinked and the MCP file remains outside the query budget.
- The new graph has 3,490 facts (2,970 SCIP and 520 repository-file facts). Repeated
  hydration reused all six document-control artifacts with identical snapshot identity
  and content digest `6f30f62900e37a6d2d266bcd3bba54941b1cab3997602eefef3320b0d0e66fc3`.
  Rerunning the original profile preserved its prior snapshot, digest and scores.
- Real SCIP regression fixtures prove committed contract/test linkage through a workspace
  re-export, ignored/dirty-source isolation, repeat digest stability, rename/delete
  replacement, and capture of draft changes outside ordinary code/evidence roots.
  Invalid scopes/aliases fail before SCIP. Missing alias-definition selection was caught
  during development; both entry points and definition files must be explicitly selected.
- The full publication gate passed: 187 deterministic tests (1 core + 186 toolkit),
  one optional OML skip, builds, 12 advisory architecture findings, inventory and licenses.
  Fresh packed-consumer checks now also exercise a source alias and a test excluded by
  its build config, along with the existing npx/RDF/SHACL/viewer-output/MCP checks.
- Workflow syntax passed actionlint. All 79 original source import paths/hashes remain
  unchanged. The Windows workflow includes the new real-indexing and overlay regressions;
  hosted outcomes are attached to the implementation PR.

No dependency installation in evidence archives, live model run, runtime observation,
owner approval, browser interaction or new authentication result is claimed. This mode
does not inherit build compiler settings or establish complete external dependency resolution.

## Self-repository impact evaluation, 2026-10-21

The [evaluation protocol](IMPACT-EVALUATION.md) and public-safe
`evaluations/weftlet/baseline.json` record a deterministic control against committed
Weftlet `eeaaa342d62c11eeef44bfdf81fa8dedcfeb205d`. The active checkout contained
the new evaluator; its source/suite/configuration digests are recorded separately.
No current working source bytes were substituted for that evidence commit.

On Linux, Node 24.19.0 and pnpm 10.18.2:

- Real SCIP, RDF/SHACL and publication produced 1,369 facts. Four fixed scenarios
  retrieved 13/24 expected candidate files on the first page and 16/24 in three pages.
  These are measurements, not a quality pass. Intent documents, workspace contracts,
  test coverage and query ranking have the gaps described in the protocol.
- Repeated hydration extracted zero and reused six document-control artifacts, retaining
  snapshot identity and content digest
  `5b4003c527b0f797d45814679326c59da995bc677d0706768a9d9b1b21aedb4f`.
- Saved-snapshot scoring succeeded with the semantic-artifact directory temporarily
  unavailable and returned identical recall. No hydration phases ran; artifacts were
  restored afterward. Missing-snapshot and live-provider-refresh probes both failed
  clearly without starting an indexer or model.
- Five evaluator tests passed, covering first/later-page scores, extraction versus
  bounded-retrieval misses, non-relationship exclusions, duplicate/drifting pages,
  stale case paths and invalid budgets. Strict TypeScript checking of the evaluator passed.
- The full publication gate passed: 183 deterministic tests (1 core + 182 toolkit),
  one optional OML integration skipped, builds, 12 advisory architecture findings,
  inventory, licenses and fresh packed-consumer installation/indexing/RDF/MCP smoke.
  All 79 original import paths and source hashes remain unchanged.

Hosted [checks for the initial evaluation commit
8e82453d92357451e832f3bf16666a6bef89b6de](https://github.com/jchewitt/weftlet/actions/runs/39687986720)
also passed on Ubuntu (full publication gate) and Windows (34 selected reliability tests,
inventory and licenses). The full self-repository control run above was performed in Linux
cloud; these hosted checks do not imply a Windows evaluation run or browser validation.

No live semantic assertions, runtime traces, owner approvals, browser interactions or
new authentication results are claimed. The control sends no model requests. Broader
semantic quality still needs a separately bounded live run and human citation review.

## Milestone 1: standalone baseline

Passed `pnpm context-graph:publication-check`:

- Core and toolkit TypeScript builds.
- 98 deterministic tests (1 core + 97 toolkit/example).
- Generated third-party dependency/license inventories.
- Packed core/toolkit installed in a separate temporary Git consumer.
- Real TypeScript SCIP indexing and extraction, runtime asset inventory,
  HTML/DOT/SVG rendering and installed MCP initialization/tool discovery.
- Missing snapshots produce an explicit MCP error.
- Development MCP tests cover missing/stale output rebuild and clean protocol error reporting.

One opt-in Docker/openCAESAR integration test was skipped. Real Codex extraction, Windows,
macOS and hosted CI were not run. Existing source validation records are not copied as evidence.
Synthetic semantic runner tests validate orchestration/citations/cache behavior, not model quality.

The initial pnpm 11 installation exposed a build-script policy mismatch; installing with the
pinned pnpm 10.18.2 resolved it. Four fixture adaptation failures (paths, sort order and query
labels) were corrected and the complete gate rerun successfully.

## Milestone 2a: saved evidence lifecycle

Passed TypeScript build, 15 affected tests across hydration, scope selection, lifecycle, final
checks and real SCIP indexing, followed by the independent package smoke test.
New checks exercise same-process concurrent publication, immutable conflict rejection, atomic
head updates, failed refresh preservation, dirty/untracked file reporting and two concurrent
committed materializations without changing Git status or registered worktrees.

The full baseline suite also passed after the main lifecycle change. Draft overlays and later
milestones require separate validation. Symlink/submodule materialization and archives over
128 MiB are explicitly unsupported; Windows/macOS were untested at this milestone.

## Milestone 2b: draft overlays

Passed build and five overlay/viewer tests. The overlay test indexes real TypeScript in the
base and draft, renames a shared interface and updates its consumer, repeats capture to verify
stable identity, then deletes the consumer and proves the old relationships disappear.
Committed HEAD and the default snapshot remain unchanged. No live model or runtime is involved.

A first repeatability check caught synthetic-commit timestamps leaking into fact identities.
Overlay IDs now derive from normalized draft facts and captured bytes; the repeated real-index
test passes.

## Milestone 3: RDF, SHACL and cross-source queries

Passed real pipeline execution, real SCIP indexing, deterministic prose-provider hydration,
RDF/traversal field equivalence, six declared asynchronous routes, downstream implementation/test
retrieval, pagination without duplicate facts, missing-query gaps, identity-kind conflict and
invalid-citation/confidence SHACL negatives, and remote SPARQL rejection.
Installed-consumer smoke passes with the new RDF runtime dependencies.

The larger suite exposed a suggested-file ordering regression; preserving explicit RDF ordinals
fixed it, and the affected static/RDF tests passed. Live model comprehension is a separate check.
License inventories include exact-version reviewed notices for three newly encountered expressions.

Milestone 3 final rerun: 102 deterministic tests passed (1 core + 101 toolkit/example); one optional OML integration test skipped.

## Milestone 4: architecture and optional OML

Passed build and 34 focused tests. The governance integration uses dependency-cruiser, ESLint and
jscpd, checks positive and negative imports, a transitive SPARQL inference, cycles, conflicting
owners, missing imports, baseline scope, and valid/expired exceptions. The initial extraction
commit was separately analyzed in an isolated tree to record five existing advisory findings.
The current repository passed approved rules with eight advisory size/complexity findings.

Direct-RDF/OML assertion parity and real pipeline incremental reuse passed. Actual openCAESAR
compilation and OWL reasoning remain unverified; no active OWL reasoner is claimed.

## Milestone 5: providers and diagnostics

Passed build and 41 focused deterministic tests, including actual subprocess timeout/cancellation,
safe error reporting, transient-only retry limits, malformed output rejection, module identity and
timeout enforcement, cache reuse, and model reasoning identity. The pipeline test additionally
checks that a source-budget failure makes zero provider calls.

`doctor` reports Git and Codex available, authenticated Codex login, and the RDF backend. A tiny
public live test using Codex 0.163.0 / gpt-6-astra exited with status 1 before extraction. A bounded,
redacted diagnostic identified a read-only filesystem error. Live semantic extraction is blocked
and unverified in this environment; no credentials or private source were copied to work around it.

## Milestone 6 and final integrated gate

On 2026-10-20, `pnpm context-graph:publication-check` passed end to end:

- Frozen installation and TypeScript builds; 110 deterministic tests passed (1 core + 109 toolkit/example).
- One optional Docker/openCAESAR integration test skipped.
- Canonical architecture gate passed; 10 advisory size/complexity findings remain for review.
- Extraction inventory and production license checks passed.
- Fresh packed consumer exercised actual TypeScript SCIP extraction, RDF/SPARQL/SHACL projection,
  HTML/DOT/SVG rendering, installed MCP initialization and missing-snapshot reporting.

The final pipeline test extracts missing implementation paths, explicit ambiguous ownership and
contradictory node kinds from additional public prose, reports/rejects them, and preserves the last
valid head. Source approval and unreviewed model assertions remain separately labeled in RDF,
agent output and the viewer. Snapshot publication also passed concurrent independent-process tests.
Viewer tests check exact fact/edge identity, safe source links, script syntax, six-edge directed paths,
cycle termination, bounds and coverage/staleness labels. Browser UI automation was not performed.

All 79 imported original file hashes were rechecked against the recorded source SHA, and destination
hashes matched the inventory. Export paths contain no Git metadata, credentials, environment files,
node_modules, generated graph storage or package archives. The inventory was reviewed separately from publication authorization; the user subsequently
authorized the GitHub export documented below.

`scripts/cloud-install.sh` was executed successfully in the managed environment. The installed
consumer is a fresh-install smoke test; restoration into a fresh cloud task is a separate check. Live Codex extraction remains blocked as recorded above.
Windows, macOS, hosted CI and optional formal compiler execution were untested in that cloud run.

## Secondary review fixes and authorized GitHub export

On 2026-10-20, secondary review identified five issues. Regression coverage now verifies:

- Architecture entry roots retain local transitive dependencies, and unmapped intermediate
  modules produce extraction gaps instead of a false pass.
- Nested repository roots use consistent committed reads, deltas, dirty paths and archives.
  Actual nested hydration succeeds with real TypeScript indexing while prose remains dirty.
- Consumer-relative, absolute, file-URL and import-only ESM package adapters resolve correctly;
  the installed-consumer smoke also loads a relative adapter.
- Draft queries compare captured content digests, distinguish included/excluded/subsequent changes,
  detect reversion to committed bytes and new in-scope files, and mark legacy freshness unknown.
- Module import and asynchronous factory initialization share extraction's timeout/cancellation;
  cancelled initialization neither caches its late result nor starts extraction.

Follow-up review found an additional equivalent-root normalization issue (`./src`, `./`). It was
fixed and independently rechecked; no blocking findings remained. Scope tests include directory
prefix boundaries, outside paths, Windows separators and contract globs. These separator tests
are deterministic checks on Linux, not a Windows environment validation.

The final `pnpm context-graph:publication-check` passed: builds, 114 deterministic tests
(1 core + 113 toolkit/example), approved architecture rules (10 advisory findings), extraction
inventory, licenses and a fresh tarball consumer exercising SCIP, RDF/SPARQL/SHACL, visualization
and MCP. One opt-in Docker/OML integration test remains skipped. All 79 original file hashes were
rechecked against the recorded source SHA, and the destination history scan found no private-key
or common credential-token signatures. This bounded scan supplements the reviewed file inventory. The user authorized pushing the reviewed destination commits to
`https://github.com/jchewitt/tently` for local testing. Package registry releases and visibility
changes are excluded. Source remains read-only; no source history is included in this repository.

## HDesk validation of 6710e9391a6a01345dab5f5be4ae0656e1c9d1ae

Tested destination commit: `6710e9391a6a01345dab5f5be4ae0656e1c9d1ae`.
Evidence source: HDesk results supplied by the maintainer, recorded here without rerunning
the Windows or WSL checks in the cloud. HDesk reported no source changes or pushes.
These results apply to this commit and the environments specified below.

### PASS: live Codex end-to-end on Windows

Environment: Windows, Node 24.2.0, Codex 0.153.4, `gpt-6-astra` with `medium` reasoning.
The unchanged adapter extracted the public example, validated citations and schema, ran real
SCIP indexing and RDF/SHACL, published and queried the snapshot, and reused its semantic artifact
on a second hydration.

| Observation | Result |
| --- | --- |
| Semantic facts | 4 |
| Total snapshot facts | 12 |
| Query facts | 11 |
| Second hydration: extracted / reused artifacts | 0 / 1 |
| Second hydration: snapshot identity / content digest | Both unchanged |

This establishes a live adapter pass for the public example. The earlier cloud filesystem failure
remains specific to that environment; broader semantic-quality evaluation is still separate.

### PASS: WSL deterministic and installed-consumer checks

Environment: WSL Ubuntu-22.04, Node 24.6.0, pnpm 10.18.2. Passed frozen installation, build,
114 deterministic tests, architecture checks with 10 advisory findings, inventory, licenses
and the fresh packed-consumer smoke test.

The aggregate command initially stopped at a harness pnpm-store mismatch. After correcting
that configuration, licenses and packaging passed independently. These are passing component
results, not a claim that the initial aggregate invocation completed successfully.

All three **original** `src/mcp-startup.test.ts` tests passed in WSL:

- `rebuilds missing workspace outputs and initializes clean JSON-RPC from another cwd`
- `rebuilds stale workspace outputs and initializes clean JSON-RPC from another cwd`
- `fails clearly on a compiler error without sending diagnostics on protocol stdout`

These tests were excluded only from the later native Windows subset because fixture creation
attempted a file symlink for `.modules.yaml` and received `EPERM`. They are validated in WSL,
not generally unvalidated. Separate native Windows launcher/MCP initialization, `impact.scan`
discovery and missing-snapshot reporting also passed.

### Native Windows follow-up

The native Windows subset reported **108 passed, 2 failed, 1 optional skipped**, with the
three fixture tests above excluded. This is not a full native Windows suite pass.

- `git archive` inherits `core.autocrlf=true` and changes committed LF bytes. A focused probe
  confirms `git -c core.autocrlf=false archive ...` preserves exact bytes. The implementation
  fix and regression coverage remain follow-up work.
- Concurrent snapshot-head replacement fails with rename `EPERM` at `src/storage.ts:22`
  in the tested commit. Sequential publication passes. A fix must preserve atomic replacement
  and cross-process guarantees; sequential success does not validate concurrency.
- Improve CRLF checkout integrity checks and discovery of npm-installed Codex executables.
- Address the native Windows `.modules.yaml` symlink fixture limitation before claiming
  those three tests pass natively.

Docker is optional for openCAESAR and is not required by the default RDF backend. Optional
formal compiler execution, browser interaction, macOS, hosted CI, fresh-cloud restoration
and broader semantic-quality evaluation remain separate validation work.

## CLI setup and npm release preparation

The maintainer selected the `@launch-echo` npm scope. The toolkit is now
`@launch-echo/tently`, with `@launch-echo/tently-core` as a transitive dependency.
Original source inventory hashes and attribution are retained.

The Linux cloud publication gate passed with 117 deterministic tests (1 core + 116
toolkit/example), one optional Docker/OML test skipped, and 11 advisory architecture findings.
The additional advisory is `runInit` complexity (21 against the configured threshold of 20);
it remains flagged as new, with no automatic baseline or exception. Approved rules pass.
Inventory and license checks pass.

New tests cover project defaults, explicit source selection without source-approval promotion,
nested configuration paths, CRLF ignore-file preservation, overwrite refusal, non-interactive
flags, and `config show`/`config validate` without Git or a configured provider. A separate PTY
check exercised interactive cancellation and confirmation on Linux.

The packed-package smoke serves the two local archives from a disposable scoped registry.
An npm exec invocation requests only `@launch-echo/tently`, resolves core transitively, infers
the `tently` executable, initializes a fresh project, and validates/displays its configuration.
The separate installed consumer passes real SCIP, RDF/SPARQL/SHACL, visualization and MCP.
This verifies npx installation mechanics without claiming public npm publication.

`npm whoami` returned `ENEEDAUTH`; public registry reads found neither selected package.
Registry authentication and public-registry installation remain pending. No npm publication
has occurred. The HDesk Windows/WSL results above still refer to their original tested SHA;
the new setup/release commands have not been tested on native Windows.

## Release portability follow-up

The maintainer's WSL release-preparation run initially used Node 22.14.0. The locked Undici
dependency could not load because `zlib.createZstdDecompress` was unavailable. The previous
toolkit Node 20.11+ declaration was incorrect. Toolkit metadata, `.nvmrc` and early startup
checks now require Node 24+; the independent core package retains its own Node requirement.

After updating to Node 24.14.1, the maintainer reported 116 toolkit/example tests passing,
one optional test skipped, a passing architecture report with 11 advisory findings, and a
passing inventory check. That aggregate invocation then stopped at license generation:
the standalone pnpm 10.18.2 executable was passed to Node as JavaScript, producing an `ELF`
syntax error. This is a script launcher defect, not a license finding. These user-reported
results do not establish a completed WSL release-preparation pass.

The shared launcher now executes standalone pnpm directly and JavaScript entry points
through Node. Regression tests cover both forms, paths with spaces and literal arguments.
A Linux reproduction uses the actual standalone `@pnpm/exe@10.18.2` distribution.
Separate probes using real Node 22.14.0 confirm that the built CLI, MCP, library entry point
and development launcher reject the unsupported runtime before loading Undici.

The full Linux publication gate passed on Node 24.19.0 with standalone pnpm 10.18.2:
126 deterministic tests (1 core + 125 toolkit/example), one optional Docker/OML test skipped,
architecture approval with the same 11 advisory findings, inventory and license checks, and
the fresh packed-consumer smoke. That smoke covers npm exec setup/config, runtime assets,
real TypeScript indexing, SCIP, RDF/SPARQL/SHACL, visualization output and MCP.

Secure cloud publication support is tested for temporary npm configuration permissions,
literal environment-variable references, cleanup and preservation of ordinary npm login
when no cloud token is configured. No credential value is stored in that configuration.
The environment requirement has been saved; an applied credential and public npm publication
remain pending. These checks do not establish new native Windows or macOS results.

### Interactive npm 2FA follow-up

The maintainer subsequently reported `EOTP` during a real WSL publish attempt after enabling
2FA. Inspection of npm's authentication code confirms that it declines interactive challenges
when either stdin or stdout is not a terminal. Our publisher captured stdout, disabling that
flow. Real publication now inherits all terminal streams; dry-run JSON and registry reads
remain captured for validation. A subprocess regression test verifies those output behaviors,
and a Linux pseudo-terminal probe confirms both stdin and stdout reach the publication child
as terminals. Neither test contacts npm for publication or completes a real browser/OTP
challenge; that authenticated WSL retry remains operator validation.

### npm processing delay and partial release

The maintainer's next WSL attempt successfully completed npm's publish authentication and
received acceptance for `@launch-echo/tently-core@0.1.0`. Immediate integrity verification
returned 404 while npm processed the package. A subsequent public registry read confirmed
core's SHA-512 integrity matches the prepared archive; toolkit still returned 404. This is
a partial release, not failure of the accepted core upload or evidence of toolkit publication.

The npm website initially displayed `0.0.0-stage`, a temporary holding version awaiting
staged review, with no license. Later public checks confirmed `latest: 0.1.0` and
`Apache-2.0` for core. Downloaded tarball bytes match the prepared SHA-512 digest, and a fresh
temporary consumer successfully installed core from public npm and imported its ESM exports.
The placeholder's license field does not describe our submitted package.

The publisher now saves acceptance before polling visibility and waits for matching integrity
before advancing to dependent packages. Seven deterministic tests cover delayed visibility,
matching existing archives, mismatches, bounded timeout and resume without another upload,
blocking dependents, registry errors, and publish failure. These tests use controlled registry
responses; they do not measure npm's processing-time guarantees.

The updated publication gate passed 134 deterministic tests (1 core + 133 toolkit/example),
with one optional Docker/OML test skipped and the same 11 advisory architecture findings.
Inventory, licenses and packed-consumer checks passed. The subsequent preparation step
exposed npm's refusal to dry-run an already published version. Preparation now compares
existing registry integrity instead, while retaining dry runs for unpublished versions.

## Public npm release 0.1.0

Both packages published by the maintainer from WSL are now visible at `latest: 0.1.0`, with
Apache-2.0 metadata. Public tarball downloads match both SHA-512 hashes in the release manifest
prepared at `02fb65c987154d925fc523c91ccedbdca96fff9d`. The toolkit, like core, initially appeared
as a `0.0.0-stage` holding version while npm processed it; subsequent checks confirmed the
operational release. An independent temporary project ran `npm exec -- @launch-echo/tently@0.1.0`
with `init --yes`, `config validate` and `config show`, using public npm and resolving core
transitively. Generated configuration identified that project and did not approve intent sources
automatically. No model requests or cloud-side npm uploads were made.

## Post-release module organization

The development tree now groups implementation by responsibility while preserving the five
root public entry points. Tests were relocated without dropping existing cases; cross-module
and startup checks live in `tests/`, and release-helper tests live beside their scripts.
The 79 extraction source paths and source hashes are unchanged; destination paths and required
modification notices follow the moved files. Historical validation paths above refer to their
recorded commits and have not been rewritten to imply newer environment results.

Linux, Node 24.19.0, standalone pnpm 10.18.2: the full publication gate passed **135 deterministic
tests** (1 core + 134 toolkit/example/script), one optional Docker/OML test skipped, build,
inventory, licenses and fresh packed-consumer installation. The installed consumer passed
npm exec setup/config, real TypeScript/SCIP indexing, RDF/SPARQL/SHACL, visualization output and
MCP. All three original cold/stale/error MCP startup cases passed at their new test location.

The canonical policy maps internal modules separately. A public-safe fixture uses the actual
policy and analysis tools to verify allowed imports and detect all five proposed forbidden
directions. Actual toolkit analysis reports no violations of those rules, no infrastructure
failures or extraction gaps, and the same 11 heuristic advisories. Internal restrictions remain
advisory pending explicit owner approval; existing approved core rules remain hard gates.
Historical debt and approval records were not advanced or waived because of the moves.

Before/after checks found identical runtime export names for the library (35), core (3) and
telemetry (2) entry points. A source comparison confirmed all 38 moved runtime files differ
only in import/export module paths and required attribution notices. Clean builds remove
obsolete compiled modules. Public package names, CLI commands, configuration, graph behavior
and snapshot formats are unchanged. This is an unreleased source refactor, not a replacement
for published 0.1.0. Native Windows and macOS were not rerun for this change. Hosted CI was
subsequently verified as recorded below.

## Hosted CI and restoration preparation

GitHub-hosted Ubuntu [run 39492039168](https://github.com/jchewitt/weftlet/actions/runs/39492039168)
completed successfully at `92ae118ccb22f59aaa150b1c8f3a009bdacc788a`. The Actions API reports
the deterministic job and repository composite action succeeded. The workflow selects Node 24
and pnpm 10.18.2, installs the frozen lockfile and runs the full deterministic publication gate.
This verifies hosted CI independently of the managed cloud's live Codex filesystem failure.
Earlier notes that hosted CI was unverified describe the evidence available at that time.

The reusable cloud install/start instructions were saved as an updated environment draft with
the writable npm cache and current GitHub/npm/CI state. The updated install script completed
frozen installation and build in this instance. `scripts/check-restoration.mjs` records an ignored public
snapshot checkpoint and verifies its retained content and query behavior with an intentionally
unavailable semantic provider. Current-instance rehearsal is separate from restoring a genuinely
new cloud task. Follow [environment validation](ENVIRONMENT-VALIDATION.md) for the final user-driven
environment publication/new-task step and the browser-MCP checklist. macOS is out of current scope.

Current-instance checkpoint verification returned 10 query facts from the retained snapshot with
an intentionally unavailable module provider and `eligibleForCurrentDiffValidation: false`.
Changing the checkpoint digest caused verification to fail; restoring the original proof passed
again. Governance passed with the same 11 advisories, and inventory validation passed. This is
a rehearsal, not a claim that environment publication or a new-task restoration occurred.

## Explicit Codex authentication modes — tentative

2026-10-20: implemented in `083fbdd`. Unreleased source
defaults to ChatGPT login and offers explicit API-key authentication through a named environment
variable. Existing npm 0.1.0 is unchanged. `init` emits the default; `doctor` distinguishes a
ChatGPT login from an unverified API key. Saved-query access and built-in artifact identity do
not depend on the selected authentication mode.

Build/type compilation passed on the current Linux cloud (Node 24.19.0). Regression cases were
added for mode selection, credential filtering, missing-key/no-fallback behavior and configuration
validation; existing fake-runner tests now inject the login-status probe. These tests and the full
publication gate were **not run locally for this change**, per the maintainer's request to defer
testing. No model calls, paid API requests or npm publication occurred. Earlier live Codex and
deterministic passes do not validate this increment.

Independent validation remains tentative: run the deterministic suite, then verify ChatGPT login
with ambient API variables present, API mode with a valid and invalid/missing selected key,
doctor's presence-only reporting, and a bounded public-example hydration with artifact reuse.
Record CLI/model versions and actual results separately. Hosted API authentication, native Windows
behavior and any Codex GitHub Action proxy integration are not established by compilation.

Maintainer disposition (2026-10-20): live authentication validation is **tentative, deferred and
non-blocking for release**. The maintainer plans to exercise their existing ChatGPT-backed Codex
workflow after publication and adoption into Banditrade, and report any issues. API-key validation
may remain tentative; obtaining API credentials or making paid requests is not required for that
follow-up. This records acceptance of deferred validation, not a passing result. Ordinary
deterministic release checks remain applicable. No source-application reintegration was performed.

## Weftlet migration and trusted-publishing preparation

2026-10-21: the maintainer created `@weftlet` and authorized migration from Tently. Current source
uses `@weftlet/core@0.1.0`, `@weftlet/toolkit@0.1.0`, `weftlet` and `weftlet-mcp`. The compatible
context-graph aliases, config/storage paths, neutral-core boundary and all 79 original imported
source paths/SHA-256 hashes are preserved. GitHub remains `jchewitt/tently`.

Linux, Node 24.19.0, pnpm 10.18.2 and npm 11.9.0: frozen installation, build and the full
publication gate passed **147 deterministic tests** (1 core + 146 toolkit/example/script),
with one optional Docker/OML test skipped. Architecture checks passed with 12 advisory findings;
extraction inventory and licenses passed. A fresh packed consumer installed the new toolkit
and automatically resolved the new core name, exercised npm exec setup/config, real TypeScript
SCIP indexing, RDF/SPARQL/SHACL, visualization output and MCP. Cold/stale/compiler-error MCP
startup tests passed with workspace fixtures wired to `@weftlet/core`.

The previously deferred deterministic Codex-auth/config regression cases now pass. Live ChatGPT
and API-key authentication validation remains tentative and non-blocking; no model was invoked.
Public runtime export counts remain 35 toolkit, 3 core and 2 telemetry. After final help-text and
documentation edits, compilation and extraction inventory were checked again.

`publish.yml` was checked with actionlint 1.7.7 (shellcheck integration disabled). It defaults to
preparation only; publication is explicitly selected and uses a separately permissioned,
environment-gated GitHub-hosted job. Synthetic tests cover OIDC prerequisites, minimum npm version,
rejection of ambient tokens and cleanup of isolated npm configurations. Manual login and legacy
cloud-token references remain supported. The workflow pins npm 11.21.1; local checks used npm
11.9.0, which also exceeds npm's 11.5.1 minimum for trusted publishing.

No new npm packages have been published or old packages deprecated by this change. Package-level
npm trust settings, GitHub environment reviewer rules, a live OIDC release/provenance check and
fresh public-registry installation remain external validation steps. The new release workflow
has not yet been run on GitHub; a successful local gate or actionlint run is not evidence of OIDC
permissions. Native Windows fixes, fresh-task restoration and actual browser interaction remain
separate work. See [release instructions](RELEASING.md) for the maintainer's exact setup steps.


## GitHub repository rename — 2026-10-21

The maintainer renamed the destination to `jchewitt/weftlet`. The origin, both npm repository
URLs, current instructions and OIDC repository guard now use that identity. Historical export
records remain unchanged. The architecture config retains its stable graph repository ID;
this remote rename does not rewrite existing evidence. The cloud mount remains `/workspace/tently`.

Seven focused npm-auth tests passed, including acceptance of the new repository and rejection
of the previous identity. Fresh packed-consumer validation passed: npm exec setup/config,
transitive core installation, runtime assets, real TypeScript indexing, SCIP, RDF/SPARQL/SHACL,
HTML/DOT/SVG and MCP. Extraction inventory and diff checks passed. The full deterministic suite
was not repeated for these metadata/documentation and release-guard changes; its prior result
remains recorded above. No npm publication, live OIDC release or fresh-task restoration is
claimed. Both new 0.1.0 package versions returned public-registry 404 during this check.

Use `weftlet` as the npm trusted-publisher Repository field. Archives prepared before this rename
contain the previous repository URL; prepare from the updated commit before initial publication.


## Native Windows release-preparation fixes — 2026-10-21

The maintainer reported five failures during native Windows release preparation: three MCP
startup fixtures failed creating a file symlink for pnpm metadata, concurrent snapshot-head
replacement failed with EPERM, and isolated archive content used CRLF instead of committed LF.
The supplied output was still running, so no final native-suite totals are inferred.

Changes:
- MCP fixtures copy dependency metadata files and retain directory junctions on Windows. All
  three original startup tests remain enabled, including protocol-stdout isolation on compiler errors.
- Committed materialization runs `git -c core.autocrlf=false archive`. This command-local override
  preserves the user's repository configuration. The regression enables `core.autocrlf=true`
  even on Linux: it reproduced the reported CRLF failure before the fix and passes afterward.
- Snapshot-head replacement retries only Windows EPERM/EACCES/EBUSY errors, with 50 retries and
  4.55 seconds of total backoff. Each attempt remains an atomic rename; the destination is never
  unlinked or truncated. Persistent failures propagate, preserve the prior head and clean up the
  unpublished temporary file. Immutable snapshot publication still uses exclusive hard links.
- A real multiprocess test publishes three valid snapshots, replaces a shared head 60 times and
  checks concurrent reads always return a complete known snapshot. Existing conflicting immutable
  snapshot tests remain enabled. Fault injection covers transient and persistent Windows errors,
  nonretryable errors, previous-head availability and temporary-file cleanup.

Linux, Node 24.19.0, pnpm 10.18.2: the full publication check passed **155 deterministic tests**
(1 core + 154 toolkit/example/script); one optional Docker/OML test was skipped. Build, architecture
(12 advisory findings), extraction inventory, licenses and fresh packed-consumer smoke passed.
The smoke includes setup/config, transitive core installation, real TypeScript SCIP indexing,
RDF/SPARQL/SHACL, HTML/DOT/SVG output and MCP. After improving child-process cleanup in the
contention test, its three-test lifecycle suite passed again.

A separate `windows-latest` CI job now builds and runs the storage, Git and original MCP startup
regressions. Actionlint 1.7.7 passed for both workflows (shellcheck integration disabled).
The Windows job does not replace the full Linux release gate. Native Windows execution of these
fixes remains pending; simulated Windows errors on Linux are not a native pass. CRLF checkout
inventory checking and npm Codex executable discovery remain separate follow-ups. No live model
call or npm publication was performed. Use WSL for the validated full release-preparation route.


## Weftlet publication and native Windows CI — 2026-10-21

The maintainer reported successful publication. Public npm metadata independently confirms
`@weftlet/core@0.1.0` and `@weftlet/toolkit@0.1.0`, both with `latest` pointing to 0.1.0 and
repository metadata pointing to `jchewitt/weftlet`. Downloaded archives match their registry
SHA-512 integrity values. The toolkit archive contains the Windows atomic-rename helper.
This check verifies registry availability and archive integrity, not a fresh public consumer install.

[Hosted run 39656137105](https://github.com/jchewitt/weftlet/actions/runs/39656137105) succeeded
at `4cdc4e5bc8b53bde3b23ce0be550146ac6ae817c`. Both the full Ubuntu deterministic job and the
focused `windows-storage-and-startup` job passed. The Windows job completed frozen installation,
build, Git archive-byte checks, snapshot contention/failure checks and all three original MCP
startup cases. This establishes a native hosted-Windows regression pass; full Windows release
preparation, HDesk reruns, CRLF inventory checking and npm Codex discovery remain separate.

Current source prepares 0.1.1 for both packages to update public descriptions and documentation.
The project overview and core README describe Weftlet independently; original attribution,
licenses and extraction provenance remain intact. npm trusted publishing still needs package-level
configuration and a successful OIDC release. A manual publication does not validate OIDC.


For the 0.1.1 documentation/metadata patch, frozen install and the full Linux publication gate
passed again: 155 deterministic tests (one optional Docker/OML test skipped), build, architecture
with 12 advisory findings, inventory, licenses and fresh packed-consumer smoke. No runtime code
changed from 4cdc4e5. GitHub's About description was blank; an attempted metadata update returned
HTTP 403, so no GitHub description change is claimed. No npm upload was made by the agent.


## First trusted-release preparation attempt — 2026-10-21

[Run 39660995763](https://github.com/jchewitt/weftlet/actions/runs/39660995763) on d82ebee
passed the full release gate but stopped before uploading any package. npm 11.21.1 returns
`publish --dry-run --json` results keyed by package name; the release script expected the
flat record returned by npm 11.9.0. The preparation check now supports both observed formats
and verifies name, version and archive integrity. Ambiguous/multiple records and mismatches
remain errors. Two npm-command tests pass, including negative response-shape/identity/integrity
cases, and both package archives pass real dry runs with npm 11.9.0 and 11.21.1. No live npm
publication was attempted by this failed run.

## Trusted 0.1.1 publication and release automation — 2026-10-21

[Release run 39661957651](https://github.com/jchewitt/weftlet/actions/runs/39661957651) succeeded
at `720a5f964fe3cb6c438be6d22b4aa8b4ad44de17`: credential-free preparation, both npm OIDC
uploads, registry visibility and archive integrity checks. Public metadata confirms both packages
at 0.1.1 with provenance. A fresh public installation passed CLI init and config validation.
No npm token was supplied. The `npm-release` GitHub environment exists without reviewer/branch
rules; the workflow main-branch guard remains active. Saving trust alone was not counted as a pass.

Package-specific 0.1.1 Git tags and GitHub Releases were subsequently added at that exact commit,
after rechecking both registry hashes against the original run's archive manifest. No 0.1.0 tag
was guessed. npm versions or artifacts were not changed by this record backfill.

For the Changesets automation increment, Linux Node 24.19.0 / pnpm 10.18.2 frozen install and the
full publication gate passed: **165 deterministic tests** (1 core + 164 toolkit/example/script),
with one optional Docker/OML test skipped. Build, architecture (12 advisory findings), extraction
inventory, licenses and fresh packed-consumer smoke passed. The smoke covered setup/config,
transitive core installation, runtime assets, real TypeScript SCIP, RDF/SPARQL/SHACL, HTML/DOT/SVG
and MCP. Actionlint 1.7.7 passed all three workflows with shellcheck integration disabled.

New deterministic tests run the actual Changesets CLI in disposable root/core workspaces, verify
patch/minor fixed-group bumps, changelogs, plan/lockfile/inventory updates and consumed changesets,
and reject stale or non-advancing plans. Release-record tests reject missing/mismatched registry
archives and conflicting tags, and resume interrupted creation without duplicates. Recovery-state
tests select earlier attempts and reject expired or ambiguous artifacts. No paid model call or
new npm version was published by these tests. Hosted version-PR operation is checked separately;
a future merged release remains the integration test of automatic publish and record creation.

## Automatic 0.1.2 release and Windows reliability — 2026-10-21

[Release run 39672652013](https://github.com/jchewitt/weftlet/actions/runs/39672652013) completed
preparation, npm trusted publication and release records at
`3d8d1f38a9e70b38178921cdabf5e8714c417c1c`. Both registry `latest` tags now identify 0.1.2.
Both package-specific Git tags resolve to that exact commit, and GitHub Releases were created.
Versions were committed on main before publication. This validates the first merged Changesets
release through the automatic push trigger; no post-publication version commit was required.

The next Windows reliability increment adds common discovery for native Codex executables and
standard global/project-local npm launchers. Tests use actual npm-created launchers with a
synthetic public CLI to exercise diagnostics, login status and source-isolated extraction. They
also cover PATH precedence, spaces/metacharacters, rejected/broken shims, secret filtering,
discovery timeout/cancellation, and termination of a launcher with an active child. They make no
live Codex request and do not validate real account authentication or model quality.

Inventory tests use actual Git checkouts with core.autocrlf=true and explicit eol=crlf attributes.
They check unchanged source hashes, checkout bytes, Git configuration and index; genuine edits
still fail. Binary and -text imports retain exact bytes. Custom filters are rejected without
execution. License checks accept CRLF formatting while still comparing complete notice text.
All 79 original source paths/hashes remain unchanged.

The full local publication gate passed on Linux, Node 24.19.0 / pnpm 10.18.2: **177 deterministic
tests** (1 core + 176 toolkit/example/script), one optional OML test skipped, build, architecture
(12 advisory findings), inventory, licenses and fresh packed-consumer smoke. Actionlint passed
with shellcheck integration disabled. The Windows CI job now runs the added launcher, process,
inventory and license checks; its native result is recorded separately after execution. Browser
interaction and live authentication testing remain explicitly deferred by the maintainer.


The first hosted Windows run at `6f2f83f` passed all **33** selected tests and the repository
inventory check, including real npm launchers and process-tree cancellation. Its newly enabled
license check caught CRLF conversion of a pinned reviewed notice. That check now shares the
Git-aware content reader; the reviewed notice and its approved SHA-256 remain unchanged.
Discovery time is included in existing probe/extraction timeout budgets. Updated hosted checks
are required before merging this increment.


PASS: [hosted run 39676848049](https://github.com/jchewitt/weftlet/actions/runs/39676848049)
at `ef2f8e31cbcae402ca08979e90aff4f00fb91c77`. Ubuntu passed the full publication gate with **178 deterministic tests**
(1 core + 177 toolkit/example/script), one optional OML test skipped, 12 advisory architecture
findings, build, inventory, licenses and packed-consumer smoke. Native Windows passed **34**
selected tests, including global/local npm launcher installation, discovery, login/extraction
plumbing, process-tree cancellation, CRLF inventories, storage/Git and all original MCP startup
cases. The repository inventory and complete license checks also passed natively. This is focused
Windows coverage, not a full native Windows publication gate or a live Codex account/model test.


## November 2, 2026 — bounded mapping proposals (candidate work)

The opt-in implementation in ADR 039 adds actual committed-source/SCIP planning, exact cited
proposal validation, isolated immutable artifacts, Codex/module contracts, and CLI/MCP inspection.
Deterministic fixture providers are canned transport controls, not a semantic comprehension test.
Focused checks cover scope/authority negatives, missing/declaration-only/unindexed code, budgets,
cache round trips, unavailable-provider reuse while dirty, historical rename/delete, cancellation,
timeouts and concurrent publication. Codex transport/authentication is tested without model calls.
The public three-request live protocol was predeclared before any live proposal measurement.
Final local publication gates and hosted platform results belong in the implementation PR once
executed. No live quality, token-cost, private consumer, browser or 1.0 acceptance is claimed here.


## November 10, 2026 — release-to-documentation dispatch staging

Added an explicit source-side dispatch after successful publication and immutable release records
for both packages. The sender emits one combined stable version set and source commit with
archive integrities and a deterministic deduplication key; it does not subscribe twice to the
package-specific Release records. The dedicated job restores the same prepared manifest on retry.

Local offline dispatch contract tests: **6 passed**, including invalid or partial identities,
canonical repeat/changed identities, a failed/uncertain transport followed by the same retry key,
missing credentials without a request, and workflow ordering after prepare/publish/records.
YAML/schema checks and extraction inventory checks are recorded with the implementation review.
No live repository dispatch, token creation/access, paid model call, npm release, merge, hosting,
DNS or downstream deployment was performed. End-to-end activation remains dependent on scoped
cross-repository authorization and the separately staged docs receiver/default-branch workflow.

## R3b3b explicit cache recovery — November 19, 2026 candidate

Base: `0f3125d167944d05396d863e5e1e0d6a65d14a68` (merged PR 105). The preceding
R3b3a final head `d52ad8a47b7f197cc07b20829f6f090d91255e72` passed all eight hosted
checks in runs `44432392941` and `44432386735`: Linux publication/browser qualification,
Windows onboarding/storage/startup/retrieval, 1,212 toolkit + 38 core tests with three
optional skips, and fresh installed prepare/apply smoke. Independent review approved it;
main's merge tree matches that reviewed head. No npm publication followed that merge.

R3b3b adds read-only exact-state recovery plans and explicit quiesced application.
Original control bytes are archived before clearing supported blockers; graph/index/
semantic bytes and original removal journals are retained. Terminal journal results,
current head references and receipt/claim linkage are checked. Unknown/damaged records
stay blocked rather than being silently repaired. Full control bookkeeping capacity is
preflighted before creation; it is not a graph or retention-size limit.

Focused local qualification: 17 new recovery regressions passed, including actual killed
reader/recovery processes, same/different-plan competing processes, live-owner vetoes,
unchanged evidence, stale/edited plans, complete journal reconciliation, dangling/changed/
truncated cases, links, sync failures, cancellation, strict record schemas, final-receipt
failure after admission reopens, aggregate bytes/entry preflight, and an actual near-limit
control-directory rejection with no new recovery artifacts. Governance passes with 23
advisory findings, unchanged from the base; no policy or baseline exception was added. Earlier independent
review reran 35 recovery/coordination/removal tests; review fixes added strict completion
receipt linkage, terminal result reconciliation, bounded archive preflight and owner schema
checks. Final independent read-only review approved the code, tests, docs and installed
smoke wiring, with no remaining blockers; it independently reran the 16-test recovery
suite and reviewed the added near-capacity regression. Full gate, installed smoke and
hosted platform results are recorded in the candidate PR when completed; they are not
implied by focused tests.

Docs reviewed: ADR 060, separate recovery guide, coordination/removal guides, docs index,
1.0 queue and storage roadmap. README remains concise and links the guide index; provider,
agent, tutorial and evidence-authority behavior is unchanged. A changeset records consumer
behavior without manually changing versions. R4 explicitly includes already-oversized caches,
configurable/indefinite retention and protected overages without capping necessary graphs.
No private cache, model/provider, source application or deployment action was performed.

## R4a configurable history selection — November 19, 2026 candidate

Base: `1a46f546e5df367135be7ccb6c538b1b1278a56d` (merged PR 106). The preceding
recovery head `a7440956a4241bde75595ca1aef6c5289bc82cf5` passed all eight checks in
hosted runs `44445525148` and `44445488377`, full local publication qualification,
1,229 toolkit + 38 core tests with three optional skips, actual killed-owner installed
recovery, Windows 65 coordination/removal/recovery tests and browser qualification.
Independent review approved that bounded slice; no npm publication followed its merge.

R4a adds optional standalone history targets, repository overrides and indefinite retention.
It selects only canonically eligible snapshots and necessary head prerequisites under existing
exclusive prepare/apply. It reports protected overage without graph/build caps. Empty application
returns null operation/journal identifiers and does not write an empty journal. Prepared planner
versions advance; semantic/snapshot/extractor identities do not change.

Local focused qualification: 31 history/removal/review/CLI tests passed, followed by the 10-test
history suite including the new actual CLI case. Independent review ran 48 focused tests including
recovery, then 13 final history/CLI tests. Coverage includes an already-oversized multi-profile
cache, shared head prerequisites, global/repository indefinite retention, necessary graphs above
a zero target, nested unknown-file attribution, cross-profile repository aggregation, stale
policy/pin/head/mtime detection, hard-linked/unknown/legacy protection and no-op stability.
Review caught and resolved reserved control-profile attribution and a manual-mode retry identity
regression; source config/providers are never initialized by these operations. Full packaging,
hosted checks and final review results are recorded in the candidate PR when complete.

Docs: ADR 061, a separate history guide, retention/removal/coordination guides, docs index,
roadmap/1.0 queue and changeset. README stays concise; provider, source authority, agent setup
and tutorial behavior is unchanged. R4b recurring maintenance/adoption ergonomics and R5 compact
storage remain separate; no automatic-on-upgrade/hydration cleanup is claimed. The installed
smoke now covers protected-overage target selection and an indefinite no-op. No private consumer
cache, paid/live provider call, deployment or npm publication was performed.


## R4b recurring history maintenance — November 19, 2026 candidate

Base: `88899bf944e5063560d9cea9cee5dcb7035c4e8d` (merged PR 107). R4a head
`b122d25f26f27a6a8c407f1c0ca8279b1e79f53d` passed full local publication qualification,
1,239 toolkit + 38 core tests (three optional skips), installed retention/recovery and
tutorial smoke, and all eight hosted checks in runs `44552856216` / `44552783743`.
One duplicate Windows storage job hit its 15-minute workflow limit; its isolated retry
passed in 14m9s without code/test/timeout changes. Windows onboarding included 75
coordination/removal/recovery/history and 27 comparison/inspection tests. Browser
interaction passed. No npm publication followed that merge.

R4b adds `cache retention maintain`, explicitly bound to reviewed root and policy IDs.
It recomputes current eligible snapshots under one exclusive scope and uses the same
internal removal executor as reviewed apply. Manual history and pending head retirement
are refused; existing head-retirement/migration remains an explicit one-time operation.
No daemon, automatic installation/hydration hook or public unchecked executor is added.

Independent code/docs review approved with 55 passing tests (11 new maintenance, 10
history, 14 removal, 17 recovery, three CLI). Tests include actual public temporary
caches and CLI invocation outside a repository, advancing/undeclared heads, exact retained
bytes, explicit pin expiry, wrong/replaced root, changed policy during inventory and after
durable unlink intent, concurrent readers/maintenance, partial I/O failure, cancellation,
pending-journal refusal and journal-free indefinite/under-target repeats. The CLI's
observational-review exit behavior was caught and preserved during implementation.
Architecture passed with the existing 23 advisory findings and no new exception/baseline.
Final full publication and hosted qualification results are recorded in the PR when complete.

Docs: ADR 062, separate recurring-maintenance guide, history/declaration/removal guidance,
docs index, queue/storage plan and minor changeset. The packed smoke adds repeated policy
maintenance after new publication while retaining current/previous evidence; Windows CI
includes the new suite. README stays concise and source-authority/provider/client/tutorial
contracts do not change. No private consumer cache, paid/live provider, deployment or npm
publication was performed. Compact storage remains R5; archive/restore stays optional R6/2.0.

## R5 snapshot encoding measurements

The R5 storage study builds on `09cbfb6b451dcc8989f742e08307fdec9346f02c`,
the merge of reviewed recurring maintenance in PR 108. Its local qualification
passed 1,250 toolkit and 38 core tests with three optional skips. Both hosted runs
(`44562828220` and `44562905856`) passed, including Windows packaged onboarding
and 86 coordination, recovery and retention tests.

The [encoding study](assessments/snapshot-codecs-r5.md) compares two temporary
compressed representations of strictly validated, real-SCIP public snapshots.
Verification covers complete decoded byte counts, SHA-256 and before/after cache
inventory. The deterministic corpus regression exercises both encoders. Implementation
is confined to the development benchmark. Production compact reads/writes, query
latency and migration qualification belong to the following R5 slice.

## Opt-in compact snapshot storage candidate

Base `08b4cb8463913a7c114581c307fce1d26d9701ff`. The [compact storage guide](guides/COMPACT-SNAPSHOTS.md)
records the environment setting, mixed-cache behavior, verified JSON transfer, rollback and measured
query latency. Public fixtures cover actual hydration/query equivalence, multi-block Unicode
evidence, corrupt/truncated/trailing frames, full inventory, reviewed retention and import/export
between both encodings. The changeset, guide, docs index and packed CLI smoke cover the new behavior.
The scheduled retention policy, semantic provider contracts and onboarding defaults retain their
existing interfaces. The candidate PR records independent review and final CI results. Private
consumer replay and real disk-cache cold-start timings remain to be measured.

## SCIP retention and sampled temporary disk use

At runtime source commit `e8e2c81dd27003649008b8032f7189e8c0d94681`, two Linux public
TypeScript corpora completed initial, repeat, document-edit and code-edit hydration plus
independent clean comparison. Every operation used real SCIP and strict validation.
The study verified index byte counts and SHA-256, stable normal heads on repeat/comparison,
semantic reuse, and removal of the independent workspace. A separate sampling worker
observed cache, staging and isolated process temporary files during all ten operations.
See the [measurements and candidate decision](assessments/scip-footprint-r5.md) and
[full receipt](assessments/scip-footprint-r5.json). These runs used the fixture provider
and the compact writer. Private-consumer disk use remains unmeasured by this benchmark.

## Verified companion index retirement candidate

Base `fffd579eae072bbf6d657b21cbaec9a1214ea4a2`. The public retention fixtures cover
paired target accounting, manual and recurring cleanup, compact snapshots, current/previous
heads and pins, identical contents at separate paths, old policies, legacy/ambiguous names,
mismatched digests, stale plans and interrupted-removal reconciliation. The packed CLI smoke
uses real public SCIP bytes. The [operator guide](guides/CACHE-REMOVAL.md#reclaim-companion-scip-indexes)
and Changeset describe authorization, upgrade and recovery. The PR records qualification
results. Private-cache replay and release publication are separate.

## Native retention and compiler qualification after 0.12.0

At `26bec538752a31958cc7cf093064a415db610ee8`, real openCAESAR and direct RDF on hosted Ubuntu and direct RDF on hosted Windows NTFS passed the six-generation retention test. Both filesystems also passed legacy index migration and historical export/import. An isolated Linux filesystem reported actual ENOSPC while preserving the published graph and index. The [assessment](assessments/history-plateau.md#hosted-results) lists exact allocation measurements, the run artifacts and the remaining consumer replay.

### November 30, 2026 — agent-first Fuseki gate

Two strictly hydrated public commits at 15,537 assertions each passed the [Fuseki 5.6.0 agent read qualification](../scripts/agent-read-study/README.md). The first 12 impact results contained all four cited steps from the changed producer symbol, through an emitted and consumed contract, to the worker symbol. At depth four and two traversal steps per page, three path pages returned the four exact proof bodies. Impact, path, neighborhood and exact-fact responses matched the filesystem reader, including scope, authority, order and continuation. Chromium opened the same consumer assertion that a fresh stdio MCP client retrieved.

Publishing B between A’s pages, a fresh B read, an explicit A reader restart, an unknown symbol and three isolated integrity/availability controls passed. In this single shared-host run the first MCP impact scan took 18,923 ms and transferred 5,185 complete records from Fuseki for 5,185 reachable facts. Native traversal also read compact topology. This is a correctness pass. Broad-query latency, concurrency, project authorization and safe retirement under active pins still need qualification before deployment.


### November 30, 2026 — Fuseki impact reader implementation

Two public, two-generation Fuseki 5.6.0/TDB2 runs on Linux used real TypeScript indexing, strict hydration, stdio MCP and Chromium. The first repeated the previous fixture at the same two commits. The second added twelve local caller modules. Both held depth at three and the returned page at twelve assertions.

| Facts per generation | Reachable | Complete proofs fetched for first page | First impact latency | First query response bytes | Two concurrent warm pages, elapsed / response bytes |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 15,537 | 5,185 | 12 | 886 ms | 3,169,386 | 328 ms / 43,485 |
| 31,194 | 10,404 | 12 | 1,689 ms | 6,915,945 | 991 ms / 44,055 |

The prior reader used 18,923 ms and fetched 5,185 complete proof bodies for the first row’s query. The new cold reads include 51 and 101 ranking blocks respectively (3,136,776 and 6,870,448 base64 literal bytes). Response bytes count decoded SPARQL bodies during each request window. The two warm requests each returned twelve full proofs and reused all blocks. On a restarted reader, two simultaneous cold requests also shared the verified index. These single shared-host observations do not measure sustained throughput or peak resident memory.

Both filesystem comparisons matched the complete ordered MCP responses, including all four cross-domain steps, source authority, citations, coverage and continuation. The browser opened the same consumer proof. Both runs passed historical paging after head advancement, three bounded path pages with four proof bodies, and the missing-body, missing-edge and retired-generation checks. [Reproduction and scope](../scripts/agent-read-study/README.md)

### December 6, 2026 — Scoped Fuseki publication and historical reads

The local two-generation qualification used Fuseki 5.6.0/TDB2, real SCIP and strict hydration of two public commits with 15,537 facts each. The service opened a repository and scope before accepting requests. A first-page MCP query returned twelve full assertions from 5,185 reachable facts. After a verified successor became current, the previous reader and a fresh historical reader agreed with the filesystem oracle on the original page and continuation. Chromium opened the same cited consumer proof.

The publication checks race two candidates against one head, retry an acknowledged transition after rollback, and exercise a withheld verification seal and mismatched evidence digest. They check historical visibility from a second scope and repository. The database serializes the head, membership and receipt update. The fixture uses a single staging writer and an initially empty dataset. Resumable live import, multi-tenant credential routing and deletion during active reads remain open. [Repeatable qualification](../scripts/agent-read-study/README.md#scoped-publication-and-history)

### December 7, 2026 — Resuming a Fuseki import during live reads

Two public TypeScript commits each produced 15,537 facts with real SCIP and strict validation. The first generation was already published. A second process began importing the successor from its digest-pinned snapshot export. After Fuseki committed two fact batches, an MCP client still read the original twelve cited assertions and the publisher refused the partial successor. The test killed the writer before it acknowledged the second batch. A fresh connection resumed the same export, skipped exactly those two batches and submitted the remaining 172 parts. Verification read back the full successor, including both skipped batches. The first generation stayed current until a separate publication advanced the head. A restarted reader and Chromium retrieved the original historical evidence.

A separate public fixture lost a batch acknowledgement and then had a checkpointed membership removed. Readback detected the missing membership and withheld the verification seal. The tests also exercise an unmanaged generation and conflicting input for the same generation ID. These results cover a private, loopback Fuseki 5.6.0/TDB2 dataset on Linux. Consumer-scale import memory, deployment authorization, abandoned-stage cleanup and retention during active reads remain open. [Reproduce the interruption and recovery](../scripts/agent-read-study/README.md#scoped-publication-and-history)

### December 8, 2026 — Explicit hosted retirement on Fuseki/TDB2

On a disposable Fuseki 5.6.0/TDB2 dataset, three public generations were published across two scopes. The maintenance preview identified the current head, rollback, reader and owner-pin protections. A pin added after preview blocked the previously eligible operation. After release, retirement removed the selected named graph and its unique proof while preserving shared proof bodies. Reapplying the plan acknowledged its original receipt. The current generation remained available, and the historical lookup reported retirement only within a scope that had published it.

The public qualification also exercises unfinished imports, delayed write and seal requests, a real killed writer, and the graph API after reader lease expiry. Its existing two-commit test uses 15,537 facts per generation and compares MCP and Chromium results with filesystem evidence. Hosted disk targets, TDB2 compaction savings, consumer-scale deletion latency, and deployment credentials remain separate qualifications. [Repeat the hosted retention tests](../scripts/agent-read-study/README.md#hosted-retention-qualification)

### December 8, 2026 — Hosted history budget and physical compaction

Five public synthetic generations of 1,006 assertions each were published into a fresh Linux Fuseki 5.6.0/TDB2 dataset. One in four assertions had generation-specific provenance, including multibyte text. Two scopes published the same current generation. An independent Node UTF-8 byte count over the fixture triples agreed with the metered 4,392,193 logical bytes. The policy retired A first. Repeating at the same target retained everything else. A subsequent zero-byte target retired C and reported 2,981,281 protected logical bytes. B remained pinned, D was the rollback, and E was current. An earlier five-generation plan could not authorize an excess retirement after the first deletion.

| Stopped TDB2 volume | Allocated bytes | Apparent bytes |
| --- | ---: | ---: |
| Five published generations | 36,827,136 | 202,778,850 |
| Three retained, before compaction | 43,905,024 | 202,779,287 |
| Three retained, after offline compaction | 5,541,888 | 202,410,222 |

The disk measurements cover only the disposable TDB2 directory. Logical release was 1,410,912 bytes. Immediate retirement grew the measured allocation by 7,077,888 bytes. Offline compaction with old-database removal reduced it by 38,363,136 bytes from that point. A restart verified the saved current fact and citation, scoped retirement responses, protection reasons and unchanged logical total. Physical allocation varies with filesystem and transaction history. Peak working space, backup recovery and consumer-scale latency remain open. [Policy and reproduction](../scripts/agent-read-study/README.md#preview-and-run-a-hosted-history-policy)

### December 8, 2026 — Hosted dataset backup and recovery

On Linux with Jena 5.6.0 and Java 21, the five-generation retention qualification exported the stopped, compacted public dataset and loaded its N-Quads into a fresh TDB2 directory. All 15,206 default and named quads matched an independently sorted re-export of the restored database. This fixture has no RDF blank nodes. Both scopes resolved to E, the original revision and exact evidence survived, D remained rollback, B retained its owner pin, and A and C still reported retirement. The restored reader served the original cited assertion to a fresh stdio MCP client and the browser inspector.

Negative controls exercise a live database lock, the wrong input digest, existing destinations and nested TDB2 generation paths. The source-checkout procedure uses a private recovery destination and leaves cutover to the operator. The drill uses separate database directories on one host. An off-host archive transfer, capacity fault during publication, private consumer deployment and consumer-scale timing require separate checks. [Operator procedure](../scripts/agent-read-study/README.md#back-up-and-recover-a-private-hosted-dataset)

### December 8, 2026 — Low-space hosted publication

The source-checkout publisher and the native Fuseki 5.6.0/TDB2 import path ran against a dedicated 128 MiB Linux tmpfs. A synthetic 606-assertion public bundle established the current generation. After the first successor fact batch committed, a fixture file reduced actual free space to approximately 8 MiB against a 16 MiB configured floor. The next staging write was refused. A fresh generation reader returned the exact original proof including its citation. The prior head revision stayed current and the unfinished generation was unpublished.

After freeing the fixture allocation, the identical verified successor bundle resumed one committed batch and sealed. A second pressure event immediately before publication withheld the head switch. After space was freed, the source-checkout command reused the seal, published the successor and resolved the original historical generation. A cold backup of this dataset was restored from the tmpfs to a fresh TDB2 directory on a different filesystem. After restart, the head revision, historical evidence digest and exact successor proof matched their pre-backup values. This exercises actual low filesystem availability with room for database housekeeping. It does not measure a physical disk at hard ENOSPC, single-transaction peak usage or private-host throughput. [Publisher settings and recovery](../scripts/agent-read-study/README.md#publish-with-a-free-space-floor)

### December 8, 2026 — Installed Fuseki publisher

The public Linux volume drill packed both candidate packages, installed the archive pair in an independent npm directory and invoked that installed CLI outside the source checkout. Against private loopback Fuseki 5.6.0 it published A and B, read their registered identities and revisions, and reused the sealed successor after low-space interruption. Status on a deliberately unregistered legacy identity retained its revision and evidence digest and returned a null snapshot ID. A 1-byte bundle transfer limit rejected the larger input. Two publications and a fresh cross-filesystem recovery retained the original and successor evidence. The npm registry release and TradePilot's private deployment have separate acceptance records. [Publisher guide](guides/HOSTED-PUBLICATION.md)

## Reader deployment documentation reconciliation

Reviewed the November viewer planning notes against the 0.17.2 Node reader, bundle
and Compose guides on `5d92e6b`. [Deployment packaging](VIEWER-EXPLORER-PLAN.md#deployment-contract)
now covers optional containers, reproducible dependencies and operator-owned
deployment. The [owner-intent investigation](OWNER-INTENT-RETRIEVAL.md) already
records the subsequent 0.8.1 resolution. Release documentation tests, changed
relative links and inventory checks passed. No deployment or runtime change.

## Shared Fuseki reader candidate

The opt-in [reader pool](guides/HOSTED-FUSEKI.md#share-one-reader-across-pull-requests)
changes read routing in the Node service. The existing publication format,
extraction, local setup, providers and portable reports are unchanged. No private
deployment, model run or consumer-scale memory qualification is implied.

Linux, Node 24.19.0, Java 21 and a disposable loopback Fuseki 5.6.0 with TDB2
passed these public-fixture checks during development.

- Published a successor while one reader served two 15,537-assertion snapshots.
  Concurrent impact queries matched their respective local evidence. The new
  snapshot was unavailable before publication and rejected the old page cursor.
- After compaction and restore, two stdio MCP clients using the installed toolkit
  recovered distinct original assertions through one URL. Chromium inspected a
  selected historical proof. A restricted scope rejected that same generation.
  Unknown and retired IDs failed. Single-snapshot serving remained the default.
- Focused tests cover shared opens, idle eviction, bounded admission during slow
  cleanup, draining in-flight reads on shutdown, and recovery from a lost pin.
  GitHub's [Fuseki qualification](https://github.com/jchewitt/weftlet/actions/runs/50882117107)
  passed after both lease fixes.
- The local suite passed 38 core and 1,323 toolkit tests with four skips. After
  separating HTTP routing and option validation, the build, 11 focused tests and
  architecture check passed with 43 advisory findings.

The setting grants access to all retained publications in one configured scope.
Only trusted jobs should receive this access. CI supplies exact snapshot IDs and
digests and manages retention for its review window.

## Semantic extraction rejection diagnostics

Base `80b894c`. The 0.17.2 and 0.18.0 npm archives passed SHA-512 verification.
All 20 compiled JavaScript files in core and the 59 toolkit JavaScript files
compared across extraction, semantic scheduling, hydration failure reporting
and the graph read client were identical. The local semantic stage runs before
hosted publication. Older generic errors cannot identify the failed check.

A separate offline probe supplied 13 deterministic responses to the published
0.17.2 and 0.18.0 Codex adapters and the candidate. Both releases agreed on
every result. Nine distinct cases produced the same extraction-phase
`invalid-output` code. A reversed citation instead produced `provider-failure`.
Unknown diagnostic links and low confidence failed during semantic validation.
The candidate distinguished the nine rejection paths and corrected citation
classification. All three runs supplied identical prompts and schemas and
produced the same complete artifact for the valid input.

A deterministic public fixture hydrated 21 committed documents, updated three
and injected a schema-valid file-kind mismatch through the Codex output file.
With concurrency three and zero retries, the report identified the failing
assertion and field, with 18 reused artifacts, one failure and two cancellations.
The prior head remained queryable and all original semantic artifact bytes were
unchanged. A corrected response completed three extractions with 18 cache hits.

Independent JSON Schema validation also accepted reversed in-range citations,
whitespace labels and oversized IDs which the runtime rejected. CLI tests checked
summary and JSON stderr, withheld private values and verified prior snapshot
preservation. These public fixtures reproduce possible rejection paths. The
original private response was unavailable. No live model or private hydration
was run. [Diagnostic guide](PROVIDERS.md#diagnose-rejected-output)

Four additional controlled Codex cases compared both releases with the patch.
A successful exit with no output file used to report a generic provider
failure. If a prior transient exit had written a response, a later empty
success could instead reuse that failed attempt's bytes. Both now report
`invalid-envelope`. A diagnostic citation containing an extra path previously
overrode the source path. It now fails with `invalid-citation`. Omitting
`diagnostics` from a built-in response now fails with `schema-violation`.
These cases use synthetic output. They do not identify the original cause.

## Deterministic file kinds in built-in semantic extraction

Base `68b21c8`. The 0.18.1 report identified a conflicting object kind at
assertion index 12. The original file, model response and kind pair were
unavailable. A synthetic 8,078-byte committed Markdown rollup linked a
`.test.ts` test and a `.node.mjs` helper. A controlled Codex response
claiming Evidence for the helper failed at index 12 before any artifact or
snapshot write. The sanitized report included Component and Evidence,
without the label or path. Using the explicit file marker preserved all 13
assertions, their citations, confidence and inferred authority. The document
linker agreed, strict validation and publication passed, and repeat hydration
reused the artifact with the same snapshot identity and digest.

Deterministic tests exercise the three built-in response formats, both node
positions, document precedence, case and multiple extensions, invalid IDs,
extra fields, unknown kind suppression and retained raw responses. A preview
fixture retained old Codex bytes while reporting misses under the new contract,
then showed hits after successful extraction. It also checked historical reads
and rejection of an old semantic generation for final validation.
These tests use public data and mocked provider processes. Live generation
quality and private consumer acceptance remain unverified.

### Mixed validation rollup and repeat rejection

At base `ca4b2d1`, the public rollup regression was extended with a link to
`verification.test.md#checks` alongside the test and standalone helper.
Two simulated Codex responses to identical input swapped the last two
assertions. The same explicit helper conflict failed at zero-based indexes
12 and 13 with the same sanitized kinds. Neither rejection wrote a semantic
artifact or advanced the snapshot head. A response delegating classification
for both code files retained 14 assertions and their source citations.
The anchored Markdown target joined the document linker as a Document,
the test as Evidence and the helper as a Component. Strict validation passed
and the next run reused the artifact and snapshot. The index change alone
cannot identify the file or establish why a private response differed.
