import { ToolSeoContent } from './types';

export const youtubeDescriptionGeneratorContent: ToolSeoContent = {
  toolName: 'YouTube Description Generator',
  path: '/youtube-description-generator',
  whatIs: {
    heading: 'What is the YouTube Description Generator?',
    paragraphs: [
      'The YouTube Description Generator formats complete, publication-ready video descriptions built from five core sections: an above-the-fold opening hook, a helpful topical summary, formatted timestamp chapters starting from 00:00, organized links placeholders, and relevant hashtags. Well-structured descriptions help viewers navigate long videos via clickable chapter markers while supplying YouTube search and Google Video results with clean contextual text.',
      'Every generated template tracks exact character count, word count, line count, and hashtag count deterministically in TypeScript. You can adjust chapter counts between 3 and 12 segments and copy the entire formatted description in one click ready for YouTube Studio.',
    ],
  },
  howToUse: {
    heading: 'How to use the YouTube Description Generator',
    steps: [
      {
        step: 1,
        title: 'Enter your finalized or draft video title',
        description:
          'Paste your video title so the generator opens with an aligned, cohesive hook in the first two lines visible above the "Show more" fold.',
      },
      {
        step: 2,
        title: 'Add a brief video summary and target keyword',
        description:
          'List main talking points or viewer takeaways alongside your primary keyword so the summary and chapter labels stay grounded in your actual recording.',
      },
      {
        step: 3,
        title: 'Choose the desired number of timestamp chapters',
        description:
          'Select between 3 and 12 chapter placeholders depending on whether you are uploading a quick tutorial or an in-depth walkthrough.',
      },
      {
        step: 4,
        title: 'Generate and inspect the formatted sections',
        description:
          'Click Generate Description or Regenerate to create the hook, summary, timestamps starting at 00:00, link slots, and hashtags.',
      },
      {
        step: 5,
        title: 'Copy and customize links and exact timecodes',
        description:
          'Copy the complete description, replace placeholder brackets with your actual URLs and exact video timecodes, and paste into YouTube Studio.',
      },
    ],
  },
  example: {
    heading: 'Example',
    scenario:
      'A web developer is publishing a 12-minute tutorial on deploying a static website using GitHub Actions and custom DNS records.',
    input: {
      'Video Title': 'Deploy a Website with Custom Domain in 10 Minutes',
      'Main Keyword': 'deploy website custom domain',
      'Chapters Count': '5 chapters',
    },
    output: {
      'Opening Hook': 'Learn how to deploy a production website with a custom domain cleanly without complex server setup.',
      'Timestamp Block': '00:00 - Intro & Architecture | 01:40 - Repository Setup | 04:20 - DNS Records | 07:30 - HTTPS Check | 09:45 - Final Tips',
      'Measured Length': '685 characters • 98 words • 4 hashtags',
    },
    explanation:
      'Leading with a concise hook above the fold captures curiosity, while formatted 00:00 chapters unlock interactive progress-bar segments on YouTube and Key Moments in Google Search.',
  },
  tipsAndMistakes: {
    heading: 'Tips & common mistakes',
    items: [
      'Always start your first timestamp at 00:00: YouTube requires chapters to begin at 00:00, include at least three timestamps in ascending order, and run at least 10 seconds per chapter.',
      'Make the first 150 characters count: YouTube collapses everything after the first two lines behind a "...more" button, so put your main takeaway or priority link right up front.',
      'Avoid pasting raw blocks of comma-separated keywords into descriptions: Keyword stuffing in descriptions violates YouTube metadata policies. Write natural human sentences instead.',
      'Include clear labels next to resource links: Tell viewers exactly where each link goes (e.g., "Download Free Checklist: [URL]") rather than dropping naked URLs without context.',
      'Finish with 3 to 5 focused hashtags: Excess hashtags look cluttered and above 60 hashtags YouTube ignores all hashtags on the upload.',
    ],
  },
  faqs: {
    heading: 'Frequently Asked Questions',
    items: [
      {
        question: 'How do YouTube timestamps turn into clickable video chapters?',
        answer:
          'When your description includes at least three timestamps formatted in ascending chronological order starting strictly with 00:00 and each chapter runs at least 10 seconds, YouTube automatically divides the player scrubber bar into labeled clickable segments. Viewers can preview chapter titles and jump straight to relevant sections.',
      },
      {
        question: 'How long can a YouTube video description be?',
        answer:
          'YouTube allows up to 5,000 characters inside a video description field, though viewers only see roughly the first 120 to 160 characters above the "Show more" fold on desktop and mobile layouts. Putting your strongest hook sentence and top priority link first ensures readers engage immediately without expanding.',
      },
      {
        question: 'Why does the generator include placeholder link brackets?',
        answer:
          'Creators frequently rush uploads and forget critical affiliate disclosures, playlist URLs, or lead magnet links. Structured bracketed link slots serve as an editorial checklist so you remember to drop verified URLs, social profiles, and resource references cleanly before publishing your finished video inside YouTube Studio.',
      },
      {
        question: 'Do YouTube video chapters help Google Search visibility?',
        answer:
          'Yes, formatted timestamp chapters frequently help Google Search extract Key Moments deep links directly inside desktop and mobile video carousels. Descriptive chapter titles matching specific user questions enable searchers to jump straight to the exact minute of your tutorial answering their problem, increasing qualified traffic.',
      },
      {
        question: 'Can I regenerate a fresh description variation for the same title?',
        answer:
          'Yes, click the Regenerate button anytime to bypass cached output and create an alternative opening hook, summary angle, and set of timestamp chapter labels. Your deterministic character, word, line, and hashtag counts update immediately on the refreshed copy so you can compare formatting before pasting.',
      },
      {
        question: 'How many hashtags should appear at the bottom of a description?',
        answer:
          'Using 3 to 5 accurate topical hashtags at the very bottom keeps your video description uncluttered while surfacing clickable topic badges above your title. Exceeding 60 hashtags causes YouTube to ignore every hashtag on the upload, so staying concise and relevant delivers far cleaner discovery signals.',
      },
      {
        question: 'Should I put links in the very first line of my YouTube description?',
        answer:
          'Place a concise, benefit-driven hook sentence above the fold first so Google search snippets and watch-page previews explain what the viewer gains. Follow that opening hook immediately with your single highest-priority URL—such as a free checklist or course page—so mobile viewers can tap it quickly.',
      },
      {
        question: 'Does YouTube penalize copying the exact same description onto every upload?',
        answer:
          'While channel boilerplate links and social handles can stay consistent at the bottom via Upload Defaults, pasting identical opening paragraphs onto every video misses valuable search context. Writing a unique summary and video-specific timestamp chapters for each upload improves topical relevance across YouTube search and Google.',
      },
    ],
  },
  relatedTools: {
    heading: 'Related tools',
    items: [
      {
        name: 'YouTube Title Generator',
        path: '/youtube-title-generator',
        description: 'Generate 10 high-CTR titles kept strictly under 70 characters with keyword placement.',
      },
      {
        name: 'YouTube Tag Generator',
        path: '/youtube-tag-generator',
        description: 'Generate up to 30 video tags capped under YouTube Studio’s 500-character limit.',
      },
      {
        name: 'YouTube Shorts Tag Generator',
        path: '/youtube-tag-generator-for-shorts',
        description: 'Generate vertical-feed tags and hashtags tuned specifically for YouTube Shorts discovery.',
      },
      {
        name: 'YouTube Hashtag Generator',
        path: '/youtube-hashtag-generator',
        description: 'Create 15 clean #hashtags ready for YouTube long-form descriptions and Shorts.',
      },
    ],
  },
};
