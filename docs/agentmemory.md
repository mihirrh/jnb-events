# Agentmemory

This repository includes Agentmemory's shared agent skills in `.agents/skills/`, pinned by `skills-lock.json`. The memory server itself is installed per machine; it is not part of the Astro site or Cloudflare deployment.

## Local setup

Requirements: Node.js 20 or newer, npm/npx, `curl`, `sh`, and `tar`. Start the local server with:

```bash
npx -y @agentmemory/agentmemory@latest
```

The server stores its data under the platform's user data directory (Linux defaults to `~/.local/share/agentmemory`). Keep that directory and the generated secret private. Default ports are REST/MCP `3111`, viewer `3113`, and engine `49134`. The default setup uses local BM25 search without an API key; semantic embeddings and LLM features are optional.

## Connect an agent

For Codex:

```bash
npx -y @agentmemory/agentmemory@latest connect codex --with-hooks
```

Restart Codex to load the MCP connection. On Codex Desktop, approve the installed hooks when prompted by the Codex CLI; until trusted, automatic session capture remains inactive. The project skills are installed in `.agents/skills/`.

Claude Code has a supported Agentmemory connector and plugin hooks. Other MCP-capable agents can share the same local store by configuring their MCP client to connect to Agentmemory; each agent must be connected separately. MCP access provides memory tools, while automatic capture depends on that agent's own plugin or hooks support.

For another supported agent or further setup and troubleshooting, see the [Agentmemory installation guide](https://raw.githubusercontent.com/rohitg00/agentmemory/main/INSTALL_FOR_AGENTS.md) and [IBM Bob MCP configuration](https://bob.ibm.com/docs/ide/configuration/mcp/mcp-in-bob).

## Check status

```bash
npx -y @agentmemory/agentmemory@latest status
curl -fsS http://localhost:3111/agentmemory/livez
```

Open `http://localhost:3113` to view captured sessions and memories. Stop the service with `npx -y @agentmemory/agentmemory@latest stop`.
