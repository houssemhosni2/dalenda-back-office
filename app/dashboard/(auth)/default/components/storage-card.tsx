"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { HardDrive, FileImage, FileText, FileVideo, File } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const storageBreakdown = [
  { icon: FileImage, label: "Images", size: "1.2 GB", percent: 40, color: "#3b82f6" },
  { icon: FileVideo, label: "Vidéos", size: "0.8 GB", percent: 27, color: "#a855f7" },
  { icon: FileText, label: "Documents", size: "0.5 GB", percent: 17, color: "#10b981" },
  { icon: File, label: "Autres", size: "0.3 GB", percent: 10, color: "#f59e0b" }
];

const totalUsed = 2.8;
const totalMax = 5;

export function StorageCard() {
  const [animatedPercent, setAnimatedPercent] = useState(0);
  const percent = Math.round((totalUsed / totalMax) * 100);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercent(percent), 300);
    return () => clearTimeout(timer);
  }, [percent]);

  const size = 120;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (animatedPercent / 100) * circumference;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Stockage</CardTitle>
          <HardDrive className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4">
          <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-muted/30"
              />
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={percent > 80 ? "#ef4444" : percent > 60 ? "#f59e0b" : "#10b981"}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold">{totalUsed} GB</span>
              <span className="text-muted-foreground text-[10px]">sur {totalMax} GB</span>
            </div>
          </div>

          <div className="w-full space-y-2.5">
            {storageBreakdown.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="flex items-center gap-3"
              >
                <item.icon
                  className="h-4 w-4 shrink-0"
                  style={{ color: item.color }}
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span>{item.label}</span>
                    <span className="text-muted-foreground">{item.size}</span>
                  </div>
                  <div className="bg-muted mt-1 h-1.5 w-full overflow-hidden rounded-full">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: item.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${item.percent}%` }}
                      transition={{ duration: 0.8, delay: 0.6 + index * 0.1 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
