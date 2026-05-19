import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy - Pensacola.Fit',
  description: 'How Pensacola.Fit collects, uses, and protects your personal and health data.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16 prose prose-gray">
        <Link href="/" className="text-indigo-600 hover:underline text-sm mb-8 inline-block">
          &larr; Back to home
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-gray-500 text-sm mb-8">Last updated: May 2026</p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">1. What Data We Collect</h2>
          <p className="text-gray-700 mb-3">
            Pensacola.Fit collects personal data to provide AI-powered fitness coaching services.
            The types of data we collect include:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li><strong>Profile data:</strong> Name, email address, age, weight, height, fitness goals, and preferences.</li>
            <li><strong>Health data:</strong> Body measurements, weight trends, body fat percentage, progress photos.</li>
            <li><strong>Fitness data:</strong> Workout history, exercise completion, session notes, rate of perceived exertion (RPE).</li>
            <li><strong>Nutrition data:</strong> Food entries, meal logs, calorie and macronutrient intake, fasting sessions, recipes.</li>
            <li><strong>Lifestyle data:</strong> Habit tracking (water intake, steps, sleep), daily check-ins, wellness scores.</li>
            <li><strong>Device data:</strong> IP address, browser type, device information, app usage analytics.</li>
            <li><strong>Integration data:</strong> If you connect third-party services (Apple Health, Google Fit, Garmin, Fitbit, etc.), we collect data you authorize through those integrations.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">2. How We Use Your Data</h2>
          <p className="text-gray-700 mb-3">Your data is used exclusively to provide and improve our coaching services:</p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Generating personalized workout and nutrition plans using AI.</li>
            <li>Tracking your progress and providing insights to your assigned coach.</li>
            <li>Sending motivational reminders and check-in nudges.</li>
            <li>Improving our AI models with anonymized, aggregated data.</li>
            <li>Processing payments and managing your subscription.</li>
            <li>Complying with legal obligations.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Who Your Data Is Shared With</h2>
          <p className="text-gray-700 mb-3">
            We do not sell your personal data. Your data is shared only as necessary:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li><strong>Your coach:</strong> If you are assigned to a coach, they can view your workout history, progress, nutrition logs, and check-ins to provide coaching.</li>
            <li><strong>Service providers:</strong>
              <ul className="list-disc pl-6 mt-1 space-y-1">
                <li>Firebase (authentication and cloud storage)</li>
                <li>Stripe (payment processing)</li>
                <li>OpenAI / Anthropic / Google (AI model providers for plan generation)</li>
              </ul>
            </li>
            <li><strong>Legal requirements:</strong> When required by law, court order, or government regulation.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Data Retention</h2>
          <p className="text-gray-700 mb-3">
            We retain your data according to the following policies:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Health and fitness data (Progress, Workout Sessions, Check-Ins): Kept while your account is active.</li>
            <li>Food and nutrition entries: Retained for 2 years.</li>
            <li>Notification logs: Retained for 90 days.</li>
            <li>Audit logs: Retained for 3 years (compliance minimum).</li>
            <li>Consent records: Kept indefinitely (legal requirement).</li>
            <li>Payment records: Kept indefinitely (legal requirement).</li>
          </ul>
          <p className="text-gray-700 mt-3">
            A weekly automated cleanup runs to remove data past its retention period.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Your Rights</h2>
          <p className="text-gray-700 mb-3">
            Under GDPR, HIPAA, and other privacy regulations, you have the right to:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li><strong>Access:</strong> Request a copy of all personal data we hold about you.</li>
            <li><strong>Rectify:</strong> Correct inaccurate or incomplete personal data.</li>
            <li><strong>Delete:</strong> Request deletion of your personal data (&quot;Right to be Forgotten&quot;). You can initiate this from your account settings or by contacting us.</li>
            <li><strong>Export:</strong> Receive your data in a portable format (CSV/JSON).</li>
            <li><strong>Withdraw consent:</strong> Withdraw your consent for data processing at any time. Note that withdrawing consent for core functionality will require account deactivation.</li>
            <li><strong>Restrict processing:</strong> Request that we limit how your data is used.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Data Security</h2>
          <p className="text-gray-700 mb-3">
            We implement industry-standard security measures:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>All data in transit is encrypted with TLS 1.3.</li>
            <li>Data at rest is encrypted using PostgreSQL encryption-at-rest.</li>
            <li>OAuth tokens are encrypted with AES-256-GCM before storage.</li>
            <li>Authentication via Firebase Auth with token verification on every API request.</li>
            <li>Role-based access control ensures only authorized users access protected health information.</li>
            <li>All access to protected health information is logged in an immutable audit trail.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">7. International Data Transfers</h2>
          <p className="text-gray-700">
            Your data is stored on Fly.io servers (US region). Our service providers (Firebase, Stripe, AI model providers) may process data in other regions. We ensure all providers comply with applicable data protection standards (Standard Contractual Clauses, Privacy Shield, or equivalent).
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Children&apos;s Privacy</h2>
          <p className="text-gray-700">
            Pensacola.Fit is not intended for children under 16. We do not knowingly collect data from children. If you believe a child has provided us with personal data, please contact us immediately.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Changes to This Policy</h2>
          <p className="text-gray-700">
            We will notify you of material changes to this privacy policy via email or in-app notification.
            Continued use of the service after changes constitutes acceptance of the updated policy.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Contact Us</h2>
          <p className="text-gray-700">
            For privacy-related inquiries, data access requests, or to exercise your rights:
          </p>
          <p className="text-gray-700 mt-2">
            Email: privacy@pensacola.fit<br />
            Address: Pensacola.Fit, 123 Fitness Way, Pensacola, FL 32502
          </p>
        </section>

        <div className="border-t border-gray-200 pt-8 mt-12">
          <Link href="/auth/signup" className="text-indigo-600 hover:underline text-sm font-medium">
            &larr; Back to sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
