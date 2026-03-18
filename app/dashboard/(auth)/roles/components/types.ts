export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  users_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  key: string;
  label: string;
  group: string;
}
