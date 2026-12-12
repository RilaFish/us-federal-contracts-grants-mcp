#!/usr/bin/env node
/**
 * US Federal Contracts & Grants (SAM.gov + Grants.gov) CLI & Stdio MCP Server.
 *
 * Zero-dependency Node.js ESM wrapper around the hosted Apify Actor:
 * https://apify.com/rilafish/us-federal-contracts-grants-mcp
 *
 * Usage:
 *   node bin/cli.mjs --help
 *   node bin/cli.mjs --mcp
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --search "software AI" --max-items 5
 */

import readline from 'node:readline';

const SERVER_NAME = 'us-federal-contracts-grants-mcp';
const SERVER_VERSION = '1.0.0';
const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
const DEFAULT_ACTOR_ID = 'rilafish~us-federal-contracts-grants-mcp';
const APIFY_BASE_URL = 'https://api.apify.com/v2';

const SEARCH_TOOL_DEFINITION = {
    name: 'search_federal_opportunities',
    description:
        'Search live US federal contract solicitations (SAM.gov) and federal grant opportunities (Grants.gov). Returns unified, LLM-ready JSON with contracting officer contacts, extracted .gov/.mil emails, set-aside codes, deadlines, attachments, and Markdown descriptions.',
    inputSchema: {
        type: 'object',
        properties: {
            sources: {
                type: 'array',
                items: { type: 'string', enum: ['sam.gov', 'grants.gov'] },
                default: ['sam.gov', 'grants.gov'],
                description: 'Federal databases to query: "sam.gov" (contracts/RFPs), "grants.gov" (grants/NOFOs), or both.',
            },
            keywords: {
                type: 'string',
                description: 'Keywords or phrases matched in titles and descriptions (e.g. "software AI", "cybersecurity", "SBIR").',
            },
            naicsCodes: {
                type: 'array',
                items: { type: 'string' },
                description: 'SAM.gov 6-digit NAICS industry codes (e.g. ["541511", "541512"]).',
            },
            pscCodes: {
                type: 'array',
                items: { type: 'string' },
                description: 'SAM.gov Product/Service Codes (e.g. ["D302", "R425"]).',
            },
            setAside: {
                type: 'array',
                items: { type: 'string' },
                description: 'SAM.gov small business set-aside codes (SBA, 8A, SDVOSBC, WOSB, EDWOSB, HZC, VSA).',
            },
            noticeTypes: {
                type: 'array',
                items: { type: 'string' },
                description: 'SAM.gov notice codes: o (Solicitation), p (Presolicitation), k (Combined), r (Sources Sought), s (Special Notice), a (Award).',
            },
            state: {
                type: 'string',
                description: '2-letter US state abbreviation for SAM.gov place of performance (e.g. "VA", "MD", "TX").',
            },
            agency: {
                type: 'string',
                description: 'Agency filter: Grants.gov code (e.g. "DOD", "HHS", "NSF") or SAM.gov agency name substring (e.g. "NAVY").',
            },
            grantsStatuses: {
                type: 'array',
                items: { type: 'string', enum: ['posted', 'forecasted', 'closed', 'archived'] },
                default: ['posted', 'forecasted'],
                description: 'Grants.gov opportunity statuses to include.',
            },
            fundingCategories: {
                type: 'array',
                items: { type: 'string' },
                description: 'Grants.gov funding category codes (e.g. "ST", "HL", "ED", "EN").',
            },
            activeOnly: {
                type: 'boolean',
                default: true,
                description: 'When true, only return active SAM.gov notices.',
            },
            postedWithinDays: {
                type: 'integer',
                minimum: 1,
                maximum: 365,
                description: 'Only return opportunities posted or modified within the last N days.',
            },
            maxItems: {
                type: 'integer',
                minimum: 1,
                maximum: 2000,
                default: 10,
                description: 'Maximum total opportunities to return across selected sources.',
            },
            includeFullDetails: {
                type: 'boolean',
                default: true,
                description: 'Fetch full opportunity details, contracting officer contacts, extracted .gov/.mil emails, attachments, and Markdown descriptions.',
            },
            maxDescriptionChars: {
                type: 'integer',
                minimum: 200,
                maximum: 50000,
                default: 4000,
                description: 'Maximum character length of descriptionMarkdown per opportunity.',
            },
            onlyNew: {
                type: 'boolean',
                default: false,
                description: 'Incremental monitoring mode: skip previously seen source:opportunityId:modifiedDate records.',
            },
            stateStoreName: {
                type: 'string',
                default: 'govcon-opportunity-state',
                description: 'Apify Key-Value Store name for persisting seen fingerprints when onlyNew is true.',
            },
        },
        additionalProperties: false,
    },
};

