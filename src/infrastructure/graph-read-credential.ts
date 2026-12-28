/** Shared by the self-hosted listener and its stdio client. Diagnostics never include credential bytes. */
export function graphReadCredential(token: string | undefined): string {
  if (!token || !/^[\x21-\x7e]{32,256}$/.test(token)) {
    throw Error('Set WEFTLET_VIEWER_TOKEN to a 32–256 character printable ASCII secret for this deployment');
  }
  return token;
}

export function graphReadUrl(base: string) {
  const baseUrl = new URL(base);
  if (baseUrl.protocol !== 'https:' && !(baseUrl.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname))) {
    throw Error('Use HTTPS or a loopback URL for graph access');
  }
  if (baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) throw Error('Graph service URL must omit credentials, query and fragment');
  return baseUrl;
}
