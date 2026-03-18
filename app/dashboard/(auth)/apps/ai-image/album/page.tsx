import { Metadata } from "next";
import AlbumPage from "./components/album-page";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "Album",
  description: "Recherchez et gérez vos photos par personne, lieu ou date.",
};

export default function Page() {
  return (
    <TooltipProvider>
      <AlbumPage />
    </TooltipProvider>
  );
}