function printHelp() {
    process.stdout.write(`us-federal-contracts-grants-mcp v${SERVER_VERSION}
MCP Server & CLI for US Federal Contracts (SAM.gov) & Grants (Grants.gov)
Hosted Apify Actor: https://apify.com/rilafish/us-federal-contracts-grants-mcp

USAGE:
  govcon-mcp --mcp
  govcon-mcp --search "<keywords>" [options]
  govcon-mcp --help
  govcon-mcp --version

MODES:
  --mcp                      Run as a JSON-RPC 2.0 MCP server over stdio
  --search <keywords>        Run a live SAM.gov + Grants.gov search from the CLI
  -h, --help                 Show this help message and exit
  -v, --version              Print version and exit

SEARCH OPTIONS:
  --sources <csv>            Comma-separated sources (default: sam.gov,grants.gov)
  --naics <csv>              Comma-separated 6-digit NAICS codes (e.g. 541511,541512)
  --psc <csv>                Comma-separated PSC codes (e.g. D302,R425)
  --set-aside <csv>          Comma-separated set-aside codes (e.g. SBA,8A,SDVOSBC)
  --notice-types <csv>       Comma-separated SAM.gov notice codes (o,p,k,r,s,a)
  --state <ST>               2-letter US state code (e.g. VA, MD, TX)
  --agency <value>           Federal agency code or substring (e.g. DOD, HHS, NAVY)
  --posted-within-days <N>   Only return items posted/modified in the last N days
  --max-items <N>            Maximum total opportunities to return (default: 10)
  --no-details               Skip full detail & contact enrichment
  --only-new                 Incremental mode (skip previously seen opportunities)
  --state-store <name>       Key-Value Store name for --only-new state
  --json                     Output raw JSON array instead of formatted summary

ENVIRONMENT:
  APIFY_TOKEN                Required for --search and MCP tools/call
                             Get a token at https://console.apify.com/account/integrations
  GOVCON_ACTOR_ID            Optional Actor override (default: ${DEFAULT_ACTOR_ID})

HOSTED MCP URL (Zero local install):
  https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp
`);
}

function splitCsv(value) {
    return String(value)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
}

function parseIntArg(flag, value) {
    const num = Number.parseInt(value, 10);
    if (!Number.isFinite(num) || num <= 0) {
        throw new Error(`Invalid positive integer for ${flag}: ${value}`);
    }
    return num;
}

function getActorId() {
    return process.env.GOVCON_ACTOR_ID || DEFAULT_ACTOR_ID;
}

async function callApifyActor(input) {
    const token = process.env.APIFY_TOKEN;
    if (!token) {
        throw new Error(
            'Missing APIFY_TOKEN environment variable. Create a free token at https://console.apify.com/account/integrations and set APIFY_TOKEN.'
        );
    }

    const actorId = getActorId();
    const url = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
    });

    if (!response.ok) {
        const body = (await response.text()).slice(0, 500);
        throw new Error(`Apify API error (${response.status}): ${body}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
}

function formatOpportunities(opportunities) {
    if (!opportunities.length) {
        return 'No matching opportunities found.\n';
    }

    const lines = [`Found ${opportunities.length} opportunities:\n`];
    for (const opp of opportunities) {
        const deadline = opp.responseDeadline
            ? `${String(opp.responseDeadline).slice(0, 10)}${opp.daysUntilDeadline != null ? ` (${opp.daysUntilDeadline}d left)` : ''}`
            : 'TBD';
        const emails = Array.isArray(opp.extractedEmails) && opp.extractedEmails.length
            ? opp.extractedEmails.join(', ')
            : 'None listed';
        lines.push(`[${opp.source || 'federal'}] ${opp.title || 'Untitled'}`);
        lines.push(`  Agency:   ${opp.agency || 'N/A'}${opp.subAgency ? ` / ${opp.subAgency}` : ''}`);
        lines.push(`  Notice #: ${opp.solicitationNumber || opp.opportunityId || 'N/A'} | Type: ${opp.noticeType || 'N/A'}`);
        if (opp.setAside) {
            lines.push(`  SetAside: ${opp.setAside}`);
        }
        lines.push(`  Deadline: ${deadline}`);
        lines.push(`  Emails:   ${emails}`);
        lines.push(`  Link:     ${opp.uiLink || 'N/A'}\n`);
    }
    return lines.join('\n');
}

function writeJsonRpc(message) {
    process.stdout.write(`${JSON.stringify(message)}\n`);
}

function writeJsonRpcResult(id, result) {
    writeJsonRpc({ jsonrpc: '2.0', id, result });
}

function writeJsonRpcError(id, code, message, data) {
    const error = data === undefined ? { code, message } : { code, message, data };
    writeJsonRpc({ jsonrpc: '2.0', id: id ?? null, error });
}

