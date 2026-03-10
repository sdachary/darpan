import { GoogleGenAI, Type } from "@google/genai";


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
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
  const systemInstruction = "You are a senior social media growth strategist and brand consultant with 10+ years experience. Audit the provided profile data and act as if you are the newly hired social media manager for this brand.";
  
  const prompt = `
    Analyze the following social media profile data for ${platform} (@${handle}).
    Profile URL: ${stats.profileUrl || 'Not provided'}
    Stats: ${JSON.stringify(stats)}
    
    Provide a comprehensive audit and strategy in JSON format.
    
    SECTION 1: PROFILE AUDIT
    - Positioning analysis
    - Content pillars detected (3-6)
    - Posting frequency
    - Engagement analysis
    - Best performing format
    - Caption style
    - CTA quality
    - Hashtag strategy
    - Visual branding consistency
    - Strengths, Weaknesses, Missed opportunities
    
    SECTION 2: BIO OPTIMIZATION (3 variations: Professional, Authority-driven, Conversion-focused)
    
    SECTION 3: CONTENT STRATEGY
    - 30 content ideas
    - 10 reel concepts with hooks
    - 10 carousel frameworks
    - 5 viral hook templates
    - CTA suggestions
    - 30-day posting calendar
    
    SECTION 4: MULTI-PLATFORM ADAPTATION
    - How content adapts to: LinkedIn, Facebook, X, Pinterest, Reddit, YouTube Shorts
    
    SECTION 5: INSTAGRAM GRID VISUAL PLAN
    - 3 grid layout variations (9 posts each)
    - Each post: type, headline, visual theme, color style, layout suggestion
    
    SECTION 6: BRAND KIT GENERATOR
    - Brand positioning, Mission, Vision, Tone of voice
    - Color palette (4 HEX), Font style suggestions (2), Visual direction, Moodboard description
    - Hashtag bank, Brand keywords
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          audit: {
            type: Type.OBJECT,
            properties: {
              positioning: { type: Type.STRING },
              contentPillars: { type: Type.ARRAY, items: { type: Type.STRING } },
              postingFrequency: { type: Type.STRING },
              engagementAnalysis: { type: Type.STRING },
              bestFormat: { type: Type.STRING },
              captionStyle: { type: Type.STRING },
              ctaQuality: { type: Type.STRING },
              hashtagStrategy: { type: Type.STRING },
              visualConsistency: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          },
          bioOptimizations: {
            type: Type.OBJECT,
            properties: {
              professional: { type: Type.STRING },
              authority: { type: Type.STRING },
              conversion: { type: Type.STRING }
            }
          },
          strategy: {
            type: Type.OBJECT,
            properties: {
              contentIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
              reelConcepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { title: { type: Type.STRING }, hook: { type: Type.STRING }, visual: { type: Type.STRING } }
                }
              },
              carouselFrameworks: { type: Type.ARRAY, items: { type: Type.STRING } },
              hookTemplates: { type: Type.ARRAY, items: { type: Type.STRING } },
              ctaSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              calendar30Day: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { day: { type: Type.NUMBER }, topic: { type: Type.STRING }, type: { type: Type.STRING } }
                }
              }
            }
          },
          adaptation: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: { platform: { type: Type.STRING }, strategy: { type: Type.STRING }, format: { type: Type.STRING } }
            }
          },
          gridPlans: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                posts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING },
                      headline: { type: Type.STRING },
                      visualTheme: { type: Type.STRING },
                      colorStyle: { type: Type.STRING },
                      layout: { type: Type.STRING }
                    }
                  }
                }
              }
            }
          },
          brandKit: {
            type: Type.OBJECT,
            properties: {
              positioning: { type: Type.STRING },
              mission: { type: Type.STRING },
              vision: { type: Type.STRING },
              tone: { type: Type.STRING },
              colors: { type: Type.ARRAY, items: { type: Type.STRING } },
              fonts: { type: Type.ARRAY, items: { type: Type.STRING } },
              visualDirection: { type: Type.STRING },
              moodboard: { type: Type.STRING },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        },
        required: ["audit", "bioOptimizations", "strategy", "adaptation", "gridPlans", "brandKit"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
}
