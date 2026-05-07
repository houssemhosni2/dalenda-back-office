export type MailFolder = "inbox" | "sent" | "drafts" | "junk" | "trash" | "archive";

const labelKeywords: Record<string, string[]> = {
  work: ["project", "proposal", "team", "report", "review", "strategy", "deliverables", "stakeholder", "performance", "department", "policies", "company", "services", "product", "launch", "feedback", "quality", "efficiency", "projet", "proposition", "équipe", "equipe", "rapport", "stratégie", "strategie", "livrable", "partie prenante", "département", "departement", "entreprise", "lancement", "retour", "qualité", "qualite", "efficacité", "efficacite", "tâche", "tache", "objectif", "résultat", "resultat"],
  meeting: ["meeting", "schedule", "agenda", "discuss", "let's meet", "dinner", "set up a meeting", "conference call", "réunion", "reunion", "rendez-vous", "rdv", "créneau", "creneau", "planifier", "convocation"],
  important: ["important", "urgent", "crucial", "critical", "asap", "immediately", "significant", "priorité", "priorite", "prioritaire", "immédiatement", "immediatement", "essentiel", "indispensable", "impératif", "imperatif", "primordial", "capital", "décisif", "decisif", "attention"],
  personal: ["weekend", "vacation", "hiking", "fun", "holiday", "birthday", "trip", "unwind", "tropical", "paradise", "outdoor", "week-end", "vacances", "randonnée", "randonnee", "anniversaire", "voyage", "détente", "detente", "loisir", "congé", "conge", "famille", "amis", "personnel", "fête", "fete", "sortie"],
  budget: ["budget", "cost", "expense", "allocation", "spending", "financial", "reimbursement", "coût", "cout", "dépense", "depense", "financier", "remboursement", "facturation", "facture", "montant", "paiement", "devis", "comptabilité", "comptabilite", "trésorerie", "tresorerie", "investissement"],
  conference: ["conference", "event", "registration", "summit", "workshop", "techconf", "sessions", "networking", "conférence", "événement", "evenement", "inscription", "sommet", "atelier", "séminaire", "seminaire", "colloque", "intervenant", "participation", "salon", "forum", "présentation", "presentation"],
};

export function autoLabel(subject: string, text: string): string[] {
  const content = `${subject} ${text}`.toLowerCase();
  const detected: string[] = [];
  for (const [label, keywords] of Object.entries(labelKeywords)) {
    if (keywords.some((kw) => content.includes(kw))) {
      detected.push(label);
    }
  }
  return detected;
}

