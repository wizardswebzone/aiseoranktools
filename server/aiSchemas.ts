import { z } from "zod";
import { Type, type Schema } from "@google/genai";

export const SearchIntentEnum = z.enum([
  "Informational",
  "Commercial",
  "Transactional",
  "Navigational",
]);

export const KeywordIdeaItemSchema = z.object({
  id: z.string().min(1).optional(),
  keyword: z.string().trim().min(1).max(160),
  volume: z.number().finite().min(0).max(500_000_000),
  kd: z.number().finite().min(0).max(100),
  kdRating: z.enum(["Very Easy", "Easy", "Possible", "Hard", "Very Hard"]).optional(),
  cpc: z.number().finite().min(0).max(500),
  competitiveDensity: z.number().finite().min(0).max(1).optional(),
  intent: SearchIntentEnum,
  serpFeatures: z.array(z.string().trim().min(1)).max(8).optional(),
  matchType: z
    .enum(["Broad Match", "Phrase Match", "Exact Match", "Question", "Related"])
    .optional(),
});

export const SerpCompetitorSchema = z.object({
  rank: z.number().int().min(1).max(100),
  domain: z.string().trim().min(1),
  url: z.string().trim().min(1),
  title: z.string().trim().min(1),
  drScore: z.number().finite().min(0).max(100),
  backlinks: z.number().finite().min(0),
  traffic: z.string().trim().min(1),
});

export const KeywordResearchOverviewSchema = z.object({
  primaryVolume: z.number().finite().min(0).max(500_000_000),
  kd: z.number().finite().min(0).max(100),
  kdRating: z.enum(["Very Easy", "Easy", "Possible", "Hard", "Very Hard"]).optional(),
  kdDescription: z.string().trim().min(1).max(300).optional(),
  cpc: z.number().finite().min(0).max(500),
  globalVolume: z.string().optional(),
  trafficPotential: z.string().optional(),
  paidCompetition: z.enum(["Low", "Medium", "High"]).optional(),
  paidCompetitionScore: z.number().finite().min(0).max(100).optional(),
  intent: SearchIntentEnum,
  parentTopic: z.string().trim().optional(),
});

export const AiKeywordResearchResponseSchema = z.object({
  query: z.string().trim().min(1),
  overview: KeywordResearchOverviewSchema,
  keywordSuggestions: z.array(KeywordIdeaItemSchema).min(1).max(20),
  questions: z.array(KeywordIdeaItemSchema).max(15).optional().default([]),
  relatedTerms: z.array(KeywordIdeaItemSchema).max(15).optional().default([]),
  serpCompetitors: z.array(SerpCompetitorSchema).max(10).optional().default([]),
});

