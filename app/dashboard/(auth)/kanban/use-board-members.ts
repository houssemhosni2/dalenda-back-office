import { create } from "zustand";

export interface BoardMember {
  name: string;
  username: string;
  email: string;
  avatar: string;
  role: "admin" | "member";
  isYou?: boolean;
}

interface BoardMembersStore {
  members: BoardMember[];
  addMember: (member: BoardMember) => void;
  removeMember: (username: string) => void;
  updateRole: (username: string, role: "admin" | "member") => void;
}

export const useBoardMembers = create<BoardMembersStore>((set) => ({
  members: [
    {
      name: "Achref Smida",
      username: "@achrefsmida1",
      email: "achref@example.com",
      avatar: "/images/avatars/01.png",
      role: "member",
      isYou: true,
    },
    {
      name: "Sabri Aouadi",
      username: "@sabriaouadi1",
      email: "sabri@example.com",
      avatar: "/images/avatars/03.png",
      role: "admin",
    },
    {
      name: "BEKRI Mootaz",
      username: "@bekrimootaz",
      email: "bekri@example.com",
      avatar: "/images/avatars/09.png",
      role: "member",
    },
    {
      name: "Houssem HOSNI",
      username: "@houssemhosni1",
      email: "houssem@example.com",
      avatar: "/images/avatars/05.png",
      role: "member",
    },
  ],
  addMember: (member) =>
    set((state) => ({
      members: state.members.some((m) => m.username === member.username)
        ? state.members
        : [...state.members, member],
    })),
  removeMember: (username) =>
    set((state) => ({
      members: state.members.filter((m) => m.username !== username),
    })),
  updateRole: (username, role) =>
    set((state) => ({
      members: state.members.map((m) =>
        m.username === username ? { ...m, role } : m
      ),
    })),
}));
