export const antonyms = [
  ["abundant", "scarce"], ["accept", "reject"], ["advance", "retreat"],
  ["ancient", "modern"], ["arrive", "depart"], ["conceal", "reveal"],
  ["expand", "contract"], ["flexible", "rigid"], ["include", "exclude"],
  ["initial", "final"], ["major", "minor"], ["parallel", "perpendicular"],
  ["praise", "criticize"], ["preserve", "destroy"], ["private", "public"],
  ["remote", "nearby"], ["rough", "smooth"], ["rural", "urban"],
  ["shallow", "deep"], ["temporary", "permanent"], ["voluntary", "compulsory"],
  ["generous", "stingy"], ["complex", "simple"], ["visible", "hidden"],
] as const;

export const synonyms = [
  ["accurate", "precise"], ["begin", "start"], ["brief", "short"],
  ["calm", "tranquil"], ["cautious", "careful"], ["distant", "remote"],
  ["encounter", "meet"], ["evident", "obvious"], ["finish", "complete"],
  ["frequent", "common"], ["genuine", "authentic"], ["gift", "present"],
  ["hardship", "adversity"], ["hasty", "hurried"], ["help", "assist"],
  ["ignore", "disregard"], ["immense", "enormous"], ["intact", "whole"],
  ["observe", "notice"], ["obtain", "acquire"], ["permit", "allow"],
  ["scarce", "rare"], ["silent", "quiet"], ["strong", "sturdy"],
] as const;

export const verbWords = new Set([
  "accept", "reject", "advance", "retreat", "arrive", "depart", "conceal", "reveal",
  "expand", "contract", "include", "exclude", "praise", "criticize", "preserve", "destroy",
  "begin", "start", "encounter", "meet", "finish", "complete", "help", "assist", "ignore",
  "disregard", "observe", "notice", "obtain", "acquire", "permit", "allow",
]);

type VocabularyItem = {
  word: string;
  answer: string;
  distractors: readonly [string, string, string, string];
  explanation: string;
};