export const AiKeywordIdeasOnlySchema = z.object({
  primaryIntent: SearchIntentEnum,
  keywordSuggestions: z
    .array(
      z.object({
        keyword: z.string().trim().min(1).max(160),
        intent: SearchIntentEnum,
        matchType: z.enum(["Broad Match", "Phrase Match", "Exact Match"]).default("Broad Match"),
        serpFeatures: z.array(z.string()).max(6).optional().default(["People Also Ask"]),
      })
    )
    .min(1)
    .max(15),
  questions: z
    .array(
      z.object({
        keyword: z.string().trim().min(1).max(180),
        intent: SearchIntentEnum,
      })
    )
    .max(10)
    .optional()
    .default([]),
  relatedTerms: z
    .array(
      z.object({
        keyword: z.string().trim().min(1).max(160),
        intent: SearchIntentEnum,
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export const AiSeoMetaCreativeSchema = z.object({
  focusKeyphrase: z.string().trim().min(1).max(120),
  alternativeKeyphrases: z.array(z.string().trim().min(1)).min(1).max(8),
  titles: z.array(z.string().trim().min(1).max(120)).min(1).max(8),
  descriptions: z.array(z.string().trim().min(1).max(240)).min(1).max(5),
  competitorGap: z.string().trim().min(1).max(400),
  topSerpFeature: z.string().trim().min(1).max(120),
  ctrTips: z.array(z.string().trim().min(1)).min(1).max(6),
  powerWords: z.array(z.string().trim().min(1)).min(1).max(10),
  keywordIdeas: z
    .array(
      z.object({
        keyword: z.string().trim().min(1).max(120),
        intent: SearchIntentEnum,
        searchOpportunity: z.string().trim().min(1).max(120),
        serpTarget: z.enum([
          "Featured Snippet",
          "People Also Ask",
          "Site Links",
          "Regular Organic",
        ]),
      })
    )
    .min(1)
    .max(8),
});

export const AiSeoMetaMetricsSchema = z.object({
  primaryKdScore: z.number().finite().min(0).max(100),
  kdRating: z.enum(["Very Easy", "Easy", "Moderate", "Challenging"]),
  estMonthlyVolume: z.number().finite().min(0).max(500_000_000),
  avgCpc: z.number().finite().min(0).max(500),
  keywordMetrics: z
    .array(
      z.object({
        keyword: z.string().trim().min(1),
        kdScore: z.number().finite().min(0).max(100),
        volume: z.number().finite().min(0).max(500_000_000),
        cpc: z.number().finite().min(0).max(500),
      })
    )
    .min(1)
    .max(10),
});

export const AiOutlineResponseSchema = z.object({
  title: z.string().trim().min(3).max(200),
  searchIntent: z.string().trim().min(2).max(120),
  targetWordCount: z.string().trim().min(3).max(60),
  outline: z
    .array(
      z.object({
        heading: z.string().trim().min(2).max(200),
        level: z.enum(["H2", "H3"]),
        notes: z.string().trim().min(2).max(500),
      })
    )
    .min(2)
    .max(20),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(5).max(300),
        answer: z.string().trim().min(5).max(1000),
      })
    )
    .min(1)
    .max(10),
});

export const AiAltTagsResponseSchema = z.object({
  topic: z.string().trim().min(1),
  targetKeyword: z.string().trim().min(1),
  images: z
    .array(
      z.object({
        id: z.string().trim().optional(),
        role: z.string().trim().min(1),
        title: z.string().trim().min(1),
        altText: z.string().trim().min(10).max(250),
        recommendedFilename: z.string().trim().min(3),
        caption: z.string().trim().optional().default(""),
        googleRankFactor: z.string().trim().min(5),
        aiSearchFactor: z.string().trim().min(5),
        entities: z.array(z.string().trim().min(1)).max(10).optional().default([]),
        imageTypeTag: z.string().trim().min(1),
        easyRankKeyword: z.string().trim().min(1),
        kdScore: z.number().finite().min(0).max(100),
        kdDifficulty: z.enum(["Very Easy", "Easy", "Possible", "Hard"]),
        searchIntent: z.string().trim().min(1),
      })
    )
    .length(5),
  overallStrategy: z.object({
    geoScore: z.number().finite().min(0).max(100),
    googleImagePotential: z.string().trim().min(1),
    aiOverviewSuitability: z.string().trim().min(1),
    eeatFactor: z.string().trim().min(1),
    keyAdvice: z.array(z.string().trim().min(1)).min(1).max(8),
  }),
});

export const AiSchemaResponseSchema = z
  .object({
    "@context": z.string().min(1),
    "@type": z.string().min(1),
  })
  .passthrough();

// --- @google/genai responseSchema definitions ---

const GEMINI_KEYWORD_ITEM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    keyword: { type: Type.STRING },
    volume: { type: Type.INTEGER },
    kd: { type: Type.INTEGER },
    cpc: { type: Type.NUMBER },
    intent: {
      type: Type.STRING,
      enum: ["Informational", "Commercial", "Transactional", "Navigational"],
    },
    matchType: {
      type: Type.STRING,
      enum: ["Broad Match", "Phrase Match", "Exact Match", "Question", "Related"],
    },
    serpFeatures: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["keyword", "volume", "kd", "cpc", "intent"],
};

export const GEMINI_KEYWORD_RESEARCH_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    query: { type: Type.STRING },
    overview: {
      type: Type.OBJECT,
      properties: {
        primaryVolume: { type: Type.INTEGER },
        kd: { type: Type.INTEGER },
        cpc: { type: Type.NUMBER },
        paidCompetition: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
        paidCompetitionScore: { type: Type.INTEGER },
        intent: {
          type: Type.STRING,
          enum: ["Informational", "Commercial", "Transactional", "Navigational"],
        },
        kdDescription: { type: Type.STRING },
      },
      required: ["primaryVolume", "kd", "cpc", "intent"],
    },
    keywordSuggestions: {
      type: Type.ARRAY,
      items: GEMINI_KEYWORD_ITEM_SCHEMA,
    },
    questions: {
      type: Type.ARRAY,
      items: GEMINI_KEYWORD_ITEM_SCHEMA,
    },
    relatedTerms: {
      type: Type.ARRAY,
      items: GEMINI_KEYWORD_ITEM_SCHEMA,
    },
    serpCompetitors: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          domain: { type: Type.STRING },
          url: { type: Type.STRING },
          title: { type: Type.STRING },
          drScore: { type: Type.INTEGER },
          backlinks: { type: Type.INTEGER },
          traffic: { type: Type.STRING },
        },
        required: ["rank", "domain", "url", "title", "drScore", "backlinks", "traffic"],
      },
    },
  },
  required: ["query", "overview", "keywordSuggestions", "questions", "relatedTerms"],
};

