"use client";

import { motion } from "motion/react";
import { Image, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const images = [
  {
    prompt: "Futuristic city skyline at sunset",
    color: "from-purple-500/20 to-pink-500/20",
    emoji: "🌆"
  },
  {
    prompt: "Abstract geometric patterns in blue",
    color: "from-blue-500/20 to-cyan-500/20",
    emoji: "🔷"
  },
  {
    prompt: "Minimalist logo for tech startup",
    color: "from-emerald-500/20 to-teal-500/20",
    emoji: "💎"
  },
  {
    prompt: "Dashboard UI mockup dark theme",
    color: "from-slate-500/20 to-gray-500/20",
    emoji: "🖥️"
  }
];

export function AIImagesCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Dernières images IA</CardTitle>
          <Image className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2.5">
          {images.map((img, index) => (
            <motion.div
              key={img.prompt}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + index * 0.08 }}
              className="group relative cursor-pointer overflow-hidden rounded-xl"
            >
              <div
                className={`flex aspect-square items-center justify-center bg-gradient-to-br ${img.color}`}
              >
                <span className="text-4xl transition-transform group-hover:scale-110">
                  {img.emoji}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
                <p className="line-clamp-2 text-[10px] text-white">{img.prompt}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          <span>23 images générées ce mois</span>
        </div>
      </CardContent>
    </Card>
  );
}
