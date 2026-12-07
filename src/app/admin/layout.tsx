import type { Metadata } from "next";
import { READY_TO_PROCESS } from "@/lib/services/admin.service";
import { requireAdminPage } from "@/lib/admin-guard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminPage();
  const openOrders = await prisma.order
    .count({ where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] }, ...READY_TO_PROCESS } })
    .catch(() => 0);

  return (
    <div className="min-h-screen bg-[#f5f4f0]">
      <AdminSidebar
        user={session.user.name ?? session.user.email ?? "Admin"}
        openOrders={openOrders}
      />
      <div className="pt-[7.25rem] lg:pl-60 lg:pt-0">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">{children}</div>
      </div>
    </div>
  );
}
