/** HTTPS link in a settlement email. The site claims this path and hands it to the app. */
export function matchResultOpenUrl(websiteUrl: string, matchId: string): string {
  const base = websiteUrl.replace(/\/$/, '');
  return `${base}/matches/${encodeURIComponent(matchId)}/result`;
}