export const mails = [
  // INBOX mails
  {
    id: "6c84fb90-12c4-11e1-840d-7b25c5ee775a",
    name: "William Smith",
    avatar: "/images/avatars/10.png",
    email: "williamsmith@example.com",
    subject: "Meeting Tomorrow",
    text: "Hi, let's have a meeting tomorrow to discuss the project. I've been reviewing the project details and have some ideas I'd like to share. It's crucial that we align on our next steps to ensure the project's success.\n\nPlease come prepared with any questions or insights you may have. Looking forward to our meeting!\n\nBest regards, William",
    date: "2023-10-22T09:00:00",
    read: true,
    cc: ["alicesmith@example.com", "emilydavis@example.com"],
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Réunion demain",
        text: "Bonjour, organisons une réunion demain pour discuter du projet. J'ai passé en revue les détails du projet et j'ai quelques idées à partager. Il est crucial que nous nous alignions sur les prochaines étapes pour assurer le succès du projet.\n\nVeuillez venir préparé avec vos questions ou remarques. Au plaisir de notre réunion !\n\nCordialement, William"
      }
    }
  },
  {
    id: "110e8400-e29b-11d4-a716-446655440000",
    name: "Alice Smith",
    email: "alicesmith@example.com",
    subject: "Re: Project Update",
    text: "Thank you for the project update. It looks great! I've gone through the report, and the progress is impressive. The team has done a fantastic job, and I appreciate the hard work everyone has put in.\n\nI have a few minor suggestions that I'll include in the attached document.\n\nLet's discuss these during our next meeting. Keep up the excellent work!\n\nBest regards, Alice",
    date: "2023-10-22T10:30:00",
    read: true,
    cc: ["bobjohnson@example.com"],
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Mise à jour du projet",
        text: "Merci pour la mise à jour du projet. C'est excellent ! J'ai parcouru le rapport et les progrès sont impressionnants. L'équipe a fait un travail fantastique et j'apprécie le travail acharné de chacun.\n\nJ'ai quelques suggestions mineures que j'inclurai dans le document joint.\n\nDiscutons-en lors de notre prochaine réunion. Continuez l'excellent travail !\n\nCordialement, Alice"
      }
    }
  },
  {
    id: "3e7c3f6d-bdf5-46ae-8d90-171300f27ae2",
    name: "Bob Johnson",
    avatar: "/images/avatars/08.png",
    email: "bobjohnson@example.com",
    subject: "Weekend Plans",
    text: "Any plans for the weekend? I was thinking of going hiking in the nearby mountains. It's been a while since we had some outdoor fun.\n\nIf you're interested, let me know, and we can plan the details. It'll be a great way to unwind and enjoy nature.\n\nLooking forward to your response!\n\nBest, Bob",
    date: "2023-04-10T11:45:00",
    read: true,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "toby@gmail.com",
    translations: {
      fr: {
        subject: "Plans pour le week-end",
        text: "Des plans pour le week-end ? Je pensais aller faire de la randonnée dans les montagnes proches. Ça fait un moment qu'on n'a pas profité du plein air.\n\nSi ça t'intéresse, dis-le moi et on peut planifier les détails. Ce sera un bon moyen de se détendre et de profiter de la nature.\n\nJ'attends ta réponse avec impatience !\n\nÀ bientôt, Bob"
      }
    }
  },
  {
    id: "61c35085-72d7-42b4-8d62-738f700d4b92",
    name: "Emily Davis",
    avatar: "/images/avatars/04.png",
    email: "emilydavis@example.com",
    subject: "Re: Question about Budget",
    text: "I have a question about the budget for the upcoming project. It seems like there's a discrepancy in the allocation of resources.\n\nI've reviewed the budget report and identified a few areas where we might be able to optimize our spending without compromising the project's quality.\n\nI've attached a detailed analysis for your reference. Let's discuss this further in our next meeting.\n\nThanks, Emily",
    date: "2023-03-25T13:15:00",
    read: false,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Question sur le budget",
        text: "J'ai une question concernant le budget du projet à venir. Il semble y avoir un écart dans l'allocation des ressources.\n\nJ'ai examiné le rapport budgétaire et identifié quelques domaines où nous pourrions optimiser nos dépenses sans compromettre la qualité du projet.\n\nJ'ai joint une analyse détaillée pour référence. Discutons-en lors de notre prochaine réunion.\n\nMerci, Emily"
      }
    }
  },
  {
    id: "8f7b5db9-d935-4e42-8e05-1f1d0a3dfb97",
    name: "Michael Wilson",
    avatar: "/images/avatars/09.png",
    email: "michaelwilson@example.com",
    subject: "Important Announcement",
    text: "I have an important announcement to make during our team meeting. It pertains to a strategic shift in our approach to the upcoming product launch. We've received valuable feedback from our beta testers, and I believe it's time to make some adjustments to better meet our customers' needs.\n\nThis change is crucial to our success, and I look forward to discussing it with the team. Please be prepared to share your insights during the meeting.\n\nRegards, Michael",
    date: "2023-03-10T15:00:00",
    read: false,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "toby@gmail.com",
    translations: {
      fr: {
        subject: "Annonce importante",
        text: "J'ai une annonce importante à faire lors de notre réunion d'équipe. Elle concerne un changement stratégique dans notre approche du lancement de produit à venir. Nous avons reçu des retours précieux de nos testeurs bêta, et je pense qu'il est temps de faire des ajustements pour mieux répondre aux besoins de nos clients.\n\nCe changement est crucial pour notre succès, et j'ai hâte d'en discuter avec l'équipe. Veuillez être prêts à partager vos idées lors de la réunion.\n\nCordialement, Michael"
      }
    }
  },
  {
    id: "1f0f2c02-e299-40de-9b1d-86ef9e42126b",
    name: "Sarah Brown",
    avatar: "/images/avatars/06.png",
    email: "sarahbrown@example.com",
    subject: "Re: Feedback on Proposal",
    text: "Thank you for your feedback on the proposal. It looks great! I'm pleased to hear that you found it promising. The team worked diligently to address all the key points you raised, and I believe we now have a strong foundation for the project.\n\nI've attached the revised proposal for your review.\n\nPlease let me know if you have any further comments or suggestions. Looking forward to your response.\n\nBest regards, Sarah",
    date: "2023-02-15T16:30:00",
    read: true,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Retour sur la proposition",
        text: "Merci pour votre retour sur la proposition. C'est excellent ! Je suis ravie d'apprendre que vous l'avez trouvée prometteuse. L'équipe a travaillé avec diligence pour aborder tous les points clés que vous avez soulevés, et je pense que nous avons maintenant une base solide pour le projet.\n\nJ'ai joint la proposition révisée pour votre examen.\n\nN'hésitez pas à me faire part de vos commentaires ou suggestions. Au plaisir de votre réponse.\n\nCordialement, Sarah"
      }
    }
  },
  {
    id: "17c0a96d-4415-42b1-8b4f-764efab57f66",
    name: "David Lee",
    avatar: "/images/avatars/04.png",
    email: "davidlee@example.com",
    subject: "New Project Idea",
    text: "I have an exciting new project idea to discuss with you. It involves expanding our services to target a niche market that has shown considerable growth in recent months.\n\nI've prepared a detailed proposal outlining the potential benefits and the strategy for execution.\n\nThis project has the potential to significantly impact our business positively. Let's set up a meeting to dive into the details and determine if it aligns with our current goals.\n\nBest regards, David",
    date: "2023-01-28T17:45:00",
    read: false,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Nouvelle idée de projet",
        text: "J'ai une nouvelle idée de projet passionnante à discuter avec vous. Il s'agit d'étendre nos services pour cibler un marché de niche qui a connu une croissance considérable ces derniers mois.\n\nJ'ai préparé une proposition détaillée décrivant les avantages potentiels et la stratégie d'exécution.\n\nCe projet a le potentiel d'avoir un impact positif significatif sur notre activité. Organisons une réunion pour approfondir les détails et déterminer si cela correspond à nos objectifs actuels.\n\nCordialement, David"
      }
    }
  },
  {
    id: "2f0130cb-39fc-44c4-bb3c-0a4337edaaab",
    name: "Olivia Wilson",
    avatar: "/images/avatars/03.png",
    email: "oliviawilson@example.com",
    subject: "Vacation Plans",
    text: "Let's plan our vacation for next month. What do you think? I've been thinking of visiting a tropical paradise, and I've put together some destination options.\n\nI believe it's time for us to unwind and recharge. Please take a look at the options and let me know your preferences.\n\nWe can start making arrangements to ensure a smooth and enjoyable trip.\n\nExcited to hear your thoughts! Olivia",
    date: "2022-12-20T18:30:00",
    read: true,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "alice@apple.com",
    translations: {
      fr: {
        subject: "Plans de vacances",
        text: "Planifions nos vacances pour le mois prochain. Qu'en penses-tu ? J'ai pensé à visiter un paradis tropical et j'ai rassemblé quelques options de destinations.\n\nJe pense qu'il est temps de se détendre et de recharger les batteries. Jette un œil aux options et dis-moi tes préférences.\n\nOn peut commencer les préparatifs pour assurer un voyage agréable et sans accroc.\n\nImpatiente d'avoir ton avis ! Olivia"
      }
    }
  },
  {
    id: "de305d54-75b4-431b-adb2-eb6b9e546014",
    name: "James Martin",
    avatar: "/images/avatars/10.png",
    email: "jamesmartin@example.com",
    subject: "Re: Conference Registration",
    text: "I've completed the registration for the conference next month. The event promises to be a great networking opportunity, and I'm looking forward to attending the various sessions and connecting with industry experts.\n\nI've also attached the conference schedule for your reference.\n\nIf there are any specific topics or sessions you'd like me to explore, please let me know. It's an exciting event, and I'll make the most of it.\n\nBest regards, James",
    date: "2022-11-30T19:15:00",
    read: true,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Inscription à la conférence",
        text: "J'ai finalisé l'inscription pour la conférence du mois prochain. L'événement promet d'être une excellente opportunité de réseautage, et j'ai hâte d'assister aux différentes sessions et de rencontrer des experts du secteur.\n\nJ'ai également joint le programme de la conférence pour référence.\n\nS'il y a des sujets ou sessions spécifiques que vous souhaitez que j'explore, n'hésitez pas à me le faire savoir. C'est un événement passionnant et j'en tirerai le meilleur parti.\n\nCordialement, James"
      }
    }
  },
  {
    id: "7dd90c63-00f6-40f3-bd87-5060a24e8ee7",
    name: "Sophia White",
    avatar: "/images/avatars/07.png",
    email: "sophiawhite@example.com",
    subject: "Team Dinner",
    text: "Let's have a team dinner next week to celebrate our success. We've achieved some significant milestones, and it's time to acknowledge our hard work and dedication.\n\nI've made reservations at a lovely restaurant, and I'm sure it'll be an enjoyable evening.\n\nPlease confirm your availability and any dietary preferences. Looking forward to a fun and memorable dinner with the team!\n\nBest, Sophia",
    date: "2022-11-05T20:30:00",
    read: false,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "alice@apple.com",
    translations: {
      fr: {
        subject: "Dîner d'équipe",
        text: "Organisons un dîner d'équipe la semaine prochaine pour célébrer notre succès. Nous avons atteint des jalons importants et il est temps de reconnaître notre travail acharné et notre dévouement.\n\nJ'ai fait des réservations dans un excellent restaurant, et je suis sûre que ce sera une soirée agréable.\n\nVeuillez confirmer votre disponibilité et vos préférences alimentaires. Au plaisir d'un dîner amusant et mémorable avec l'équipe !\n\nÀ bientôt, Sophia"
      }
    }
  },
  {
    id: "99a88f78-3eb4-4d87-87b7-7b15a49a0a05",
    name: "Daniel Johnson",
    email: "danieljohnson@example.com",
    subject: "Feedback Request",
    text: "I'd like your feedback on the latest project deliverables. We've made significant progress, and I value your input to ensure we're on the right track.\n\nI've attached the deliverables for your review, and I'm particularly interested in any areas where you think we can further enhance the quality or efficiency.\n\nYour feedback is invaluable, and I appreciate your time and expertise. Let's work together to make this project a success.\n\nRegards, Daniel",
    date: "2022-10-22T09:30:00",
    read: false,
    labels: [] as string[],
    folder: "inbox" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Demande de retour",
        text: "J'aimerais avoir votre retour sur les derniers livrables du projet. Nous avons fait des progrès significatifs et j'apprécie votre contribution pour nous assurer que nous sommes sur la bonne voie.\n\nJ'ai joint les livrables pour votre examen, et je suis particulièrement intéressé par les domaines où vous pensez que nous pouvons améliorer la qualité ou l'efficacité.\n\nVotre retour est inestimable et j'apprécie votre temps et votre expertise. Travaillons ensemble pour faire de ce projet un succès.\n\nCordialement, Daniel"
      }
    }
  },
  // SENT mails
  {
    id: "sent-001",
    name: "William Smith",
    email: "williamsmith@example.com",
    subject: "Re: Meeting Tomorrow",
    text: "Hi William, sounds great! I'll prepare the project timeline and budget overview for our discussion. Let me know if there's anything specific you'd like me to focus on.\n\nSee you tomorrow!\n\nBest regards, Alicia",
    date: "2023-10-22T09:30:00",
    read: true,
    labels: [] as string[],
    folder: "sent" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Réunion demain",
        text: "Bonjour William, ça me convient parfaitement ! Je vais préparer le calendrier du projet et l'aperçu du budget pour notre discussion. Dis-moi s'il y a quelque chose de spécifique sur lequel tu souhaites que je me concentre.\n\nÀ demain !\n\nCordialement, Alicia"
      }
    }
  },
  {
    id: "sent-002",
    name: "Emily Davis",
    email: "emilydavis@example.com",
    subject: "Budget Review Follow-up",
    text: "Hi Emily, I've reviewed the budget analysis you shared. Great work identifying those optimization areas. I agree we should reallocate some of the marketing budget towards development.\n\nLet's schedule a call this week to finalize the numbers.\n\nThanks, Alicia",
    date: "2023-03-26T10:00:00",
    read: true,
    labels: [] as string[],
    folder: "sent" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Suivi de la revue budgétaire",
        text: "Bonjour Emily, j'ai examiné l'analyse budgétaire que tu as partagée. Excellent travail pour identifier ces zones d'optimisation. Je suis d'accord pour réallouer une partie du budget marketing vers le développement.\n\nPlanifions un appel cette semaine pour finaliser les chiffres.\n\nMerci, Alicia"
      }
    }
  },
  {
    id: "sent-003",
    name: "Bob Johnson",
    avatar: "/images/avatars/08.png",
    email: "bobjohnson@example.com",
    subject: "Re: Weekend Plans",
    text: "Hey Bob! Hiking sounds awesome. I'm definitely in! Let's meet at the trailhead at 8 AM on Saturday. I'll bring some snacks and water.\n\nCan't wait!\n\nAlicia",
    date: "2023-04-10T12:15:00",
    read: true,
    labels: [] as string[],
    folder: "sent" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Plans pour le week-end",
        text: "Salut Bob ! La randonnée, ça a l'air super. Je suis partante ! Retrouvons-nous au point de départ du sentier à 8h samedi. J'apporterai des snacks et de l'eau.\n\nVivement !\n\nAlicia"
      }
    }
  },
  {
    id: "sent-004",
    name: "Sarah Brown",
    avatar: "/images/avatars/06.png",
    email: "sarahbrown@example.com",
    subject: "Proposal Feedback",
    text: "Hi Sarah, the revised proposal looks solid. I particularly like the new approach to the timeline. A few thoughts:\n\n1. Consider adding a risk assessment section\n2. The budget section could use more detail on Q3 projections\n3. Great job on the stakeholder analysis\n\nOverall, very impressive work!\n\nBest, Alicia",
    date: "2023-02-15T17:00:00",
    read: true,
    labels: [] as string[],
    folder: "sent" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Retour sur la proposition",
        text: "Bonjour Sarah, la proposition révisée est solide. J'apprécie particulièrement la nouvelle approche du calendrier. Quelques réflexions :\n\n1. Envisager d'ajouter une section d'évaluation des risques\n2. La section budget pourrait être plus détaillée sur les projections Q3\n3. Excellent travail sur l'analyse des parties prenantes\n\nDans l'ensemble, un travail très impressionnant !\n\nCordialement, Alicia"
      }
    }
  },

  // DRAFTS
  {
    id: "draft-001",
    name: "David Lee",
    avatar: "/images/avatars/04.png",
    email: "davidlee@example.com",
    subject: "Re: New Project Idea",
    text: "Hi David, thanks for sharing the proposal. I've been looking into the market data and I think there's real potential here. Before our meeting, I wanted to share some initial thoughts...",
    date: "2023-01-29T09:00:00",
    read: true,
    labels: [] as string[],
    folder: "drafts" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Re : Nouvelle idée de projet",
        text: "Bonjour David, merci d'avoir partagé la proposition. J'ai examiné les données du marché et je pense qu'il y a un vrai potentiel ici. Avant notre réunion, je voulais partager quelques réflexions initiales..."
      }
    }
  },
  {
    id: "draft-002",
    name: "Team",
    email: "team@example.com",
    subject: "Q1 Performance Review Summary",
    text: "Team,\n\nI wanted to share a quick summary of our Q1 performance metrics. Overall, we've exceeded targets in most areas...",
    date: "2023-03-30T14:00:00",
    read: true,
    labels: [] as string[],
    folder: "drafts" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Résumé de l'évaluation des performances Q1",
        text: "Équipe,\n\nJe souhaitais partager un résumé rapide de nos indicateurs de performance Q1. Globalement, nous avons dépassé les objectifs dans la plupart des domaines..."
      }
    }
  },

  // JUNK
  {
    id: "junk-001",
    name: "Special Offers Inc",
    email: "offers@specialdeals.com",
    subject: "You've Won a Free Gift Card!",
    text: "Congratulations! You've been selected to receive a $500 gift card. Click here to claim your prize now! This is a limited time offer and expires in 24 hours.\n\nDon't miss out on this amazing opportunity!",
    date: "2023-10-20T08:00:00",
    read: false,
    labels: [] as string[],
    folder: "junk" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Vous avez gagné une carte cadeau gratuite !",
        text: "Félicitations ! Vous avez été sélectionné pour recevoir une carte cadeau de 500€. Cliquez ici pour réclamer votre prix maintenant ! C'est une offre limitée qui expire dans 24 heures.\n\nNe manquez pas cette opportunité incroyable !"
      }
    }
  },
  {
    id: "junk-002",
    name: "Marketing Team",
    email: "noreply@bulkmail.com",
    subject: "Exclusive Deal Just For You",
    text: "We have an exclusive deal that you won't want to miss! Get 80% off on premium services. This offer is only available for a limited time.\n\nAct now before it's too late!",
    date: "2023-10-18T12:00:00",
    read: false,
    labels: [] as string[],
    folder: "junk" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Offre exclusive rien que pour vous",
        text: "Nous avons une offre exclusive à ne pas manquer ! Profitez de 80% de réduction sur les services premium. Cette offre est disponible pour une durée limitée.\n\nAgissez maintenant avant qu'il ne soit trop tard !"
      }
    }
  },
  {
    id: "junk-003",
    name: "Survey Center",
    email: "surveys@quicksurveys.net",
    subject: "Complete This Survey for a Chance to Win",
    text: "You've been selected to participate in our annual survey. Complete it in just 5 minutes and you could win up to $1,000!\n\nYour opinion matters to us. Start the survey now!",
    date: "2023-09-15T06:30:00",
    read: true,
    labels: [] as string[],
    folder: "junk" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Complétez ce sondage pour tenter de gagner",
        text: "Vous avez été sélectionné pour participer à notre sondage annuel. Complétez-le en seulement 5 minutes et vous pourriez gagner jusqu'à 1 000€ !\n\nVotre avis compte pour nous. Commencez le sondage maintenant !"
      }
    }
  },

  // TRASH
  {
    id: "trash-001",
    name: "Newsletter Bot",
    email: "newsletter@techdigest.com",
    subject: "Weekly Tech Digest - Issue #234",
    text: "This week in tech: AI breakthroughs, new smartphone releases, and the latest in cloud computing. Read more in our weekly roundup of the most important tech news.",
    date: "2023-10-15T07:00:00",
    read: true,
    labels: [] as string[],
    folder: "trash" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Digest Tech Hebdomadaire - Numéro #234",
        text: "Cette semaine dans la tech : percées en IA, nouveaux smartphones et les dernières nouveautés du cloud computing. Découvrez notre résumé hebdomadaire des actualités tech les plus importantes."
      }
    }
  },
  {
    id: "trash-002",
    name: "Old Project Team",
    email: "project-x@example.com",
    subject: "Project X - Final Wrap Up",
    text: "Hi everyone, as Project X has officially concluded, this will be our last email thread. All documentation has been archived and the repository has been transferred.\n\nThank you all for your hard work!",
    date: "2023-08-20T16:00:00",
    read: true,
    labels: [] as string[],
    folder: "trash" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Projet X - Clôture finale",
        text: "Bonjour à tous, le Projet X étant officiellement terminé, ceci sera notre dernier fil de discussion. Toute la documentation a été archivée et le dépôt a été transféré.\n\nMerci à tous pour votre travail acharné !"
      }
    }
  },

  // ARCHIVE
  {
    id: "archive-001",
    name: "HR Department",
    email: "hr@example.com",
    subject: "Updated Company Policies",
    text: "Dear team, please find attached the updated company policies effective from next month. Key changes include revised remote work guidelines and updated expense reimbursement procedures.\n\nPlease review and acknowledge receipt by end of week.\n\nBest, HR Team",
    date: "2023-09-01T09:00:00",
    read: true,
    labels: [] as string[],
    folder: "archive" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Mise à jour des politiques de l'entreprise",
        text: "Chère équipe, veuillez trouver ci-joint les politiques de l'entreprise mises à jour, effectives à partir du mois prochain. Les changements clés incluent les directives révisées pour le télétravail et les procédures de remboursement de frais actualisées.\n\nVeuillez prendre connaissance et accuser réception avant la fin de la semaine.\n\nCordialement, L'équipe RH"
      }
    }
  },
  {
    id: "archive-002",
    name: "Conference Organizer",
    email: "events@techconf.com",
    subject: "TechConf 2023 - Your Registration Confirmation",
    text: "Thank you for registering for TechConf 2023! Your registration has been confirmed. Event details:\n\nDate: November 15-17, 2023\nVenue: Convention Center\nYour badge ID: TC-2023-4521\n\nWe look forward to seeing you there!",
    date: "2023-08-15T11:00:00",
    read: true,
    labels: [] as string[],
    folder: "archive" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "TechConf 2023 - Confirmation d'inscription",
        text: "Merci pour votre inscription à TechConf 2023 ! Votre inscription est confirmée. Détails de l'événement :\n\nDate : 15-17 novembre 2023\nLieu : Centre de conventions\nVotre badge ID : TC-2023-4521\n\nNous avons hâte de vous y voir !"
      }
    }
  },
  {
    id: "archive-003",
    name: "Michael Wilson",
    avatar: "/images/avatars/09.png",
    email: "michaelwilson@example.com",
    subject: "Q2 Strategy Discussion Notes",
    text: "Hi team, attached are the notes from our Q2 strategy discussion. Key takeaways:\n\n1. Focus on customer retention\n2. Expand to two new markets\n3. Increase R&D investment by 15%\n\nPlease review and share any additional thoughts.\n\nBest, Michael",
    date: "2023-07-10T14:30:00",
    read: true,
    labels: [] as string[],
    folder: "archive" as MailFolder,
    account: "test@example.com",
    translations: {
      fr: {
        subject: "Notes de la discussion stratégique Q2",
        text: "Bonjour l'équipe, ci-joint les notes de notre discussion stratégique Q2. Points clés :\n\n1. Focus sur la fidélisation client\n2. Expansion sur deux nouveaux marchés\n3. Augmentation de l'investissement R&D de 15%\n\nVeuillez examiner et partager vos réflexions supplémentaires.\n\nCordialement, Michael"
      }
    }
  }
].map((m) => ({ ...m, labels: autoLabel(m.subject, m.text) }));

