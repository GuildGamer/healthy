import { useLocalSearchParams, useRouter } from 'expo-router';
import { LoginEmailScreen } from '@/components/auth';
import { PASSWORD_SAVED_MESSAGE } from '@/components/auth/constants/auth-messages';
import { goBackOrHome } from '@/lib/go-back';
import { resolvePostAuthHref } from '@/lib/resolve-post-auth';
import { readSearchParam } from '@/lib/search-params';

export default function LoginEmail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; notice?: string }>();
  const email = readSearchParam(params.email);
  const notice =
    readSearchParam(params.notice) === 'password-saved' ? PASSWORD_SAVED_MESSAGE : undefined;

  return (
    <LoginEmailScreen
      initialEmail={email}
      notice={notice}
      onBackPress={() => goBackOrHome('/login')}
      onForgotPasswordPress={(email) =>
        router.push({ pathname: '/forgot-password', params: { email } })
      }
      onSignedIn={async () => {
        const href = await resolvePostAuthHref();
        router.replace(href ?? '/complete-country');
      }}
    />
  );
}
