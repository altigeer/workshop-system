import Link from "next/link";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export const dynamic = "force-dynamic";

export default async function InvoicesPage() {
  const invoices = await prisma.invoice.findMany({
    include: {
      jobCard: {
        include: {
          vehicle: {
            include: {
              customer: true,
            },
          },
          payments: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-zinc-950 p-10 text-white"
    >
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold">
            💰 الفواتير
          </h1>

          <p className="mt-2 text-zinc-400">
            جميع الفواتير الصادرة والمدفوعات المسجلة
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg bg-zinc-800 px-5 py-3 hover:bg-zinc-700"
        >
          العودة للرئيسية
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-zinc-800 text-zinc-300">
              <tr>
                <th className="p-4">رقم الفاتورة</th>
                <th className="p-4">رقم الجوب كارد</th>
                <th className="p-4">العميل</th>
                <th className="p-4">الإجمالي</th>
                <th className="p-4">المدفوع</th>
                <th className="p-4">المتبقي</th>
                <th className="p-4">الحالة</th>
                <th className="p-4">الإجراء</th>
              </tr>
            </thead>

            <tbody>
              {invoices.map((invoice) => {
                const paidAmount =
                  invoice.jobCard.payments.reduce(
                    (sum, payment) =>
                      sum + Number(payment.amount),
                    0
                  );

                const total = Number(invoice.total);

                const remainingAmount = Math.max(
                  total - paidAmount,
                  0
                );

                const paymentStatus =
                  remainingAmount <= 0
                    ? "مدفوعة"
                    : paidAmount > 0
                    ? "مدفوعة جزئيًا"
                    : "غير مدفوعة";

                return (
                  <tr
                    key={invoice.id}
                    className="border-t border-zinc-800 hover:bg-zinc-800/60"
                  >
                    <td className="p-4 font-bold text-blue-400">
                      {invoice.invoiceNumber ?? `INV-${invoice.id}`}
                    </td>

                    <td className="p-4">
                      {invoice.jobCard.jobCardNumber ?? "-"}
                    </td>

                    <td className="p-4">
                      {invoice.jobCard.vehicle.customer.name}
                    </td>

                    <td className="p-4 font-bold">
                      {total.toFixed(2)} ر.ع
                    </td>

                    <td className="p-4 font-bold text-green-400">
                      {paidAmount.toFixed(2)} ر.ع
                    </td>

                    <td
                      className={`p-4 font-bold ${
                        remainingAmount <= 0
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {remainingAmount.toFixed(2)} ر.ع
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-bold ${
                          remainingAmount <= 0
                            ? "bg-green-900 text-green-300"
                            : paidAmount > 0
                            ? "bg-orange-900 text-orange-300"
                            : "bg-red-900 text-red-300"
                        }`}
                      >
                        {paymentStatus}
                      </span>
                    </td>

                    <td className="p-4">
                      <Link
                        href={`/job-cards/${invoice.jobCardId}`}
                        className="rounded-lg bg-blue-600 px-4 py-2 font-bold hover:bg-blue-700"
                      >
                        عرض
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {invoices.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-10 text-center text-zinc-400"
                  >
                    لا توجد فواتير صادرة حتى الآن.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}