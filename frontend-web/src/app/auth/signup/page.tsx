'use client';

import { useState, useEffect, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/lib/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle, UserPlus } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;

interface InviteInfo {
  token: string;
  email?: string;
  message?: string;
  coachName: string;
  gymName: string;
  branding?: {
    appName?: string;
    primaryColor?: string;
    logoUrl?: string;
  };
}

function SignupForm() {
  const { signUp } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get('invite');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<InviteInfo | null>(null);
  const [inviteLoading, setInviteLoading] = useState(!!inviteToken);
  const [inviteError, setInviteError] = useState('');

  // Consent checkboxes
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [consentedToData, setConsentedToData] = useState(false);
  const [consentedToMarketing, setConsentedToMarketing] = useState(false);

  const form = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Look up invite token on mount
  useEffect(() => {
    if (!inviteToken) {
      setInviteLoading(false);
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/invitations/${inviteToken}`);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Invalid invitation');
        }
        const data: InviteInfo = await res.json();

        if (data.branding?.primaryColor) {
          document.documentElement.style.setProperty(
            '--brand-primary',
            data.branding.primaryColor
          );
        }

        setInviteInfo(data);

        // Pre-fill email if provided
        if (data.email) {
          form.setValue('email', data.email);
        }
      } catch (err: any) {
        setInviteError(err.message || 'This invitation link is invalid or expired.');
      } finally {
        setInviteLoading(false);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteToken]);

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setError('');
    try {
      await signUp(data.email, data.password);

      // Record consent (GDPR requirement)
      try {
        const consentRecords = [
          { type: 'privacy_policy', version: '1.0', accepted: true },
          { type: 'terms_of_service', version: '1.0', accepted: true },
          { type: 'data_processing', version: '1.0', accepted: true },
        ];
        if (consentedToMarketing) {
          consentRecords.push({ type: 'marketing', version: '1.0', accepted: true });
        }
        await fetch('/api/consent/record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records: consentRecords }),
        });
      } catch {
        // Non-critical — consent can be re-collected later
      }

      // Accept the invitation if present
      if (inviteToken && inviteInfo) {
        try {
          await fetch(`/api/invitations/${inviteToken}/accept`, {
            method: 'POST',
          });
        } catch {
          // Non-critical — invitation status can be updated later
        }
      }

      router.push('/onboard');
    } catch (err: any) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const brandPrimary = inviteInfo?.branding?.primaryColor || '#4f46e5'; // indigo-600

  // Loading state while checking invitation
  if (inviteLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" style={{ color: brandPrimary }} />
          <p className="text-gray-600">Loading your invitation...</p>
        </div>
      </div>
    );
  }

  // Invalid/expired invitation
  if (inviteToken && inviteError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-indigo-50 to-purple-100">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center mx-auto">
            <UserPlus className="h-6 w-6 text-red-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Invitation Unavailable</h1>
          <p className="text-gray-500">{inviteError}</p>
          <p className="text-sm text-muted-foreground">
            Ask your coach for a new invitation link.
          </p>
          <Link
            href="/auth/login"
            className="inline-block px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-indigo-50 to-purple-100">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-6">
        {/* Invitation Banner */}
        {inviteInfo ? (
          <div className="rounded-xl p-4 text-center" style={{ backgroundColor: `${brandPrimary}08` }}>
            {inviteInfo.branding?.logoUrl && (
              <img
                src={inviteInfo.branding.logoUrl}
                alt={inviteInfo.branding.appName || inviteInfo.gymName}
                className="h-10 mx-auto mb-3"
              />
            )}
            <h2 className="text-lg font-semibold" style={{ color: brandPrimary }}>
              {inviteInfo.branding?.appName || inviteInfo.gymName}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {inviteInfo.coachName} invited you to join
            </p>
            {inviteInfo.message && (
              <div className="mt-3 p-3 bg-white/60 rounded-lg border border-gray-100">
                <p className="text-sm text-gray-600 italic">
                  &ldquo;{inviteInfo.message}&rdquo;
                  <span className="block text-xs text-gray-400 mt-1 not-italic">
                    — {inviteInfo.coachName}
                  </span>
                </p>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 mt-3 text-xs text-green-600">
              <CheckCircle className="h-3 w-3" />
              Your account will be connected to {inviteInfo.coachName}
            </div>
          </div>
        ) : (
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create account</h1>
            <p className="text-gray-500">Join Pensacola.Fit today</p>
          </div>
        )}

        {!inviteInfo && (
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create account</h1>
            <p className="text-gray-500">Join Pensacola.Fit today</p>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              {...form.register('email')}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200"
              placeholder="you@example.com"
              readOnly={!!(inviteInfo?.email)}
            />
            {form.formState.errors.email && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.email.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              {...form.register('password')}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200"
              placeholder="••••••••"
            />
            {form.formState.errors.password && (
              <p className="mt-1 text-sm text-red-600">{form.formState.errors.password.message}</p>
            )}
          </div>
          {/* Consent Checkboxes (GDPR / HIPAA requirement) */}
          <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
            <p className="text-sm font-medium text-gray-700">Agreements required to continue:</p>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-sm text-gray-600">
                I agree to the{' '}
                <Link href="/terms" target="_blank" className="text-indigo-600 hover:underline font-medium">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" target="_blank" className="text-indigo-600 hover:underline font-medium">
                  Privacy Policy
                </Link>
                <span className="text-red-500 ml-0.5">*</span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={consentedToData}
                onChange={(e) => setConsentedToData(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-sm text-gray-600">
                I consent to the processing of my health and fitness data to provide coaching services
                <span className="text-red-500 ml-0.5">*</span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={consentedToMarketing}
                onChange={(e) => setConsentedToMarketing(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-sm text-gray-600">
                I&apos;d like to receive product updates and fitness tips via email (optional)
              </span>
            </label>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading || !agreedToTerms || !consentedToData}
            className="w-full text-white py-3 px-4 rounded-xl font-semibold focus:ring-2 focus:ring-offset-2 disabled:opacity-50 transition duration-200"
            style={{
              backgroundColor: brandPrimary,
            }}
          >
            {loading
              ? 'Creating account...'
              : inviteInfo
              ? `Join ${inviteInfo.gymName}`
              : 'Sign up'}
          </button>
        </form>

        <div className="text-center">
          <p className="text-sm text-gray-500">
            Already have an account?{' '}
            <Link
              href="/auth/login"
              className="font-semibold hover:underline"
              style={{ color: brandPrimary }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

// Wrap in Suspense because useSearchParams needs it
export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-100">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
