# Connect an agent to Weftlet

[Documentation home](../README.md) · [Project guide](PROJECT-GUIDE.md)

MCP exposes saved evidence. A project skill tells the agent when and how to use
it. The **0.10.0 release scope** includes installation of both through the commands
below; see [release status](../RELEASES.md). Existing 0.9 and customized installations use the
[manual alternative](#manual-registration-and-customization).

## Automatic project setup

Install the reviewed toolkit in your project and retain its graph configuration.
Choose your development client (`codex`, `claude` or `opencode`):

```sh
npx --no-install weftlet setup --client codex --mcp --dry-run --json
npx --no-install weftlet setup --client codex --mcp --apply --expect-plan PLAN_ID --verify --json
```

Replace `PLAN_ID` with the preview's exact ID. Repeat `--client` for additional
clients. This installs the packaged skill and project MCP registration while
preserving unrelated settings. It makes no model request. `init` installs skills
for new configurations; `setup --mcp` adds the server registration. Existing
configurations use `setup` directly.

With saved evidence, add `--snapshot SNAPSHOT_ID` to verification. The probe starts
the installed server and checks its package version, tools and saved snapshot.
Then restart your chosen client, accept its reviewed project trust prompt and
confirm actual skill discovery and tool use. Continue at
[verify connection and usage](#4-verify-the-connection-and-usage).

[Skill setup](PROJECT-SETUP.md) and [MCP setup](MCP-SETUP.md) explain managed
updates, customized-file conflicts, alternate working directories, Windows/WSL
paths and interruption recovery. The [demo tutorial](../tutorials/DOCUMENT-SEARCH.md)
walks through the full development loop. Extraction provider selection is separate
from development-client setup; either can use Codex, Claude or OpenCode according
to its supported authentication contract.

## Manual registration and customization

Use this section for 0.9, unsupported client configuration versions, or
projects deliberately managing their own skill and server entries.

## 1. Choose a stable server command

Install toolkit in the project and resolve these absolute paths on the machine
where the client runs:

- Node executable (`node -p "process.execPath"`).
- MCP entry: `PROJECT/node_modules/@weftlet/toolkit/dist/mcp.js`.
- Config: `PROJECT/context-graph.config.json`.

Use those paths in the examples below. They avoid shell wrappers, package fetches
at agent startup and dependence on the client's current directory. On Windows,
use forward slashes such as `C:/work/project/...` in JSON/TOML strings, or escape
backslashes. WSL clients need WSL paths and Node; native clients need native paths.
The server speaks stdio JSON-RPC, not HTTP. Keep launcher logs off protocol stdout.

## 2. Register your client

Merge the relevant entry into existing configuration; do not replace unrelated
servers or settings. The examples use `/absolute/...` placeholders deliberately.
Client versions and managed settings can change their configuration behavior;
consult the linked client reference and inspect the client's server status.

### Codex

In `~/.codex/config.toml` (or the project configuration supported by your client):

```toml
[mcp_servers.weftlet]
command = "/absolute/path/to/node"
args = ["/absolute/project/node_modules/@weftlet/toolkit/dist/mcp.js"]
env = { CONTEXT_GRAPH_CONFIG = "/absolute/project/context-graph.config.json" }
```

Reference: [Codex MCP](https://developers.openai.com/codex/mcp/).

### Claude Code

In project `.mcp.json`:

```json
{
  "mcpServers": {
    "weftlet": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/project/node_modules/@weftlet/toolkit/dist/mcp.js"],
      "env": { "CONTEXT_GRAPH_CONFIG": "/absolute/project/context-graph.config.json" }
    }
  }
}
```

Accept the client's project-server trust prompt after reviewing the command.
Reference: [Claude Code MCP](https://code.claude.com/docs/en/mcp).

### OpenCode

In project `opencode.json`, merge a local server entry:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "weftlet": {
      "type": "local",
      "command": ["/absolute/path/to/node", "/absolute/project/node_modules/@weftlet/toolkit/dist/mcp.js"],
      "environment": { "CONTEXT_GRAPH_CONFIG": "/absolute/project/context-graph.config.json" },
      "enabled": true
    }
  }
}
```

Reference: [OpenCode MCP servers](https://opencode.ai/docs/mcp-servers/).
Other MCP clients can use the same command, arguments and environment in their
own configuration format. Tool-name prefixes may be added by the client.

## 3. Install the packaged workflow skill

With 0.10.0, use [project setup](PROJECT-SETUP.md) to install and
update managed copies. The following is the manual alternative for 0.9 or
projects managing their own instructions.

Copy `node_modules/@weftlet/toolkit/templates/context-graph-development/SKILL.md`
to the appropriate project location. Use the same content for each client:

| Client | Project destination |
| --- | --- |
| Codex | `.agents/skills/context-graph-development/SKILL.md` |
| Claude Code | `.claude/skills/context-graph-development/SKILL.md` |
| OpenCode | `.opencode/skills/context-graph-development/SKILL.md` |

For example, from the project root on POSIX:

```sh
mkdir -p .agents/skills/context-graph-development
cp node_modules/@weftlet/toolkit/templates/context-graph-development/SKILL.md .agents/skills/context-graph-development/SKILL.md
```

Use your editor or PowerShell `New-Item`/`Copy-Item` on Windows. Review an existing
skill before updating it; preserve local product policy and track the toolkit
version that supplied the template. Multiple client copies should share the same
workflow, rather than drift into competing architectural/product rules.

References: [Codex skills](https://developers.openai.com/codex/skills/),
[Claude skills](https://code.claude.com/docs/en/skills),
[OpenCode skills](https://opencode.ai/docs/skills/).
The clients use `SKILL.md` with frontmatter, but their discovery locations and
MCP configuration are not universally interchangeable.

Add a short instruction to the project's existing `AGENTS.md` or `CLAUDE.md`:

> For nontrivial changes, use context-graph-development before planning or editing.
> Query Weftlet with the owner document, task/checklist and candidate files.
> Inspect citations, evidence state, coverage and relevant downstream relationships.
> Treat missing/stale evidence as a gap. Model extraction requires explicit scope
> and cost approval. Historical evidence cannot validate the current diff.

Designate existing governing documents through `approvedIntentSources` path
patterns as described in [source authority setup](PROJECT-GUIDE.md#configure-source-authority-no-per-document-acceptance).
There is no separate document-acceptance interaction in the current toolkit.
Keep canonical product policy in its owner documents. This instruction connects
the agent to the workflow; it does not establish new business or CI rules.

## 4. Verify the connection and usage

Restart/reconnect the client after changing config or upgrading the server. Ask it
to list the Weftlet tools. Expect `impact.scan`, `graph.catalog`, `graph.fact`,
`graph.neighbors`, `graph.paths`, `graph.coverage`, `graph.compatibility` and
mapping inspection tools on the current baseline. Client naming prefixes vary.

With a saved graph, ask for this first call (substitute real paths and task):

```json
{
  "ownerDocument": "docs/product/owner.md",
  "task": "Change query normalization",
  "checklistItems": ["Retain documented input behavior", "Check downstream consumers"],
  "changedFiles": ["src/search.ts"],
  "maxFacts": 60,
  "maxDepth": 3
}
```

That is `impact.scan` input, not an MCP registration file. Inspect the actual tool
call/result: snapshot ID/commit, evidence state, cited intent/contracts, code/tests,
gaps and continuation. Ask the agent to follow one exact relevant node with
`graph.neighbors` in the same snapshot and read the cited source before editing.
A skill appearing in a list does not prove the agent used it.

If the result reports a missing snapshot, build or acquire one explicitly. If it
is stale, it can inform investigation but cannot satisfy a final gate. If the
server is absent, check absolute paths, Node 24+, config validation and client
stderr; reproduce the query with the CLI. The server never hydrates implicitly.

## What to do with non-governing or conflicting results

Follow the [evidence decision guide](EVIDENCE-DECISIONS.md). Reference/draft sources
remain useful context, but do not silently become governing requirements. Agents
should report relevant unresolved decisions with exact citations in their task
response; MCP does not automatically log or open approval items. The guide covers
viewer inspection, source/config changes and explicit refresh. Update an existing
skill copy deliberately to receive this guidance; an npm upgrade alone does not
replace the project's installed skill file.

## Extraction versus development support

A development client only needs saved querying. For new semantic extraction,
0.9 uses Codex or a configured module. The 0.10.0 release scope adds Claude's
own login/API path and OpenCode API credentials without Codex. See
[provider configuration and qualification](../PROVIDERS.md). Do not install a
second CLI just to query a graph. MCP uses no Weftlet cloud key.

The server's protocol behavior is tested through fresh CLI/MCP consumer checks.
Generated registrations and launcher startup are also covered by deterministic tests.
These manual client profiles remain configuration examples; actual authenticated
Claude/OpenCode development sessions are not established by those tests. Codex
reference pages were checked for this guide; Claude's documentation site
returned HTTP 403. OpenCode 1.x was subsequently checked against its upstream
versioned guide. Real-client verification remains distinct from protocol checks.

## Use a self-hosted snapshot

Starting with 0.17.0, Weftlet supports a read-only MCP connection to a team's [Fuseki reader](HOSTED-FUSEKI.md) or [bundle reader](../VIEWER.md#serve-ci-evidence-from-another-machine). Install matching host and client toolkit packages. Choose the agent client's stdio server configuration and supply the following command and arguments, using the path to the installed executable:

```text
weftlet-mcp --graph-url https://graph.example.org --snapshot <saved-id> --content-digest <saved-content-digest>
```

The operator supplies the snapshot ID and optional **content digest** from the export receipt. The host separately uses the **manifest SHA-256** to verify the bundle. For authenticated HTTPS, pass `WEFTLET_VIEWER_TOKEN` to the MCP process using your agent's secret/environment configuration. Keep the credential out of command arguments and committed config. For an SSH tunnel, use the forwarded loopback HTTP URL.

For parallel CI reviews, the [shared reader option](HOSTED-FUSEKI.md#share-one-reader-across-pull-requests)
lets multiple MCP processes use one URL with different snapshot pins. Supply each job's
exact snapshot ID and content digest from the trusted producer. Keep the pin unchanged
throughout the review, including continuation pages.

Start with `impact.scan` for a task or changed file. Inspect a cited assertion with `graph.fact`, discover entry points with `graph.catalog`, then follow `graph.neighbors` and `graph.paths`. Each call defaults to the configured snapshot ID. Continuation tokens keep the original query and snapshot constraints. If the host is unreachable, the agent receives a tool error and can retry that same query when connectivity returns. This process reads saved evidence; current checkout and current-diff validation belong to the source project. Ordinary project MCP registration still uses `weftlet-mcp` without hosted arguments.
