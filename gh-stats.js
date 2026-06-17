#!/usr/bin/env node
// Usage: node gh-stats.js <owner/repo>
// Example: node gh-stats.js kobanorjr/my-first-repo

const [, , target] = process.argv;

if (!target || !target.includes('/')) {
  console.error('Usage: node gh-stats.js <owner/repo>');
  process.exit(1);
}

async function fetchJSON(url, token) {
  const headers = { 'User-Agent': 'gh-stats-cli' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API error ${res.status}: ${res.statusText}`);
  return res.json();
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  const base = `https://api.github.com/repos/${target}`;

  const [repo, languages] = await Promise.all([
    fetchJSON(base, token),
    fetchJSON(`${base}/languages`, token),
  ]);

  const totalBytes = Object.values(languages).reduce((a, b) => a + b, 0);
  const langBar = Object.entries(languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([lang, bytes]) => `  ${lang.padEnd(20)} ${((bytes / totalBytes) * 100).toFixed(1)}%`)
    .join('\n');

  const created = new Date(repo.created_at).toLocaleDateString();
  const updated = new Date(repo.updated_at).toLocaleDateString();

  console.log(`
${repo.full_name}
${'─'.repeat(repo.full_name.length)}
${repo.description || '(no description)'}

  Stars       ${repo.stargazers_count}
  Forks       ${repo.forks_count}
  Open issues ${repo.open_issues_count}
  Watchers    ${repo.watchers_count}
  Default br  ${repo.default_branch}
  Created     ${created}
  Updated     ${updated}
  License     ${repo.license?.name ?? 'none'}

Languages:
${langBar || '  (none detected)'}

  ${repo.html_url}
`);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
