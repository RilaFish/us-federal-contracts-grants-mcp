/**
 * Fetch live US Federal Contracts (SAM.gov) and Federal Grants (Grants.gov)
 * using the Apify synchronous run-and-get-dataset-items endpoint (Node >= 18).
 *
 * Usage:
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" \
 *   GOVCON_ACTOR_ID="rilafish~us-federal-contracts-grants-mcp" \
 *   node examples/fetch_govcon_leads.mjs
 */

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const ACTOR_ID = process.env.GOVCON_ACTOR_ID || 'rilafish~us-federal-contracts-grants-mcp';

if (!APIFY_TOKEN) {
    console.error('Missing APIFY_TOKEN environment variable.');
    process.exit(1);
}

const input = {
    sources: ['sam.gov', 'grants.gov'],
    keywords: 'software AI',
    naicsCodes: ['541511', '541512'],
    postedWithinDays: 14,
    maxItems: 10,
    includeFullDetails: true,
    onlyNew: false,
};

const url = `https://api.apify.com/v2/acts/${encodeURIComponent(ACTOR_ID)}/run-sync-get-dataset-items`;

console.log(`Querying ${ACTOR_ID} for "${input.keywords}"...`);

const response = await fetch(url, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${APIFY_TOKEN}`,
    },
    body: JSON.stringify(input),
});

if (!response.ok) {
    const body = await response.text();
    console.error(`Apify API error (${response.status}): ${body}`);
    process.exit(1);
}

const opportunities = await response.json();
console.log(`Received ${opportunities.length} opportunities:\n`);

for (const opp of opportunities) {
    const deadline = opp.responseDeadline
        ? `${opp.responseDeadline.slice(0, 10)} (${opp.daysUntilDeadline}d left)`
        : 'TBD';
    const emails = opp.extractedEmails?.length ? opp.extractedEmails.join(', ') : 'None listed';
    console.log(`[${opp.source}] ${opp.title}`);
    console.log(`  Agency:   ${opp.agency || 'N/A'}${opp.subAgency ? ` / ${opp.subAgency}` : ''}`);
    console.log(`  Notice #: ${opp.solicitationNumber || opp.opportunityId} | Type: ${opp.noticeType}`);
    console.log(`  Deadline: ${deadline}`);
    console.log(`  Emails:   ${emails}`);
    console.log(`  Link:     ${opp.uiLink}\n`);
}
