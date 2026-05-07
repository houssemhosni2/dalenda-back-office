import { generateMeta } from "@/lib/utils";
import { FileManagerView } from "@/app/dashboard/(auth)/file-manager/components";

export async function generateMetadata() {
  return generateMeta({
    title: "Gestionnaire de fichiers",
    description: "Parcourir, synchroniser et organiser les fichiers sur tous les fournisseurs cloud connectés (Google Drive, OneDrive, Dropbox, Notion).",
    canonical: "/file-manager",
  });
}

export default function Page() {
  return <FileManagerView />;
}
