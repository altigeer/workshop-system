"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type CurrentUser = {
  id: number;
  name: string;
  username: string;
  role: string;
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<CurrentUser | null>(
    null
  );

  const [loadingUser, setLoadingUser] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          router.replace("/login");
          router.refresh();
          return;
        }

        setUser(data.user);
      } catch (error) {
        console.error("LOAD_CURRENT_USER_ERROR:", error);
      } finally {
        setLoadingUser(false);
      }
    }

    loadCurrentUser();
  }, [router]);

  const isAdmin = user?.role === "ADMIN";

  const menu = [
    {
      name: "الرئيسية",
      icon: "🏠",
      href: "/",
      adminOnly: false,
    },
    {
      name: "الجوب كارد",
      icon: "📋",
      href: "/job-cards/list",
      adminOnly: false,
    },
    {
      name: "العملاء",
      icon: "👥",
      href: "/customers",
      adminOnly: false,
    },
    {
      name: "السيارات",
      icon: "🚗",
      href: "/cars",
      adminOnly: false,
    },
    {
      name: "المخزون",
      icon: "📦",
      href: "/inventory",
      adminOnly: false,
    },
    {
      name: "الفواتير",
      icon: "💰",
      href: "/invoices",
      adminOnly: false,
    },
    {
      name: "التقارير",
      icon: "📊",
      href: "/reports",
      adminOnly: true,
    },
    {
      name: "الإعدادات",
      icon: "⚙️",
      href: "/settings",
      adminOnly: true,
    },
  ];

  const visibleMenu = menu.filter(
    (item) => !item.adminOnly || isAdmin
  );

  async function logout() {
    try {
      setLoggingOut(true);

      await fetch("/api/auth/logout", {
        method: "POST",
      });

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("LOGOUT_ERROR:", error);
      alert("تعذر تسجيل الخروج.");
    } finally {
      setLoggingOut(false);
    }
  }

  function getRoleName() {
    if (user?.role === "ADMIN") {
      return "مدير النظام";
    }

    if (user?.role === "EMPLOYEE") {
      return "حساب الورشة";
    }

    return "مستخدم النظام";
  }

  return (
    <aside className="flex min-h-screen w-72 flex-col border-l border-zinc-800 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black">
      <div className="border-b border-zinc-800 px-6 pb-6 pt-6">
        <div className="flex justify-center">
          <Image
            src="/logo.png"
            alt="ALTIGEAR"
            width={300}
            height={300}
            priority
            className="mx-auto h-auto w-64 object-contain drop-shadow-[0_0_30px_rgba(239,68,68,0.6)]"
          />
        </div>

        <p className="mt-2 text-center text-xs tracking-[3px] text-zinc-500">
          WORKSHOP MANAGEMENT
        </p>
      </div>

      <nav className="flex-1 space-y-2 p-5">
        {visibleMenu.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/" &&
              pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between rounded-2xl px-5 py-4 transition-all duration-300 ${
                active
                  ? "bg-red-600 text-white shadow-lg shadow-red-900/40"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              <span className="font-semibold">
                {item.name}
              </span>

              <span className="text-xl">
                {item.icon}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-zinc-800 p-6">
        <div className="rounded-2xl border border-white/5 bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500">
            المستخدم الحالي
          </p>

          <h3 className="mt-1 text-lg font-bold text-white">
            {loadingUser
              ? "جارٍ التحميل..."
              : user?.name || "غير معروف"}
          </h3>

          {!loadingUser && user && (
            <>
              <p
                className={`mt-1 text-xs font-bold ${
                  isAdmin
                    ? "text-red-400"
                    : "text-blue-400"
                }`}
              >
                {getRoleName()}
              </p>

              <p className="mt-2 text-xs text-green-400">
                ● متصل الآن
              </p>
            </>
          )}

          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="mt-4 w-full rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-black text-red-400 transition hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loggingOut
              ? "جارٍ تسجيل الخروج..."
              : "تسجيل الخروج"}
          </button>
        </div>
      </div>
    </aside>
  );
}