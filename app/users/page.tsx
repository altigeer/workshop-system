"use client";

import { FormEvent, useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
  username: string;
  role: "ADMIN" | "EMPLOYEE";
  isActive: boolean;
  createdAt: string;
  lastLogin: string | null;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    const response = await fetch("/api/users", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.message || "تعذر تحميل المستخدمين.");
      return;
    }

    setUsers(data.users);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function createEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!name || !username || !password) {
      setError("أدخل جميع البيانات.");
      return;
    }

    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/users", {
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
        setError(data.message || "تعذر إنشاء الموظف.");
        return;
      }

      setMessage("تم إنشاء حساب الموظف بنجاح.");
      setName("");
      setUsername("");
      setPassword("");
      await loadUsers();
    } catch {
      setError("حدث خطأ في الاتصال بالنظام.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleUser(user: User) {
    setMessage("");
    setError("");

    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        isActive: !user.isActive,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.message || "تعذر تعديل حالة المستخدم.");
      return;
    }

    setMessage(
      user.isActive
        ? "تم تعطيل حساب الموظف."
        : "تم تفعيل حساب الموظف."
    );

    await loadUsers();
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#08090c] px-6 py-10 text-white"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-black tracking-[0.3em] text-red-500">
            ALTIGEAR
          </p>

          <h1 className="mt-3 text-3xl font-black">
            إدارة المستخدمين
          </h1>

          <p className="mt-2 text-zinc-500">
            إنشاء حساب الموظف وتفعيل أو تعطيل دخوله إلى النظام.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <section className="rounded-3xl border border-white/10 bg-[#111319] p-6">
            <h2 className="text-xl font-black">
              إضافة موظف جديد
            </h2>

            <form onSubmit={createEmployee} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-bold text-zinc-300">
                  اسم الموظف
                </label>

                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 outline-none focus:border-red-500"
                  placeholder="مثال: محمد"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-zinc-300">
                  اسم المستخدم
                </label>

                <input
                  value={username}
                  onChange={(event) =>
                    setUsername(event.target.value.toLowerCase().trim())
                  }
                  dir="ltr"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 text-left outline-none focus:border-red-500"
                  placeholder="employee"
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
                  dir="ltr"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 text-left outline-none focus:border-red-500"
                  placeholder="8 أحرف على الأقل"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm font-bold text-green-400">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-red-600 px-5 py-4 font-black transition hover:bg-red-500 disabled:opacity-50"
              >
                {loading ? "جارٍ إنشاء الحساب..." : "إنشاء حساب الموظف"}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#111319]">
            <div className="border-b border-white/10 px-6 py-5">
              <h2 className="text-xl font-black">
                المستخدمون
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-right">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.02] text-sm text-zinc-500">
                    <th className="px-6 py-4">الاسم</th>
                    <th className="px-6 py-4">اسم المستخدم</th>
                    <th className="px-6 py-4">الصلاحية</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4">آخر دخول</th>
                    <th className="px-6 py-4">الإجراء</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-white/5 last:border-b-0"
                    >
                      <td className="px-6 py-5 font-bold">
                        {user.name}
                      </td>

                      <td className="px-6 py-5 text-zinc-400">
                        {user.username}
                      </td>

                      <td className="px-6 py-5">
                        {user.role === "ADMIN" ? "مدير" : "موظف"}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${
                            user.isActive
                              ? "bg-green-500/10 text-green-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {user.isActive ? "مفعّل" : "معطّل"}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-sm text-zinc-500">
                        {user.lastLogin
                          ? new Date(user.lastLogin).toLocaleString("ar-OM")
                          : "لم يسجل الدخول"}
                      </td>

                      <td className="px-6 py-5">
                        {user.role === "EMPLOYEE" ? (
                          <button
                            onClick={() => toggleUser(user)}
                            className={`rounded-xl px-4 py-2 text-sm font-black ${
                              user.isActive
                                ? "bg-red-500/10 text-red-400"
                                : "bg-green-500/10 text-green-400"
                            }`}
                          >
                            {user.isActive ? "تعطيل" : "تفعيل"}
                          </button>
                        ) : (
                          <span className="text-sm text-zinc-600">
                            حساب المدير
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}