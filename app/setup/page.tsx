"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name || !username || !password || !confirmPassword) {
      setError("عبّئ جميع البيانات.");
      return;
    }

    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "تعذر إنشاء حساب المدير.");
        return;
      }

      alert("تم إنشاء حساب المدير بنجاح.");
      router.push("/login");
    } catch {
      setError("حدث خطأ في الاتصال بالنظام.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#08090c] px-4 text-white"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111319] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <p className="text-sm font-black tracking-[0.3em] text-red-500">
            ALTIGEAR
          </p>

          <h1 className="mt-3 text-3xl font-black">
            إنشاء حساب المدير
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-500">
            هذه الصفحة تستخدم مرة واحدة فقط لإنشاء أول حساب في النظام.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold text-zinc-300">
              اسم المدير
            </label>

            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="مثال: مؤيد الزدجالي"
              className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 outline-none transition focus:border-red-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-zinc-300">
              اسم المستخدم
            </label>

            <input
              type="text"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value.toLowerCase().trim())
              }
              placeholder="admin"
              dir="ltr"
              className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 text-left outline-none transition focus:border-red-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-zinc-300">
              كلمة المرور
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="8 أحرف على الأقل"
              dir="ltr"
              className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 text-left outline-none transition focus:border-red-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-zinc-300">
              تأكيد كلمة المرور
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="أعد كتابة كلمة المرور"
              dir="ltr"
              className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 text-left outline-none transition focus:border-red-500"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 px-5 py-4 font-black transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "جارٍ إنشاء الحساب..." : "إنشاء حساب المدير"}
          </button>
        </form>
      </div>
    </main>
  );
}