# Typography Customization Guide

This document outlines different approaches to customize Tailwind Typography styling in our Nuxt Content setup.

## 1. Element Modifiers (Quickest)

Add modifiers directly to your prose classes:

```vue
<ContentRenderer
  v-if="post"
  :value="post"
  class="prose prose-lg prose-gray max-w-none prose-headings:text-blue-900 prose-headings:font-bold prose-p:text-gray-700 prose-a:text-blue-600"
/>
```

Available modifiers:
- `prose-headings:` - targets all headings (h1-h6)
- `prose-h1:` - targets h1 specifically
- `prose-p:` - targets paragraphs
- `prose-a:` - targets links
- `prose-strong:` - targets bold text
- `prose-code:` - targets inline code
- `prose-blockquote:` - targets blockquotes

## 2. CSS Variables (Recommended)

Add to `app/assets/css/main.css`:

```css
@layer utilities {
  .prose {
    --tw-prose-body: #374151;
    --tw-prose-headings: #111827;
    --tw-prose-links: #2563eb;
    --tw-prose-bold: #111827;
    --tw-prose-code: #dc2626;
    --tw-prose-hr: #e5e7eb;
    --tw-prose-quotes: #6b7280;
    --tw-prose-quote-borders: #e5e7eb;
    --tw-prose-captions: #6b7280;
    --tw-prose-counters: #6b7280;
    --tw-prose-bullets: #d1d5db;
    --tw-prose-th-borders: #d1d5db;
    --tw-prose-td-borders: #e5e7eb;
  }
}
```

## 3. Tailwind Config (Most Control)

Create `tailwind.config.js`:

```js
module.exports = {
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: {
            color: '#374151',
            maxWidth: 'none',
            h1: {
              color: '#111827',
              fontSize: '2.5rem',
              fontWeight: '800',
              marginBottom: '1.5rem',
            },
            h2: {
              color: '#111827',
              fontSize: '2rem',
              fontWeight: '700',
              marginBottom: '1.25rem',
              marginTop: '2rem',
            },
            h3: {
              color: '#111827',
              fontSize: '1.5rem',
              fontWeight: '600',
              marginBottom: '1rem',
              marginTop: '1.5rem',
            },
            // ... other elements
          },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
```

## 4. Custom CSS Classes

Add custom styles in `main.css`:

```css
.prose h1 {
  @apply text-4xl font-bold text-blue-900 mb-6;
}

.prose h2 {
  @apply text-3xl font-semibold text-blue-800 mb-4;
}

.prose h3 {
  @apply text-2xl font-medium text-blue-700 mb-3;
}

.prose p {
  @apply text-gray-700 leading-relaxed mb-4;
}

.prose a {
  @apply text-blue-600 hover:text-blue-800 no-underline hover:underline;
}

.prose code {
  @apply bg-gray-100 text-red-600 px-2 py-1 rounded text-sm;
}
```

## 5. Dark Mode Support

For dark mode variants:

```html
<ContentRenderer
  class="prose dark:prose-invert"
/>
```

Or with CSS variables:

```css
@layer utilities {
  .dark .prose {
    --tw-prose-body: #d1d5db;
    --tw-prose-headings: #f9fafb;
    --tw-prose-links: #60a5fa;
  }
}
```

## 6. Size Variants

Use built-in size modifiers:

```html
<ContentRenderer class="prose prose-sm" />  <!-- Smaller -->
<ContentRenderer class="prose prose-lg" />  <!-- Larger -->
<ContentRenderer class="prose prose-xl" />  <!-- Extra large -->
```

## Current Implementation

We're currently using approach #1 (Element Modifiers) with:

```vue
<ContentRenderer
  v-if="post"
  :value="post"
  class="prose prose-lg prose-gray max-w-none"
/>
```

## Recommendations

- **For quick tweaks**: Use element modifiers (#1)
- **For brand consistency**: Use CSS variables (#2)
- **For complex styling**: Use Tailwind config (#3)
- **For one-off styles**: Use custom CSS (#4)