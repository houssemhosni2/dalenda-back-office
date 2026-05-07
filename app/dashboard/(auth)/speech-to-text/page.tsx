import { generateMeta } from "@/lib/utils";
import { SpeechToTextPage } from "./components/speech-to-text-page";

export async function generateMetadata() {
  return generateMeta({
    title: "Transcription audio",
    description: "Enregistrer et transcrire la parole en texte avec speakers, résumés IA et export.",
    canonical: "/speech-to-text",
  });
}

export default function Page() {
  return <SpeechToTextPage />;
}
