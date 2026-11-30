import {
  ArrowUpDown,
  Brain,
  Flag,
  Clapperboard,
  Grid3x3,
  Hand,
  Heart,
  HeartHandshake,
  Joystick,
  Scale,
  KeyRound,
  LayoutGrid,
  Music4,
  Puzzle,
  ScanSearch,
  UserRoundSearch,
  Users,
  VenetianMask,
  Zap,
  Trophy,
  Footprints,
  Hash,
  Type,
  Bomb,
  Calculator,
} from 'lucide-react';

/**
 * كل الألعاب بتتعرف من هنا. لما نضيف لعب فعلي، بنبني محرك اللعبة
 * في src/games/<id>/ ونربطه بـ GamePage من غير ما نلمس الداشبورد.
 */

export const CATEGORIES = [
  { id: 'all', label: 'الكل', icon: LayoutGrid },
  { id: 'puzzle', label: 'ألغاز', icon: Puzzle },
  { id: 'music', label: 'موسيقى', icon: Music4 },
  { id: 'reflex', label: 'سرعة', icon: Zap },
  { id: 'trivia', label: 'معلومات', icon: Brain },
  { id: 'party', label: 'جماعية', icon: Users },
];

export const DIFFICULTIES = {
  easy: { label: 'سهل', level: 1, tone: 'easy' },
  medium: { label: 'متوسط', level: 2, tone: 'medium' },
  hard: { label: 'صعب', level: 3, tone: 'hard' },
};

