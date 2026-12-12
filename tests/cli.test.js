import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, '..', 'bin', 'cli.mjs');

test('CLI --help exits 0 and prints usage documentation', () => {
    const result = spawnSync(process.execPath, [CLI_PATH, '--help'], {
        encoding: 'utf8',
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /us-federal-contracts-grants-mcp/);
    assert.match(result.stdout, /--mcp/);
    assert.match(result.stdout, /--search/);
    assert.match(result.stdout, /APIFY_TOKEN/);
});

test('MCP stdio server handles initialize, ping, tools/list, and missing-token tools/call cleanly', async () => {
    const childEnv = { ...process.env };
    delete childEnv.APIFY_TOKEN;

    const child = spawn(process.execPath, [CLI_PATH, '--mcp'], {
        env: childEnv,
        stdio: ['pipe', 'pipe', 'pipe'],
    });

    const requests = [
        {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: { name: 'test-client', version: '0.1.0' },
            },
        },
        {
            jsonrpc: '2.0',
            method: 'notifications/initialized',
        },
        {
            jsonrpc: '2.0',
            id: 2,
            method: 'ping',
        },
        {
            jsonrpc: '2.0',
            id: 3,
            method: 'tools/list',
        },
        {
            jsonrpc: '2.0',
            id: 4,
            method: 'tools/call',
            params: {
                name: 'search_federal_opportunities',
                arguments: { keywords: 'cybersecurity', maxItems: 2 },
            },
        },
    ];

    const stdoutChunks = [];
    const stderrChunks = [];
    child.stdout.on('data', (chunk) => stdoutChunks.push(chunk.toString('utf8')));
    child.stderr.on('data', (chunk) => stderrChunks.push(chunk.toString('utf8')));

    for (const req of requests) {
        child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();

    const exitCode = await new Promise((resolve, reject) => {
        child.on('error', reject);
        child.on('close', resolve);
    });

    assert.equal(exitCode, 0, `Expected exit 0, stderr: ${stderrChunks.join('')}`);

    const lines = stdoutChunks
        .join('')
        .trim()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => JSON.parse(line));

    assert.equal(lines.length, 4);

    // 1. initialize
    const initResp = lines.find((m) => m.id === 1);
    assert.equal(initResp.jsonrpc, '2.0');
    assert.equal(initResp.result.protocolVersion, '2024-11-05');
    assert.equal(initResp.result.serverInfo.name, 'us-federal-contracts-grants-mcp');
    assert.ok(initResp.result.capabilities.tools);

    // 2. ping
    const pingResp = lines.find((m) => m.id === 2);
    assert.deepEqual(pingResp.result, {});

    // 3. tools/list
    const listResp = lines.find((m) => m.id === 3);
    assert.ok(Array.isArray(listResp.result.tools));
    assert.equal(listResp.result.tools.length, 1);
    const tool = listResp.result.tools[0];
    assert.equal(tool.name, 'search_federal_opportunities');
    assert.equal(tool.inputSchema.type, 'object');
    assert.ok(tool.inputSchema.properties.keywords);
    assert.ok(tool.inputSchema.properties.naicsCodes);
    assert.ok(tool.inputSchema.properties.setAside);
    assert.ok(tool.inputSchema.properties.onlyNew);

    // 4. tools/call without APIFY_TOKEN returns structured MCP tool error
    const callResp = lines.find((m) => m.id === 4);
    assert.equal(callResp.result.isError, true);
    assert.match(callResp.result.content[0].text, /APIFY_TOKEN/);
});
