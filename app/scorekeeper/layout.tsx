import AdminBar from "@/components/AdminBar";
import { isAdmin, requireScorekeeper } from "@/lib/auth";

// Admins have the scorekeeper role too, and keep the admin menu while they enter scores.
export default async function ScorekeeperLayout({ children }: { children: React.ReactNode }) {
  const user = await requireScorekeeper();
  return (
    <>
      {isAdmin(user) && <AdminBar name={`${user.first_name} ${user.last_name}`} />}
      {children}
    </>
  );
}