export const GEMINI_KEYWORD_IDEAS_ONLY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    primaryIntent: {
      type: Type.STRING,
      enum: ["Informational", "Commercial", "Transactional", "Navigational"],
    },
    keywordSuggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            enum: ["Informational", "Commercial", "Transactional", "Navigational"],
          },
          matchType: {
            type: Type.STRING,
            enum: ["Broad Match", "Phrase Match", "Exact Match"],
          },
          serpFeatures: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["keyword", "intent"],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            enum: ["Informational", "Commercial", "Transactional", "Navigational"],
          },
        },
        required: ["keyword", "intent"],
      },
    },
    relatedTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            enum: ["Informational", "Commercial", "Transactional", "Navigational"],
          },
        },
        required: ["keyword", "intent"],
      },
    },
  },
  required: ["primaryIntent", "keywordSuggestions", "questions", "relatedTerms"],
};

export const GEMINI_SEO_META_CREATIVE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    focusKeyphrase: { type: Type.STRING },
    alternativeKeyphrases: { type: Type.ARRAY, items: { type: Type.STRING } },
    titles: { type: Type.ARRAY, items: { type: Type.STRING } },
    descriptions: { type: Type.ARRAY, items: { type: Type.STRING } },
    competitorGap: { type: Type.STRING },
    topSerpFeature: { type: Type.STRING },
    ctrTips: { type: Type.ARRAY, items: { type: Type.STRING } },
    powerWords: { type: Type.ARRAY, items: { type: Type.STRING } },
    keywordIdeas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            enum: ["Informational", "Commercial", "Transactional", "Navigational"],
          },
          searchOpportunity: { type: Type.STRING },
          serpTarget: {
            type: Type.STRING,
            enum: ["Featured Snippet", "People Also Ask", "Site Links", "Regular Organic"],
          },
        },
        required: ["keyword", "intent", "searchOpportunity", "serpTarget"],
      },
    },
  },
  required: [
    "focusKeyphrase",
    "alternativeKeyphrases",
    "titles",
    "descriptions",
    "competitorGap",
    "topSerpFeature",
    "ctrTips",
    "powerWords",
    "keywordIdeas",
  ],
};

