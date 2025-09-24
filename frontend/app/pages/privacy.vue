<template>
  <div
    class="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex flex-col"
  >
    <AppHeader />

    <div class="container mx-auto max-w-4xl px-6 py-12 flex-grow">
      <h1 class="mb-8 text-4xl font-bold text-gray-900">Privacy Policy</h1>

      <div class="prose prose-lg max-w-none">
        <p class="text-gray-600 mb-8">Last updated: September 17, 2025</p>

        <!-- Introduction -->
        <section class="mb-8">
          <p class="text-lg leading-relaxed">
            Cardaroo ("we", "us", or "our") operates the gcards platform that
            allows users to create and send personalized greeting cards. This
            Privacy Policy describes how we collect, use, and protect your
            personal information when you use our service.
          </p>
        </section>

        <!-- Information We Collect -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Information We Collect</h2>

          <h3 class="text-xl font-medium mb-3">Information You Provide</h3>
          <ul class="list-disc pl-6 space-y-2">
            <li>Images you upload to create greeting cards</li>
            <li>
              Card personalization details (occasion, art style, custom
              messages)
            </li>
            <li>Shipping information for physical cards (name, address)</li>
            <li>Email addresses for e-card delivery and order receipts</li>
            <li>Payment information (processed securely by Stripe)</li>
          </ul>

          <h3 class="text-xl font-medium mb-3 mt-6">
            Information Automatically Collected
          </h3>
          <ul class="list-disc pl-6 space-y-2">
            <li>
              Usage analytics through Google Analytics (with your consent)
            </li>
            <li>Error logs and performance data through Sentry</li>
            <li>Browser information and IP address</li>
            <li>Device and connection information</li>
          </ul>
        </section>

        <!-- How We Use Your Information -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">
            How We Use Your Information
          </h2>
          <ul class="list-disc pl-6 space-y-2">
            <li>Process and fulfill your greeting card orders</li>
            <li>Generate personalized card designs using AI</li>
            <li>Send e-cards to specified recipients</li>
            <li>Process payments securely through Stripe</li>
            <li>Send order confirmations and receipts</li>
            <li>Improve our service through analytics (with consent)</li>
            <li>Monitor and fix technical issues</li>
          </ul>
        </section>

        <!-- Third-Party Services -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Third-Party Services</h2>
          <p class="mb-4">
            We work with trusted partners to provide our services:
          </p>

          <div class="grid gap-4 md:grid-cols-2">
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Google Analytics</h4>
              <p class="text-sm text-gray-600">
                Website analytics and user behavior tracking (with consent)
              </p>
            </div>
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Sentry</h4>
              <p class="text-sm text-gray-600">
                Error monitoring and performance tracking
              </p>
            </div>
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Google Cloud</h4>
              <p class="text-sm text-gray-600">
                Secure image storage and AI services
              </p>
            </div>
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Prodigi</h4>
              <p class="text-sm text-gray-600">
                Professional printing and shipping services
              </p>
            </div>
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Stripe</h4>
              <p class="text-sm text-gray-600">Secure payment processing</p>
            </div>
            <div class="border border-gray-200 rounded-lg p-4">
              <h4 class="font-semibold">Firebase Hosting</h4>
              <p class="text-sm text-gray-600">
                Reliable website hosting and delivery
              </p>
            </div>
          </div>
        </section>

        <!-- Data Retention -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Data Retention</h2>
          <ul class="list-disc pl-6 space-y-2">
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

        <!-- Cookies and Tracking -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Cookies and Tracking</h2>
          <p class="mb-4">We use cookies and similar technologies for:</p>
          <ul class="list-disc pl-6 space-y-2">
            <li>Essential website functionality</li>
            <li>Analytics and performance monitoring (with consent)</li>
            <li>Error tracking to improve service quality</li>
          </ul>
          <p class="mt-4">
            You can manage cookie preferences in your browser settings. We
            implement Google's Consent Mode v2 and will only use analytics
            cookies with your explicit consent.
          </p>
        </section>

        <!-- Your Rights -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Your Rights</h2>
          <p class="mb-4">You have the right to:</p>
          <ul class="list-disc pl-6 space-y-2">
            <li>Access your personal information</li>
            <li>Correct inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Withdraw consent for analytics tracking</li>
            <li>Object to data processing</li>
            <li>Data portability where applicable</li>
          </ul>
          <p class="mt-4">
            To exercise these rights or opt out of analytics, visit our
            <NuxtLink to="/opt-out" class="text-blue-600 hover:underline"
              >opt-out page</NuxtLink
            >
            or contact us using the information below.
          </p>
        </section>

        <!-- Data Security -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Data Security</h2>
          <p>
            We implement industry-standard security measures to protect your
            data, including encrypted connections (HTTPS), secure cloud storage,
            and secure payment processing through Stripe. However, no method of
            transmission over the internet is 100% secure.
          </p>
        </section>

        <!-- International Transfers -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">
            International Data Transfers
          </h2>
          <p>
            Your data may be processed in various countries where our service
            providers operate, including the United States and European Union.
            We ensure appropriate safeguards are in place for international
            transfers.
          </p>
        </section>

        <!-- Children's Privacy -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Children's Privacy</h2>
          <p>
            Our service is not intended for children under 13. We do not
            knowingly collect personal information from children under 13. If
            you believe we have collected such information, please contact us
            immediately.
          </p>
        </section>

        <!-- Changes to This Policy -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify
            you of significant changes by posting the new policy on this page
            with an updated "Last updated" date.
          </p>
        </section>

        <!-- Contact Information -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Contact Us</h2>
          <p class="mb-4">
            If you have questions about this Privacy Policy or our data
            practices, please contact us:
          </p>
          <div class="bg-gray-50 p-4 rounded-lg">
            <p><strong>Email:</strong> privacy@cardaroo.com</p>
            <!-- <p><strong>Address:</strong> [Your Business Address]</p> -->
          </div>
        </section>

        <!-- Compliance -->
        <section class="mb-8">
          <h2 class="text-2xl font-semibold mb-4">Legal Compliance</h2>
          <p>
            This Privacy Policy is designed to comply with applicable data
            protection laws, including the General Data Protection Regulation
            (GDPR), California Consumer Privacy Act (CCPA), and other relevant
            privacy regulations.
          </p>
        </section>
      </div>
    </div>

    <AppFooter />
  </div>
</template>

<script setup>
useSeoMeta({
  title: 'Privacy Policy - Cardaroo',
  description:
    'Learn how Cardaroo collects, uses, and protects your personal information when creating personalized greeting cards.',
});
</script>
