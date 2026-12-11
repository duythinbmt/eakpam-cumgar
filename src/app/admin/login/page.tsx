import { Suspense } from "react";
import { GoogleSignIn } from "./google-sign-in";

export const metadata = { title: "Đăng nhập quản trị" };

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Quản trị đội bóng</h1>
        <p className="text-sm text-neutral-600">
          Chỉ Admin của đội mới đăng nhập được.
        </p>
      </div>
      <Suspense fallback={null}>
        <GoogleSignIn />
      </Suspense>
    </main>
  );
}
