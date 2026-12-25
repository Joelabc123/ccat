import { text } from "./question-generation.ts";
import type { Draft, Random } from "./question-generation.ts";

type WordQuestion = [word: string, answer: string, distractors: [string, string, string, string], meaning: string];

const opposites: WordQuestion[] = [
  ["intransigent", "compromising", ["obstinate", "unwavering", "reserved", "hesitant"], "Unnachgiebig steht im Gegensatz zu kompromissbereit."],
  ["equivocal", "unequivocal", ["ambivalent", "evasive", "apologetic", "tentative"], "Equivocal heißt mehrdeutig oder ausweichend, unequivocal heißt eindeutig."],
  ["abstemious", "indulgent", ["temperate", "austere", "thrifty", "composed"], "Wer abstemious ist, hält sich bei Genüssen zurück. Indulgent beschreibt hier freigiebigen Umgang mit eigenen Genüssen."],
  ["ephemeral", "enduring", ["fleeting", "sporadic", "seasonal", "incipient"], "Ephemeral bedeutet kurzlebig, enduring bedeutet von Dauer."],
  ["exonerate", "incriminate", ["acquit", "vindicate", "interrogate", "censure"], "Exonerate heißt von Schuld entlasten, incriminate heißt mit belastenden Belegen in Verbindung bringen."],
  ["obfuscate", "clarify", ["complicate", "conceal", "condense", "qualify"], "Obfuscate heißt verschleiern oder absichtlich unklar machen. Clarify heißt verständlich machen."],
  ["profligate", "frugal", ["lavish", "imprudent", "pragmatic", "wealthy"], "Wer profligate ist, verschwendet Mittel. Wer frugal ist, geht sparsam mit ihnen um."],
  ["recalcitrant", "compliant", ["defiant", "sullen", "reluctant", "discerning"], "Recalcitrant beschreibt hartnäckigen Widerstand, compliant das Befolgen von Vorgaben."],
  ["impecunious", "affluent", ["destitute", "parsimonious", "extravagant", "ingenious"], "Impecunious bedeutet mittellos, affluent wohlhabend."],
  ["dispassionate", "impassioned", ["detached", "disinterested", "disdainful", "deliberate"], "Dispassionate bedeutet ohne starke Gefühlsbeteiligung, impassioned leidenschaftlich."],
  ["immutable", "changeable", ["unvarying", "entrenched", "irreversible", "permanent"], "Immutable bedeutet unveränderlich. Changeable bezeichnet etwas, das sich ändern kann."],
  ["aversion", "fondness", ["antipathy", "suspicion", "indifference", "prejudice"], "Aversion ist eine starke Abneigung, fondness eine Zuneigung."],
  ["relinquish", "retain", ["forfeit", "renounce", "disperse", "acquire"], "Relinquish heißt aufgeben oder abgeben, retain heißt behalten."],
  ["enervate", "invigorate", ["exhaust", "debilitate", "irritate", "moderate"], "Enervate bedeutet entkräften, invigorate beleben oder stärken."],
  ["laudatory", "derogatory", ["commendatory", "deferential", "conciliatory", "equivocal"], "Laudatory heißt lobend, derogatory herabsetzend."],
  ["insipid", "flavorful", ["bland", "diluted", "lukewarm", "stale"], "Insipid bedeutet geschmacklos oder fade, flavorful geschmacksintensiv."],
];