export const vocabularyItems: Readonly<Record<"antonym" | "synonym", readonly VocabularyItem[]>> = {
  antonym: [
    { word: "attenuate", answer: "intensify", distractors: ["diminish", "moderate", "stabilize", "redirect"], explanation: "To attenuate means to weaken something. To intensify means to make it stronger. Diminish and moderate also describe reducing its strength." },
    { word: "deteriorate", answer: "improve", distractors: ["decline", "stabilize", "fluctuate", "linger"], explanation: "To deteriorate means to become worse. To improve means to become better. Stabilize means to stop changing." },
    { word: "bolster", answer: "undermine", distractors: ["reinforce", "adjust", "examine", "replace"], explanation: "To bolster means to support or strengthen. To undermine means to weaken. Reinforce means almost the same as bolster." },
    { word: "squander", answer: "conserve", distractors: ["waste", "allocate", "borrow", "redistribute"], explanation: "To squander means to waste a resource. To conserve means to use it sparingly and preserve it. Allocation only describes how it is distributed." },
    { word: "explicit", answer: "implicit", distractors: ["unambiguous", "precise", "official", "deliberate"], explanation: "An explicit statement says something directly. An implicit meaning is conveyed without being stated. Unambiguous is close to explicit." },
    { word: "coherent", answer: "disjointed", distractors: ["consistent", "concise", "exhaustive", "balanced"], explanation: "Coherent ideas fit together logically. Disjointed ideas lack clear connections. Concise describes how briefly they are expressed." },
    { word: "transient", answer: "enduring", distractors: ["fleeting", "gradual", "intermittent", "delayed"], explanation: "Transient describes something short-lived. Enduring describes something that lasts. Fleeting is close to transient." },
    { word: "concur", answer: "disagree", distractors: ["agree", "consult", "clarify", "propose"], explanation: "To concur with an opinion means to agree with it. To disagree means to hold a different view." },
    { word: "augment", answer: "reduce", distractors: ["expand", "estimate", "retain", "compare"], explanation: "To augment an amount means to increase it. To reduce it means to make it smaller. Expand also suggests an increase." },
    { word: "scarcity", answer: "abundance", distractors: ["shortage", "inventory", "distribution", "demand"], explanation: "Scarcity means a limited supply. Abundance means a plentiful supply. Shortage is another word for a lack of something." },
    { word: "obsolete", answer: "current", distractors: ["outdated", "unfamiliar", "common", "portable"], explanation: "An obsolete method is no longer in use or up to date. A current method is in use now. Outdated is close to obsolete." },
    { word: "hostile", answer: "friendly", distractors: ["antagonistic", "indifferent", "assertive", "cautious"], explanation: "Hostile behavior expresses antagonism. Friendly behavior expresses goodwill. Indifference sits between the two." },
  ],
  synonym: [
    { word: "meticulous", answer: "painstaking", distractors: ["cautious", "systematic", "formal", "rigid"], explanation: "Meticulous and painstaking both imply great care over details. Cautious emphasizes avoiding risk." },
    { word: "feasible", answer: "workable", distractors: ["economical", "permanent", "desirable", "necessary"], explanation: "A feasible or workable plan can be carried out. A desirable plan sounds appealing even if it is impractical." },
    { word: "tentative", answer: "provisional", distractors: ["formal", "delayed", "urgent", "binding"], explanation: "A tentative or provisional decision is open to revision. A binding decision commits the parties." },
    { word: "alleviate", answer: "ease", distractors: ["assess", "prevent", "conceal", "withstand"], explanation: "To alleviate a problem is to ease its effects. To prevent it is to stop it from occurring." },
    { word: "scrutinize", answer: "inspect", distractors: ["predict", "revise", "endorse", "compare"], explanation: "To scrutinize something is to inspect it closely. Revising something means changing it." },
    { word: "terse", answer: "curt", distractors: ["obscure", "subtle", "polite", "direct"], explanation: "Terse and curt both suggest brevity that can sound abrupt. A direct response can still be long." },
    { word: "sporadic", answer: "intermittent", distractors: ["isolated", "frequent", "continuous", "scheduled"], explanation: "Sporadic and intermittent events occur with gaps. An isolated event need only occur once." },
    { word: "perfunctory", answer: "cursory", distractors: ["hurried", "rigorous", "repetitive", "orderly"], explanation: "A perfunctory or cursory review gives little attention to detail. A hurried review emphasizes speed, even when the reviewer works carefully." },
    { word: "impartial", answer: "unbiased", distractors: ["uninvolved", "undecided", "indifferent", "lenient"], explanation: "An impartial or unbiased judge favors neither side. An indifferent judge simply does not care about the outcome." },
    { word: "divulge", answer: "disclose", distractors: ["discuss", "dispute", "distort", "withhold"], explanation: "To divulge or disclose information means to reveal it. A discussion need not reveal anything new." },
    { word: "impede", answer: "hinder", distractors: ["interrupt", "oppose", "suspend", "inspect"], explanation: "To impede or hinder progress means to make it more difficult. To suspend it means to stop it for a period." },
    { word: "plausible", answer: "believable", distractors: ["proven", "precise", "familiar", "convenient"], explanation: "A plausible explanation seems believable. A proven explanation has already been established." },
  ],
};

export const analogies = [
  { rule: "A worker and their workplace", pairs: [
    ["librarian", "library"], ["baker", "bakery"], ["mechanic", "garage"], ["farmer", "farm"],
    ["lifeguard", "pool"], ["teacher", "school"], ["chemist", "laboratory"], ["judge", "courtroom"],
  ] },
  { rule: "A tool and the material it typically works on", pairs: [
    ["eraser", "pencil marks"], ["rake", "leaves"], ["paintbrush", "paint"], ["soldering iron", "solder"],
    ["ice scraper", "frost"], ["rolling pin", "dough"], ["shovel", "soil"], ["loom", "yarn"],
  ] },
  { rule: "An animal and its young", pairs: [
    ["horse", "foal"], ["sheep", "lamb"], ["goat", "kid"], ["duck", "duckling"],
    ["frog", "tadpole"], ["dog", "puppy"], ["cat", "kitten"], ["kangaroo", "joey"],
  ] },
  { rule: "A structure and the people or things it houses", pairs: [
    ["aviary", "birds"], ["kennel", "dogs"], ["stable", "horses"], ["hangar", "aircraft"],
    ["aquarium", "fish"], ["apiary", "bees"], ["silo", "grain"], ["observatory", "telescopes"],
  ] },
] as const;

