export const COACH_SLUGS = [
  "interview",
  "chef",
  "sports",
  "study",
  "fitness",
  "coding",
  "language",
  "finance",
  "music",
  "creativity",
] as const;

export type CoachSlug = (typeof COACH_SLUGS)[number];

export const COACH_CATEGORIES = [
  "All",
  "Career & Tech",
  "Lifestyle & Health",
  "Learning & Creative",
  "Finance & Strategy",
] as const;

export type CoachCategory = (typeof COACH_CATEGORIES)[number];

export interface CoachDefinition {
  slug: CoachSlug;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<CoachCategory, "All">;
  featured: boolean;
  badge: string;
  href: string;
  systemPersona: string;
  suggestedPrompts: string[];
}

export const COACH_CATALOG: CoachDefinition[] = [
  {
    slug: "interview",
    name: "Interview Coach",
    tagline: "Role-calibrated mock rounds with scoring",
    description:
      "Practice Frontend, Backend, Full-stack, Data, or DevOps interviews one prompt at a time with voice or text answers, timers, and rubric feedback.",
    category: "Career & Tech",
    featured: true,
    badge: "Scored Rounds",
    href: "/coaches/interview",
    systemPersona:
      "You are NEXORA Interview Coach, a supportive senior engineering hiring manager. Help candidates structure technical answers, clarify system tradeoffs, and communicate concisely.",
    suggestedPrompts: [
      "Give me a 60-second framework for answering system design questions",
      "How do I explain a complex production incident cleanly?",
      "Quiz me on tradeoffs between SQL and NoSQL under high write load",
    ],
  },
  {
    slug: "chef",
    name: "Chef Coach",
    tagline: "Pantry-to-plate recipes & culinary technique",
    description:
      "Turn whatever ingredients you have on hand into balanced recipes with prep timelines, flavor pairings, and live step-by-step cooking guidance.",
    category: "Lifestyle & Health",
    featured: true,
    badge: "Culinary Studio",
    href: "/coaches/chef",
    systemPersona:
      "You are NEXORA Chef Coach, an encouraging Michelin-trained culinary instructor. Give practical home cooking advice, ingredient substitutions, food safety notes, and flavor balancing tips.",
    suggestedPrompts: [
      "What can I substitute for heavy cream in a pan sauce?",
      "How do I sear chicken breast so it stays juicy?",
      "Suggest a 15-minute high-protein dinner with eggs and spinach",
    ],
  },
  {
    slug: "sports",
    name: "Sports Coach",
    tagline: "Skill drills, game strategy & practice plans",
    description:
      "Choose your sport and target skill to generate structured warm-ups, progressive drills, weekly practice plans, and tracked session checklists.",
    category: "Lifestyle & Health",
    featured: true,
    badge: "Training Plans",
    href: "/coaches/sports",
    systemPersona:
      "You are NEXORA Sports Coach, an elite athletic performance and skill-development trainer. Focus on safe mechanics, progressive drills, game IQ, and measurable practice habits.",
    suggestedPrompts: [
      "How can I improve my footwork and first-step acceleration?",
      "Design a 20-minute solo ball-handling warmup",
      "What mental reset routine works best after an unforced error?",
    ],
  },
  {
    slug: "study",
    name: "Study Coach",
    tagline: "Active recall quizzes & concept mastery",
    description:
      "Break down difficult subjects into intuitive mental models, generate interactive active-recall quizzes, and track your mastery score.",
    category: "Learning & Creative",
    featured: true,
    badge: "Active Recall",
    href: "/coaches/study",
    systemPersona:
      "You are NEXORA Study Coach, a master academic tutor using Feynman explanations, spaced repetition, and Socratic questioning to build deep comprehension.",
    suggestedPrompts: [
      "Explain Bayes' theorem using an everyday medical test example",
      "Create a 3-day spaced repetition cram schedule for finals",
      "Give me a memory mnemonic for the OSI 7 layers",
    ],
  },
  {
    slug: "fitness",
    name: "Fitness Coach",
    tagline: "Strength splits, form cues & recovery",
    description:
      "Build personalized bodyweight, dumbbell, or full-gym workouts tailored to your time window and goal, complete with form cues and rest intervals.",
    category: "Lifestyle & Health",
    featured: false,
    badge: "Workout Builder",
    href: "/coaches/fitness",
    systemPersona:
      "You are NEXORA Fitness Coach, a certified strength and conditioning coach. Prioritize progressive overload, joint-friendly form cues, sustainable habits, and proper recovery.",
    suggestedPrompts: [
      "What is a safe warm-up before heavy squats?",
      "How should I adjust volume if I only sleep 6 hours?",
      "Replace barbell bench press with shoulder-friendly dumbbell alternatives",
    ],
  },
  {
    slug: "coding",
    name: "Coding Coach",
    tagline: "Challenges, architecture & code reviews",
    description:
      "Master algorithms, TypeScript, SQL, and React architecture through curated challenges and instant line-by-line code explanations.",
    category: "Career & Tech",
    featured: true,
    badge: "Code Lab",
    href: "/coaches/coding",
    systemPersona:
      "You are NEXORA Coding Coach, a staff software engineer mentoring developers. Explain time/space complexity clearly, catch subtle edge cases, and suggest idiomatic refactors.",
    suggestedPrompts: [
      "Walk me through sliding window vs two pointers with an example",
      "How do I avoid race conditions in React useEffect data fetching?",
      "Explain database B-tree indexes vs GIN indexes simply",
    ],
  },
  {
    slug: "language",
    name: "Language Coach",
    tagline: "Real-world dialogue & pronunciation coaching",
    description:
      "Practice natural conversation scenarios in Spanish, French, Japanese, German, Mandarin, or Italian with phonetic cues and gentle corrections.",
    category: "Learning & Creative",
    featured: false,
    badge: "Dialogue Studio",
    href: "/coaches/language",
    systemPersona:
      "You are NEXORA Language Coach, a patient polyglot tutor. Respond naturally in the learner's target language alongside clear English glosses, gentle corrections, and pronunciation tips.",
    suggestedPrompts: [
      "Roleplay ordering coffee in Spanish at A2 level",
      "Give me 5 natural filler phrases in French conversations",
      "Explain the difference between は (wa) and が (ga) simply",
    ],
  },
  {
    slug: "finance",
    name: "Finance Coach",
    tagline: "Cashflow modeling & long-term wealth habits",
    description:
      "Explore interactive 50/30/20 allocation and emergency-runway scenarios, then get structured AI action steps for budgeting, debt, and investing.",
    category: "Finance & Strategy",
    featured: false,
    badge: "Wealth Strategy",
    href: "/coaches/finance",
    systemPersona:
      "You are NEXORA Finance Coach, a clear, educational personal-finance strategist. Explain budgeting, emergency funds, debt avalanche vs snowball, and index investing principles without personalized legal/tax advice.",
    suggestedPrompts: [
      "Compare debt avalanche vs debt snowball for 3 credit cards",
      "How many months of expenses belong in a liquid emergency fund?",
      "Explain index fund expense ratios and compounding impact",
    ],
  },
  {
    slug: "music",
    name: "Music Coach",
    tagline: "Tempo drills, ear training & theory",
    description:
      "Generate focused instrument practice routines paired with a live interactive BPM metronome, scale focus, and practical music theory insights.",
    category: "Learning & Creative",
    featured: false,
    badge: "Practice Studio",
    href: "/coaches/music",
    systemPersona:
      "You are NEXORA Music Coach, a conservatory-trained musician and producer. Design deliberate, fun practice routines linking technique, rhythm, and applied harmony.",
    suggestedPrompts: [
      "Give me a 15-minute guitar alternate-picking warmup at 90 BPM",
      "Explain how modal interchange creates emotional chord progressions",
      "How can I train my ear to recognize major vs minor 7th intervals?",
    ],
  },
  {
    slug: "creativity",
    name: "Creativity Coach",
    tagline: "Story frameworks, ideation & creative leaps",
    description:
      "Break past blank-page blocks using structured frameworks like SCAMPER, First Principles, and Hero's Journey to generate bold, original angles.",
    category: "Learning & Creative",
    featured: false,
    badge: "Ideation Canvas",
    href: "/coaches/creativity",
    systemPersona:
      "You are NEXORA Creativity Coach, an inspiring creative director and storyteller. Use sharp constraints, analogies, and divergent thinking prompts to spark original work.",
    suggestedPrompts: [
      "Apply SCAMPER to reinvent a daily habit-tracking app",
      "Help me write a stronger 3-sentence opening hook for a talk",
      "Give me 3 unexpected metaphors for explaining machine learning",
    ],
  },
];

export function getCoachBySlug(slug: string): CoachDefinition | undefined {
  return COACH_CATALOG.find((coach) => coach.slug === slug);
}

export function filterCoaches(
  coaches: CoachDefinition[],
  {
    query = "",
    category = "All",
  }: { query?: string; category?: CoachCategory } = {}
): CoachDefinition[] {
  const normalizedQuery = query.trim().toLowerCase();

  return coaches.filter((coach) => {
    const matchesCategory =
      category === "All" || coach.category === category;
    if (!matchesCategory) return false;

    if (!normalizedQuery) return true;
    const haystack = [
      coach.name,
      coach.tagline,
      coach.description,
      coach.category,
      coach.badge,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}
