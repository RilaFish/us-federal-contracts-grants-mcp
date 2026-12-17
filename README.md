# US Federal Contracts & Grants MCP Server (SAM.gov + Grants.gov)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-rilafish-us-federal-contracts-grants-mcp-d2ea60f6/badge.svg)](https://www.tensorblock.co/mcp/servers/github-rilafish-us-federal-contracts-grants-mcp-d2ea60f6)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >=18](https://img.shields.io/badge/Node.js-%3E%3D18-339933.svg)](https://nodejs.org/)
[![MCP Compatible](https://img.shields.io/badge/MCP-Streamable%20HTTP%20%26%20Stdio-7c3aed.svg)](https://modelcontextprotocol.io/)
[![Apify Store](https://img.shields.io/badge/Apify%20Actor-Live-00d1b2.svg)](https://apify.com/rilafish/us-federal-contracts-grants-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/RilaFish/us-federal-contracts-grants-mcp/badge)](https://glama.ai/mcp/servers/RilaFish/us-federal-contracts-grants-mcp)

Connect **Claude Desktop, Cursor, Claude Code, Windsurf, n8n, or any MCP client** to live US federal contract solicitations (**SAM.gov**) and federal funding opportunities (**Grants.gov**) in one unified, LLM-ready schema.

- **Hosted Apify Actor**: <https://apify.com/rilafish/us-federal-contracts-grants-mcp>
- **1-Click Hosted MCP Endpoint**: `https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp`
- **Zero SAM.gov / Grants.gov API Keys Required** — bring only a free Apify API token
- **Contracting Officer Enrichment** — structured points of contact + extracted `.gov` / `.mil` emails + attachments
- **GovCon Filters Built In** — NAICS, PSC, small business set-asides (`SBA`, `8A`, `SDVOSBC`, `WOSB`, `HUBZone`), notice types, state, agency, recency, and incremental `onlyNew` deduplication
- **Transparent Pay-Per-Event Pricing** — `$2.50 / 1,000 opportunities` (`$0.0025` each), `$0` on empty runs or skipped duplicates

![US Federal Contracts and Grants MCP Preview](https://rilafish.github.io/assets/previews/us-federal-contracts-grants-mcp-preview.png)

---

## Quick Start: 1-Click Hosted MCP (Recommended)

Get an Apify API token from [Apify Console -> Integrations](https://console.apify.com/account/integrations), then drop this config into your MCP client.

### Claude Desktop

Add to `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "us-federal-contracts-grants": {
      "url": "https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json` in your project or `~/.cursor/mcp.json` globally (see [`mcp-config.example.json`](./mcp-config.example.json)):

```json
{
  "mcpServers": {
    "apify-us-federal-contracts-grants": {
      "url": "https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Claude Code

Register via CLI:

```bash
claude mcp add --transport http us-federal-contracts-grants \
  "https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp" \
  --header "Authorization: Bearer YOUR_APIFY_TOKEN"
```

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "us-federal-contracts-grants": {
      "serverUrl": "https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Example Prompts to Try

- *"Find 10 active SAM.gov and Grants.gov opportunities related to software AI posted in the last 7 days, rank them by days until deadline, and extract every contracting officer `.gov`/`.mil` email."*
- *"Search SAM.gov for NAICS 541511 and 541512 opportunities set aside for 8(a) or SDVOSB businesses in Virginia."*
- *"Find active and forecasted NIH and NSF grants for biomedical AI or scientific software and list their award ceilings and CFDA numbers."*

---

## Local Stdio MCP Server & CLI (`bin/cli.mjs`)

Prefer a local zero-dependency **stdio** MCP server (or Docker container) that exposes the `search_federal_opportunities` tool over JSON-RPC 2.0?

### Run via `npx` Directly from GitHub (Zero Clone)

```bash
export APIFY_TOKEN="YOUR_APIFY_TOKEN"
npx -y github:RilaFish/us-federal-contracts-grants-mcp --search "cybersecurity" --naics 541511,541512 --set-aside SBA,8A --max-items 10
```

Configure any stdio MCP client (Claude Desktop, Cursor, Windsurf, Inspector) using `npx`:

```json
{
  "mcpServers": {
    "us-federal-contracts-grants-stdio": {
      "command": "npx",
      "args": ["-y", "github:RilaFish/us-federal-contracts-grants-mcp", "--mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Run Locally via Node.js (>= 18)

```bash
git clone https://github.com/RilaFish/us-federal-contracts-grants-mcp.git
cd us-federal-contracts-grants-mcp

# Verify help & local stdio MCP tests (no API token needed for tests)
node bin/cli.mjs --help
npm test
```

Configure any stdio MCP client (Claude Desktop, Cursor, Windsurf, Inspector):

```json
{
  "mcpServers": {
    "us-federal-contracts-grants-stdio": {
      "command": "node",
      "args": ["/path/to/us-federal-contracts-grants-mcp/bin/cli.mjs", "--mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Run via Docker

```bash
docker build -t us-federal-contracts-grants-mcp .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_TOKEN" us-federal-contracts-grants-mcp
```

### Run Ad-Hoc CLI Searches

```bash
export APIFY_TOKEN="YOUR_APIFY_TOKEN"
node bin/cli.mjs --search "cybersecurity" --naics 541511,541512 --set-aside SBA,8A --max-items 10
```

Add `--json` to pipe structured JSON directly into `jq` or downstream scripts.

---

## Automated Daily RFP Alerts in n8n & Node.js

### 1. Importable n8n Workflow (Slack / CRM Alerts)

Import [`examples/n8n-daily-rfp-alert-workflow.json`](./examples/n8n-daily-rfp-alert-workflow.json) into n8n:

1. Runs every weekday at **8:00 AM**.
2. Calls the hosted Actor with `onlyNew: true` and `postedWithinDays: 3`, persisting seen opportunity fingerprints in an Apify Key-Value Store so you **never receive duplicate alerts** and **only pay for brand-new opportunities**.
3. Formats each RFP or grant with title, agency, set-aside, days until deadline, `.gov`/`.mil` emails, and direct SAM.gov / Grants.gov link, then posts to Slack.

### 2. Node.js Programmatic Client

See [`examples/fetch_govcon_leads.mjs`](./examples/fetch_govcon_leads.mjs):

```bash
export APIFY_TOKEN="YOUR_APIFY_TOKEN"
export GOVCON_ACTOR_ID="rilafish~us-federal-contracts-grants-mcp"
node examples/fetch_govcon_leads.mjs
```

---

## Sample Unified JSON Output

Both **SAM.gov** contract solicitations and **Grants.gov** funding notices return the exact same normalized schema.

### SAM.gov Contract Solicitation (DOD / Navy)

```json
{
  "source": "sam.gov",
  "opportunityId": "37683658e45a48909b4bad6c496e28e7",
  "solicitationNumber": "N0010427RNA95",
  "title": "AI-Assisted Cloud Platform Modernization Services",
  "noticeType": "Solicitation",
  "status": "active",
  "agency": "DEPT OF DEFENSE",
  "subAgency": "DEPT OF THE NAVY / NAVSUP",
  "postedDate": "2026-12-12T12:23:20.000Z",
  "modifiedDate": "2026-12-12T12:23:20.000Z",
  "responseDeadline": "2027-01-26T04:00:00.000Z",
  "daysUntilDeadline": 45,
  "naicsCodes": ["541511", "541512"],
  "pscCode": "D302",
  "cfdaNumbers": [],
  "setAside": "SBA — Total Small Business Set-Aside (FAR 19.5)",
  "placeOfPerformance": {
    "city": "Arlington",
    "state": "VA",
    "zip": "22201",
    "country": "USA"
  },
  "contacts": [
    {
      "fullName": "Jane Doe",
      "email": "jane.doe.civ@us.navy.mil",
      "phone": "703-555-0199",
      "title": "Contracting Officer",
      "type": "primary"
    }
  ],
  "extractedEmails": ["jane.doe.civ@us.navy.mil"],
  "attachments": [
    {
      "name": "Statement_of_Work.pdf",
      "type": "file",
      "url": "https://sam.gov/api/prod/opps/v3/opportunities/resources/files/example",
      "postedDate": "2026-12-12T12:23:20.000Z",
      "accessLevel": "public"
    }
  ],
  "awardCeiling": null,
  "awardFloor": null,
  "descriptionMarkdown": "The Department of the Navy seeks small business contractors for AI-assisted cloud modernization...",
  "uiLink": "https://sam.gov/opp/37683658e45a48909b4bad6c496e28e7/view",
  "scrapedAt": "2026-12-13T02:40:00.000Z"
}
```

### Grants.gov Federal Grant Notice (NIH / HHS)

```json
{
  "source": "grants.gov",
  "opportunityId": "358412",
  "solicitationNumber": "PAR-27-104",
  "title": "Biomedical Data Science and AI-Driven Clinical Software Tools (R01 Clinical Trial Optional)",
  "noticeType": "Grant",
  "status": "posted",
  "agency": "Department of Health and Human Services",
  "subAgency": "National Institutes of Health",
  "postedDate": "2026-12-10T00:00:00.000Z",
  "modifiedDate": "2026-12-11T15:10:00.000Z",
  "responseDeadline": "2027-02-05T23:59:59.000Z",
  "daysUntilDeadline": 54,
  "naicsCodes": [],
  "pscCode": null,
  "cfdaNumbers": ["93.859", "93.310"],
  "setAside": null,
  "placeOfPerformance": null,
  "contacts": [
    {
      "fullName": "NIH Grants Information",
      "email": "grantsinfo@nih.gov",
      "phone": "301-435-0714",
      "title": "Agency Contact",
      "type": "primary"
    }
  ],
  "extractedEmails": ["grantsinfo@nih.gov"],
  "attachments": [],
  "awardCeiling": 500000,
  "awardFloor": 150000,
  "descriptionMarkdown": "This Notice of Funding Opportunity (NOFO) supports development of open-source AI and biomedical data science software...",
  "uiLink": "https://www.grants.gov/search-results-detail/358412",
  "scrapedAt": "2026-12-13T02:40:00.000Z"
}
```

---

## Hosted Backend & Pricing

This open-source repository provides the MCP connector, local stdio JSON-RPC proxy, CLI, Docker image, and automation templates. Live upstream ingestion, normalization, contact extraction, and incremental KV state are powered by the hosted Apify Actor:

- **Apify Store Page**: <https://apify.com/rilafish/us-federal-contracts-grants-mcp>
- **Pay-Per-Event Rate**: `$0.0025` per delivered opportunity (`$2.50 / 1,000 opportunities`)
- **Zero Wasted Spend**: `$0.00` on 0 matching results or duplicates skipped by `onlyNew: true`

---

## Try Online on Glama

View this server on the [Glama MCP Directory](https://glama.ai/mcp/servers/RilaFish/us-federal-contracts-grants-mcp) where you can:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Related B2B MCP Servers & Data Tools

| Product | Pricing | Apify Store | GitHub MCP Repo | Hosted MCP |
| --- | --- | --- | --- | --- |
| **US Federal Contracts & Grants MCP (SAM.gov + Grants.gov)** | `$2.50 / 1K opportunities` | [Apify Store](https://apify.com/rilafish/us-federal-contracts-grants-mcp) | [GitHub](https://github.com/RilaFish/us-federal-contracts-grants-mcp) | `https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp` |
| **Apple Podcasts Leads & Host Emails MCP** | `$4.00 / 1K verified leads` | [Apify Store](https://apify.com/rilafish/apple-podcasts-leads-mcp) | [GitHub](https://github.com/RilaFish/apple-podcasts-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp` |
| **UK Companies House KYB, Directors & Beneficial Owners MCP** | `$3.00 / 1K enriched companies` | [Apify Store](https://apify.com/rilafish/uk-companies-house-leads-mcp) | [GitHub](https://github.com/RilaFish/uk-companies-house-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/uk-companies-house-leads-mcp` |
| **Shopify App Store Scraper — Pricing, Emails & Reviews MCP** | `$3.50 / 1K records` | [Apify Store](https://apify.com/rilafish/shopify-app-store-leads-mcp) | [GitHub](https://github.com/RilaFish/shopify-app-store-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/shopify-app-store-leads-mcp` |
| **Academic Research, PubMed, arXiv & OpenAlex Papers MCP** | `$2.00 / 1K papers` | [Apify Store](https://apify.com/rilafish/academic-research-papers-mcp) | [GitHub](https://github.com/RilaFish/academic-research-papers-mcp) | `https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp` |
| **Google Patents & Prior-Art Claims MCP** | `$5.00 / 1K patents` | [Apify Store](https://apify.com/rilafish/google-patents-prior-art-mcp) | [GitHub](https://github.com/RilaFish/google-patents-prior-art-mcp) | `https://mcp.apify.com/?actors=rilafish/google-patents-prior-art-mcp` |
| **SEC Form D Startup Funding & VC Deal Leads MCP** | `$4.00 / 1K filings` | [Apify Store](https://apify.com/rilafish/sec-form-d-funding-leads-mcp) | [GitHub](https://github.com/RilaFish/sec-form-d-funding-leads-mcp) | `https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp` |

Explore all 7 RilaFish MCP servers and the interactive 1-click MCP config generator at **[rilafish.github.io](https://rilafish.github.io/)**.

---

## License

MIT — see [`LICENSE`](./LICENSE).