export type ThreadRelation = "parent" | "reply_to_this";

export interface ThreadEntry {
  uid: number;
  relation: ThreadRelation;
  folder?: string;
}

export interface Mail {
  id: string;
  name: string;
  email: string;
  subject: string;
  text: string;
  /** Short preview of the body, shown under the subject in the list view. */
  subtext?: string;
  date: string;
  read: boolean;
  labels: string[];
  folder: MailFolder;
  account: string;
  avatar?: string;
  cc?: string[];
  bcc?: string[];
  bodyHtml?: string;
  bodyTextOriginal?: string;
  bodyTextTranslated?: string;
  subjectOriginal?: string;
  /** Original (untranslated) body preview, returned by the API as `body_preview_original`. */
  subtextOriginal?: string;
  translations?: Record<string, { subject: string; text: string }>;
  /** Unique message identifier (IMAP Message-ID header) */
  message_id?: string;
  /** message_id of the parent message (empty if not a reply) */
  in_reply_to?: string;
  /** Related messages in the conversation thread */
  thread?: ThreadEntry[];
}

export const accounts = [
  {
    label: "Alicia Koch",
    email: "test@example.com",
    icon: (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <title>Vercel</title>
        <path d="M24 22.525H0l12-21.05 12 21.05z" fill="currentColor" />
      </svg>
    )
  },
  {
    label: "Tboy Belhome",
    email: "toby@gmail.com",
    icon: (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <title>Gmail</title>
        <path
          d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"
          fill="currentColor"
        />
      </svg>
    )
  },
  {
    label: "Alice Math",
    email: "alice@apple.com",
    icon: (
      <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <title>iCloud</title>
        <path
          d="M13.762 4.29a6.51 6.51 0 0 0-5.669 3.332 3.571 3.571 0 0 0-1.558-.36 3.571 3.571 0 0 0-3.516 3A4.918 4.918 0 0 0 0 14.796a4.918 4.918 0 0 0 4.92 4.914 4.93 4.93 0 0 0 .617-.045h14.42c2.305-.272 4.041-2.258 4.043-4.589v-.009a4.594 4.594 0 0 0-3.727-4.508 6.51 6.51 0 0 0-6.511-6.27z"
          fill="currentColor"
        />
      </svg>
    )
  }
];

