/** Cloudflare Access-ի կարգավորումը և բանալիները (JWKS)՝ ադմինի token-ը ստուգելու համար։ */

import { env } from "cloudflare:workers";
import { createRemoteJWKSet } from "jose";

type AdminEnvironment = Env & {
  CF_ACCESS_AUD?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
};

const jwksByIssuer = new Map<
  string,
  ReturnType<typeof createRemoteJWKSet>
>();

export function getAccessConfiguration() {
  const { CF_ACCESS_AUD, CF_ACCESS_TEAM_DOMAIN } = env as AdminEnvironment;

  if (!CF_ACCESS_AUD || !CF_ACCESS_TEAM_DOMAIN) {
    return null;
  }

  try {
    const teamDomain = new URL(CF_ACCESS_TEAM_DOMAIN);
    const isCloudflareAccessDomain =
      teamDomain.protocol === "https:" &&
      teamDomain.hostname.endsWith(".cloudflareaccess.com") &&
      teamDomain.pathname === "/" &&
      !teamDomain.search &&
      !teamDomain.hash;

    if (!isCloudflareAccessDomain) {
      return null;
    }

    return {
      audience: CF_ACCESS_AUD,
      issuer: teamDomain.origin,
    };
  } catch {
    return null;
  }
}

export function getJwks(issuer: string) {
  const cachedJwks = jwksByIssuer.get(issuer);

  if (cachedJwks) {
    return cachedJwks;
  }

  const jwks = createRemoteJWKSet(
    new URL("/cdn-cgi/access/certs", `${issuer}/`),
  );
  jwksByIssuer.set(issuer, jwks);
  return jwks;
}

// Ինչ է անում այս ֆայլը. կարդում է Cloudflare Access-ի կարգավորումը (CF_ACCESS_AUD, CF_ACCESS_TEAM_DOMAIN) և պահում
// JWKS բանալիները ըստ issuer-ի։ Կանչում է `require.server.ts`-ի `requireAdmin`-ը։
