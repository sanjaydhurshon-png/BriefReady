import {
  AnalysisResult,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecision,
  NeedsReviewItem,
  SourceSpan,
  UnclearItem,
} from '../types/brief';

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}`;
}

export function resetAnalyzerIdCounter(): void {
  counter = 0;
}

function getLineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

export function makeSourceSpan(text: string, rawStart: number, rawEnd: number): SourceSpan {
  let start = Math.max(0, rawStart);
  let end = Math.min(text.length, rawEnd);
  while (start < end && /\s/.test(text[start])) start += 1;
  while (end > start && /\s/.test(text[end - 1])) end -= 1;
  return {
    quote: text.slice(start, end),
    start,
    end,
    line: getLineNumber(text, start),
  };
}

interface TextSegment {
  text: string;
  start: number;
  end: number;
  isBullet: boolean;
}

/** Splits input into sentence/line segments while preserving exact character offsets. */
function segmentText(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lineStart = 0;

  while (lineStart <= input.length) {
    const nlIdx = input.indexOf('\n', lineStart);
    const lineEnd = nlIdx === -1 ? input.length : nlIdx;
    const rawLine = input.slice(lineStart, lineEnd);

    if (rawLine.trim().length > 0) {
      // Strip leading bullet or numbered list marker only for offset adjustment
      const bulletMatch = rawLine.match(/^(\s*(?:[-*•+]|\d+[.)])\s+)/);
      const isBullet = Boolean(bulletMatch);
      const contentOffset = bulletMatch ? bulletMatch[0].length : 0;
      const content = rawLine.slice(contentOffset);
      const contentBase = lineStart + contentOffset;

      if (isBullet) {
        const span = makeSourceSpan(input, contentBase, lineEnd);
        if (span.quote.length > 0) {
          segments.push({ text: span.quote, start: span.start, end: span.end, isBullet: true });
        }
      } else {
        // Split non-bullet line on sentence terminators (. ! ?) followed by space or end
        const sentenceRegex = /[^.!?]+(?:[.!?]+(?=\s|$)|$)/g;
        let match: RegExpExecArray | null;
        while ((match = sentenceRegex.exec(content)) !== null) {
          const piece = match[0];
          // Avoid splitting right after common abbreviations like "e.g." or "Mr."
          const span = makeSourceSpan(input, contentBase + match.index, contentBase + match.index + piece.length);
          if (span.quote.length > 0) {
            segments.push({ text: span.quote, start: span.start, end: span.end, isBullet: false });
          }
        }
      }
    }

    if (nlIdx === -1) break;
    lineStart = nlIdx + 1;
  }

  return segments;
}

const GREETING_OR_SIGNOFF_RE =
  /^(?:hi|hello|hey|dear|good (?:morning|afternoon|evening)|quick note|thanks|thank you|cheers|best|regards|warm regards|sincerely|talk soon|let me know|feel free|looking forward)[\s,!.:-]/i;

const SHORT_CLOSER_RE =
  /^(?:thanks|thank you|cheers|best|regards|sincerely|maya|alex|sam|team|everyone|all)[,.\s!]*$/i;

const SECTION_HEADER_RE =
  /^(?:required features|features|exclusions|out of scope|scope|content and timeline|content|timeline|deadlines?|schedule|acceptance criteria|approval|deliverables|pages|budget|goals?|overview|notes|requirements)\s*:$/i;

const HTML_OR_SCRIPT_RE = /<\s*\/?\s*(?:script|style|iframe|object|embed|img|svg|link|meta|div|span|a|p|form|input|button|body|head|html)\b|\bon(?:error|load|click|mouseover|focus)\s*=|javascript\s*:/i;

interface AmbiguityRule {
  pattern: RegExp;
  label: string;
  explanation: string;
  question: string;
  priority: number;
}

const AMBIGUITY_RULES: AmbiguityRule[] = [
  {
    pattern: /\bmodern\b/gi,
    label: 'modern',
    explanation: 'Visual direction is unspecified.',
    question: 'Do you have design references or brand guidelines?',
    priority: 3,
  },
  {
    pattern: /\bsleek\b/gi,
    label: 'sleek',
    explanation: 'Visual style and layout tone are subjective and undefined.',
    question: 'Can you share 2–3 examples of sites that match the look you want?',
    priority: 3,
  },
  {
    pattern: /\bclean\b/gi,
    label: 'clean',
    explanation: 'Layout density, typography, and visual references are not defined.',
    question: 'What visual references or brand guidelines define the desired look?',
    priority: 3,
  },
  {
    pattern: /\bminimal(?:ist)?\b/gi,
    label: 'minimal',
    explanation: 'The level of content density and visual restraint is unspecified.',
    question: 'Do you have examples of the minimal layout style you prefer?',
    priority: 3,
  },
  {
    pattern: /\b(?:fresh|cool|nice|stunning|eye-catching|premium|luxury|trendy|polished|bold|vibrant|professional)\b/gi,
    label: 'subjective style',
    explanation: 'Subjective aesthetic descriptor with no reference or brand criteria.',
    question: 'Do you have design references or brand guidelines to anchor the visual style?',
    priority: 3,
  },
  {
    pattern: /\bquickly\b/gi,
    label: 'quickly',
    explanation: 'No delivery date is stated.',
    question: 'What is the target delivery date?',
    priority: 4,
  },
  {
    pattern: /\b(?:as soon as possible|asap|right away|immediately|urgently|urgent|rush|quick turnaround)\b/gi,
    label: 'urgent timeline',
    explanation: 'Urgency is expressed without a concrete target date.',
    question: 'What exact calendar date or deadline do you need delivery by?',
    priority: 4,
  },
  {
    pattern: /\b(?:soon|timely|fast)\b/gi,
    label: 'timeline',
    explanation: 'No specific delivery date or performance target is stated.',
    question: 'What is the target delivery date or measurable speed expectation?',
    priority: 4,
  },
  {
    pattern: /\bsimple\b/gi,
    label: 'simple',
    explanation: 'Scope boundary and expected level of functionality are not defined.',
    question: 'Which exact sections and actions are required, and what can stay out of scope?',
    priority: 2,
  },
  {
    pattern: /\buser[- ]friendly\b/gi,
    label: 'user-friendly',
    explanation: 'No target audience, device constraints, or usability standard is defined.',
    question: 'Who is the primary audience and which user tasks matter most?',
    priority: 2,
  },
  {
    pattern: /\b(?:intuitive|easy(?:\s+to\s+use)?|seamless|straightforward|frictionless|lightweight)\b/gi,
    label: 'usability',
    explanation: 'Desired ease of use is stated without concrete flows or accessibility criteria.',
    question: 'Which key user flows must be verified during review?',
    priority: 2,
  },
  {
    pattern: /\bbasic\b/gi,
    label: 'basic',
    explanation: 'The minimum required feature set is not listed.',
    question: 'Which features are essential for the first release?',
    priority: 2,
  },
  {
    pattern: /\b(?:scalable|robust|reliable|flexible|optimized|high[- ]converting|engaging)\b/gi,
    label: 'quality target',
    explanation: 'Performance or outcome expectation is stated without measurable criteria.',
    question: 'How will you measure whether this requirement is met?',
    priority: 5,
  },
  {
    pattern: /\b(?:affordable|reasonable|cheap|low[- ]cost)\b/gi,
    label: 'budget',
    explanation: 'Budget expectations are hinted at without a numerical range.',
    question: 'What budget range is approved for this project?',
    priority: 5,
  },
  {
    pattern: /\b(?:maybe|possibly|ideally|if possible|might need)\b/gi,
    label: 'tentative scope',
    explanation: 'Tentative phrasing leaves whether this item is in scope undecided.',
    question: 'Is this item required for launch or optional for a later phase?',
    priority: 4,
  },
  {
    pattern: /\b(?:etc\.?|and more|and so on)\b/gi,
    label: 'open-ended list',
    explanation: 'Open-ended phrasing leaves additional items unspecified.',
    question: 'Can you confirm the complete list of items expected in scope?',
    priority: 2,
  },
];

interface FeatureRule {
  key: string;
  label: string;
  deliverable: string;
  match: RegExp;
  negativeMatch: RegExp;
  /** Optional regex to capture specific detail from the same segment */
  excludeLabel: string;
}

const FEATURE_RULES: FeatureRule[] = [
  {
    key: 'login',
    label: 'User login or accounts',
    excludeLabel: 'Login / user accounts',
    deliverable: 'User authentication and login flow',
    match: /\b(?:login|log\s+in|sign[\s-]in|user\s+accounts?|member\s+area|authentication|auth)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|not\s+including|exclude|excluding|skip|won'?t\s+need|neither|nor)\b[^.;,]{0,24}\b(?:login|log\s+in|sign[\s-]in|user\s+accounts?|member\s+area|authentication|auth)\b|\b(?:login|log\s+in|sign[\s-]in|user\s+accounts?|authentication)\s+(?:is\s+)?(?:not\s+required|not\s+needed|excluded|out\s+of\s+scope)\b/i,
  },
  {
    key: 'payments',
    label: 'Online payments or checkout',
    excludeLabel: 'Online payments',
    deliverable: 'Online payment / checkout integration',
    match: /\b(?:online\s+payments?|payments?|checkout|stripe|paypal|billing|subscriptions?|e-?commerce|shopping\s+cart)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|not\s+including|exclude|excluding|skip|won'?t\s+need|neither|nor)\b[^.;,]{0,24}\b(?:online\s+payments?|payments?|checkout|stripe|paypal|billing|subscriptions?|e-?commerce|shopping\s+cart)\b|\b(?:online\s+payments?|payments?|checkout)\s+(?:are\s+|is\s+)?(?:not\s+required|not\s+needed|excluded|out\s+of\s+scope)\b/i,
  },
  {
    key: 'blog',
    label: 'Blog section',
    excludeLabel: 'Blog',
    deliverable: 'Blog listing and article layout',
    match: /\bblog\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|not\s+including|exclude|excluding|skip|won'?t\s+need|neither|nor)\b[^.;,]{0,18}\bblog\b|\bblog\s+(?:is\s+)?(?:not\s+required|not\s+needed|needed|excluded|out\s+of\s+scope)\b/i,
  },
  {
    key: 'contact_form',
    label: 'Contact form',
    excludeLabel: 'Contact form',
    deliverable: 'Contact form',
    match: /\bcontact\s+form\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\bcontact\s+form\b/i,
  },
  {
    key: 'signup_form',
    label: 'Signup form',
    excludeLabel: 'Signup form',
    deliverable: 'Signup form',
    match: /\bsign[\s-]?up\s+form\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\bsign[\s-]?up\s+form\b/i,
  },
  {
    key: 'pdf_brochure',
    label: 'Downloadable PDF brochure',
    excludeLabel: 'PDF download',
    deliverable: 'Downloadable PDF brochure',
    match: /\b(?:downloadable\s+pdf(?:\s+brochure)?|pdf\s+brochure|pdf\s+download)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,20}\bpdf\b/i,
  },
  {
    key: 'responsive',
    label: 'Mobile-responsive layout',
    excludeLabel: 'Mobile responsiveness',
    deliverable: 'Mobile-responsive layout',
    match: /\b(?:mobile[- ]responsive(?:\s+layout)?|responsive\s+(?:layout|design)|works?\s+on\s+mobile)\b/i,
    negativeMatch: /\b(?:no|without|not)\s+(?:mobile[- ])?responsive\b/i,
  },
  {
    key: 'cms',
    label: 'Content management system (CMS)',
    excludeLabel: 'CMS',
    deliverable: 'CMS setup for editing content',
    match: /\b(?:cms|content\s+management|admin\s+panel|edit\s+(?:the\s+)?(?:pages|copy|content)\s+ourselves)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\b(?:cms|content\s+management|admin\s+panel)\b/i,
  },
  {
    key: 'booking',
    label: 'Booking or scheduling',
    excludeLabel: 'Booking / scheduling',
    deliverable: 'Booking or scheduling flow',
    match: /\b(?:booking(?:\s+system|\s+form)?|scheduling|appointments?|calendar\s+integration)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\b(?:booking|scheduling|appointments?|calendar)\b/i,
  },
  {
    key: 'newsletter',
    label: 'Newsletter signup',
    excludeLabel: 'Newsletter',
    deliverable: 'Newsletter signup integration',
    match: /\b(?:newsletter|mailing\s+list|email\s+updates?)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\b(?:newsletter|mailing\s+list)\b/i,
  },
  {
    key: 'search',
    label: 'Site search',
    excludeLabel: 'Site search',
    deliverable: 'Site search functionality',
    match: /\b(?:site\s+search|search\s+bar|search\s+function(?:ality)?|filtering|filters?)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\b(?:search|filters?)\b/i,
  },
  {
    key: 'analytics',
    label: 'Analytics tracking',
    excludeLabel: 'Analytics',
    deliverable: 'Analytics tracking setup',
    match: /\b(?:analytics|google\s+analytics|plausible|conversion\s+tracking)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\banalytics\b/i,
  },
  {
    key: 'seo',
    label: 'SEO setup',
    excludeLabel: 'SEO',
    deliverable: 'On-page SEO metadata setup',
    match: /\b(?:seo|search\s+engine\s+optimization)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\bseo\b/i,
  },
  {
    key: 'multilingual',
    label: 'Multilingual support',
    excludeLabel: 'Multilingual support',
    deliverable: 'Multilingual content support',
    match: /\b(?:multilingual|multi[- ]language|bilingual|translations?)\b/i,
    negativeMatch: /\b(?:no|without|don'?t\s+need|do\s+not\s+need|exclude|skip)\b[^.;,]{0,18}\b(?:multilingual|multi[- ]language|translations?)\b/i,
  },
];

// Explicit check for phrasing like "No blog needed"
function isNegatedFeature(segmentText: string, rule: FeatureRule): boolean {
  if (rule.negativeMatch.test(segmentText)) return true;
  // Also handle trailing "X not needed" / "no X needed" / "no X required"
  const escapedKey = rule.key === 'contact_form' ? 'contact\\s+form'
    : rule.key === 'signup_form' ? 'sign[\\s-]?up\\s+form'
    : rule.key === 'pdf_brochure' ? 'pdf(?:\\s+brochure)?'
    : rule.key === 'payments' ? '(?:online\\s+)?payments?'
    : rule.key;
  const genericNegRe = new RegExp(
    `\\b(?:no|without|exclude|skip|zero)\\s+${escapedKey}(?:\\s+(?:needed|required|necessary))?\\b|\\b${escapedKey}\\s+(?:is\\s+|are\\s+)?not\\s+(?:needed|required|necessary|included)\\b`,
    'i'
  );
  return genericNegRe.test(segmentText);
}

interface ProjectTypeRule {
  label: string;
  deliverableText: string;
  match: RegExp;
  isWebLike: boolean;
}

const PROJECT_TYPE_RULES: ProjectTypeRule[] = [
  { label: 'marketing website', deliverableText: 'Marketing website', match: /\bmarketing\s+web\s?site\b/i, isWebLike: true },
  { label: 'landing page', deliverableText: 'Landing page', match: /\blanding\s+page\b/i, isWebLike: true },
  { label: 'microsite', deliverableText: 'Microsite', match: /\bmicrosite\b/i, isWebLike: true },
  { label: 'web application', deliverableText: 'Web application', match: /\bweb\s+app(?:lication)?\b/i, isWebLike: true },
  { label: 'online store', deliverableText: 'Online store', match: /\b(?:online\s+store|e-?commerce\s+(?:site|store|website))\b/i, isWebLike: true },
  { label: 'portfolio site', deliverableText: 'Portfolio website', match: /\bportfolio\s+(?:site|website)\b/i, isWebLike: true },
  { label: 'website redesign', deliverableText: 'Website redesign', match: /\b(?:website|site)\s+redesign\b/i, isWebLike: true },
  { label: 'mobile app', deliverableText: 'Mobile application', match: /\bmobile\s+app(?:lication)?\b/i, isWebLike: false },
  { label: 'dashboard', deliverableText: 'Dashboard interface', match: /\bdashboard\b/i, isWebLike: true },
  { label: 'client portal', deliverableText: 'Client portal', match: /\b(?:client|customer)\s+portal\b/i, isWebLike: true },
  { label: 'website', deliverableText: 'Website', match: /\bweb\s?site\b|\bsite\b/i, isWebLike: true },
];

const MONTH_PATTERN =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const WEEKDAY_PATTERN = '(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun)';

const DATE_EXPRESSION_RE = new RegExp(
  `(?:${WEEKDAY_PATTERN},?\\s+)?${MONTH_PATTERN}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?` +
    `|\\b\\d{4}-\\d{2}-\\d{2}\\b` +
    `|\\b\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?\\b` +
    `|\\bend\\s+of\\s+(?:Q[1-4]|${MONTH_PATTERN}|(?:the\\s+)?month|(?:the\\s+)?week)\\b` +
    `|\\b(?:within|in)\\s+\\d+\\s+(?:days?|weeks?|months?)\\b`,
  'gi'
);

const CONTENT_DATE_CONTEXT_RE = /\b(?:supply|provide|send|deliver|share|hand\s+over)\b[^.]{0,45}\b(?:copy|text|images|photos|photography|content|assets|brand|logo|guidelines)\b|\b(?:copy|text|images|photos|photography|content|assets|brand|logo)\b[^.]{0,35}\bby\b/i;

const LAUNCH_DATE_CONTEXT_RE = /\b(?:launch|live|release|ship|go[\s-]live|target\s+launch|deadline|due|ready\s+by|complete(?:d)?\s+by|deliver(?:y|ed)?\s+by|finish(?:ed)?\s+by|before)\b/i;

function normalizeDateKey(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(new RegExp(`^${WEEKDAY_PATTERN},?\\s+`, 'i'), '')
    .replace(/(st|nd|rd|th)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const monthMap: Record<string, string> = {
    jan: 'jan', january: 'jan',
    feb: 'feb', february: 'feb',
    mar: 'mar', march: 'mar',
    apr: 'apr', april: 'apr',
    may: 'may',
    jun: 'jun', june: 'jun',
    jul: 'jul', july: 'jul',
    aug: 'aug', august: 'aug',
    sep: 'sep', sept: 'sep', september: 'sep',
    oct: 'oct', october: 'oct',
    nov: 'nov', november: 'nov',
    dec: 'dec', december: 'dec',
  };
  return cleaned.replace(new RegExp(`^(${MONTH_PATTERN})\\b`, 'i'), (m) => monthMap[m.toLowerCase()] ?? m.toLowerCase());
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12,
};

interface DateMention {
  rawDate: string;
  normalized: string;
  kind: 'launch' | 'content' | 'unspecified';
  source: SourceSpan;
}

function addUniqueQuestion(
  questions: ClientQuestion[],
  seenNormalized: Set<string>,
  text: string,
  origin: ClientQuestion['origin'],
  source: SourceSpan | null
): void {
  const norm = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm || seenNormalized.has(norm)) return;
  seenNormalized.add(norm);
  questions.push({
    id: nextId('q'),
    category: 'question',
    text: text.trim(),
    origin,
    source,
    status: 'needs_clarification',
  });
}

function normalizePhraseList(raw: string): string {
  return raw.replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
}

export function analyzeClientRequest(originalRequest: string): AnalysisResult {
  const confirmed: ConfirmedRequirement[] = [];
  const unclear: UnclearItem[] = [];
  const missing: MissingDecision[] = [];
  const needsReview: NeedsReviewItem[] = [];
  const deliverables: DeliverableItem[] = [];
  const questions: ClientQuestion[] = [];

  if (!originalRequest.trim()) {
    return { confirmed, unclear, missing, needsReview, deliverables, questions };
  }

  const segments = segmentText(originalRequest);

  let detectedProjectType: { label: string; deliverableText: string; isWebLike: boolean; source: SourceSpan } | null = null;
  let detectedPageCount: string | null = null;
  let detectedPageList: string | null = null;
  let hasContentOwnership = false;
  let hasAcceptanceCriteria = false;

  const includedFeatures = new Map<string, { rule: FeatureRule; text: string; source: SourceSpan }>();
  const excludedFeatures = new Map<string, { rule: FeatureRule; source: SourceSpan }>();
  const genericExclusions = new Set<string>();
  const unclearLabelsSeen = new Set<string>();
  const dateMentions: DateMention[] = [];

  const featureConflicts: Array<{ label: string; includedSource: SourceSpan; excludedSource: SourceSpan }> = [];

  // Track which segments contributed to a rule match
  const matchedSegments = new Set<number>();

  for (let sIdx = 0; sIdx < segments.length; sIdx += 1) {
    const seg = segments[sIdx];
    const segSpan = makeSourceSpan(originalRequest, seg.start, seg.end);
    const trimmed = seg.text.trim();

    if (!trimmed) continue;

    // 1. Safe plain-text handling for HTML or script tags
    if (HTML_OR_SCRIPT_RE.test(trimmed)) {
      needsReview.push({
        id: nextId('nr'),
        category: 'needs_review',
        text: trimmed,
        reason: 'Contains HTML or script-like markup — shown as plain text only and not classified as a requirement.',
        source: segSpan,
        status: 'needs_clarification',
      });
      matchedSegments.add(sIdx);
      continue;
    }

    // Skip pure headers / sign-offs
    if (SECTION_HEADER_RE.test(trimmed) || SHORT_CLOSER_RE.test(trimmed)) {
      matchedSegments.add(sIdx);
      continue;
    }

    let segmentMatchedSomething = false;

    // 2. Project type detection (only keep the most specific first hit)
    if (!detectedProjectType) {
      for (const rule of PROJECT_TYPE_RULES) {
        if (rule.match.test(trimmed)) {
          // Make sure it's not explicitly negated like "No website needed"
          const negProject = new RegExp(`\\bno\\s+(?:${rule.label.replace(/\s+/g, '\\s+')}|website|site)\\s+(?:needed|required)\\b`, 'i');
          if (!negProject.test(trimmed)) {
            detectedProjectType = {
              label: rule.label,
              deliverableText: rule.deliverableText,
              isWebLike: rule.isWebLike,
              source: segSpan,
            };
            segmentMatchedSomething = true;
            break;
          }
        }
      }
    }

    // 3. Explicit page count & page list detection (preserve verbatim!)
    const pageCountMatch = trimmed.match(
      /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[\s-]+pages?\b/i
    );
    if (pageCountMatch) {
      const rawNum = pageCountMatch[1].toLowerCase();
      const numVal = /^\d+$/.test(rawNum) ? Number(rawNum) : NUMBER_WORDS[rawNum] ?? rawNum;
      detectedPageCount = String(numVal);

      // Check if page names follow a colon in the same segment
      const listAfterColon = trimmed.match(/pages?[^:]*:\s*([^.]+)\.?$/i);
      if (listAfterColon && listAfterColon[1]) {
        detectedPageList = normalizePhraseList(listAfterColon[1]);
      }

      const pageSummary = detectedPageList
        ? `${detectedPageCount} pages requested: ${detectedPageList}.`
        : `${detectedPageCount} pages requested.`;

      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: pageSummary,
        source: segSpan,
        status: 'extracted',
        polarity: 'included',
      });
      segmentMatchedSomething = true;
    }

    // 4. Feature & exclusion detection (strictly respect negation!)
    for (const fRule of FEATURE_RULES) {
      const hasNegation = isNegatedFeature(trimmed, fRule);
      if (hasNegation) {
        if (!excludedFeatures.has(fRule.key)) {
          excludedFeatures.set(fRule.key, { rule: fRule, source: segSpan });
          confirmed.push({
            id: nextId('conf'),
            category: 'confirmed',
            text: `Excluded: ${fRule.excludeLabel} is explicitly not required.`,
            source: segSpan,
            status: 'extracted',
            polarity: 'excluded',
          });
        }
        segmentMatchedSomething = true;
      } else if (fRule.match.test(trimmed)) {
        // Avoid falsely matching a page name like "Contact" unless "contact form" appears — already strict in regex.
        if (!includedFeatures.has(fRule.key)) {
          // Capture optional extra detail for contact form (e.g., "with email notifications")
          let detailText = fRule.label;
          if (fRule.key === 'contact_form') {
            const extraMatch = trimmed.match(/\bcontact\s+form\s+(with\s+[^.,;]+)/i);
            if (extraMatch && extraMatch[1]) {
              detailText = `Contact form ${extraMatch[1].trim()}`;
            }
          } else if (fRule.key === 'pdf_brochure') {
            const extraMatch = trimmed.match(/\b(?:downloadable\s+pdf(?:\s+brochure)?|pdf\s+brochure)\s+(on\s+the\s+[^.,;]+)/i);
            if (extraMatch && extraMatch[1]) {
              detailText = `Downloadable PDF brochure ${extraMatch[1].trim()}`;
            }
          } else if (fRule.key === 'signup_form') {
            const extraMatch = trimmed.match(/\bsign[\s-]?up\s+form\s+(for\s+[^.,;]+)/i);
            if (extraMatch && extraMatch[1]) {
              detailText = `Signup form ${extraMatch[1].trim()}`;
            }
          }

          includedFeatures.set(fRule.key, { rule: fRule, text: `${detailText}.`, source: segSpan });
        }
        segmentMatchedSomething = true;
      }
    }

    // 5. Generic explicit exclusions ("no X required", "no X needed", "without X", "exclude X")
    const genericNoRe = /\bno\s+([a-z][a-z\s-]{1,28}?)\s+(?:required|needed|necessary)\b/gi;
    let gMatch: RegExpExecArray | null;
    while ((gMatch = genericNoRe.exec(trimmed)) !== null) {
      const target = gMatch[1].trim().toLowerCase();
      const alreadyCaptured = Array.from(excludedFeatures.values()).some((ex) =>
        ex.rule.excludeLabel.toLowerCase().includes(target) || target.includes(ex.rule.key.replace('_', ' '))
      );
      if (!alreadyCaptured && !genericExclusions.has(target)) {
        genericExclusions.add(target);
        const capitalized = target.charAt(0).toUpperCase() + target.slice(1);
        confirmed.push({
          id: nextId('conf'),
          category: 'confirmed',
          text: `Excluded: ${capitalized} is explicitly not required.`,
          source: segSpan,
          status: 'extracted',
          polarity: 'excluded',
        });
        missing.push({
          id: nextId('miss'),
          category: 'missing',
          topic: capitalized,
          text: `Explicitly excluded by client: ${capitalized}.`,
          state: 'explicitly_excluded',
          status: 'resolved',
          source: segSpan,
        });
      }
      segmentMatchedSomething = true;
    }

    // 6. Content ownership detection
    if (
      /\b(?:we|our\s+team|i|the\s+client|client)\s+(?:will|'ll)\s+(?:supply|provide|send|share|deliver|write)\b/i.test(trimmed) &&
      /\b(?:copy|text|content|images?|photos?|photography|brand(?:ing|\s+guidelines)?|logo|assets)\b/i.test(trimmed)
    ) {
      hasContentOwnership = true;
      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: trimmed.endsWith('.') ? trimmed : `${trimmed}.`,
        source: segSpan,
        status: 'extracted',
        polarity: 'included',
      });
      segmentMatchedSomething = true;
    } else if (
      /\b(?:you|your\s+team|agency|freelancer|designer)\s+(?:will|'ll)\s+(?:write|supply|provide|create)\s+(?:the\s+)?(?:copy|text|content|images?|photos?|logo)\b/i.test(trimmed)
    ) {
      hasContentOwnership = true;
      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: trimmed.endsWith('.') ? trimmed : `${trimmed}.`,
        source: segSpan,
        status: 'extracted',
        polarity: 'included',
      });
      segmentMatchedSomething = true;
    }

    // 7. Acceptance criteria detection
    if (
      /\b(?:ready\s+for\s+approval|acceptance\s+criteria|sign[\s-]?off|definition\s+of\s+done|approved\s+(?:when|once)|considered\s+(?:complete|done)\s+(?:when|once))\b/i.test(
        trimmed
      )
    ) {
      hasAcceptanceCriteria = true;
      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: `Acceptance criteria stated: ${trimmed.endsWith('.') ? trimmed : `${trimmed}.`}`,
        source: segSpan,
        status: 'extracted',
        polarity: 'included',
      });
      segmentMatchedSomething = true;
    }

    // 8. Budget detection (explicit currency figure only)
    const budgetMatch = trimmed.match(/\bbudget\b[^.\n]{0,30}([$£€]\s?\d[\d,]*(?:\.\d{2})?k?)/i);
    if (budgetMatch) {
      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: `Stated budget: ${budgetMatch[1].trim()}.`,
        source: segSpan,
        status: 'extracted',
        polarity: 'included',
      });
      segmentMatchedSomething = true;
    }

    // 9. Date / deadline detection
    DATE_EXPRESSION_RE.lastIndex = 0;
    let dMatch: RegExpExecArray | null;
    while ((dMatch = DATE_EXPRESSION_RE.exec(trimmed)) !== null) {
      const rawDate = dMatch[0].trim();
      const norm = normalizeDateKey(rawDate);
      const isContent = CONTENT_DATE_CONTEXT_RE.test(trimmed);
      const isLaunch = !isContent && LAUNCH_DATE_CONTEXT_RE.test(trimmed);

      dateMentions.push({
        rawDate,
        normalized: norm,
        kind: isContent ? 'content' : isLaunch ? 'launch' : 'unspecified',
        source: segSpan,
      });
      segmentMatchedSomething = true;
    }

    // 10. Unclear wording detection (exact substring match inside originalRequest!)
    for (const aRule of AMBIGUITY_RULES) {
      aRule.pattern.lastIndex = 0;
      let uMatch: RegExpExecArray | null;
      while ((uMatch = aRule.pattern.exec(seg.text)) !== null) {
        const matchedText = uMatch[0];
        const termKey = matchedText.toLowerCase();
        // Avoid duplicating the exact same word or conflicting with "fast" inside "as fast" when "quickly" already present? Keep distinct words!
        if (unclearLabelsSeen.has(termKey)) continue;
        unclearLabelsSeen.add(termKey);

        const termSpan = makeSourceSpan(
          originalRequest,
          seg.start + uMatch.index,
          seg.start + uMatch.index + matchedText.length
        );

        unclear.push({
          id: nextId('unc'),
          category: 'unclear',
          term: termSpan.quote,
          text: aRule.explanation,
          suggestedQuestion: aRule.question,
          source: termSpan,
          status: 'needs_clarification',
        });
        segmentMatchedSomething = true;
        break;
      }
    }

    // 11. Track greeting/sign-off lines so they don't clutter "Needs review"
    if (GREETING_OR_SIGNOFF_RE.test(trimmed) && !segmentMatchedSomething) {
      matchedSegments.add(sIdx);
    } else if (segmentMatchedSomething) {
      matchedSegments.add(sIdx);
    }
  }

  // Insert project type as the first confirmed requirement (so "A website is requested." leads cleanly)
  if (detectedProjectType) {
    const label = detectedPageCount
      ? `A ${detectedPageCount}-page ${detectedProjectType.label} is requested.`
      : `A ${detectedProjectType.label} is requested.`;
    // If we already inserted a separate page count entry matching the exact same line, keep both clear without duplicating the label
    const firstIsPage = confirmed.length > 0 && confirmed[0].text.includes('pages requested');
    if (firstIsPage && detectedPageList) {
      // Keep page list requirement distinct and clear
      confirmed.unshift({
        id: nextId('conf'),
        category: 'confirmed',
        text: `A ${detectedProjectType.label} is requested.`,
        source: detectedProjectType.source,
        status: 'extracted',
        polarity: 'included',
      });
    } else {
      confirmed.unshift({
        id: nextId('conf'),
        category: 'confirmed',
        text: label,
        source: detectedProjectType.source,
        status: 'extracted',
        polarity: 'included',
      });
    }
  }

  // Reconcile included vs excluded features (flag real scope conflicts, never silently pick!)
  for (const [key, inc] of includedFeatures.entries()) {
    const exc = excludedFeatures.get(key);
    if (exc) {
      featureConflicts.push({
        label: inc.rule.excludeLabel,
        includedSource: inc.source,
        excludedSource: exc.source,
      });
      missing.push({
        id: nextId('miss'),
        category: 'missing',
        topic: `Conflicting scope: ${inc.rule.excludeLabel}`,
        text: `The request both asks for "${inc.rule.excludeLabel}" and excludes it. Confirm which instruction applies.`,
        state: 'conflict',
        status: 'needs_clarification',
        source: inc.source,
        conflictSources: [inc.source, exc.source],
        conflictOptions: [`Include ${inc.rule.excludeLabel}`, `Exclude ${inc.rule.excludeLabel}`],
      });
    } else {
      confirmed.push({
        id: nextId('conf'),
        category: 'confirmed',
        text: inc.text,
        source: inc.source,
        status: 'extracted',
        polarity: 'included',
      });
      deliverables.push({
        id: nextId('del'),
        category: 'deliverable',
        text: inc.rule.deliverable,
        group: 'stated',
        checked: false,
        source: inc.source,
        status: 'extracted',
      });
    }
  }

  // Surface excluded features clearly inside Missing Decisions as "Explicitly excluded"
  for (const [key, exc] of excludedFeatures.entries()) {
    if (includedFeatures.has(key)) continue;
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: exc.rule.excludeLabel,
      text: `Explicitly excluded by client — do not add to scope.`,
      state: 'explicitly_excluded',
      status: 'resolved',
      source: exc.source,
    });
  }

  // Reconcile launch deadlines vs content deadlines (NEVER silently pick between conflicting dates!)
  const launchDates = dateMentions.filter((d) => d.kind === 'launch' || d.kind === 'unspecified');
  const uniqueLaunchDates: DateMention[] = [];
  const seenDateNorm = new Set<string>();
  for (const dm of launchDates) {
    if (!seenDateNorm.has(dm.normalized)) {
      seenDateNorm.add(dm.normalized);
      uniqueLaunchDates.push(dm);
    }
  }

  let hasLaunchDate = false;
  let hasDeadlineConflict = false;

  if (uniqueLaunchDates.length >= 2) {
    hasDeadlineConflict = true;
    const optionList = uniqueLaunchDates.map((d) => d.rawDate);
    missing.unshift({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Conflicting delivery deadlines',
      text: `Multiple launch dates appear in the request (${optionList.join(' vs. ')}). Do not commit to either date until the client confirms which applies.`,
      state: 'conflict',
      status: 'needs_clarification',
      source: uniqueLaunchDates[0].source,
      conflictSources: uniqueLaunchDates.map((d) => d.source),
      conflictOptions: optionList,
    });
  } else if (uniqueLaunchDates.length === 1) {
    hasLaunchDate = true;
    confirmed.push({
      id: nextId('conf'),
      category: 'confirmed',
      text: `Target delivery date stated: ${uniqueLaunchDates[0].rawDate}.`,
      source: uniqueLaunchDates[0].source,
      status: 'extracted',
      polarity: 'included',
    });
  }

  // Add unmatched non-trivial segments to "Needs review" instead of guessing
  for (let sIdx = 0; sIdx < segments.length; sIdx += 1) {
    if (matchedSegments.has(sIdx)) continue;
    const seg = segments[sIdx];
    const trimmed = seg.text.trim();
    if (trimmed.length < 4) continue;
    if (/^[a-zA-Z\s]{1,20}$/.test(trimmed) && trimmed.split(/\s+/).length <= 2) continue;

    needsReview.push({
      id: nextId('nr'),
      category: 'needs_review',
      text: trimmed,
      reason: 'Could not classify confidently with rule-based checks — review manually.',
      source: makeSourceSpan(originalRequest, seg.start, seg.end),
      status: 'needs_clarification',
    });
  }

  // Build relevant Missing Decisions (contextual, not dumping every conceivable field)
  const isWebLike = detectedProjectType?.isWebLike ?? /\b(?:web\s?site|site|page|app|portal)\b/i.test(originalRequest);
  const isSingleLandingPage = detectedProjectType?.label === 'landing page';

  if (isWebLike && !detectedPageCount && !detectedPageList && !isSingleLandingPage) {
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Page list and purpose',
      text: 'The request does not list which pages are needed or the goal of each page.',
      state: 'not_specified',
      status: 'needs_clarification',
      source: null,
    });
  }

  const nonExcludedFeatureCount = Array.from(includedFeatures.keys()).filter((k) => !excludedFeatures.has(k)).length;
  if (nonExcludedFeatureCount === 0) {
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Required functionality',
      text: 'No specific features or visitor actions are described.',
      state: 'not_specified',
      status: 'needs_clarification',
      source: null,
    });
  }

  if (!hasContentOwnership) {
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Who supplies text and images',
      text: 'Content ownership (copy, images, logo, and brand assets) is not stated.',
      state: 'not_specified',
      status: 'needs_clarification',
      source: null,
    });
  }

  if (!hasLaunchDate && !hasDeadlineConflict) {
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Delivery date',
      text: 'No calendar delivery date or launch deadline is stated.',
      state: 'not_specified',
      status: 'needs_clarification',
      source: null,
    });
  }

  if (!hasAcceptanceCriteria) {
    missing.push({
      id: nextId('miss'),
      category: 'missing',
      topic: 'Acceptance criteria',
      text: 'The request does not define how the finished work will be reviewed and approved.',
      state: 'not_specified',
      status: 'needs_clarification',
      source: null,
    });
  }

  // Build Proposed Deliverables (stated items first, optional/inferred clearly under "proposed")
  if (detectedProjectType) {
    const scopeNote =
      !detectedPageCount && nonExcludedFeatureCount === 0 && !isSingleLandingPage
        ? `, with scope pending client confirmation.`
        : detectedPageList
        ? ` (${detectedPageCount ? `${detectedPageCount} pages: ` : ''}${detectedPageList}).`
        : detectedPageCount
        ? ` (${detectedPageCount} pages).`
        : `.`;

    deliverables.unshift({
      id: nextId('del'),
      category: 'deliverable',
      text: `A ${detectedProjectType.label}${scopeNote}`,
      group: 'stated',
      checked: false,
      source: detectedProjectType.source,
      status: 'extracted',
    });
  } else if (deliverables.length === 0) {
    deliverables.push({
      id: nextId('del'),
      category: 'deliverable',
      text: 'Primary deliverable — scope pending client confirmation.',
      group: 'proposed',
      checked: false,
      note: 'No clear deliverable type was matched in the request.',
      source: null,
      status: 'needs_clarification',
    });
  }

  // Only suggest lightweight, non-invented kickoff deliverables under "proposed"
  if (unclear.some((u) => ['modern', 'sleek', 'clean', 'minimal', 'subjective style'].includes(u.term.toLowerCase()) || u.text.toLowerCase().includes('visual'))) {
    deliverables.push({
      id: nextId('del'),
      category: 'deliverable',
      text: 'Visual direction check-in before build',
      group: 'proposed',
      checked: false,
      note: 'Optional step to align on visual references before design work starts.',
      source: null,
      status: 'needs_clarification',
    });
  }

  if (!hasContentOwnership) {
    deliverables.push({
      id: nextId('del'),
      category: 'deliverable',
      text: 'Content handoff checklist',
      group: 'proposed',
      checked: false,
      note: 'Optional tracker once text and image ownership is agreed.',
      source: null,
      status: 'needs_clarification',
    });
  }

  if (hasDeadlineConflict) {
    deliverables.push({
      id: nextId('del'),
      category: 'deliverable',
      text: 'Confirmed milestone schedule after deadline clarification',
      group: 'proposed',
      checked: false,
      note: 'Hold off committing dates until the client resolves the conflict.',
      source: null,
      status: 'needs_clarification',
    });
  }

  // Build deduplicated Client Questions in logical priority order
  const seenQ = new Set<string>();

  // 1. Conflicts first
  for (const m of missing) {
    if (m.state === 'conflict' && m.conflictOptions && m.conflictOptions.length >= 2) {
      if (m.topic === 'Conflicting delivery deadlines') {
        addUniqueQuestion(
          questions,
          seenQ,
          `Which target delivery date applies: ${m.conflictOptions.join(' or ')}?`,
          'conflict',
          m.source
        );
      } else {
        addUniqueQuestion(
          questions,
          seenQ,
          `Should this project ${m.conflictOptions.join(' or ').toLowerCase()}?`,
          'conflict',
          m.source
        );
      }
    }
  }

  // 2. Scope / pages / features missing decisions
  const missingQuestionMap: Record<string, string> = {
    'Page list and purpose': `Which pages should the ${detectedProjectType?.label ?? 'website'} include?`,
    'Required functionality': 'What should visitors be able to do?',
    'Who supplies text and images': 'Who will provide the text and images?',
    'Delivery date': 'What is the target delivery date?',
    'Acceptance criteria': `How will we know the ${detectedProjectType?.label ?? 'project'} is ready for approval?`,
  };

  // Follow natural client-friendly order: pages -> functionality -> visual references -> ownership -> delivery date -> approval
  const pushMissingQ = (topic: string) => {
    const entry = missing.find((m) => m.topic === topic && m.state === 'not_specified');
    if (entry && missingQuestionMap[topic]) {
      addUniqueQuestion(questions, seenQ, missingQuestionMap[topic], 'missing', null);
    }
  };

  pushMissingQ('Page list and purpose');
  pushMissingQ('Required functionality');

  // 3. Unclear wording questions (visual references, usability, etc.)
  for (const u of unclear) {
    const qLower = u.suggestedQuestion.toLowerCase();
    const isDeliveryDateQ =
      qLower.includes('target delivery date') || qLower.includes('exact calendar date');
    // Avoid duplicating delivery-date question — missing-decision pass or conflict question covers it cleanly
    if (isDeliveryDateQ && (hasDeadlineConflict || !hasLaunchDate)) {
      continue;
    }
    addUniqueQuestion(questions, seenQ, u.suggestedQuestion, 'unclear', u.source);
  }

  pushMissingQ('Who supplies text and images');
  pushMissingQ('Delivery date');
  pushMissingQ('Acceptance criteria');

  // Note: featureConflicts are already covered in conflicts loop above; keep unused warning clean
  void featureConflicts;

  return {
    confirmed,
    unclear,
    missing,
    needsReview,
    deliverables,
    questions,
  };
}
