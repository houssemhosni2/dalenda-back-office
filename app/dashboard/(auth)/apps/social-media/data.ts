import { ReelItem } from "@/components/ui/reel";

interface Reply {
  id: string;
  username: string;
  avatar: string;
  text: string;
  timeAgo: string;
  votes: number;
  replies: Reply[];
  editHistory?: string[];
  translations?: Record<string, { text: string }>;
}

interface Comment {
  id: string;
  username: string;
  avatar: string;
  text: string;
  timeAgo: string;
  votes: number;
  replies: Reply[];
  editHistory?: string[];
  translations?: Record<string, { text: string }>;
}

export const postsData: {
  id: string;
  username: string;
  avatar: string;
  verified: boolean;
  timeAgo: string;
  type: string;
  image?: string;
  videoThumbnail?: string;
  text?: string;
  voteCount: number;
  views: number;
  tags: string[];
  caption: string;
  comments: Comment[];
  reports?: { reason: string; details?: string; reportedBy: string; reportedAt: string }[];
  translations?: Record<string, { caption?: string; text?: string }>;
}[] = [
  {
    id: "1",
    username: "crunchtech",
    avatar: "https://i.pravatar.cc/150?img=10",
    verified: true,
    timeAgo: "1m ago",
    type: "image",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&h=600&fit=crop",
    voteCount: 1243,
    views: 8420,
    tags: ["design", "career"],
    caption:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    translations: {
      fr: { caption: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." }
    },
    comments: [
      {
        id: "c1",
        username: "john_doe",
        avatar: "https://i.pravatar.cc/150?img=33",
        text: "Amazing design! 🔥",
        timeAgo: "30s ago",
        votes: 5,
        replies: [],
        translations: { fr: { text: "Design incroyable ! 🔥" } }
      },
      {
        id: "c2",
        username: "jane_smith",
        avatar: "https://i.pravatar.cc/150?img=34",
        text: "This house looks beautiful",
        timeAgo: "2m ago",
        votes: 12,
        replies: [],
        translations: { fr: { text: "Cette maison est magnifique" } }
      },
      {
        id: "c3",
        username: "mike_wilson",
        avatar: "https://i.pravatar.cc/150?img=35",
        text: "Where is this place?",
        timeAgo: "5m ago",
        votes: 3,
        replies: [],
        translations: { fr: { text: "Où se trouve cet endroit ?" } }
      }
    ]
  },
  {
    id: "2",
    username: "thoughts_daily",
    avatar: "https://i.pravatar.cc/150?img=15",
    verified: false,
    timeAgo: "15m ago",
    type: "text",
    text: "Success comes by taking small steps every day. Every step you take today lays the foundation for tomorrow. Never give up! 💪✨",
    voteCount: 892,
    views: 5130,
    tags: ["career"],
    caption: "",
    translations: {
      fr: { text: "Le succès vient en faisant de petits pas chaque jour. Chaque pas que vous faites aujourd'hui pose les fondations de demain. N'abandonnez jamais ! 💪✨" }
    },
    comments: [
      {
        id: "c4",
        username: "motivator",
        avatar: "https://i.pravatar.cc/150?img=36",
        text: "So inspiring!",
        timeAgo: "10m ago",
        votes: 8,
        replies: [],
        translations: { fr: { text: "Tellement inspirant !" } }
      },
      {
        id: "c5",
        username: "dream_chaser",
        avatar: "https://i.pravatar.cc/150?img=37",
        text: "Exactly what I needed 🙏",
        timeAgo: "12m ago",
        votes: 15,
        replies: [],
        translations: { fr: { text: "Exactement ce dont j'avais besoin 🙏" } }
      }
    ]
  },
  {
    id: "3",
    username: "travel_vibes",
    avatar: "https://i.pravatar.cc/150?img=20",
    verified: true,
    timeAgo: "1h ago",
    type: "video",
    videoThumbnail:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop",
    voteCount: 3421,
    views: 18900,
    tags: ["design", "opensource"],
    caption: "An amazing sunset in the Alps 🏔️ I will never forget this moment!",
    translations: {
      fr: { caption: "Un coucher de soleil incroyable dans les Alpes 🏔️ Je n'oublierai jamais ce moment !" }
    },
    comments: [
      {
        id: "c6",
        username: "wanderlust",
        avatar: "https://i.pravatar.cc/150?img=38",
        text: "My dream place! 😍",
        timeAgo: "30m ago",
        votes: 24,
        replies: [],
        translations: { fr: { text: "L'endroit de mes rêves ! 😍" } }
      },
      {
        id: "c7",
        username: "photo_lover",
        avatar: "https://i.pravatar.cc/150?img=39",
        text: "Which camera did you use?",
        timeAgo: "45m ago",
        votes: 7,
        replies: [],
        translations: { fr: { text: "Quelle caméra avez-vous utilisée ?" } }
      },
      {
        id: "c8",
        username: "nature_fan",
        avatar: "https://i.pravatar.cc/150?img=40",
        text: "Wonderful!",
        timeAgo: "55m ago",
        votes: 11,
        replies: [],
        translations: { fr: { text: "Merveilleux !" } }
      }
    ]
  },
  {
    id: "4",
    username: "foodie_paradise",
    avatar: "https://i.pravatar.cc/150?img=25",
    verified: false,
    timeAgo: "2h ago",
    type: "image",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop",
    voteCount: 2156,
    views: 11200,
    tags: ["design"],
    caption: "Homemade Italian pizza 🍕 Recipe in the comments!",
    translations: {
      fr: { caption: "Pizza italienne maison 🍕 Recette dans les commentaires !" }
    },
    comments: [
      {
        id: "c9",
        username: "hungry_human",
        avatar: "https://i.pravatar.cc/150?img=41",
        text: "Recipe please! 🤤",
        timeAgo: "1h ago",
        votes: 32,
        replies: [],
        translations: { fr: { text: "La recette s'il vous plaît ! 🤤" } }
      },
      {
        id: "c10",
        username: "cook_master",
        avatar: "https://i.pravatar.cc/150?img=42",
        text: "How did the dough turn out so good?",
        timeAgo: "1h 30m ago",
        votes: 18,
        replies: [],
        translations: { fr: { text: "Comment la pâte est-elle si réussie ?" } }
      }
    ]
  },
  {
    id: "5",
    username: "dev_community",
    avatar: "https://i.pravatar.cc/150?img=30",
    verified: true,
    timeAgo: "3h ago",
    type: "text",
    text: "🚀 Tips for beginners:\n\n1. Write code every day\n2. Work on projects\n3. Engage with the community\n4. Never stop learning\n\n#coding #developer #tips",
    voteCount: 4521,
    views: 24300,
    tags: ["nextjs", "typescript", "opensource", "career"],
    caption: "",
    translations: {
      fr: { text: "🚀 Conseils pour les débutants :\n\n1. Écrivez du code chaque jour\n2. Travaillez sur des projets\n3. Participez à la communauté\n4. N'arrêtez jamais d'apprendre\n\n#coding #developer #tips" }
    },
    comments: [
      {
        id: "c11",
        username: "junior_dev",
        avatar: "https://i.pravatar.cc/150?img=43",
        text: "Saved this! Thanks 🙏",
        timeAgo: "2h ago",
        votes: 45,
        replies: [],
        translations: { fr: { text: "Enregistré ! Merci 🙏" } }
      },
      {
        id: "c12",
        username: "senior_dev",
        avatar: "https://i.pravatar.cc/150?img=44",
        text: "5th tip: Don't be afraid to make mistakes!",
        timeAgo: "2h 30m ago",
        votes: 67,
        replies: [],
        translations: { fr: { text: "5ème conseil : N'ayez pas peur de faire des erreurs !" } }
      }
    ]
  }
];

export type Post = (typeof postsData)[number];

export const reels: ReelItem[] = [
  {
    id: "1",
    username: "Elon Musk",
    type: "video",
    src: "https://cdn.pixabay.com/video/2025/11/28/318654_tiny.mp4",
    avatar: "https://i.pravatar.cc/150?img=1",
    title: "Product Reveal Teaser",
    description: "Short intro teaser for the new Grok feature.",
    duration: 7,
    isRead: false
  },
  {
    id: "2",
    username: "Olivia Carter",
    type: "image",
    src: "https://images.unsplash.com/photo-1753731683731-1032f9457b02?w=1080&h=1920&fit=crop",
    avatar: "https://i.pravatar.cc/150?img=2",
    title: "Sunset in the Valley",
    description: "Captured during a quick evening hike.",
    duration: 4,
    isRead: false
  },
  {
    id: "3",
    username: "Azumi Tanaka",
    type: "video",
    src: "https://cdn.pixabay.com/video/2025/08/20/298643_tiny.mp4",
    avatar: "https://i.pravatar.cc/150?img=3",
    title: "Mountain Escape",
    description: "Planning the next outdoor adventure.",
    duration: 6,
    isRead: true
  },
  {
    id: "4",
    username: "Xander Ellis",
    type: "image",
    src: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1080&h=1920&fit=crop",
    avatar: "https://i.pravatar.cc/150?img=4",
    title: "Minimal Mood",
    description: "Exploring simplicity and quiet tones.",
    duration: 5,
    isRead: true
  },
  {
    id: "5",
    username: "Theo Black",
    type: "video",
    src: "https://cdn.pixabay.com/video/2025/03/18/265501_tiny.mp4",
    avatar: "https://i.pravatar.cc/150?img=5",
    title: "Studio Session",
    description: "Behind-the-scenes footage from today’s shoot.",
    duration: 9,
    isRead: true
  },
  {
    id: "6",
    username: "David Gilbert",
    type: "video",
    src: "https://cdn.pixabay.com/video/2025/02/23/260397_tiny.mp4",
    avatar: "https://i.pravatar.cc/150?img=6",
    title: "City in Motion",
    description: "Timelapse of the downtown streets.",
    duration: 8,
    isRead: true
  },
  {
    id: "7",
    username: "Gerard Way",
    type: "image",
    src: "https://images.unsplash.com/photo-1763607058547-bbb9689bbb30?q=80&w=1000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    avatar: "https://i.pravatar.cc/150?img=7",
    title: "Night Drive",
    description: "Late ride through neon-lit roads.",
    duration: 10,
    isRead: true
  },
  {
    id: "8",
    username: "Asuna Yuuki",
    type: "image",
    src: "https://images.unsplash.com/photo-1764767168158-9f05d34e3881?q=80&w=1000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    avatar: "https://i.pravatar.cc/150?img=8",
    title: "Weekend Waves",
    description: "Slow-motion ocean clips from the coast.",
    duration: 6,
    isRead: true
  }
];
