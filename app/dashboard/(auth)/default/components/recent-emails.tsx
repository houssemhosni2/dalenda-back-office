"use client";

import { motion } from "motion/react";
import { Mail, Paperclip, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const emails = [
  {
    from: "Sarah Martin",
    avatar: "/images/avatars/02.png",
    subject: "Re: Proposition commerciale Q2",
    preview: "Merci pour la proposition, j'ai quelques questions sur...",
    time: "Il y a 15 min",
    unread: true,
    hasAttachment: true
  },
  {
    from: "DevOps Team",
    avatar: "",
    subject: "Alerte: Déploiement production réussi",
    preview: "Le déploiement v2.4.1 a été effectué avec succès...",
    time: "Il y a 1h",
    unread: true,
    hasAttachment: false
  },
  {
    from: "Karim Dubois",
    avatar: "/images/avatars/03.png",
    subject: "Design review - Dashboard v3",
    preview: "Hey, j'ai fini les maquettes pour le nouveau...",
    time: "Il y a 3h",
    unread: false,
    hasAttachment: true
  },
  {
    from: "Newsletter Jaido",
    avatar: "",
    subject: "Nouveautés de mars 2026",
    preview: "Découvrez les nouvelles fonctionnalités ajoutées...",
    time: "Hier",
    unread: false,
    hasAttachment: false
  }
];

const unreadCount = emails.filter((e) => e.unread).length;

export function RecentEmailsCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-medium">Emails</CardTitle>
            {unreadCount > 0 && (
              <Badge variant="default" className="h-5 px-1.5 text-[10px]">
                {unreadCount} non lu{unreadCount > 1 ? "s" : ""}
              </Badge>
            )}
          </div>
          <Mail className="text-muted-foreground h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {emails.map((email, index) => (
          <motion.div
            key={email.subject}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.06 }}
            className={`hover:bg-muted/50 flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-all ${
              email.unread ? "bg-primary/[0.02] border-primary/20" : ""
            }`}
          >
            <Avatar className="h-8 w-8 shrink-0">
              {email.avatar ? <AvatarImage src={email.avatar} /> : null}
              <AvatarFallback className="text-[10px]">{email.from[0]}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-sm ${email.unread ? "font-semibold" : "font-medium"}`}>
                  {email.from}
                </span>
                <span className="text-muted-foreground shrink-0 text-[10px]">{email.time}</span>
              </div>
              <p className={`truncate text-xs ${email.unread ? "text-foreground" : "text-muted-foreground"}`}>
                {email.subject}
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <p className="text-muted-foreground flex-1 truncate text-[10px]">{email.preview}</p>
                {email.hasAttachment && (
                  <Paperclip className="h-3 w-3 shrink-0 text-muted-foreground" />
                )}
              </div>
            </div>
            {email.unread && (
              <div className="bg-primary mt-2 h-2 w-2 shrink-0 rounded-full" />
            )}
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
