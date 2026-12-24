import { Shell } from "../shell";
import { VocabularyPractice } from "./practice";

export default function VocabularyPage() {
  return (
    <Shell active="/wortschatz">
      <div className="page-heading">
        <h1>Wortschatz</h1>
        <p>Übe anspruchsvolle englische Wörter und Wendungen in deinem Tempo.</p>
      </div>
      <VocabularyPractice />
    </Shell>
  );
}
