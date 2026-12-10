import { ToolSeoContent } from './types';

export const youtubeTitleGeneratorContent: ToolSeoContent = {
  toolName: 'YouTube Title Generator',
  path: '/youtube-title-generator',
  whatIs: {
    heading: 'What is the YouTube Title Generator?',
    paragraphs: [
      'The YouTube Title Generator builds 10 clickable video title variations calibrated strictly under 70 characters while positioning your primary keyword near the front of each headline. On YouTube mobile apps, suggested-video sidebars, and desktop home feeds, long titles get truncated with ellipses around 60 to 70 characters, cutting off vital payoff words and reducing click-through clarity.',
      'After Gemini drafts 10 diverse angles spanning tutorials, listicles, comparisons, and mistake-avoidance hooks, our server code measures the grapheme character count of every headline in plain TypeScript. Any candidate exceeding the character limit triggers automatic tightening so you receive 10 ready-to-publish options with exact character badges and keyword placement indicators.',
    ],
  },
  howToUse: {
    heading: 'How to use the YouTube Title Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your video topic or core promise',
        description:
          'Summarize what the viewer achieves or discovers in the video (e.g., "Building a Home Espresso Bar Under $500").',
      },
      {
        step: 2,
        title: 'Specify your primary keyword',
        description:
          'Input the main search term you want featured near the beginning of each title, such as "home espresso setup".',
      },
      {
        step: 3,
        title: 'Click Generate Titles or Regenerate',
        description:
          'Generate 10 title ideas with varied curiosity and instructional styles. Use Regenerate to explore fresh phrasing directions.',
      },
      {
        step: 4,
        title: 'Check character count and keyword placement',
        description:
          'Verify that each badge reads under 70 characters and confirm whether the keyword lands near the start for instant feed scannability.',
      },
      {
        step: 5,
        title: 'Copy your preferred headline',
        description:
          'Copy a single title directly into YouTube Studio or copy all 10 options to run A/B title testing with your thumbnail.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A personal finance channel is publishing an educational breakdown comparing Roth IRAs and 401(k) accounts for early-career workers.',
    input: {
      'Video Topic': 'Comparing Roth IRA vs 401k tax benefits for beginners',
      'Main Keyword': 'Roth IRA vs 401k',
    },
    output: {
      'Generated Count': '10 verified titles',
      'Sample Title 1': 'Roth IRA vs 401k: Which One Saves More Tax? (44 chars)',
      'Sample Title 2': 'Roth IRA vs 401k Explained in 8 Simple Minutes (46 chars)',
      'Length Check': 'All 10 titles measured <= 69 characters',
    },
    explanation:
      'Leading with "Roth IRA vs 401k" guarantees viewers immediately recognize the topic on cramped mobile screens before deciding to click.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Front-load the primary keyword in the first 30 to 40 characters: Mobile feeds truncate long titles first, so keep the most recognizable subject words right at the beginning.',
      'Pair the title with the thumbnail instead of repeating text verbatim: Let the thumbnail spark visual curiosity while the title clearly states the outcome or question.',
      'Avoid ALL-CAPS shouting and vague clickbait: Clear, specific promises earn sustained watch time and satisfy returning subscribers far better than misleading sensationalism.',
      'Stay strictly under 70 characters whenever possible: Although YouTube accepts up to 100 characters, keeping headlines between 45 and 68 characters prevents awkward cutoffs across devices.',
      'Test two distinct headline angles after publishing: Experiment between question-style hooks and clear benefit titles using YouTube Studio Thumbnail & Title testing when available.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'Why should YouTube titles stay under 70 characters?',
        answer:
          'Even though YouTube Studio accepts up to 100 characters, desktop suggested sidebars, home browse cards, and mobile search feeds commonly truncate titles past 60 to 70 characters. Keeping headlines compact under 70 ensures viewers read your complete payoff promise cleanly without annoying mid-word ellipsis cutoffs across devices.',
      },
      {
        question: 'Why place the main keyword near the start of a YouTube title?',
        answer:
          'Viewers scan browse feeds from left to right in fractions of a second before deciding whether to pause or scroll past. Placing your primary subject keyword within the first 35 characters confirms immediate relevance to human scanners while helping YouTube search index your upload for matching queries.',
      },
      {
        question: 'How does this tool check title character lengths?',
        answer:
          'Every title returned by our server is measured deterministically using grapheme-aware TypeScript character counting so multi-codepoint symbols or emojis count accurately. Whenever an initial AI title candidate exceeds 69 characters, the pipeline automatically tightens or regenerates wording so all 10 final ideas display without awkward truncation.',
      },
      {
        question: 'Should I put hashtags inside my YouTube video title?',
        answer:
          'Generally no, because placing hashtags directly inside the video title consumes valuable front-loaded characters and looks cluttered in suggested feeds. Most creators reserve 3 to 5 accurate topical hashtags for the final line of the video description, where YouTube renders clickable links automatically above your video headline.',
      },
      {
        question: 'Can I copy all generated titles for A/B testing?',
        answer:
          'Yes, you can copy any single headline with one click or copy the full list of 10 varied titles into your content spreadsheet. Creators using YouTube Studio Test & Compare can pair contrasting title angles with thumbnail variants to see which combination sustains stronger watch time.',
      },
      {
        question: 'Does changing a video title affect existing views?',
        answer:
          'Updating an underperforming title with clearer phrasing or stronger curiosity never deletes existing views, comments, or watch history. Refreshing stale titles and matching thumbnails often lifts browse click-through rates on older evergreen tutorials, helping YouTube test the video again across fresh suggested audience segments.',
      },
      {
        question: 'How should YouTube Shorts titles differ from long-form video titles?',
        answer:
          'YouTube Shorts titles display overlaid against vertical video edges on mobile feeds, meaning even fewer words fit comfortably before truncation. Aim for punchy 35-to-55-character hooks that frame immediate visual action, and include relevant tags in your description rather than stuffing extra bracketed notes into the short title.',
      },
      {
        question: 'Should my YouTube title repeat the exact text shown on the thumbnail?',
        answer:
          'No, repeating thumbnail text word-for-word wastes half your persuasion budget. Instead, treat your thumbnail and title as complementary halves: let short visual thumbnail text trigger emotional curiosity or highlight an outcome, while the title supplies clear search context, specificity, and concrete viewer benefit.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'YouTube Tag Generator',
        path: '/youtube-tag-generator',
        description: 'Build up to 30 comma-separated video tags verified under the 500-character limit.',
      },
      {
        name: 'YouTube Description Generator',
        path: '/youtube-description-generator',
        description: 'Generate a full video description with opening hook, summary, timestamps, and links.',
      },
      {
        name: 'YouTube Hashtag Generator',
        path: '/youtube-hashtag-generator',
        description: 'Create 15 clean #hashtags ready for YouTube descriptions and Shorts.',
      },
      {
        name: 'Blog Title Generator',
        path: '/blog-title-generator',
        description: 'Draft 10 headline angles across how-to, list, question, and comparison formats.',
      },
    ],
  },
};
