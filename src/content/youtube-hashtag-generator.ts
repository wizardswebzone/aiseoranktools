import { ToolSeoContent } from './types';

export const youtubeHashtagGeneratorContent: ToolSeoContent = {
  toolName: 'YouTube Hashtag Generator',
  path: '/youtube-hashtag-generator',
  whatIs: {
    heading: 'What is the YouTube Hashtag Generator?',
    paragraphs: [
      'The YouTube Hashtag Generator produces 15 formatted discovery hashtags from your video topic and channel niche, normalizing every item in plain TypeScript with a leading # symbol, zero internal spaces, clean CamelCase readability, and exact deduplication. Hashtags appear as clickable discovery links on YouTube watch pages and inside YouTube Shorts feeds, connecting your upload to broader topic pages watched by interested viewers.',
      'Instead of guessing formatting rules or leaving accidental punctuation that breaks hashtag linking, this utility outputs 15 verified options ready to copy either space-separated on a single line for descriptions or newline-separated for planning sheets.',
      'Because YouTube surfaces the first three description hashtags right above your video title on many desktop and mobile layouts, choosing high-signal hashtags without spam clutter improves both topical categorization and viewer clarity across search and suggested feeds.',
    ],
  },
  howToUse: {
    heading: 'How to use the YouTube Hashtag Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your video topic or title',
        description:
          'Type the core subject of your video or YouTube Short (for example, "10-Minute Morning Mobility Routine" or "Python List Comprehension Tutorial").',
      },
      {
        step: 2,
        title: 'Optionally add your channel niche',
        description:
          'Specify your wider channel category such as "Fitness", "Coding", or "Home Cooking" to blend broad category tags with specific subtopic hashtags.',
      },
      {
        step: 3,
        title: 'Click Generate Hashtags or Regenerate',
        description:
          'Produce 15 curated #hashtags normalized with clean CamelCase casing. Click Regenerate anytime for alternative discovery tags.',
      },
      {
        step: 4,
        title: 'Select or trim your top picks',
        description:
          'Click individual hashtags to toggle which ones you want included—3 to 5 for long-form descriptions, or 3 to 6 for Shorts.',
      },
      {
        step: 5,
        title: 'Copy in your preferred separator format',
        description:
          'Use "Copy Space-Separated" to paste a tidy line into YouTube Studio descriptions, or copy one hashtag per line.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A personal productivity channel is uploading a YouTube Short demonstrating a weekly Notion task planning workflow.',
    input: {
      'Video Topic': 'Weekly Notion Planning System for Students',
      'Channel Niche': 'Productivity & Study Tips',
    },
    output: {
      'Hashtag Count': '15 normalized #hashtags',
      'Sample Selection': '#NotionPlanning #StudyTips #ProductivityWorkflow #NotionTemplate #StudentPlanner',
      'Paste Format': 'Space-separated single line ready for YouTube Studio',
    },
    explanation:
      'Mixing specific tool hashtags (#NotionTemplate) with wider niche discovery tags (#StudyTips, #ProductivityWorkflow) connects the Short to active topic feeds without losing focus.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Pick 3 to 5 strongest hashtags per upload rather than pasting all 15 at once: YouTube displays up to the first three description hashtags prominently above the video title on desktop.',
      'Never include spaces or hyphens inside a hashtag: Typing "#YouTube SEO" breaks the link after "#YouTube". Always keep multi-word hashtags joined such as #YouTubeSEO.',
      'Do not exceed 60 hashtags in a single video description: Per YouTube guidelines, videos with more than 60 hashtags have every hashtag on that video ignored.',
      'Use CamelCase capitalization for accessibility and scannability: Writing #VideoMarketingTips instead of #videomarketingtips helps both viewers and screen readers parse separate words easily.',
      'Verify hashtag relevance to the actual footage: Adding unrelated viral hashtags violates YouTube metadata policy and risks misleading viewers.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How many hashtags should I use in a YouTube video description?',
        answer:
          'While our generator gives you 15 varied options to pick from, YouTube videos perform cleanest when you select 3 to 5 highly accurate hashtags for the description. YouTube surfaces only the first three description hashtags prominently above the video title, so focused tags outperform long noisy blocks.',
      },
      {
        question: 'What happens if I put more than 60 hashtags on one YouTube video?',
        answer:
          'YouTube automatically ignores every single hashtag on a video if its description or title contains more than 60 hashtags, treating the excess list as metadata spam. Sticking to a focused group of 3 to 5 directly relevant tags guarantees your clickable hashtag links stay active and discoverable.',
      },
      {
        question: 'Why does the generator format tags in CamelCase?',
        answer:
          'Because hashtags cannot contain spaces or punctuation without breaking clickable links, joining words together in lowercase becomes hard to scan. Capitalizing each word in CamelCase makes tags immediately readable to human viewers and helps screen readers pronounce multi-word phrases accurately for accessible discovery.',
      },
      {
        question: 'Are hashtags useful for YouTube Shorts?',
        answer:
          'Yes, adding 3 to 5 targeted topical hashtags such as #Shorts paired with specific subject and niche tags helps categorize vertical clips inside interest feeds and Shorts topic pages. Keep hashtags inside the Shorts description rather than crowding your short mobile title line where space is tight.',
      },
      {
        question: 'Where should I place hashtags inside YouTube Studio?',
        answer:
          'Most creators place hashtags on the final line at the bottom of the video description so the opening sentences above the "Show more" fold remain clean and focused on viewer value and primary links. YouTube automatically pulls the first few description hashtags above your title when appropriate.',
      },
      {
        question: 'Can I copy only a few selected hashtags instead of all 15?',
        answer:
          'Yes, you can click individual hashtag chips inside the results box to toggle only your strongest 3 to 5 choices before copying. Switch effortlessly between single-line space-separated pasting for YouTube Studio descriptions or newline-separated exports when building channel planning spreadsheets.',
      },
      {
        question: 'What is the difference between YouTube hashtags and YouTube Studio tags?',
        answer:
          'Hashtags start with a # symbol, live publicly inside your video description or title, and turn into clickable topic links for viewers. By contrast, YouTube Studio tags are hidden comma-separated metadata keywords limited to 500 characters total that mainly help with common spelling mistakes and keyword variations.',
      },
      {
        question: 'Should I use trending viral hashtags unrelated to my video?',
        answer:
          'No, inserting unrelated trending hashtags to chase extra views violates YouTube misleading metadata policies and attracts viewers who bounce within seconds. Poor early retention signals lower algorithmic recommendations, whereas accurate niche hashtags attract genuinely interested viewers who watch longer and subscribe.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'YouTube Tag Generator',
        path: '/youtube-tag-generator',
        description: 'Generate 30 hidden YouTube Studio tags automatically kept under 500 characters.',
      },
      {
        name: 'YouTube Shorts Tag Generator',
        path: '/youtube-tag-generator-for-shorts',
        description: 'Create Shorts-specific vertical tags and discovery hashtags in seconds.',
      },
      {
        name: 'YouTube Description Generator',
        path: '/youtube-description-generator',
        description: 'Create full video descriptions with hooks, timestamps, resource links, and hashtags.',
      },
      {
        name: 'YouTube Title Generator',
        path: '/youtube-title-generator',
        description: 'Generate 10 high-click YouTube titles under 70 characters with main keyword first.',
      },
    ],
  },
};
