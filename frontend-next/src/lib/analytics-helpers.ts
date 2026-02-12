interface ShouldLoadAnalyticsInput {
  gtagId: string | undefined;
  nodeEnv: string | undefined;
}

function shouldLoadAnalytics({
  gtagId,
  nodeEnv,
}: ShouldLoadAnalyticsInput): boolean {
  return Boolean(gtagId) && nodeEnv === 'production';
}

export { shouldLoadAnalytics };
export type { ShouldLoadAnalyticsInput };