export const GEMINI_SEO_META_METRICS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    primaryKdScore: { type: Type.INTEGER },
    kdRating: {
      type: Type.STRING,
      enum: ["Very Easy", "Easy", "Moderate", "Challenging"],
    },
    estMonthlyVolume: { type: Type.INTEGER },
    avgCpc: { type: Type.NUMBER },
    keywordMetrics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          kdScore: { type: Type.INTEGER },
          volume: { type: Type.INTEGER },
          cpc: { type: Type.NUMBER },
        },
        required: ["keyword", "kdScore", "volume", "cpc"],
      },
    },
  },
  required: ["primaryKdScore", "kdRating", "estMonthlyVolume", "avgCpc", "keywordMetrics"],
};

export const GEMINI_OUTLINE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    searchIntent: { type: Type.STRING },
    targetWordCount: { type: Type.STRING },
    outline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          heading: { type: Type.STRING },
          level: { type: Type.STRING, enum: ["H2", "H3"] },
          notes: { type: Type.STRING },
        },
        required: ["heading", "level", "notes"],
      },
    },
    faqs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
        },
        required: ["question", "answer"],
      },
    },
  },
  required: ["title", "searchIntent", "targetWordCount", "outline", "faqs"],
};

export const GEMINI_ALT_TAGS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    targetKeyword: { type: Type.STRING },
    images: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          role: { type: Type.STRING },
          title: { type: Type.STRING },
          altText: { type: Type.STRING },
          recommendedFilename: { type: Type.STRING },
          caption: { type: Type.STRING },
          googleRankFactor: { type: Type.STRING },
          aiSearchFactor: { type: Type.STRING },
          entities: { type: Type.ARRAY, items: { type: Type.STRING } },
          imageTypeTag: { type: Type.STRING },
          easyRankKeyword: { type: Type.STRING },
          kdScore: { type: Type.INTEGER },
          kdDifficulty: { type: Type.STRING, enum: ["Very Easy", "Easy", "Possible", "Hard"] },
          searchIntent: { type: Type.STRING },
        },
        required: [
          "role",
          "title",
          "altText",
          "recommendedFilename",
          "googleRankFactor",
          "aiSearchFactor",
          "imageTypeTag",
          "easyRankKeyword",
          "kdScore",
          "kdDifficulty",
          "searchIntent",
        ],
      },
    },
    overallStrategy: {
      type: Type.OBJECT,
      properties: {
        geoScore: { type: Type.INTEGER },
        googleImagePotential: { type: Type.STRING },
        aiOverviewSuitability: { type: Type.STRING },
        eeatFactor: { type: Type.STRING },
        keyAdvice: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["geoScore", "googleImagePotential", "aiOverviewSuitability", "eeatFactor", "keyAdvice"],
    },
  },
  required: ["topic", "targetKeyword", "images", "overallStrategy"],
};

