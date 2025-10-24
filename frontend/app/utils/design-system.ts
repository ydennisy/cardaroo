const colorPalettes = [
  {
    label: 'Brand',
    description:
      'Primary accent colours used for calls-to-action, hero banners, and interactive highlights.',
    swatches: [
      {
        name: 'Blue 600',
        hex: '#2563EB',
        tailwindToken: 'blue-600',
        className: 'bg-blue-600',
      },
      {
        name: 'Purple 600',
        hex: '#9333EA',
        tailwindToken: 'purple-600',
        className: 'bg-purple-600',
      },
      {
        name: 'Blue 500',
        hex: '#3B82F6',
        tailwindToken: 'blue-500',
        className: 'bg-blue-500',
      },
      {
        name: 'Purple 500',
        hex: '#A855F7',
        tailwindToken: 'purple-500',
        className: 'bg-purple-500',
      },
    ],
  },
  {
    label: 'Accents',
    description:
      'Support colours for statuses, success feedback, and warning states across the product.',
    swatches: [
      {
        name: 'Green 500',
        hex: '#22C55E',
        tailwindToken: 'green-500',
        className: 'bg-green-500',
      },
      {
        name: 'Emerald 500',
        hex: '#10B981',
        tailwindToken: 'emerald-500',
        className: 'bg-emerald-500',
      },
      {
        name: 'Orange 400',
        hex: '#FB923C',
        tailwindToken: 'orange-400',
        className: 'bg-orange-400',
      },
      {
        name: 'Red 500',
        hex: '#EF4444',
        tailwindToken: 'red-500',
        className: 'bg-red-500',
      },
    ],
  },
  {
    label: 'Surfaces',
    description:
      'Tinted backgrounds used for page sections, alerts, and contextual emphasis.',
    swatches: [
      {
        name: 'Blue 50',
        hex: '#EFF6FF',
        tailwindToken: 'blue-50',
        className: 'bg-blue-50',
      },
      {
        name: 'Purple 50',
        hex: '#FAF5FF',
        tailwindToken: 'purple-50',
        className: 'bg-purple-50',
      },
      {
        name: 'Green 50',
        hex: '#F0FDF4',
        tailwindToken: 'green-50',
        className: 'bg-green-50',
      },
      {
        name: 'Red 50',
        hex: '#FEF2F2',
        tailwindToken: 'red-50',
        className: 'bg-red-50',
      },
      {
        name: 'Orange 50',
        hex: '#FFF7ED',
        tailwindToken: 'orange-50',
        className: 'bg-orange-50',
      },
      {
        name: 'White',
        hex: '#FFFFFF',
        tailwindToken: 'white',
        className: 'bg-white border border-gray-200',
      },
    ],
  },
  {
    label: 'Neutrals',
    description:
      'Typography and border neutrals that drive readability and structure.',
    swatches: [
      {
        name: 'Gray 900',
        hex: '#111827',
        tailwindToken: 'gray-900',
        className: 'bg-gray-900',
      },
      {
        name: 'Gray 700',
        hex: '#374151',
        tailwindToken: 'gray-700',
        className: 'bg-gray-700',
      },
      {
        name: 'Gray 600',
        hex: '#4B5563',
        tailwindToken: 'gray-600',
        className: 'bg-gray-600',
      },
      {
        name: 'Gray 200',
        hex: '#E5E7EB',
        tailwindToken: 'gray-200',
        className: 'bg-gray-200',
      },
      {
        name: 'Gray 100',
        hex: '#F3F4F6',
        tailwindToken: 'gray-100',
        className: 'bg-gray-100',
      },
    ],
  },
] as const;

const gradientTokens = [
  {
    name: 'Hero sky',
    description: 'Background wash for marketing and onboarding pages.',
    classes: 'bg-gradient-to-br from-blue-50 to-purple-50',
    stops: ['#EFF6FF', '#FAF5FF'],
  },
  {
    name: 'Primary action',
    description: 'Primary CTA gradient for buttons and key interactive states.',
    classes: 'bg-gradient-to-r from-blue-600 to-purple-600',
    stops: ['#2563EB', '#9333EA'],
  },
  {
    name: 'Original badge',
    description: 'Used for badges labeling the original user photo.',
    classes: 'bg-gradient-to-r from-blue-500 to-purple-500',
    stops: ['#3B82F6', '#A855F7'],
  },
  {
    name: 'Generated badge',
    description: 'Applied to "Generated" status badges for AI-created artwork.',
    classes: 'bg-gradient-to-r from-green-500 to-emerald-500',
    stops: ['#22C55E', '#10B981'],
  },
  {
    name: 'Sunset caution',
    description: 'Calm warning background used on cancellation flows.',
    classes: 'bg-gradient-to-br from-red-50 to-orange-50',
    stops: ['#FEF2F2', '#FFF7ED'],
  },
] as const;

const fontSamples = [
  {
    name: 'UI Sans',
    role: 'Body & interface copy',
    description:
      'Default sans-serif stack used across forms, paragraphs, and navigation.',
    sample: 'The quick brown fox jumps over the lazy dog.',
    className: 'font-sans text-lg text-gray-800',
    style: undefined,
  },
  {
    name: 'UI Sans Semibold',
    role: 'Headings & emphasis',
    description: 'Weight and size pairing used for headlines and key labels.',
    sample: 'Create personalized greetings cards in seconds.',
    className: 'font-sans text-2xl font-semibold text-gray-900',
    style: undefined,
  },
  {
    name: 'Rampart One',
    role: 'Brand wordmark',
    description: 'Display font that appears in the Cardaroo logo lockup.',
    sample: 'Cardaroo',
    className: 'text-3xl text-purple-700',
    style: { fontFamily: "'Rampart One', sans-serif" },
  },
  {
    name: 'Monospace',
    role: 'Data & code',
    description:
      'Utility font for code snippets and technical readouts in admin tools.',
    sample: '0123456789 const greeting = "hello";',
    className: 'font-mono text-base text-gray-800',
    style: undefined,
  },
] as const;

export { colorPalettes, gradientTokens, fontSamples };
