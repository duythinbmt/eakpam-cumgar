import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireTeamAdmin } from "@/lib/auth";

export default function AdminTeamLayout({ children, params }: LayoutProps<"/admin/[team]">) {
  return (
    <Suspense fallback={<p className="p-6">Đang kiểm tra quyền…</p>}>
      <AdminGuard params={params}>{children}</AdminGuard>
    </Suspense>
  );
}

async function AdminGuard({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ team: string }>;
}) {
  const { team } = await params;
  const result = await requireTeamAdmin(team);

  if (!result.ok) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 p-6">
        <h1 className="text-xl font-bold">Bạn chưa có quyền quản trị đội này</h1>
        <p className="text-sm text-neutral-600">
          Đang đăng nhập bằng {result.email}. Nhờ Owner của đội thêm email này vào danh sách Admin.
        </p>
        <SignOutButton />
      </main>
    );
  }

  return <>{children}</>;
}
