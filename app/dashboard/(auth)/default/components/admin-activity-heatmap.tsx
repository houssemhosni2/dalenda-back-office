"use client";

import { motion } from "motion/react";
import { Flame } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";

const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const hours = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, "0")}h`);

// Activity intensity data (0-100) for each hour of each day
const heatmapData: number[][] = [
  // Lun
  [5, 3, 2, 1, 2, 5, 15, 35, 65, 80, 85, 75, 60, 70, 82, 78, 65, 50, 35, 25, 18, 12, 8, 5],
  // Mar
  [4, 2, 1, 1, 3, 6, 18, 40, 70, 85, 90, 80, 65, 75, 88, 82, 70, 55, 38, 28, 20, 14, 9, 6],
  // Mer
  [6, 3, 2, 1, 2, 4, 12, 32, 58, 72, 78, 70, 55, 68, 75, 72, 60, 45, 32, 22, 15, 10, 7, 4],
  // Jeu
  [5, 3, 2, 2, 3, 7, 20, 42, 72, 88, 95, 85, 70, 78, 92, 88, 75, 58, 42, 30, 22, 15, 10, 6],
  // Ven
  [4, 2, 1, 1, 2, 5, 16, 38, 68, 82, 88, 78, 62, 72, 80, 75, 62, 48, 35, 25, 18, 12, 8, 5],
  // Sam
  [8, 5, 3, 2, 2, 3, 5, 12, 22, 35, 42, 45, 40, 38, 35, 30, 25, 20, 15, 12, 10, 8, 6, 5],
  // Dim
  [6, 4, 2, 1, 1, 2, 3, 8, 15, 25, 32, 35, 33, 30, 28, 22, 18, 14, 10, 8, 7, 5, 4, 3]
];

function getColor(value: number): string {
  if (value === 0) return "bg-muted/40";
  if (value < 15) return "bg-emerald-500/15";
  if (value < 30) return "bg-emerald-500/25";
  if (value < 50) return "bg-emerald-500/40";
  if (value < 70) return "bg-emerald-500/60";
  if (value < 85) return "bg-emerald-500/80";
  return "bg-emerald-500";
}

export function AdminActivityHeatmap() {
  const peakDay = days[heatmapData.findIndex(row => Math.max(...row) === Math.max(...heatmapData.flat()))];
  const peakHour = hours[heatmapData.flat().indexOf(Math.max(...heatmapData.flat())) % 24];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7, duration: 0.5 }}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Flame className="h-4 w-4 text-muted-foreground" />
                Pic d&apos;activité par heure
              </CardTitle>
              <CardDescription className="mt-1">
                Pic: <span className="font-medium text-foreground">{peakDay} à {peakHour}</span>
              </CardDescription>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <span>Faible</span>
              <div className="flex gap-0.5">
                {[15, 30, 50, 70, 85, 100].map(v => (
                  <div key={v} className={`h-3 w-3 rounded-sm ${getColor(v)}`} />
                ))}
              </div>
              <span>Fort</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <TooltipProvider delayDuration={100}>
            <div className="overflow-x-auto">
              <div className="min-w-[600px]">
                {/* Hour labels */}
                <div className="flex mb-1 ml-10">
                  {hours.filter((_, i) => i % 2 === 0).map(h => (
                    <span key={h} className="text-[9px] text-muted-foreground" style={{ width: `${100 / 12}%` }}>
                      {h}
                    </span>
                  ))}
                </div>

                {/* Heatmap grid */}
                <div className="space-y-1">
                  {days.map((day, dayIndex) => (
                    <div key={day} className="flex items-center gap-2">
                      <span className="w-8 text-xs text-muted-foreground text-right shrink-0">{day}</span>
                      <div className="flex flex-1 gap-0.5">
                        {heatmapData[dayIndex].map((value, hourIndex) => (
                          <Tooltip key={`${dayIndex}-${hourIndex}`}>
                            <TooltipTrigger asChild>
                              <motion.div
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{
                                  delay: 0.3 + (dayIndex * 24 + hourIndex) * 0.003,
                                  duration: 0.2
                                }}
                                className={`flex-1 h-5 rounded-sm cursor-pointer transition-all hover:ring-2 hover:ring-primary/50 ${getColor(value)}`}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              <p className="font-medium">{day} — {hours[hourIndex]}</p>
                              <p className="text-muted-foreground">{value} actions/min</p>
                            </TooltipContent>
                          </Tooltip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TooltipProvider>
        </CardContent>
      </Card>
    </motion.div>
  );
}