export const GAMES = [
  {
    id: 'reverse-the-song',
    playable: true,
    title: 'الأغنية بالمقلوب',
    titleEn: 'Reverse the Song',
    description:
      'بتسمع مقطع أغنية مشغّل بالعكس، وعليك تعرف اسم الأغنية ومين بيغنّيها قبل ما الوقت يخلص.',
    icon: Music4,
    category: 'music',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#a855f7', '#ec4899'],
    tags: ['أغاني عربية', 'تركيز', 'سمع'],
    plan: 'هنضيف مكتبة أغاني، مؤقت للجولة، وزر إعادة للمقطع.',
  },
  {
    id: 'impostor',
    playable: true,
    title: 'الجاسوس',
    titleEn: 'Impostor',
    description:
      'كل اللاعبين شايفين نفس الكلمة إلا واحد. بالكلام والأسئلة، حاولوا تعرفوا مين الجاسوس قبل ما يضحك عليكم.',
    icon: VenetianMask,
    category: 'party',
    difficulty: 'easy',
    players: 'من ٣ لـ ١٢ لاعب',
    duration: '١٠ دقايق',
    accent: ['#6366f1', '#8b5cf6'],
    tags: ['على الموبايل', 'مع أصحابك', 'كلام'],
    plan: 'هنضيف بنك كلمات، توزيع الأدوار على الأجهزة، وتصويت في آخر الجولة.',
  },
  {
    id: 'higher-or-lower',
    playable: true,
    title: 'أعلى ولا أقل',
    titleEn: 'Higher or Lower',
    description:
      'رقمين قدامك وعليك تخمّن: اللي جاي أعلى ولا أقل؟ سهلة في الأول، وبتبدأ تحرق أعصابك بعد شوية.',
    icon: ArrowUpDown,
    category: 'trivia',
    difficulty: 'easy',
    players: 'لاعب واحد',
    duration: '٣ دقايق',
    accent: ['#22d3ee', '#6366f1'],
    tags: ['أرقام', 'معلومات عامة', 'سلسلة'],
    plan: 'هنضيف مجموعات بيانات (مشاهير، أفلام، بلاد) وحفظ أعلى سلسلة صح.',
  },
  {
    id: 'memory-grid',
    playable: true,
    title: 'شبكة الذاكرة',
    titleEn: 'Memory Grid',
    description:
      'شبكة مربعات بتضيء بترتيب معيّن. ركّز كويس وكرّر الترتيب من غير ما تغلط، وكل جولة بتزيد مربع.',
    icon: Grid3x3,
    category: 'puzzle',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#8b5cf6', '#22d3ee'],
    tags: ['ذاكرة', 'تركيز', 'مستويات'],
    plan: 'هنضيف مستويات متزايدة، صوت لكل مربع، وحفظ أعلى مستوى.',
  },
  {
    id: 'password-game',
    playable: true,
    title: 'لعبة كلمة السر',
    titleEn: 'The Password Game',
    description:
      'بتكتب باسورد، وكل ما تحقق قاعدة بتظهرلك قاعدة جديدة أغرب من اللي قبلها. ٢٣ قاعدة لازم تتحقق مع بعض.',
    icon: KeyRound,
    category: 'puzzle',
    difficulty: 'hard',
    players: 'لاعب واحد',
    duration: '١٠ دقايق',
    accent: ['#f59e0b', '#ef4444'],
    tags: ['قواعد', 'تفكير', 'تحدي'],
    plan: '٢٣ قاعدة متتالية بتتشيك لحظيًا، مع مؤقت وأبعد قاعدة وصلتلها.',
  },
  {
    id: 'dont-touch-the-red',
    playable: true,
    title: 'متلمسش الأحمر',
    titleEn: "Don't Touch the Red",
    description:
      'مربعات بتتحرك على الشاشة، وكل حاجة مسموحة إلا الأحمر. لمست الأحمر؟ خلصت الجولة.',
    icon: Hand,
    category: 'reflex',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٢ دقيقة',
    accent: ['#ef4444', '#f97316'],
    tags: ['رد فعل', 'سرعة', 'أدرينالين'],
    plan: 'هنضيف حركة عشوائية، صعوبة بتزيد بالتدريج، وعدّاد وقت صامد.',
  },
  {
    id: 'emoji-movie-challenge',
    playable: true,
    title: 'فيلم بالإيموجي',
    titleEn: 'Emoji Movie Challenge',
    description:
      'فيلم أو مسلسل مصري مكتوب بإيموجي بس. خمّن الاسم قبل ما الوقت يخلص، من كلاسيكيات زمان لحد الأعمال الحديثة.',
    icon: Clapperboard,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#f472b6', '#a855f7'],
    tags: ['سينما', 'تخمين', 'إيموجي'],
    plan: 'هنضيف مكتبة أفلام ومسلسلات مصرية أكتر وتلميح اختياري بعد ٢٠ ثانية.',
  },
  {
    id: 'whats-the-intruder',
    playable: true,
    title: 'مين الغريب؟',
    titleEn: "What's the Intruder?",
    description:
      'مجموعة حاجات بينهم واحد غريب مش تابع للباقي. أسرع واحد يلاقيه هو اللي بيكسب.',
    icon: ScanSearch,
    category: 'puzzle',
    difficulty: 'easy',
    players: 'لاعب واحد',
    duration: '٣ دقايق',
    accent: ['#34d399', '#22d3ee'],
    tags: ['ملاحظة', 'تصنيف', 'سرعة'],
    plan: 'هنضيف مجموعات جاهزة، مستوى صعوبة متدرّج، وتفسير بعد كل إجابة.',
  },
  {
    id: 'who-am-i',
    playable: true,
    title: 'مين أنا؟',
    titleEn: 'Who Am I?',
    description:
      'شخصية مشهورة مستخبية. بنكشف لك دليل ورا التاني، وكل دليل بيقلل نقاطك. خمّن بدري تاخد أكتر.',
    icon: UserRoundSearch,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#60a5fa', '#8b5cf6'],
    tags: ['تخمين', 'أدلة', 'شخصيات'],
    plan: 'هنضيف بطاقات شخصيات، توزيع عشوائي، وعدّاد للأسئلة.',
  },
  {
    id: 'fact-or-fiction',
    playable: true,
    title: 'حقيقة أم خيال؟',
    titleEn: 'Fact or Fiction?',
    description:
      'جملة واحدة كل مرة، وانت تقرر: حقيقة ولا خيال؟ أكتر من ٥٠٠ معلومة غريبة ومفاجئة مع شرح بعد كل إجابة.',
    icon: Scale,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#34d399', '#f87171'],
    tags: ['معلومات', 'حقيقة', 'خيال'],
    plan: 'جمل حقيقية ومتخيلة بشرح مبسط بعد كل إجابة.',
  },
  {
    id: 'couples-question-bank',
    playable: true,
    title: 'بنك أسئلة المرتبطين',
    titleEn: 'Couples Question Bank',
    description:
      'أكتر من ٥٠٠ سؤال بالعامية المصرية للمرتبطين: حب، ذكريات، هزار، وتحدي مين يعرف التاني أكتر.',
    icon: HeartHandshake,
    category: 'party',
    difficulty: 'easy',
    players: 'شخصين',
    duration: '١٠ دقايق',
    accent: ['#ec4899', '#a855f7'],
    tags: ['أسئلة', 'ارتباط', 'حب'],
    plan: 'أسئلة بتقرّب الشريكين من بعض، مع أوضاع تخمين وتحديات.',
  },
  {
    id: 'couples-match',
    playable: true,
    title: 'مين يعرف التاني؟',
    titleEn: 'Couples Match',
    description:
      'واحد بيجاوب ٥ أسئلة عن ذوقه: أكله وخروجاته وهواياته، والتاني يخمّن نفس الإجابات. النتيجة من ٥ ورسالة مختلفة لكل مستوى.',
    icon: Heart,
    category: 'party',
    difficulty: 'easy',
    players: 'شخصين',
    duration: '٥ دقايق',
    accent: ['#f43f5e', '#a855f7'],
    tags: ['ارتباط', 'تخمين', 'حب'],
    plan: '٥ أسئلة أذواق، تسليم الموبايل، وبعدين مقارنة الإجابات مع تبديل الأدوار.',
  },
  {
    id: 'flags-quiz',
    playable: true,
    title: 'أعلام وعواصم',
    titleEn: 'Flags & Capitals',
    description:
      'شوف العلم واختار الدولة من ٤ اختيارات، أو شوف الدولة واختار عاصمتها. ١٩٥ دولة من كل العالم، من المشهور للنادر.',
    icon: Flag,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#3b82f6', '#f59e0b'],
    tags: ['أعلام', 'عواصم', 'جغرافيا'],
    plan: 'كل أعلام العالم وعواصمها بأوضاع لعب ومستويات صعوبة مختلفة.',
  },
  {
    id: 'egypt-football',
    playable: true,
    title: 'كورة مصرية',
    titleEn: 'Egyptian Football Quiz',
    description: 'أسئلة عن المنتخب والأهلي والزمالك ونجوم الكورة المصرية. كأس العالم، كأس الأمم، والدوري.',
    icon: Trophy,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#ef4444', '#f59e0b'],
    tags: ['كورة', 'مصر', 'معلومات'],
    plan: 'أسئلة عن الكورة المصرية بأوضاع وصعوبات مختلفة.',
  },
  {
    id: 'football-career',
    playable: true,
    title: 'مسار اللاعب',
    titleEn: 'Football Career Path',
    description: 'الأندية اللي لعب فيها لاعب بالترتيب، وعليك تعرف مين هو. نجوم عالميين من كل الأجيال.',
    icon: Footprints,
    category: 'trivia',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#22d3ee', '#34d399'],
    tags: ['كورة', 'عالمي', 'تخمين'],
    plan: 'أندية اللاعب بالترتيب وأربع اختيارات.',
  },
  {
    id: 'game-2048',
    playable: true,
    title: '٢٠٤٨',
    titleEn: '2048',
    description: 'دمّج الأرقام المتشابهة وكبّرها لحد ما توصل ٢٠٤٨. سهلة في الأول وبتعصّب بعدين.',
    icon: Hash,
    category: 'puzzle',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '١٠ دقايق',
    accent: ['#facc15', '#f97316'],
    tags: ['أرقام', 'تفكير', 'كلاسيك'],
    plan: 'لوحة ٤×٤ وتحريك بالسحب أو الأسهم.',
  },
  {
    id: 'wordle-ar',
    playable: true,
    title: 'كلمة السر',
    titleEn: 'Arabic Wordle',
    description: 'خمّن الكلمة العربية من ٥ حروف في ٦ محاولات. كل تخمين بيديك تلميح عن الحروف الصح وأماكنها.',
    icon: Type,
    category: 'puzzle',
    difficulty: 'medium',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#38bdf8', '#a78bfa'],
    tags: ['كلمات', 'تخمين', 'ووردل'],
    plan: 'ووردل عربي: ٦ محاولات ولوحة مفاتيح وتلميحات ملونة.',
  },
  {
    id: 'minesweeper',
    playable: true,
    title: 'كانسة الألغام',
    titleEn: 'Minesweeper',
    description: 'افتح الخلايا واحدة واحدة من غير ما تفجّر لغم. الأرقام بتقولك اللغم فين بالظبط.',
    icon: Bomb,
    category: 'puzzle',
    difficulty: 'hard',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#f87171', '#fbbf24'],
    tags: ['ألغام', 'منطق', 'كلاسيك'],
    plan: 'لوحة ٩×٩ فيها ١٢ لغم، وأول نقرة آمنة.',
  },
  {
    id: 'math-rush',
    playable: true,
    title: 'سباق الحساب',
    titleEn: 'Math Rush',
    description: 'حل أكبر عدد مسائل حسابية في دقيقة واحدة. جمع وطرح وضرب، والسرعة هي كل حاجة.',
    icon: Calculator,
    category: 'reflex',
    difficulty: 'easy',
    players: 'لاعب واحد',
    duration: 'دقيقة',
    accent: ['#34d399', '#22d3ee'],
    tags: ['حساب', 'سرعة', 'أرقام'],
    plan: '٦٠ ثانية مسائل متدرجة الصعوبة وسلاسل نقاط.',
  },
  {
    id: 'mini-arcade',
    playable: true,
    title: 'الأركيد الصغير',
    titleEn: 'Mini Arcade',
    description:
      '٣ ألعاب أركيد سريعة في مكان واحد: رد الفعل، الثعبان، واضرب القنفذ. رد فعلك وسرعة إيدك هما كل حاجة.',
    icon: Joystick,
    category: 'reflex',
    difficulty: 'hard',
    players: 'لاعب واحد',
    duration: '٥ دقايق',
    accent: ['#a855f7', '#3b82f6'],
    tags: ['أركيد', 'كلاسيك', 'سرعة'],
    plan: '٣ ألعاب أركيد: رد الفعل والثعبان واضرب القنفذ، وأفضل نتيجة لكل لعبة.',
  },
];

export const GAME_STATUS = {
  soon: { label: 'قريباً', tone: 'soon' },
};

export function getGameById(gameId) {
  return GAMES.find((game) => game.id === gameId) ?? null;
}

export function getCategory(categoryId) {
  return CATEGORIES.find((category) => category.id === categoryId) ?? CATEGORIES[0];
}

export function getDifficulty(difficultyId) {
  return DIFFICULTIES[difficultyId] ?? DIFFICULTIES.medium;
}

/** "لعبة اليوم" بتتغيّر كل يوم، بنفس الترتيب لكل الناس — من غير عشوائية ولا سيرفر. */
export function getFeaturedGame(date = new Date()) {
  const dayIndex = Math.floor(date.getTime() / 86_400_000);
  return GAMES[dayIndex % GAMES.length];
}

export function searchGames(games, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return games;
  return games.filter((game) => {
    const haystack = [game.title, game.titleEn, game.description, ...(game.tags ?? [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}
