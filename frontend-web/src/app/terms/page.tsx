import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service - Pensacola.Fit',
  description: 'Terms and conditions for using the Pensacola.Fit fitness coaching platform.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16 prose prose-gray">
        <Link href="/" className="text-indigo-600 hover:underline text-sm mb-8 inline-block">
          &larr; Back to home
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-gray-500 text-sm mb-8">Last updated: May 2026</p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Service Description</h2>
          <p className="text-gray-700">
            Pensacola.Fit (&quot;the Service&quot;) is an AI-powered fitness coaching platform that provides
            personalized workout plans, nutrition guidance, habit tracking, and progress monitoring.
            The Service connects clients with fitness coaches for accountability, check-ins, and
            program adjustments. Coaches use the platform to manage their client roster, create
            branded experiences, and deliver coaching services.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Eligibility</h2>
          <p className="text-gray-700">
            You must be at least 16 years old to use the Service. By creating an account, you
            represent that you meet this age requirement. If you are a coach, you represent that
            you hold any required certifications, licenses, or qualifications for the coaching
            services you provide through our platform.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Account Responsibilities</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
            <li>You are responsible for all activity under your account.</li>
            <li>You must provide accurate and complete information during registration and keep it updated.</li>
            <li>You may not share your account or use another user&apos;s account.</li>
            <li>Notify us immediately of any unauthorized use of your account.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Health Disclaimer</h2>
          <p className="text-gray-700 mb-3">
            <strong>Important:</strong> Pensacola.Fit provides general fitness and nutrition information.
            The Service is not a substitute for professional medical advice, diagnosis, or treatment.
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Consult your physician before starting any new exercise or nutrition program.</li>
            <li>AI-generated workout and nutrition plans are recommendations — adjust based on your individual needs and capabilities.</li>
            <li>Stop exercising immediately if you experience pain, dizziness, or shortness of breath.</li>
            <li>Our coaches provide guidance but are not medical professionals unless explicitly stated.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Payment Terms</h2>
          <p className="text-gray-700 mb-3">
            All payments are processed through Stripe, our third-party payment processor.
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Subscription fees are billed in advance on a recurring basis according to your selected plan.</li>
            <li>You may cancel your subscription at any time. Cancellation takes effect at the end of your current billing period.</li>
            <li>Refunds are handled on a case-by-case basis. Contact support for refund requests.</li>
            <li>We reserve the right to change pricing with 30 days&apos; notice.</li>
            <li>You are responsible for any applicable taxes.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Acceptable Use</h2>
          <p className="text-gray-700 mb-3">You agree not to:</p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Use the Service for any unlawful purpose or in violation of any applicable laws.</li>
            <li>Upload or transmit viruses, malware, or malicious code.</li>
            <li>Attempt to gain unauthorized access to any part of the Service or other users&apos; accounts.</li>
            <li>Harass, abuse, or harm other users.</li>
            <li>Scrape, crawl, or data-mine the Service without our express permission.</li>
            <li>Use the Service to compete with Pensacola.Fit.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Intellectual Property</h2>
          <p className="text-gray-700">
            The Pensacola.Fit platform, including its software, design, branding, and content, is
            owned by Pensacola.Fit and protected by intellectual property laws. You retain ownership
            of data you upload (progress photos, notes, etc.). By using the Service, you grant us a
            limited license to process your data as described in our Privacy Policy.
          </p>
          <p className="text-gray-700 mt-3">
            Workout plans you create as a coach remain your intellectual property. System templates
            and default content are owned by Pensacola.Fit.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Limitation of Liability</h2>
          <p className="text-gray-700 mb-3">
            To the fullest extent permitted by law:
          </p>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Pensacola.Fit is provided &quot;as is&quot; without warranties of any kind, express or implied.</li>
            <li>We are not liable for any injuries, damages, or losses arising from your use of the Service, including but not limited to exercise-related injuries.</li>
            <li>Our total liability for any claim shall not exceed the amount you paid us in the 12 months preceding the claim.</li>
            <li>We are not liable for the actions, advice, or services of coaches using our platform.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Indemnification</h2>
          <p className="text-gray-700">
            You agree to indemnify and hold harmless Pensacola.Fit and its officers, directors,
            employees, and agents from any claims, damages, or expenses arising from your use of
            the Service or violation of these Terms.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Termination</h2>
          <p className="text-gray-700">
            We may suspend or terminate your account at any time for violation of these Terms.
            You may terminate your account at any time by contacting us or using the account
            deletion feature. Upon termination, your data will be handled according to our
            Privacy Policy and data retention policies.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">11. Dispute Resolution</h2>
          <p className="text-gray-700 mb-3">
            Any dispute arising from these Terms or the Service shall be resolved as follows:
          </p>
          <ol className="list-decimal pl-6 text-gray-700 space-y-1">
            <li><strong>Informal resolution:</strong> Contact us first. We will attempt to resolve the dispute within 30 days.</li>
            <li><strong>Mediation:</strong> If informal resolution fails, the dispute shall be submitted to mediation in Escambia County, Florida.</li>
            <li><strong>Arbitration:</strong> If mediation fails, the dispute shall be resolved by binding arbitration in accordance with the rules of the American Arbitration Association.</li>
          </ol>
          <p className="text-gray-700 mt-3">
            You waive the right to participate in a class action lawsuit or class-wide arbitration.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">12. Governing Law</h2>
          <p className="text-gray-700">
            These Terms are governed by the laws of the State of Florida, without regard to
            conflict of law principles. Any legal action shall be brought in the state or federal
            courts located in Escambia County, Florida.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">13. Changes to Terms</h2>
          <p className="text-gray-700">
            We may modify these Terms at any time. Material changes will be communicated via email
            or in-app notification. Continued use after changes are posted constitutes acceptance.
            If you disagree with the changes, you must stop using the Service.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">14. Contact</h2>
          <p className="text-gray-700">
            For questions about these Terms, contact us at:
          </p>
          <p className="text-gray-700 mt-2">
            Email: legal@pensacola.fit<br />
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