const equivalents: WordQuestion[] = [
  ["acquiesce", "assent", ["protest", "withdraw", "hesitate", "appease"], "Acquiesce heißt sich fügen oder stillschweigend zustimmen."],
  ["assiduous", "diligent", ["sporadic", "meticulous", "punctual", "resourceful"], "Assiduous und diligent beschreiben beharrlichen Fleiß. Meticulous betont Genauigkeit."],
  ["capricious", "fickle", ["impulsive", "audacious", "tentative", "eccentric"], "Capricious und fickle bezeichnen launenhafte, unbeständige Entscheidungen."],
  ["deleterious", "detrimental", ["peripheral", "avoidable", "negligible", "inconclusive"], "Beide Adjektive beschreiben eine schädliche Wirkung."],
  ["fastidious", "exacting", ["frugal", "fervent", "timid", "distracted"], "Beide können eine Person mit sehr hohen Ansprüchen an Genauigkeit beschreiben."],
  ["impecunious", "penniless", ["miserly", "extravagant", "unemployed", "inexperienced"], "Beide bedeuten mittellos. Miserly beschreibt Geiz."],
  ["ineffable", "indescribable", ["imperceptible", "implausible", "infallible", "indefensible"], "Ineffable beschreibt etwas, das sich nicht in Worte fassen lässt."],
  ["laconic", "terse", ["oblique", "dismissive", "candid", "vociferous"], "Beide bezeichnen eine knapp gehaltene Ausdrucksweise."],
  ["obdurate", "unyielding", ["unassuming", "uncertain", "unrepentant", "uninformed"], "Obdurate heißt hartnäckig unnachgiebig."],
  ["parsimonious", "stingy", ["distrustful", "painstaking", "profitable", "reckless"], "Parsimonious beschreibt einen übertrieben sparsamen oder geizigen Umgang mit Mitteln."],
  ["pellucid", "lucid", ["eloquent", "simplistic", "opaque", "intuitive"], "Auf eine Erklärung bezogen bedeuten beide Wörter klar und verständlich."],
  ["redolent", "reminiscent", ["remorseful", "resplendent", "representative", "reverent"], "Redolent of und reminiscent of bedeuten, dass etwas eine Erinnerung oder Vorstellung weckt."],
  ["sanguine", "optimistic", ["composed", "dogmatic", "cautious", "wistful"], "Wer sanguine ist, blickt zuversichtlich auf einen Ausgang."],
  ["sedulous", "industrious", ["circumspect", "scrupulous", "impatient", "unassuming"], "Beide Wörter beschreiben anhaltenden Fleiß."],
  ["vituperative", "abusive", ["inquisitive", "defensive", "dismissive", "evasive"], "Vituperative beschreibt eine Sprache voller heftiger Beschimpfungen."],
  ["quiescent", "inactive", ["insistent", "relieved", "sluggish", "restless"], "Quiescent bezeichnet einen Zustand der Ruhe oder Inaktivität."],
];

export function hardVocabulary(r: Random, opposite: boolean): Draft {
  const [word, answer, wrong, meaning] = r.pick(opposite ? opposites : equivalents);
  return {
    prompt: `Choose the word ${opposite ? "most nearly opposite to" : "closest in meaning to"} “${word}”.`,
    correct: text(answer), wrong: wrong.map((entry) => text(entry)),
    hint: "Achte auf die genaue Bedeutung und die Wertung des Worts.",
    explanation: meaning,
    key: word,
  };
}

type Completion = [sentence: string, first: string, second: string, distractors: [string, string, string, string]];

