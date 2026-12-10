export interface ToolFaq {
  question: string;
  answer: string; // 40-80 words
  link?: {
    label: string;
    path: string;
  };
}

export interface RelatedToolLink {
  name: string;
  path: string;
  description: string;
}

export interface ToolStep {
  step: number;
  title: string;
  description: string;
}

export interface ToolExample {
  heading: string; // "Example"
  scenario: string;
  input: Record<string, string>;
  output: Record<string, string | number>;
  explanation: string;
}

export interface ToolSeoContent {
  toolName: string;
  path: string;
  whatIs: {
    heading: string; // "What is the [Tool Name]?"
    paragraphs: string[]; // 80-120+ words total
  };
  howToUse: {
    heading: string; // "How to use the [Tool Name]"
    steps: ToolStep[]; // 4-6 numbered steps
  };
  example: ToolExample;
  tipsAndMistakes: {
    heading: string; // "Tips & common mistakes"
    items: string[]; // 5 bullet points
  };
  faqs: {
    heading: string; // "Frequently Asked Questions"
    items: ToolFaq[]; // 8 questions with 40-80 word answers
  };
  relatedTools: {
    heading: string; // "Related tools"
    items: RelatedToolLink[]; // 4 related tools
  };
}
