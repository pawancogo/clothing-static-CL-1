export interface AdminUserSummary {
  name: string | null;
  email: string;
  roles?: string[];
  permissions?: Array<{ resource: string; action: string }>;
}

