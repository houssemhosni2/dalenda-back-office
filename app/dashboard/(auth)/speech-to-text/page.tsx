import { generateMeta } from "@/lib/utils";
import { SpeechToTextPage } from "./components/speech-to-text-page";

export async function generateMetadata() {
  return generateMeta({ title: "Speech to Text", description: "Convertissez la voix en texte — transcription en direct, upload audio et dictée intelligente.", canonical: "/speech-to-text" });
}

export default function Page() {
  return <SpeechToTextPage />;
}
