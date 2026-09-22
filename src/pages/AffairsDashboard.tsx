import AdminDashboard from "./AdminDashboard";
import { AFFAIRS_TYPES } from "@/lib/roleRouting";

// Reuses the exact same dashboard engine as Main Admin, just scoped to the
// incident types that route to Affairs/Safeguarding: Physical Bullying,
// Sexual Harassment, Threats/Intimidation, Weapon Threats, and Other.
const AffairsDashboard = () => (
  <AdminDashboard
    allowedTypes={AFFAIRS_TYPES}
    dashboardTitle="Affairs & Safeguarding"
    dashboardSubtitle="Safeguarding Queue"
  />
);

export default AffairsDashboard;