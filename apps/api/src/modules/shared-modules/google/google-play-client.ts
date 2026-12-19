import { JWT, OAuth2Client } from 'google-auth-library';
import { outboundAbortSignal } from '../../../shared/constants/outbound-request.js';
import type { GooglePlayConfig } from '../config/environment.js';
import type {
  GooglePlayClient,
  GoogleSubscriptionPurchaseV2,
} from './types/google-play-client.js';

const ANDROID_PUBLISHER_SCOPE =
  'https://www.googleapis.com/auth/androidpublisher';
const PUBSUB_AUDIENCE = 'https://pubsub.googleapis.com/google.pubsub.v1.Subscriber';

type ServiceAccountCredentials = {
  client_email: string;
  private_key: string;
};

export function createGooglePlayClient(
  googlePlay: GooglePlayConfig,
): GooglePlayClient | null {
  if (googlePlay.mode === 'disabled') {
    return null;
  }

  const credentials = parseCredentials(googlePlay.serviceAccountJson);
  const auth = new JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: [ANDROID_PUBLISHER_SCOPE],
  });
  const packageName = googlePlay.packageName;
  const oauth = new OAuth2Client();

  return {
    async getSubscription(purchaseToken) {
      const accessToken = await accessTokenOf(auth);
      const url =
        `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
        `${encodeURIComponent(packageName)}/purchases/subscriptionsv2/tokens/` +
        `${encodeURIComponent(purchaseToken)}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: outboundAbortSignal(),
      });
      if (!response.ok) {
        throw new Error(`Play subscription lookup failed (${response.status})`);
      }

      return (await response.json()) as GoogleSubscriptionPurchaseV2;
    },

    async acknowledgeSubscription({ purchaseToken, productId }) {
      const accessToken = await accessTokenOf(auth);
      const url =
        `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/` +
        `${encodeURIComponent(packageName)}/purchases/subscriptions/` +
        `${encodeURIComponent(productId)}/tokens/` +
        `${encodeURIComponent(purchaseToken)}:acknowledge`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
        signal: outboundAbortSignal(),
      });
      if (!response.ok && response.status !== 400) {
        throw new Error(`Play acknowledge failed (${response.status})`);
      }
    },

    async verifyPushAuth(authorizationHeader) {
      if (!authorizationHeader?.startsWith('Bearer ')) {
        return false;
      }

      const token = authorizationHeader.slice('Bearer '.length).trim();
      if (!token) {
        return false;
      }

      try {
        const ticket = await oauth.verifyIdToken({
          idToken: token,
          audience: PUBSUB_AUDIENCE,
        });
        const payload = ticket.getPayload();
        return Boolean(payload?.email_verified && payload.email);
      } catch {
        return false;
      }
    },
  };
}

function parseCredentials(raw: string): ServiceAccountCredentials {
  const parsed: unknown = JSON.parse(raw);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('client_email' in parsed) ||
    !('private_key' in parsed) ||
    typeof parsed.client_email !== 'string' ||
    typeof parsed.private_key !== 'string'
  ) {
    throw new Error('Invalid Google Play service-account JSON');
  }

  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key,
  };
}

async function accessTokenOf(auth: JWT): Promise<string> {
  const token = await auth.getAccessToken();
  if (!token.token) {
    throw new Error('Google Play access token missing');
  }

  return token.token;
}