const doubleBlanks: Completion[] = [
  ["The findings were too ____ to justify a policy change, but they were sufficiently ____ to warrant a larger study.", "tentative", "promising", ["definitive / inconclusive", "irrelevant / trivial", "conclusive / dubious", "ambitious / redundant"]],
  ["The speaker set out to ____ the dispute, but her accusations only served to ____ it.", "defuse", "inflame", ["provoke / escalate", "escalate / settle", "prolong / fuel", "expose / document"]],
  ["The committee praised the plan's ____, yet doubted its ____ under the current budget.", "originality", "feasibility", ["cost / publicity", "legality / wording", "accuracy / inventiveness", "expense / popularity"]],
  ["His account was so ____ that the investigators asked for a more ____ description of the incident.", "vague", "precise", ["detailed / specific", "precise / comprehensive", "exhaustive / brief", "explicit / ambiguous"]],
  ["The treatment did not ____ the disease, but it did ____ the severity of its symptoms.", "eradicate", "mitigate", ["diagnose / intensify", "aggravate / escalate", "alleviate / worsen", "prevent / increase"]],
  ["The economist refused to ____ a trend from a single observation and asked for more data to ____ the claim.", "infer", "substantiate", ["verify / refute", "dismiss / undermine", "disregard / obscure", "replicate / contradict"]],
  ["The author deliberately ____ the source's identity while providing enough contextual detail to ____ the account.", "concealed", "corroborate", ["disclosed / undermine", "fabricated / disprove", "revealed / distort", "verified / contradict"]],
  ["Because the outage was ____, the technicians had to monitor the system continuously to ____ the fault.", "intermittent", "isolate", ["permanent / replicate", "predictable / conceal", "constant / overlook", "irreversible / dismiss"]],
  ["The agreement remained ____ until both boards granted their approval, at which point it became legally ____.", "provisional", "binding", ["binding / tentative", "final / optional", "irrevocable / invalid", "definitive / inconsequential"]],
  ["Rather than ____ the disparity, the new rule ____ it by giving additional resources to the group already ahead.", "reduce", "exacerbated", ["widen / narrowed", "measure / obscured", "expose / resolved", "increase / alleviated"]],
  ["The instructions were ____ enough to permit several interpretations, so the manager issued a ____ clarification.", "ambiguous", "definitive", ["unambiguous / tentative", "precise / contradictory", "rigid / vague", "explicit / preliminary"]],
  ["The two accounts initially seemed ____, but the timeline revealed that they could be ____ without rejecting either one.", "incompatible", "reconciled", ["consistent / refuted", "identical / disproved", "exhaustive / repudiated", "compatible / contradicted"]],
  ["The judge found the testimony ____, because two independent records ____ the witness's version of events.", "credible", "corroborated", ["suspect / confirmed", "implausible / supported", "inconsistent / validated", "unreliable / substantiated"]],
  ["The results were ____, so the researchers expanded the sample in the hope of reaching a more ____ conclusion.", "equivocal", "conclusive", ["decisive / tentative", "definitive / speculative", "compelling / vague", "unambiguous / uncertain"]],
  ["Although the merger promised short-term savings, the analysts were ____ about its longer-term benefits and refused to make an ____ forecast.", "skeptical", "optimistic", ["confident / upbeat", "enthusiastic / positive", "unconcerned / impartial", "certain / favorable"]],
  ["The report did not ____ misconduct outright. Instead, it ____ that the procurement process might have been compromised.", "allege", "implied", ["deny / ruled out", "confirm / dismissed", "reject / disproved", "establish / guaranteed"]],
];

export function doubleCompletion(r: Random): Draft {
  const [prompt, first, second, wrong] = r.pick(doubleBlanks);
  return {
    prompt,
    correct: text(`${first} / ${second}`), wrong: wrong.map((entry) => text(entry)),
    hint: "Prüfe beide Lücken gemeinsam. Konjunktionen wie „but“ und „although“ geben Hinweise auf einen Gegensatz.",
    explanation: `Vollständig lautet der Satz: “${prompt.replace("____", first).replace("____", second)}”`,
  };
}

const semanticGroups = [
  ["speaking negatively about something", ["censure", "denounce", "condemn", "rebuke", "reproach"], ["commend", "endorse", "extol", "applaud"]],
  ["lessening harm or discomfort", ["alleviate", "mitigate", "ameliorate", "ease", "relieve"], ["aggravate", "exacerbate", "intensify", "amplify"]],
  ["intentional concealment", ["obfuscate", "disguise", "camouflage", "mask", "veil"], ["disclose", "divulge", "expose", "reveal"]],
  ["assessing or examining closely", ["scrutinize", "inspect", "appraise", "audit", "evaluate"], ["overlook", "neglect", "disregard", "ignore"]],
  ["agreement or acceptance", ["assent", "acquiesce", "concur", "consent", "accede"], ["dissent", "demur", "object", "protest"]],
] as const;

export function semanticOdd(r: Random): Draft {
  const [rule, related, opposites] = r.pick(semanticGroups);
  const same = r.shuffle<string>(related).slice(0, 4);
  const odd = r.pick<string>(opposites);
  return {
    prompt: "Which verb differs most in meaning from the other four?",
    correct: text(odd), wrong: same.map((entry) => text(entry)),
    hint: "Suche vier Verben mit einer gemeinsamen Bedeutung oder Richtung.",
    explanation: `Four verbs are associated with ${rule}. “${odd}” points in the opposite direction.`,
    key: [odd, ...same].sort().join("/"),
  };
}
