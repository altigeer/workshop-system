"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  async function login() {
    if (!username || !password) {
      alert("أدخل اسم المستخدم وكلمة المرور");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
      }),
    });

    const data = await res.json();

    setLoading(false);

    if (!res.ok) {
      alert(data.message);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#090909] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-8">

        <p className="text-red-500 font-black tracking-[4px] text-center">
          ALTIGEAR
        </p>

        <h1 className="text-3xl text-white font-black text-center mt-3">
          تسجيل الدخول
        </h1>

        <p className="text-zinc-500 text-center mt-2 mb-8">
          قم بتسجيل الدخول للوصول للنظام
        </p>

        <div className="space-y-5">

          <div>
            <label className="text-sm text-zinc-300">
              اسم المستخدم
            </label>

            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full mt-2 rounded-xl bg-zinc-800 p-3 text-white outline-none"
            />
          </div>

          <div>
            <label className="text-sm text-zinc-300">
              كلمة المرور
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-2 rounded-xl bg-zinc-800 p-3 text-white outline-none"
            />
          </div>

          <button
            onClick={login}
            disabled={loading}
            className="w-full rounded-xl bg-red-600 hover:bg-red-500 text-white py-3 font-black"
          >
            {loading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>

        </div>

      </div>
    </main>
  );
}