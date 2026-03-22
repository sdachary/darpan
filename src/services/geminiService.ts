import { apiFetch } from '../lib/apiClient';

export interface AuditData {
  audit: {
    positioning: string;
    contentPillars: string[];
    postingFrequency: string;
    engagementAnalysis: string;
    bestFormat: string;
    captionStyle: string;
    ctaQuality: string;
    hashtagStrategy: string;
    visualConsistency: string;
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
  };
  bioOptimizations: {
    professional: string;
    authority: string;
    conversion: string;
  };
  strategy: {
    contentIdeas: string[];
    reelConcepts: { title: string; hook: string; visual: string }[];
    carouselFrameworks: string[];
    hookTemplates: string[];
    ctaSuggestions: string[];
    calendar30Day: { day: number; topic: string; type: string }[];
  };
  adaptation: { platform: string; strategy: string; format: string }[];
  gridPlans: {
    name: string;
    posts: {
      type: string;
      headline: string;
      visualTheme: string;
      colorStyle: string;
      layout: string;
    }[];
  }[];
  brandKit: {
    positioning: string;
    mission: string;
    vision: string;
    tone: string;
    colors: string[];
    fonts: string[];
    visualDirection: string;
    moodboard: string;
    hashtags: string[];
    keywords: string[];
  };
}

export async function analyzeProfile(platform: string, handle: string, stats: any): Promise<AuditData> {
  return apiFetch('/api/ai/analyze', {
    method: 'POST',
    body: JSON.stringify({
      platform,
      handle,
      stats,
    }),
  });
}