async function handleJsonRpcMessage(msg) {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
        if (msg && Object.prototype.hasOwnProperty.call(msg, 'id')) {
            writeJsonRpcError(msg.id, -32600, 'Invalid Request');
        }
        return;
    }

    const { id, method, params } = msg;
    const isNotification = id === undefined;

    if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
        return;
    }

    if (method === 'initialize') {
        const clientVersion = typeof params?.protocolVersion === 'string' && params.protocolVersion
            ? params.protocolVersion
            : DEFAULT_PROTOCOL_VERSION;
        writeJsonRpcResult(id, {
            protocolVersion: clientVersion,
            capabilities: {
                tools: {},
            },
            serverInfo: {
                name: SERVER_NAME,
                version: SERVER_VERSION,
            },
        });
        return;
    }

    if (method === 'ping') {
        if (!isNotification) {
            writeJsonRpcResult(id, {});
        }
        return;
    }

    if (method === 'tools/list') {
        writeJsonRpcResult(id, {
            tools: [SEARCH_TOOL_DEFINITION],
        });
        return;
    }

    if (method === 'tools/call') {
        const toolName = params?.name;
        const toolArgs = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};

        if (toolName !== SEARCH_TOOL_DEFINITION.name) {
            writeJsonRpcError(id, -32602, `Unknown tool: ${String(toolName)}`);
            return;
        }

        const actorInput = {
            sources: Array.isArray(toolArgs.sources) && toolArgs.sources.length ? toolArgs.sources : ['sam.gov', 'grants.gov'],
            maxItems: typeof toolArgs.maxItems === 'number' ? toolArgs.maxItems : 10,
            includeFullDetails: toolArgs.includeFullDetails !== undefined ? Boolean(toolArgs.includeFullDetails) : true,
            ...toolArgs,
        };

        try {
            const items = await callApifyActor(actorInput);
            writeJsonRpcResult(id, {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify(
                            {
                                count: items.length,
                                actor: getActorId(),
                                opportunities: items,
                            },
                            null,
                            2
                        ),
                    },
                ],
            });
        } catch (err) {
            writeJsonRpcResult(id, {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: err instanceof Error ? err.message : String(err),
                    },
                ],
            });
        }
        return;
    }

    if (!isNotification) {
        writeJsonRpcError(id, -32601, `Method not found: ${method}`);
    }
}

function runMcpStdioServer() {
    const rl = readline.createInterface({
        input: process.stdin,
        crlfDelay: Infinity,
    });

    let queue = Promise.resolve();

    rl.on('line', (line) => {
        const trimmed = line.trim();
        if (!trimmed) {
            return;
        }
        queue = queue.then(async () => {
            let parsed;
            try {
                parsed = JSON.parse(trimmed);
            } catch (err) {
                writeJsonRpcError(null, -32700, 'Parse error', err instanceof Error ? err.message : String(err));
                return;
            }
            await handleJsonRpcMessage(parsed);
        });
    });

    rl.on('close', () => {
        queue.finally(() => process.exit(0));
    });
}

async function runCliSearch(args) {
    const input = {
        sources: ['sam.gov', 'grants.gov'],
        maxItems: 10,
        includeFullDetails: true,
        onlyNew: false,
    };
    let outputJson = false;

    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        const next = () => {
            if (i + 1 >= args.length) {
                throw new Error(`Missing value for ${arg}`);
            }
            i += 1;
            return args[i];
        };

        if (arg === '--search') {
            input.keywords = next();
        } else if (arg === '--sources') {
            input.sources = splitCsv(next());
        } else if (arg === '--naics') {
            input.naicsCodes = splitCsv(next());
        } else if (arg === '--psc') {
            input.pscCodes = splitCsv(next());
        } else if (arg === '--set-aside') {
            input.setAside = splitCsv(next());
        } else if (arg === '--notice-types') {
            input.noticeTypes = splitCsv(next());
        } else if (arg === '--state') {
            input.state = next();
        } else if (arg === '--agency') {
            input.agency = next();
        } else if (arg === '--posted-within-days') {
            input.postedWithinDays = parseIntArg(arg, next());
        } else if (arg === '--max-items') {
            input.maxItems = parseIntArg(arg, next());
        } else if (arg === '--no-details') {
            input.includeFullDetails = false;
        } else if (arg === '--only-new') {
            input.onlyNew = true;
        } else if (arg === '--state-store') {
            input.stateStoreName = next();
        } else if (arg === '--json') {
            outputJson = true;
        } else {
            throw new Error(`Unknown option: ${arg}`);
        }
    }

    const opportunities = await callApifyActor(input);
    if (outputJson) {
        process.stdout.write(`${JSON.stringify(opportunities, null, 2)}\n`);
    } else {
        process.stdout.write(formatOpportunities(opportunities));
    }
}

async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
        printHelp();
        return;
    }

    if (args.includes('--version') || args.includes('-v')) {
        process.stdout.write(`${SERVER_VERSION}\n`);
        return;
    }

    if (args.includes('--mcp')) {
        runMcpStdioServer();
        return;
    }

    if (args.includes('--search')) {
        await runCliSearch(args);
        return;
    }

    process.stderr.write(`Unknown arguments: ${args.join(' ')}\nRun with --help for usage.\n`);
    process.exit(1);
}

main().catch((err) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
});
