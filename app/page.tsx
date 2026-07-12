import Sidebar from "./components/Sidebar";
import Link from "next/link";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export const dynamic = "force-dynamic";

export default async function Home() {
  const [
    openJobs,
    awaitingPaymentJobs,
    closedJobs,
    customers,
    vehicles,
    invoices,
    latestJobs,
  ] = await Promise.all([
    prisma.jobCard.count({
      where: {
        status: "open",
      },
    }),

    prisma.jobCard.count({
      where: {
        status: "awaiting_payment",
      },
    }),

    prisma.jobCard.count({
      where: {
        status: "closed",
      },
    }),

    prisma.customer.count(),

    prisma.vehicle.count(),

    prisma.invoice.findMany({
      select: {
        total: true,
        payments: {
          select: {
            amount: true,
          },
        },
      },
    }),

    prisma.jobCard.findMany({
      take: 8,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        vehicle: {
          include: {
            customer: true,
          },
        },
      },
    }),
  ]);

  const totalIncome = invoices.reduce((grandTotal, invoice) => {
    const invoicePayments = invoice.payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const validPaidAmount = Math.min(
      invoicePayments,
      Number(invoice.total)
    );

    return grandTotal + validPaidAmount;
  }, 0);

  const totalJobs =
    openJobs + awaitingPaymentJobs + closedJobs;

  function getStatusText(status: string) {
    if (status === "open") return "مفتوح";

    if (status === "awaiting_payment") {
      return "بانتظار السداد";
    }

    if (status === "closed") return "مغلق";

    return status;
  }

  function getStatusClass(status: string) {
    if (status === "open") {
      return "border-green-500/30 bg-green-500/10 text-green-400";
    }

    if (status === "awaiting_payment") {
      return "border-orange-500/30 bg-orange-500/10 text-orange-400";
    }

    if (status === "closed") {
      return "border-red-500/30 bg-red-500/10 text-red-400";
    }

    return "border-zinc-700 bg-zinc-800 text-zinc-300";
  }

  const dashboardCards = [
    {
      title: "الجوب كارد المفتوحة",
      value: openJobs,
      icon: "📋",
      description: "قيد العمل داخل الورشة",
      valueClass: "text-blue-400",
      iconClass:
        "bg-blue-500/10 border-blue-500/20",
    },
    {
      title: "بانتظار السداد",
      value: awaitingPaymentJobs,
      icon: "💳",
      description: "فواتير لم يكتمل سدادها",
      valueClass: "text-orange-400",
      iconClass:
        "bg-orange-500/10 border-orange-500/20",
    },
    {
      title: "الجوب كارد المغلقة",
      value: closedJobs,
      icon: "✅",
      description: "أعمال مكتملة",
      valueClass: "text-green-400",
      iconClass:
        "bg-green-500/10 border-green-500/20",
    },
    {
      title: "العملاء",
      value: customers,
      icon: "👥",
      description: "إجمالي العملاء المسجلين",
      valueClass: "text-purple-400",
      iconClass:
        "bg-purple-500/10 border-purple-500/20",
    },
    {
      title: "السيارات",
      value: vehicles,
      icon: "🚗",
      description: "إجمالي السيارات المسجلة",
      valueClass: "text-cyan-400",
      iconClass:
        "bg-cyan-500/10 border-cyan-500/20",
    },
    {
      title: "إجمالي الإيرادات",
      value: `${totalIncome.toFixed(2)} ر.ع`,
      icon: "💰",
      description: "الدفعات المستلمة فعليًا",
      valueClass: "text-emerald-400",
      iconClass:
        "bg-emerald-500/10 border-emerald-500/20",
    },
  ];

  return (
    <div
      dir="rtl"
      className="flex min-h-screen bg-[#08090c] text-white"
    >
      <Sidebar />

      <main className="min-w-0 flex-1 overflow-hidden">
        <div className="border-b border-white/5 bg-[#0d0f14]/90 px-6 py-5 backdrop-blur-xl lg:px-10">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <p className="mb-2 text-sm font-bold tracking-widest text-red-500">
                ALTIGEAR WORKSHOP
              </p>

              <h1 className="text-3xl font-black tracking-tight lg:text-4xl">
                مرحبًا بك في لوحة التحكم
              </h1>

              <p className="mt-2 text-sm text-zinc-500 lg:text-base">
                تابع أعمال الورشة والفواتير والعملاء من
                مكان واحد.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/invoices"
                className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                💰 عرض الفواتير
              </Link>

              <Link
                href="/job-cards"
                className="rounded-xl bg-red-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-red-950/50 transition hover:bg-red-500"
              >
                + فتح Job Card جديد
              </Link>
            </div>
          </div>
        </div>

        <div className="p-6 lg:p-10">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {dashboardCards.map((card) => (
              <div
                key={card.title}
                className="group relative overflow-hidden rounded-2xl border border-white/5 bg-[#111319] p-5 shadow-xl shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-white/10 hover:bg-[#151820]"
              >
                <div className="absolute -left-10 -top-10 h-28 w-28 rounded-full bg-white/[0.025] blur-2xl" />

                <div className="relative">
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-zinc-400">
                        {card.title}
                      </p>

                      <h2
                        className={`mt-3 text-3xl font-black ${card.valueClass}`}
                      >
                        {card.value}
                      </h2>
                    </div>

                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border text-2xl ${card.iconClass}`}
                    >
                      {card.icon}
                    </div>
                  </div>

                  <p className="text-xs leading-6 text-zinc-600">
                    {card.description}
                  </p>
                </div>
              </div>
            ))}
          </section>

          <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/job-cards"
              className="group rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-600 to-blue-800 p-6 shadow-xl shadow-blue-950/30 transition hover:-translate-y-1 hover:shadow-blue-950/50"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-100">
                    عملية سريعة
                  </p>

                  <h3 className="mt-2 text-xl font-black">
                    فتح جوب كارد
                  </h3>
                </div>

                <span className="text-4xl transition group-hover:scale-110">
                  ➕
                </span>
              </div>
            </Link>

            <Link
              href="/job-cards/list"
              className="group rounded-2xl border border-white/5 bg-[#111319] p-6 transition hover:-translate-y-1 hover:border-red-500/30 hover:bg-[#151820]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-500">
                    إدارة الورشة
                  </p>

                  <h3 className="mt-2 text-xl font-black">
                    الجوب كارد
                  </h3>
                </div>

                <span className="text-4xl transition group-hover:scale-110">
                  📋
                </span>
              </div>
            </Link>

            <Link
              href="/customers"
              className="group rounded-2xl border border-white/5 bg-[#111319] p-6 transition hover:-translate-y-1 hover:border-purple-500/30 hover:bg-[#151820]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-500">
                    بيانات العملاء
                  </p>

                  <h3 className="mt-2 text-xl font-black">
                    العملاء
                  </h3>
                </div>

                <span className="text-4xl transition group-hover:scale-110">
                  👥
                </span>
              </div>
            </Link>

            <Link
              href="/invoices"
              className="group rounded-2xl border border-white/5 bg-[#111319] p-6 transition hover:-translate-y-1 hover:border-emerald-500/30 hover:bg-[#151820]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-500">
                    الحسابات والمدفوعات
                  </p>

                  <h3 className="mt-2 text-xl font-black">
                    الفواتير
                  </h3>
                </div>

                <span className="text-4xl transition group-hover:scale-110">
                  💰
                </span>
              </div>
            </Link>
          </section>

          <section className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
            <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#111319] shadow-xl shadow-black/10">
              <div className="flex items-center justify-between border-b border-white/5 px-6 py-5">
                <div>
                  <h2 className="text-xl font-black">
                    آخر الجوب كاردات
                  </h2>

                  <p className="mt-1 text-sm text-zinc-600">
                    أحدث العمليات المسجلة داخل الورشة
                  </p>
                </div>

                <Link
                  href="/job-cards/list"
                  className="rounded-xl bg-white/5 px-4 py-2 text-sm font-bold text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  عرض الكل
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-right">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.02] text-xs font-bold text-zinc-600">
                      <th className="px-6 py-4">
                        رقم الجوب
                      </th>

                      <th className="px-6 py-4">
                        العميل
                      </th>

                      <th className="px-6 py-4">
                        السيارة
                      </th>

                      <th className="px-6 py-4">
                        الحالة
                      </th>

                      <th className="px-6 py-4">
                        الإجمالي
                      </th>

                      <th className="px-6 py-4">
                        الإجراء
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {latestJobs.map((job) => (
                      <tr
                        key={job.id}
                        className="border-b border-white/5 transition last:border-b-0 hover:bg-white/[0.025]"
                      >
                        <td className="px-6 py-5">
                          <span className="font-black text-white">
                            {job.jobCardNumber ??
                              job.id}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-bold text-zinc-200">
                            {
                              job.vehicle.customer
                                .name
                            }
                          </p>

                          <p className="mt-1 text-xs text-zinc-600">
                            {
                              job.vehicle.customer
                                .phone
                            }
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-bold text-zinc-300">
                            {job.vehicle.make}{" "}
                            {job.vehicle.model}
                          </p>

                          <p className="mt-1 text-xs text-zinc-600">
                            {job.vehicle.year ||
                              "السنة غير مسجلة"}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-black ${getStatusClass(
                              job.status
                            )}`}
                          >
                            {getStatusText(
                              job.status
                            )}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span className="font-black text-zinc-200">
                            {Number(
                              job.total
                            ).toFixed(2)}{" "}
                            ر.ع
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <Link
                            href={`/job-cards/${job.id}`}
                            className="inline-flex rounded-xl bg-blue-600/15 px-4 py-2 text-sm font-black text-blue-400 transition hover:bg-blue-600 hover:text-white"
                          >
                            عرض التفاصيل
                          </Link>
                        </td>
                      </tr>
                    ))}

                    {latestJobs.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-16 text-center"
                        >
                          <div className="text-5xl">
                            📭
                          </div>

                          <p className="mt-4 font-bold text-zinc-400">
                            لا توجد جوب كاردات حتى
                            الآن
                          </p>

                          <Link
                            href="/job-cards"
                            className="mt-5 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-black"
                          >
                            فتح أول جوب كارد
                          </Link>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-white/5 bg-[#111319] p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-zinc-500">
                      ملخص التشغيل
                    </p>

                    <h3 className="mt-1 text-xl font-black">
                      حالة الورشة
                    </h3>
                  </div>

                  <span className="text-3xl">
                    🔧
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl bg-white/[0.025] p-4">
                    <span className="text-sm text-zinc-400">
                      جميع الجوب كارد
                    </span>

                    <span className="text-xl font-black">
                      {totalJobs}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white/[0.025] p-4">
                    <span className="text-sm text-zinc-400">
                      قيد التنفيذ
                    </span>

                    <span className="text-xl font-black text-blue-400">
                      {openJobs}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white/[0.025] p-4">
                    <span className="text-sm text-zinc-400">
                      تحتاج متابعة دفع
                    </span>

                    <span className="text-xl font-black text-orange-400">
                      {awaitingPaymentJobs}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white/[0.025] p-4">
                    <span className="text-sm text-zinc-400">
                      مكتملة
                    </span>

                    <span className="text-xl font-black text-green-400">
                      {closedJobs}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-950/70 to-[#111319] p-6">
                <div className="absolute -left-8 -top-8 h-28 w-28 rounded-full bg-red-500/10 blur-2xl" />

                <div className="relative">
                  <p className="text-sm font-bold text-red-400">
                    ALTIGEAR SYSTEM
                  </p>

                  <h3 className="mt-2 text-2xl font-black">
                    أداء عالي، ثقة دائمة
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-zinc-500">
                    نظام متكامل لإدارة الورشة والعملاء
                    والفواتير.
                  </p>

                  <Link
                    href="/reports"
                    className="mt-6 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-black transition hover:bg-red-500"
                  >
                    عرض التقارير
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}