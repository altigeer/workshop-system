"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type InvoiceService = {
  id: number;
  name: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  type: "service";
};

type InvoicePart = {
  id: number;
  name: string;
  partNumber: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  type: "part";
};

type InvoicePayment = {
  id: number;
  paymentNumber: string | null;
  method: string;
  amount: number;
  reference: string | null;
  receiptImage: string | null;
  paidAt: string;
};

type InvoiceData = {
  id: number;
  invoiceNumber: string | null;
  status: string;

  subtotal: number;
  discount: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  remainingAmount: number;

  notes: string | null;
  warrantyNotes: string | null;

  issuedAt: string | null;
  dueAt: string | null;
  createdAt: string;

  jobCard: {
    id: number;
    jobCardNumber: string | null;
    status: string;
  };

  customer: {
    id: number;
    customerNumber: string | null;
    name: string;
    phone: string;
  };

  vehicle: {
    id: number;
    vehicleNumber: string | null;
    make: string;
    model: string;
    year: string | null;
    plate: string | null;
    vin: string | null;
    color: string | null;
    engineType: string | null;
    transmission: string | null;
    mileage: string | null;
  };

  services: InvoiceService[];
  parts: InvoicePart[];
  payments: InvoicePayment[];
};

export default function InvoiceDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const invoiceId = params.id;

  const [invoice, setInvoice] =
    useState<InvoiceData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadInvoice() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/invoices/${invoiceId}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            data.message ||
            "تعذر تحميل الفاتورة."
        );
      }

      setInvoice(data);
    } catch (loadError) {
      console.error(loadError);

      setError(
        loadError instanceof Error
          ? loadError.message
          : "تعذر تحميل الفاتورة."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvoice();
  }, [invoiceId]);

  const invoiceDate = useMemo(() => {
    if (!invoice) return "-";

    const date =
      invoice.issuedAt ||
      invoice.createdAt;

    return new Date(date).toLocaleDateString(
      "ar-OM",
      {
        year: "numeric",
        month: "long",
        day: "numeric",
      }
    );
  }, [invoice]);

  function getStatusText() {
    if (!invoice) return "";

    if (invoice.status === "PAID") {
      return "مدفوعة";
    }

    if (invoice.status === "PARTIALLY_PAID") {
      return "مدفوعة جزئيًا";
    }

    if (invoice.status === "CANCELLED") {
      return "ملغاة";
    }

    return "غير مدفوعة";
  }

  function getStatusClasses() {
    if (!invoice) return "";

    if (invoice.status === "PAID") {
      return "border-green-500/30 bg-green-500/10 text-green-700";
    }

    if (invoice.status === "PARTIALLY_PAID") {
      return "border-orange-500/30 bg-orange-500/10 text-orange-700";
    }

    if (invoice.status === "CANCELLED") {
      return "border-zinc-400 bg-zinc-100 text-zinc-700";
    }

    return "border-red-500/30 bg-red-500/10 text-red-700";
  }

  function printInvoice() {
    window.print();
  }

  function openWhatsApp() {
    if (!invoice) return;

    let phone = invoice.customer.phone.replace(
      /\D/g,
      ""
    );

    if (phone.startsWith("0")) {
      phone = phone.slice(1);
    }

    if (phone.length === 8) {
      phone = `968${phone}`;
    }

   const message = [
  "🌹 السلام عليكم ورحمة الله وبركاته",
  "",
  `عزيزنا ${invoice.customer.name}،`,
  "",
  "يسعدنا إبلاغكم بأنه تم الانتهاء من العمل على سيارتكم وإصدار الفاتورة بنجاح ✅",
  "",
  "━━━━━━━━━━━━━━━━━━",
  `🚗 السيارة: ${invoice.vehicle.make} ${invoice.vehicle.model} ${invoice.vehicle.year || ""}`,
  `📋 الجوب كارد: ${invoice.jobCard.jobCardNumber || "-"}`,
  `📄 الفاتورة: ${invoice.invoiceNumber || invoice.id}`,
  "━━━━━━━━━━━━━━━━━━",
  `💰 الإجمالي : ${invoice.total.toFixed(3)} ر.ع`,
  `✅ المدفوع : ${invoice.paidAmount.toFixed(3)} ر.ع`,
  `📌 المتبقي : ${invoice.remainingAmount.toFixed(3)} ر.ع`,
  "━━━━━━━━━━━━━━━━━━",
  "",
  "⭐ رأيكم يهمنا",
  "إذا كانت خدمتنا نالت رضاكم، نتشرف بتقييمكم على Google، فدعمكم يساعدنا على التطور وتقديم خدمة أفضل.",
  "",
  "🔗 رابط التقييم:",
  "https://g.page/r/CbxkfP0mw-1sEBI/review",
  "",
  "🙏 شكراً لثقتكم بنا.",
  "",
  "📍 ALTIGEAR",
  "متخصصون في نيسان ألتيما وناقل الحركة CVT",
  "📞 95451150",
].join("\n");

    const whatsappUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
    
    window.open(
      whatsappUrl,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function getPaymentMethodName(method: string) {
    if (method === "cash") return "كاش";
    if (method === "card") return "بطاقة";
    if (method === "bank") return "تحويل بنكي";

    return method;
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] text-white">
        <div className="text-center">
          <div className="text-5xl">🧾</div>

          <p className="mt-4 font-bold text-zinc-400">
            جارٍ تحميل الفاتورة...
          </p>
        </div>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] px-6 text-white">
        <div className="max-w-md rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <div className="text-5xl">⚠️</div>

          <h1 className="mt-4 text-2xl font-black">
            تعذر فتح الفاتورة
          </h1>

          <p className="mt-3 text-zinc-400">
            {error || "الفاتورة غير موجودة."}
          </p>

          <button
            type="button"
            onClick={() =>
              router.push("/invoices")
            }
            className="mt-6 rounded-xl bg-red-600 px-6 py-3 font-black"
          >
            الرجوع إلى الفواتير
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <main
        dir="rtl"
        className="min-h-screen bg-[#08090c] px-4 py-8 text-white print:bg-white print:p-0"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <button
              type="button"
              onClick={() =>
                router.push("/invoices")
              }
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-black text-zinc-300 transition hover:bg-white/10"
            >
              الرجوع إلى الفواتير
            </button>

            <div className="flex flex-wrap gap-3">
              {invoice.remainingAmount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/job-cards/${invoice.jobCard.id}/payment`
                    )
                  }
                  className="rounded-xl bg-green-600 px-5 py-3 font-black transition hover:bg-green-500"
                >
                  💳 تسجيل دفعة
                </button>
              )}

              <button
                type="button"
                onClick={openWhatsApp}
                className="rounded-xl bg-emerald-600 px-5 py-3 font-black transition hover:bg-emerald-500"
              >
                📱 إرسال واتساب
              </button>

              <button
                type="button"
                onClick={printInvoice}
                className="rounded-xl bg-blue-600 px-5 py-3 font-black transition hover:bg-blue-500"
              >
                🖨️ طباعة / PDF
              </button>
            </div>
          </div>

          <article className="overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-2xl print:rounded-none print:shadow-none">
            <header className="border-b-4 border-red-600 bg-zinc-950 px-6 py-8 text-white sm:px-10">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-4xl font-black tracking-wider text-red-500">
                    ALTIGEAR
                  </p>

                  <p className="mt-2 text-sm font-bold text-zinc-400">
                    WORKSHOP MANAGEMENT
                  </p>

                  <p className="mt-4 text-sm text-zinc-400">
                    متخصصون في صيانة نيسان ألتيما
                    وجير CVT
                  </p>
                </div>

                <div className="text-right sm:text-left">
                  <p className="text-3xl font-black">
                    فاتورة
                  </p>

                  <p className="mt-2 font-bold text-zinc-400">
                    {invoice.invoiceNumber ||
                      `INV-${invoice.id}`}
                  </p>

                  <span
                    className={`mt-4 inline-flex rounded-full border px-4 py-2 text-sm font-black ${getStatusClasses()}`}
                  >
                    {getStatusText()}
                  </span>
                </div>
              </div>
            </header>

            <section className="grid gap-6 border-b border-zinc-200 px-6 py-7 sm:grid-cols-3 sm:px-10">
              <InvoiceInfo
                label="تاريخ الفاتورة"
                value={invoiceDate}
              />

              <InvoiceInfo
                label="رقم الجوب كارد"
                value={
                  invoice.jobCard.jobCardNumber ||
                  String(invoice.jobCard.id)
                }
              />

              <InvoiceInfo
                label="رقم العميل"
                value={
                  invoice.customer.customerNumber ||
                  String(invoice.customer.id)
                }
              />
            </section>

            <section className="grid gap-6 border-b border-zinc-200 px-6 py-8 md:grid-cols-2 sm:px-10">
              <div className="rounded-2xl bg-zinc-100 p-6">
                <h2 className="text-lg font-black text-red-600">
                  بيانات العميل
                </h2>

                <div className="mt-5 space-y-4">
                  <InvoiceInfo
                    label="اسم العميل"
                    value={invoice.customer.name}
                  />

                  <InvoiceInfo
                    label="رقم الهاتف"
                    value={invoice.customer.phone}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-100 p-6">
                <h2 className="text-lg font-black text-red-600">
                  بيانات السيارة
                </h2>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <InvoiceInfo
                    label="السيارة"
                    value={`${invoice.vehicle.make} ${invoice.vehicle.model}`}
                  />

                  <InvoiceInfo
                    label="الموديل"
                    value={
                      invoice.vehicle.year ||
                      "غير مسجل"
                    }
                  />

                  <InvoiceInfo
                    label="رقم اللوحة"
                    value={
                      invoice.vehicle.plate ||
                      "غير مسجل"
                    }
                  />

                  <InvoiceInfo
                    label="الكيلومترات"
                    value={
                      invoice.vehicle.mileage
                        ? `${invoice.vehicle.mileage} KM`
                        : "غير مسجل"
                    }
                  />

                  <InvoiceInfo
                    label="نوع المحرك"
                    value={
                      invoice.vehicle.engineType ||
                      "غير مسجل"
                    }
                  />

                  <InvoiceInfo
                    label="نوع القير"
                    value={
                      invoice.vehicle.transmission ||
                      "غير مسجل"
                    }
                  />
                </div>
              </div>
            </section>

            <section className="px-6 py-8 sm:px-10">
              <h2 className="mb-5 text-xl font-black">
                تفاصيل الفاتورة
              </h2>

              <div className="overflow-x-auto rounded-2xl border border-zinc-200">
                <table className="w-full min-w-[650px] border-collapse">
                  <thead className="bg-zinc-950 text-white">
                    <tr>
                      <th className="px-4 py-4 text-right">
                        البيان
                      </th>

                      <th className="px-4 py-4 text-center">
                        النوع
                      </th>

                      <th className="px-4 py-4 text-center">
                        الكمية
                      </th>

                      <th className="px-4 py-4 text-center">
                        سعر الوحدة
                      </th>

                      <th className="px-4 py-4 text-center">
                        الإجمالي
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {invoice.services.map(
                      (service) => (
                        <InvoiceRow
                          key={`service-${service.id}`}
                          name={service.name}
                          type="خدمة"
                          quantity={service.quantity}
                          unitPrice={service.unitPrice}
                          total={service.total}
                        />
                      )
                    )}

                    {invoice.parts.map((part) => (
                      <InvoiceRow
                        key={`part-${part.id}`}
                        name={
                          part.partNumber
                            ? `${part.name} — ${part.partNumber}`
                            : part.name
                        }
                        type="قطعة"
                        quantity={part.quantity}
                        unitPrice={part.unitPrice}
                        total={part.total}
                      />
                    ))}

                    {invoice.services.length === 0 &&
                      invoice.parts.length ===
                        0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-12 text-center text-zinc-500"
                          >
                            لا توجد خدمات أو قطع في
                            الفاتورة.
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-8 border-t border-zinc-200 px-6 py-8 lg:grid-cols-[1fr_360px] sm:px-10">
              <div>
                <h2 className="text-lg font-black">
                  الدفعات
                </h2>

                {invoice.payments.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-zinc-100 p-4 text-zinc-500">
                    لم يتم تسجيل أي دفعة.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {invoice.payments.map(
                      (payment) => (
                        <div
                          key={payment.id}
                          className="flex flex-col justify-between gap-3 rounded-xl bg-zinc-100 p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="font-black">
                              {getPaymentMethodName(
                                payment.method
                              )}
                            </p>

                            <p className="mt-1 text-xs text-zinc-500">
                              {new Date(
                                payment.paidAt
                              ).toLocaleString(
                                "ar-OM"
                              )}
                            </p>

                            {payment.reference && (
                              <p className="mt-1 text-xs text-zinc-500">
                                المرجع:{" "}
                                {payment.reference}
                              </p>
                            )}
                          </div>

                          <p className="font-black text-green-600">
                            {payment.amount.toFixed(
                              3
                            )}{" "}
                            ر.ع
                          </p>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-zinc-950 p-6 text-white">
                <SummaryAmount
                  label="المجموع الفرعي"
                  amount={invoice.subtotal}
                />

                {invoice.discount > 0 && (
                  <SummaryAmount
                    label="الخصم"
                    amount={invoice.discount}
                    valueClass="text-orange-400"
                  />
                )}

                {invoice.taxAmount > 0 && (
                  <SummaryAmount
                    label="الضريبة"
                    amount={invoice.taxAmount}
                  />
                )}

                <div className="my-5 border-t border-white/15" />

                <SummaryAmount
                  label="الإجمالي"
                  amount={invoice.total}
                  large
                />

                <SummaryAmount
                  label="المدفوع"
                  amount={invoice.paidAmount}
                  valueClass="text-green-400"
                />

                <SummaryAmount
                  label="المتبقي"
                  amount={invoice.remainingAmount}
                  valueClass={
                    invoice.remainingAmount <= 0
                      ? "text-green-400"
                      : "text-red-400"
                  }
                />
              </div>
            </section>

            {(invoice.notes ||
              invoice.warrantyNotes) && (
              <section className="grid gap-5 border-t border-zinc-200 px-6 py-8 md:grid-cols-2 sm:px-10">
                {invoice.notes && (
                  <div>
                    <h3 className="font-black">
                      ملاحظات
                    </h3>

                    <p className="mt-2 leading-7 text-zinc-600">
                      {invoice.notes}
                    </p>
                  </div>
                )}

                {invoice.warrantyNotes && (
                  <div>
                    <h3 className="font-black">
                      ملاحظات الضمان
                    </h3>

                    <p className="mt-2 leading-7 text-zinc-600">
                      {invoice.warrantyNotes}
                    </p>
                  </div>
                )}
              </section>
            )}

            <footer className="border-t border-zinc-200 bg-zinc-100 px-6 py-7 text-center sm:px-10">
              <p className="text-xl font-black text-red-600">
                شكرًا لاختياركم ALTIGEAR
              </p>

              <p className="mt-2 text-sm text-zinc-500">
                نتمنى لكم قيادة آمنة
              </p>
            </footer>
          </article>
        </div>
      </main>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 8mm;
          }

          body {
            background: white !important;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </>
  );
}

function InvoiceInfo({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs font-bold text-zinc-500">
        {label}
      </p>

      <p className="mt-2 font-black">
        {value}
      </p>
    </div>
  );
}

function InvoiceRow({
  name,
  type,
  quantity,
  unitPrice,
  total,
}: {
  name: string;
  type: string;
  quantity: number;
  unitPrice: number;
  total: number;
}) {
  return (
    <tr className="border-b border-zinc-200 last:border-b-0">
      <td className="px-4 py-4 font-bold">
        {name}
      </td>

      <td className="px-4 py-4 text-center text-zinc-600">
        {type}
      </td>

      <td className="px-4 py-4 text-center">
        {quantity}
      </td>

      <td className="px-4 py-4 text-center">
        {unitPrice.toFixed(3)} ر.ع
      </td>

      <td className="px-4 py-4 text-center font-black">
        {total.toFixed(3)} ر.ع
      </td>
    </tr>
  );
}

function SummaryAmount({
  label,
  amount,
  large = false,
  valueClass = "text-white",
}: {
  label: string;
  amount: number;
  large?: boolean;
  valueClass?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 py-2 ${
        large ? "text-xl" : "text-sm"
      }`}
    >
      <span className="text-zinc-400">
        {label}
      </span>

      <span
        className={`font-black ${valueClass}`}
      >
        {amount.toFixed(3)} ر.ع
      </span>
    </div>
  );
}