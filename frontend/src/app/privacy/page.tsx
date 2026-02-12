import type { Metadata } from 'next';
import Link from 'next/link';

const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how Cardaroo collects, uses, and protects your personal information when creating personalized greeting cards.',
};

function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display mb-8 text-4xl font-bold">Privacy Policy</h1>

      <div className="prose prose-lg max-w-none prose-headings:font-display">
        <p className="text-muted-foreground">
          Last updated: September 17, 2025
        </p>

        <section>
          <p>
            Cardaroo (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;)
            operates the gcards platform that allows users to create and send
            personalized greeting cards. This Privacy Policy describes how we
            collect, use, and protect your personal information when you use our
            service.
          </p>
        </section>

        <section>
          <h2>Information We Collect</h2>

          <h3>Information You Provide</h3>
          <ul>
            <li>Images you upload to create greeting cards</li>
            <li>
              Card personalization details (occasion, art style, custom
              messages)
            </li>
            <li>Shipping information for physical cards (name, address)</li>
            <li>Email addresses for e-card delivery and order receipts</li>
            <li>Payment information (processed securely by Stripe)</li>
          </ul>

          <h3>Information Automatically Collected</h3>
          <ul>
            <li>
              Usage analytics through Google Analytics (with your consent)
            </li>
            <li>Error logs and performance data through Sentry</li>
            <li>Browser information and IP address</li>
            <li>Device and connection information</li>
          </ul>
        </section>

        <section>
          <h2>How We Use Your Information</h2>
          <ul>
            <li>Process and fulfill your greeting card orders</li>
            <li>Generate personalized card designs using AI</li>
            <li>Send e-cards to specified recipients</li>
            <li>Process payments securely through Stripe</li>
            <li>Send order confirmations and receipts</li>
            <li>Improve our service through analytics (with consent)</li>
            <li>Monitor and fix technical issues</li>
          </ul>
        </section>

        <section>
          <h2>Third-Party Services</h2>
          <p>We work with trusted partners to provide our services:</p>
          <div className="not-prose grid gap-4 md:grid-cols-2">
            {[
              {
                name: 'Google Analytics',
                desc: 'Website analytics and user behavior tracking (with consent)',
              },
              {
                name: 'Sentry',
                desc: 'Error monitoring and performance tracking',
              },
              {
                name: 'Google Cloud',
                desc: 'Secure image storage and AI services',
              },
              {
                name: 'Prodigi',
                desc: 'Professional printing and shipping services',
              },
              { name: 'Stripe', desc: 'Secure payment processing' },
              {
                name: 'Firebase Hosting',
                desc: 'Reliable website hosting and delivery',
              },
            ].map((service) => (
              <div
                key={service.name}
                className="rounded-lg border border-border p-4"
              >
                <h4 className="font-semibold">{service.name}</h4>
                <p className="text-sm text-muted-foreground">{service.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>Data Retention</h2>
          <ul>
            <li>
              <strong>Images:</strong> All uploaded and generated images are
              automatically deleted after 30 days
            </li>
            <li>
              <strong>Order Data:</strong> Kept for accounting and customer
              service purposes for up to 7 years
            </li>
            <li>
              <strong>Analytics Data:</strong> Aggregated analytics data may be
              retained longer for service improvement
            </li>
            <li>
              <strong>E-cards:</strong> Stored temporarily to enable delivery
              and viewing
            </li>
          </ul>
        </section>

        <section>
          <h2>Cookies and Tracking</h2>
          <p>We use cookies and similar technologies for:</p>
          <ul>
            <li>Essential website functionality</li>
            <li>Analytics and performance monitoring (with consent)</li>
            <li>Error tracking to improve service quality</li>
          </ul>
          <p>
            You can manage cookie preferences in your browser settings. We
            implement Google&apos;s Consent Mode v2 and will only use analytics
            cookies with your explicit consent.
          </p>
        </section>

        <section>
          <h2>Your Rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access your personal information</li>
            <li>Correct inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Withdraw consent for analytics tracking</li>
            <li>Object to data processing</li>
            <li>Data portability where applicable</li>
          </ul>
          <p>
            To exercise these rights or opt out of analytics, visit our{' '}
            <Link href="/opt-out" className="text-primary hover:underline">
              opt-out page
            </Link>{' '}
            or contact us using the information below.
          </p>
        </section>

        <section>
          <h2>Data Security</h2>
          <p>
            We implement industry-standard security measures to protect your
            data, including encrypted connections (HTTPS), secure cloud storage,
            and secure payment processing through Stripe. However, no method of
            transmission over the internet is 100% secure.
          </p>
        </section>

        <section>
          <h2>International Data Transfers</h2>
          <p>
            Your data may be processed in various countries where our service
            providers operate, including the United States and European Union.
            We ensure appropriate safeguards are in place for international
            transfers.
          </p>
        </section>

        <section>
          <h2>Children&apos;s Privacy</h2>
          <p>
            Our service is not intended for children under 13. We do not
            knowingly collect personal information from children under 13. If
            you believe we have collected such information, please contact us
            immediately.
          </p>
        </section>

        <section>
          <h2>Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify
            you of significant changes by posting the new policy on this page
            with an updated &quot;Last updated&quot; date.
          </p>
        </section>

        <section>
          <h2>Contact Us</h2>
          <p>
            If you have questions about this Privacy Policy or our data
            practices, please contact us:
          </p>
          <div className="not-prose rounded-lg bg-muted p-4">
            <p>
              <strong>Email:</strong> privacy@cardaroo.com
            </p>
          </div>
        </section>

        <section>
          <h2>Legal Compliance</h2>
          <p>
            This Privacy Policy is designed to comply with applicable data
            protection laws, including the General Data Protection Regulation
            (GDPR), California Consumer Privacy Act (CCPA), and other relevant
            privacy regulations.
          </p>
        </section>
      </div>
    </div>
  );
}

export { metadata };
export default PrivacyPage;
