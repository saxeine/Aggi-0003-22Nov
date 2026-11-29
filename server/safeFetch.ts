/** Fetch user-supplied remote URLs without allowing DNS rebinding, private
 * addresses or redirects. The lookup used by the actual socket is checked. */
import { lookup } from 'node:dns';
import { isIP } from 'node:net';
import { Agent } from 'undici';
import ipaddr from 'ipaddr.js';

export function isPublicAddress(address: string): boolean {
  try { return ipaddr.process(address).range() === 'unicast'; } catch { return false; }
}

const agent = new Agent({ connect: {
  lookup(hostname, options, callback) {
    lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
      if (err) return callback(err, '', 0);
      if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
        return callback(new Error('Blocked private or non-public destination'), '', 0);
      }
      // Select only addresses verified for this connection. Do not re-resolve.
      const matches = options.family ? addresses.filter(a => a.family === options.family) : addresses;
      if (!matches.length) return callback(new Error('No permitted address'), '', 0);
      if (options.all) return (callback as any)(null, matches);
      return callback(null, matches[0].address, matches[0].family);
    });
  },
} });

export async function safeFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid remote URL');
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(hostname) && !isPublicAddress(hostname)) throw new Error('Blocked private or non-public destination');
  return fetch(url.toString(), { ...init, redirect: 'error', dispatcher: agent } as RequestInit);
}
