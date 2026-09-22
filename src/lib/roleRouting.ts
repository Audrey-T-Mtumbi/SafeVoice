// Central mapping of which incident types route to which staff dashboard.
// Keep this file as the single source of truth — both the dashboards and
// (eventually) any server-side logic should reference these arrays rather
// than hardcoding incident type strings in multiple places.

export const COUNSELLOR_TYPES = [
  "Mental Health Concerns",
  "Verbal Bullying",
  "Cyberbullying",
  "Social/Relational Bullying",
  "Discrimination",
];

export const AFFAIRS_TYPES = [
  "Physical Bullying",
  "Sexual Harassment",
  "Threats/Intimidation",
  "Weapon Threats",
  "Other",
];

// Maps a user_roles.role value to where they land after login.
export const ROLE_DASHBOARD_PATH: Record<string, string> = {
  admin: "/admin/dashboard",
  affairs: "/affairs/dashboard",
  counsellor: "/counsellor/dashboard",
};

export const VALID_ROLES = Object.keys(ROLE_DASHBOARD_PATH);