export type Account = (typeof accounts)[number];

export const contacts = [
  {
    name: "Emma Johnson",
    email: "emma.johnson@example.com"
  },
  {
    name: "Liam Wilson",
    email: "liam.wilson@example.com"
  },
  {
    name: "Olivia Davis",
    email: "olivia.davis@example.com"
  },
  {
    name: "Noah Martinez",
    email: "noah.martinez@example.com"
  },
  {
    name: "Ava Taylor",
    email: "ava.taylor@example.com"
  },
  {
    name: "Lucas Brown",
    email: "lucas.brown@example.com"
  },
  {
    name: "Sophia Smith",
    email: "sophia.smith@example.com"
  },
  {
    name: "Ethan Wilson",
    email: "ethan.wilson@example.com"
  },
  {
    name: "Isabella Jackson",
    email: "isabella.jackson@example.com"
  },
  {
    name: "Mia Clark",
    email: "mia.clark@example.com"
  },
  {
    name: "Mason Lee",
    email: "mason.lee@example.com"
  },
  {
    name: "Layla Harris",
    email: "layla.harris@example.com"
  },
  {
    name: "William Anderson",
    email: "william.anderson@example.com"
  },
  {
    name: "Ella White",
    email: "ella.white@example.com"
  },
  {
    name: "James Thomas",
    email: "james.thomas@example.com"
  },
  {
    name: "Harper Lewis",
    email: "harper.lewis@example.com"
  },
  {
    name: "Benjamin Moore",
    email: "benjamin.moore@example.com"
  },
  {
    name: "Aria Hall",
    email: "aria.hall@example.com"
  },
  {
    name: "Henry Turner",
    email: "henry.turner@example.com"
  },
  {
    name: "Scarlett Adams",
    email: "scarlett.adams@example.com"
  }
];

export type Contact = (typeof contacts)[number];
