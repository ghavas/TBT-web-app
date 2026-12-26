import AdminBar from "@/components/AdminBar";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <>
      <AdminBar name={`${user.first_name} ${user.last_name}`} />
      {children}
    </>
  );
}
