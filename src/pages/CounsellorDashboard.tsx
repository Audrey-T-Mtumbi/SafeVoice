import AdminDashboard from "./AdminDashboard";
import { COUNSELLOR_TYPES } from "@/lib/roleRouting";

// Reuses the exact same dashboard engine as Main Admin, just scoped to the
// incident types that route to the Counsellor: Mental Health Concerns,
// Verbal Bullying, Cyberbullying, Social/Relational Bullying, Discrimination.
const CounsellorDashboard = () => (
  <AdminDashboard
    allowedTypes={COUNSELLOR_TYPES}
    dashboardTitle="Counsellor Desk"
    dashboardSubtitle="Wellbeing Queue"
  />
);

export default CounsellorDashboard;