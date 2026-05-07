"use client";

import { useParams } from "next/navigation";
import AIChatInterface from "../components/ai-chat-interface";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <AIChatInterface sessionId={id} />;
}