export const completions = [
  ["Although the first draft was vague, the revised version was remarkably ____.", "precise", "fragile", "noisy", "expensive", "brief"],
  ["The museum extended its opening hours to ____ visitors who could not arrive before six.", "accommodate", "exclude", "criticize", "outnumber", "mislead"],
  ["Once two independent measurements agreed, the researchers had grounds to ____ their initial result.", "confirm", "conceal", "erase", "predict", "contradict"],
  ["Instead of guessing at the fault, the mechanic tested each component to ____ the cause.", "isolate", "amplify", "conceal", "invent", "repeat"],
  ["The path was ____ by fallen trees, so walkers had to take a different route.", "blocked", "widened", "marked", "lit", "smoothed"],
  ["Because none of the witnesses agreed on the date, the investigator treated that detail as ____.", "uncertain", "conclusive", "routine", "unanimous", "documented"],
  ["The committee wanted a ____ account of the debate, so it asked the recorder to include both sides' arguments.", "balanced", "one-sided", "secret", "predictive", "hostile"],
  ["The rope must be ____ enough to bear the full weight of the equipment.", "strong", "narrow", "bright", "smooth", "cheap"],
  ["The itinerary was ____ because storms could force the group to change its plans.", "tentative", "permanent", "unanimous", "irrelevant", "identical"],
  ["The instruction to 'file immediately' was ____ because it did not say where to file the document.", "ambiguous", "redundant", "conclusive", "numerical", "praiseworthy"],
  ["The supplier could not ____ how many units it would need because demand kept changing.", "predict", "verify", "multiply", "divide", "record"],
  ["The lock required two different keys, a measure meant to ____ a single employee from opening the safe alone.", "prevent", "persuade", "assist", "encourage", "excuse"],
  ["After several customers raised the same complaint, the manager could no longer dismiss it as an ____ incident.", "isolated", "ongoing", "expected", "identical", "official"],
  ["Her explanation was ____ enough to fit in a single sentence.", "concise", "exhaustive", "contradictory", "hesitant", "figurative"],
  ["The new fabric ____ water, so the drops rolled off without soaking in.", "repels", "absorbs", "contains", "produces", "consumes"],
  ["Since the report contained unsupported conclusions, the editor asked for ____ to back them up.", "evidence", "headlines", "deadlines", "permission", "formatting"],
  ["The building's second exit is intended to ____ evacuation if the main doorway cannot be used.", "facilitate", "obstruct", "cancel", "imitate", "postpone"],
  ["The festival was ____ rather than canceled, with a new date set for next month.", "postponed", "shortened", "relocated", "renamed", "expanded"],
  ["The performers practiced ____ so they could finish the final note at exactly the same moment.", "synchronizing", "improvising", "whispering", "alternating", "competing"],
  ["The technician kept the original files intact and used copies to ____ the experiment.", "conduct", "archive", "witness", "postpone", "declare"],
] as const;

export const wordGroups = [
  ["musical instruments", "violin", "oboe", "cello", "flute", "trumpet", "clarinet", "harp", "trombone"],
  ["units of length", "inch", "mile", "yard", "centimeter", "kilometer", "foot", "millimeter", "fathom"],
  ["types of fabric", "denim", "linen", "velvet", "satin", "tweed", "chiffon", "corduroy", "flannel"],
  ["birds", "eagle", "sparrow", "owl", "heron", "falcon", "finch", "robin", "pelican"],
  ["elements", "copper", "zinc", "oxygen", "helium", "neon", "iron", "silver", "argon"],
  ["tools", "pliers", "hammer", "wrench", "chisel", "screwdriver", "mallet", "trowel", "clamp"],
  ["units of time", "second", "minute", "hour", "day", "week", "fortnight", "month", "year"],
  ["vegetables", "carrot", "parsnip", "celery", "cabbage", "broccoli", "leek", "spinach", "cauliflower"],
] as const;