export function getGeminiSchemaForType(schemaType: string): Schema {
  if (schemaType === "FAQPage") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        mainEntity: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              "@type": { type: Type.STRING },
              name: { type: Type.STRING },
              acceptedAnswer: {
                type: Type.OBJECT,
                properties: {
                  "@type": { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ["@type", "text"],
              },
            },
            required: ["@type", "name", "acceptedAnswer"],
          },
        },
      },
      required: ["@context", "@type", "mainEntity"],
    };
  }
  if (schemaType === "Product") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        sku: { type: Type.STRING },
        image: { type: Type.STRING },
        brand: {
          type: Type.OBJECT,
          properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
          required: ["@type", "name"],
        },
        offers: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            priceCurrency: { type: Type.STRING },
            price: { type: Type.NUMBER },
            availability: { type: Type.STRING },
            url: { type: Type.STRING },
          },
          required: ["@type", "priceCurrency", "price"],
        },
        aggregateRating: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            ratingValue: { type: Type.NUMBER },
            reviewCount: { type: Type.INTEGER },
          },
          required: ["@type", "ratingValue", "reviewCount"],
        },
      },
      required: ["@context", "@type", "name", "description", "offers"],
    };
  }
  if (schemaType === "LocalBusiness") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        url: { type: Type.STRING },
        image: { type: Type.STRING },
        telephone: { type: Type.STRING },
        priceRange: { type: Type.STRING },
        address: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            streetAddress: { type: Type.STRING },
            addressLocality: { type: Type.STRING },
            addressRegion: { type: Type.STRING },
            postalCode: { type: Type.STRING },
            addressCountry: { type: Type.STRING },
          },
          required: ["@type", "streetAddress", "addressLocality", "addressCountry"],
        },
      },
      required: ["@context", "@type", "name", "address"],
    };
  }
  if (schemaType === "Organization") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        legalName: { type: Type.STRING },
        url: { type: Type.STRING },
        logo: { type: Type.STRING },
        description: { type: Type.STRING },
        sameAs: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["@context", "@type", "name", "url"],
    };
  }
  if (schemaType === "Person") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        jobTitle: { type: Type.STRING },
        url: { type: Type.STRING },
        image: { type: Type.STRING },
        description: { type: Type.STRING },
        worksFor: {
          type: Type.OBJECT,
          properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
          required: ["@type", "name"],
        },
        sameAs: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["@context", "@type", "name"],
    };
  }
  if (schemaType === "BreadcrumbList") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        itemListElement: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              "@type": { type: Type.STRING },
              position: { type: Type.INTEGER },
              name: { type: Type.STRING },
              item: { type: Type.STRING },
            },
            required: ["@type", "position", "name", "item"],
          },
        },
      },
      required: ["@context", "@type", "itemListElement"],
    };
  }
  if (schemaType === "Event") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        startDate: { type: Type.STRING },
        endDate: { type: Type.STRING },
        url: { type: Type.STRING },
        image: { type: Type.STRING },
        location: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            name: { type: Type.STRING },
            address: {
              type: Type.OBJECT,
              properties: {
                "@type": { type: Type.STRING },
                streetAddress: { type: Type.STRING },
                addressLocality: { type: Type.STRING },
                addressCountry: { type: Type.STRING },
              },
              required: ["@type", "addressLocality", "addressCountry"],
            },
          },
          required: ["@type", "name"],
        },
        organizer: {
          type: Type.OBJECT,
          properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
          required: ["@type", "name"],
        },
        offers: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            price: { type: Type.NUMBER },
            priceCurrency: { type: Type.STRING },
          },
          required: ["@type", "price", "priceCurrency"],
        },
      },
      required: ["@context", "@type", "name", "startDate", "location"],
    };
  }
  if (schemaType === "Recipe") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        image: { type: Type.STRING },
        prepTime: { type: Type.STRING },
        cookTime: { type: Type.STRING },
        recipeYield: { type: Type.STRING },
        recipeCuisine: { type: Type.STRING },
        author: {
          type: Type.OBJECT,
          properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
          required: ["@type", "name"],
        },
        recipeIngredient: { type: Type.ARRAY, items: { type: Type.STRING } },
        recipeInstructions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              "@type": { type: Type.STRING },
              position: { type: Type.INTEGER },
              name: { type: Type.STRING },
              text: { type: Type.STRING },
            },
            required: ["@type", "name", "text"],
          },
        },
      },
      required: ["@context", "@type", "name", "image", "recipeIngredient", "recipeInstructions"],
    };
  }
  if (schemaType === "VideoObject") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        thumbnailUrl: { type: Type.STRING },
        uploadDate: { type: Type.STRING },
        duration: { type: Type.STRING },
        contentUrl: { type: Type.STRING },
        embedUrl: { type: Type.STRING },
      },
      required: ["@context", "@type", "name", "description", "thumbnailUrl", "uploadDate"],
    };
  }
  if (schemaType === "JobPosting") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        datePosted: { type: Type.STRING },
        validThrough: { type: Type.STRING },
        employmentType: { type: Type.STRING },
        hiringOrganization: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            name: { type: Type.STRING },
            sameAs: { type: Type.STRING },
          },
          required: ["@type", "name"],
        },
        jobLocation: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            address: {
              type: Type.OBJECT,
              properties: {
                "@type": { type: Type.STRING },
                addressLocality: { type: Type.STRING },
                addressRegion: { type: Type.STRING },
                addressCountry: { type: Type.STRING },
              },
              required: ["@type", "addressLocality", "addressCountry"],
            },
          },
          required: ["@type", "address"],
        },
        baseSalary: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            currency: { type: Type.STRING },
            value: {
              type: Type.OBJECT,
              properties: {
                "@type": { type: Type.STRING },
                minValue: { type: Type.NUMBER },
                maxValue: { type: Type.NUMBER },
                unitText: { type: Type.STRING },
              },
              required: ["@type", "minValue", "unitText"],
            },
          },
          required: ["@type", "currency", "value"],
        },
      },
      required: ["@context", "@type", "title", "description", "datePosted", "hiringOrganization"],
    };
  }
  if (schemaType === "SoftwareApplication") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        applicationCategory: { type: Type.STRING },
        operatingSystem: { type: Type.STRING },
        offers: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            price: { type: Type.NUMBER },
            priceCurrency: { type: Type.STRING },
          },
          required: ["@type", "price", "priceCurrency"],
        },
      },
      required: ["@context", "@type", "name", "offers"],
    };
  }
  if (schemaType === "Course") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        courseCode: { type: Type.STRING },
        provider: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            name: { type: Type.STRING },
            sameAs: { type: Type.STRING },
          },
          required: ["@type", "name"],
        },
        offers: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            price: { type: Type.NUMBER },
            priceCurrency: { type: Type.STRING },
          },
          required: ["@type", "price", "priceCurrency"],
        },
      },
      required: ["@context", "@type", "name", "description", "provider"],
    };
  }
  if (schemaType === "WebSite") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        url: { type: Type.STRING },
        description: { type: Type.STRING },
        potentialAction: {
          type: Type.OBJECT,
          properties: {
            "@type": { type: Type.STRING },
            target: { type: Type.STRING },
            "query-input": { type: Type.STRING },
          },
          required: ["@type", "target", "query-input"],
        },
      },
      required: ["@context", "@type", "name", "url", "potentialAction"],
    };
  }
  if (schemaType === "HowTo") {
    return {
      type: Type.OBJECT,
      properties: {
        "@context": { type: Type.STRING },
        "@type": { type: Type.STRING },
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        totalTime: { type: Type.STRING },
        step: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              "@type": { type: Type.STRING },
              position: { type: Type.INTEGER },
              name: { type: Type.STRING },
              text: { type: Type.STRING },
            },
            required: ["@type", "position", "name", "text"],
          },
        },
      },
      required: ["@context", "@type", "name", "step"],
    };
  }
  return {
    type: Type.OBJECT,
    properties: {
      "@context": { type: Type.STRING },
      "@type": { type: Type.STRING },
      headline: { type: Type.STRING },
      description: { type: Type.STRING },
      url: { type: Type.STRING },
      image: { type: Type.STRING },
      author: {
        type: Type.OBJECT,
        properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
        required: ["@type", "name"],
      },
      publisher: {
        type: Type.OBJECT,
        properties: { "@type": { type: Type.STRING }, name: { type: Type.STRING } },
        required: ["@type", "name"],
      },
      datePublished: { type: Type.STRING },
      dateModified: { type: Type.STRING },
    },
    required: ["@context", "@type", "headline", "description", "author", "datePublished"],
  };
}


