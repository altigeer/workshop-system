"use client";
import {
  ChangeEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useParams, useRouter } from "next/navigation";
type Payment = {
  id: number;
  amount: string | number;
  method: string;
};
type JobCard = {
  id: number;
  jobCardNumber: string | null;
  status: string;
  total: string | number;
  paidAmount: string | number;
  remainingAmount: string | number;
  invoice: {
    id: number;
    invoiceNumber: string | null;
    total: string | number;
    paidAmount: string | number;
    remainingAmount: string | number;
    status: string;
  } | null;
  payments: Payment[];
  vehicle: {
    make: string;
    model: string;
    year: string | null;
    plate: string | null;
    customer: {
      name: string;
      phone: string;
    };
  };
};
const paymentMethods = [
  {
    value: "cash",
    label: "كاش",
    icon: "💵",
  },
  {
    value: "card",
    label: "بطاقة",
    icon: "💳",
  },
  {
    value: "bank",
    label: "تحويل",
    icon: "🏦",
  },
];
export default function PaymentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const jobCardId = params.id;
  const [jobCard, setJobCard] =
    useState<JobCard | null>(null);
  const [method, setMethod] = useState("cash");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [receiptImage, setReceiptImage] =
    useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] =
    useState("");
  const [loadingPage, setLoadingPage] =
    useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function loadJobCard() {
    try {
      setError("");
      const response = await fetch(
        `/api/job-cards/${jobCardId}`,
        {
          cache: "no-store",
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "تعذر تحميل الفاتورة."
        );
      }
      setJobCard(data);
    } catch (loadError) {
      console.error(loadError);
      setError("تعذر تحميل بيانات الفاتورة.");
    } finally {
      setLoadingPage(false);
    }
  }
  useEffect(() => {
    loadJobCard();
  }, [jobCardId]);
  useEffect(() => {
    return () => {
      if (receiptPreview) {
        URL.revokeObjectURL(receiptPreview);
      }
    };
  }, [receiptPreview]);
  const total = useMemo(() => {
    if (!jobCard) return 0;
    return Number(
      jobCard.invoice?.total ?? jobCard.total ?? 0
    );
  }, [jobCard]);
  const paid = useMemo(() => {
    if (!jobCard) return 0;
    return jobCard.payments.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0
    );
  }, [jobCard]);
  const remaining = Math.max(total - paid, 0);
  function selectFullRemaining() {
    setAmount(remaining.toFixed(3));
  }
  function handleReceiptChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) {
      setReceiptImage(null);
      setReceiptPreview("");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("حجم الصورة يجب ألا يتجاوز 5MB.");
      event.target.value = "";
      return;
    }
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }
    setReceiptImage(file);
    setReceiptPreview(URL.createObjectURL(file));
  }
  function removeReceipt() {
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }
    setReceiptImage(null);
    setReceiptPreview("");
  }
  async function savePayment() {
    setError("");
    if (!jobCard?.invoice) {
      setError("الفاتورة غير موجودة.");
      return;
    }
    const paymentAmount = Number(amount);
    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      setError("اكتب مبلغ دفع صحيح.");
      return;
    }
    if (paymentAmount > remaining) {
      setError(
        `المبلغ أكبر من المتبقي. المتبقي ${remaining.toFixed(
          3
        )} ر.ع`
      );
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("amount", String(paymentAmount));
      formData.append("method", method);
      formData.append("reference", reference.trim());
      if (receiptImage) {
        formData.append("receiptImage", receiptImage);
      }
      const response = await fetch(
        `/api/job-cards/${jobCardId}/payment`,
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(
          data.error ||
            data.message ||
            "حدث خطأ أثناء حفظ الدفعة."
        );
        return;
      }
      const isFullyPaid = Boolean(data.isFullyPaid);
      alert(
        isFullyPaid
          ? "تم تسجيل الدفعة وإغلاق الجوب كارد."
          : `تم تسجيل الدفعة. المتبقي ${Number(
              data.remainingAmount
            ).toFixed(3)} ر.ع`
      );
      if (isFullyPaid) {
        const invoiceIdentifier =
          data.invoiceNumber ||
          data.invoiceId ||
          jobCard.invoice.invoiceNumber ||
          jobCard.invoice.id;
        if (!invoiceIdentifier) {
          setError(
            "تم تسجيل الدفعة، لكن تعذر العثور على رقم الفاتورة."
          );
          await loadJobCard();
          return;
        }
        router.replace(
          `/invoices/${invoiceIdentifier}`
        );
        router.refresh();
        return;
      }
      setAmount("");
      setReference("");
      removeReceipt();
      await loadJobCard();
    } catch (saveError) {
      console.error(saveError);
      setError("تعذر الاتصال بالنظام.");
    } finally {
      setSaving(false);
    }
  }
  if (loadingPage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] text-white">
        <p className="font-bold text-zinc-400">
          جارٍ تحميل بيانات الدفع...
        </p>
      </main>
    );
  }
  if (!jobCard || !jobCard.invoice) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] px-6 text-white">
        <div className="max-w-md rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-4 text-2xl font-black">
            الفاتورة غير موجودة
          </h1>
          <p className="mt-3 text-zinc-400">
            يجب إصدار الفاتورة قبل تسجيل الدفعة.
          </p>
          <button
            type="button"
            onClick={() =>
              router.push(`/job-cards/${jobCardId}`)
            }
            className="mt-6 rounded-xl bg-red-600 px-6 py-3 font-black"
          >
            الرجوع إلى الجوب كارد
          </button>
        </div>
      </main>
    );
  }
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#08090c] px-4 py-8 text-white sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-black tracking-[0.3em] text-red-500">
              ALTIGEAR WORKSHOP
            </p>
            <h1 className="mt-3 text-3xl font-black lg:text-4xl">
              💰 تسجيل دفعة
            </h1>
            <p className="mt-2 text-zinc-500">
              الفاتورة{" "}
              {jobCard.invoice.invoiceNumber ||
                jobCard.invoice.id}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              router.push(`/job-cards/${jobCardId}`)
            }
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-black text-zinc-300 transition hover:bg-white/10"
          >
            الرجوع إلى الجوب كارد
          </button>
        </header>
        <section className="mb-6 grid gap-4 md:grid-cols-3">
          <AmountCard
            label="إجمالي الفاتورة"
            amount={total}
          />
          <AmountCard
            label="المدفوع"
            amount={paid}
            valueClass="text-green-400"
          />
          <AmountCard
            label="المتبقي"
            amount={remaining}
            valueClass={
              remaining <= 0
                ? "text-green-400"
                : "text-red-400"
            }
          />
        </section>
        <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="rounded-3xl border border-white/10 bg-[#111319] p-6 lg:p-8">
            <h2 className="text-2xl font-black">
              بيانات الدفع
            </h2>
            <div className="mt-7">
              <label className="mb-3 block text-sm font-bold text-zinc-400">
                طريقة الدفع
              </label>
              <div className="grid grid-cols-3 gap-3">
                {paymentMethods.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMethod(item.value)}
                    className={`rounded-2xl border px-3 py-5 font-black transition ${
                      method === item.value
                        ? "border-red-500 bg-red-500/10 text-white"
                        : "border-white/10 bg-[#08090c] text-zinc-400 hover:border-white/20"
                    }`}
                  >
                    <span className="block text-3xl">
                      {item.icon}
                    </span>
                    <span className="mt-2 block">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <label className="text-sm font-bold text-zinc-400">
                  المبلغ المدفوع
                </label>
                <button
                  type="button"
                  onClick={selectFullRemaining}
                  className="text-sm font-black text-blue-400"
                >
                  دفع كامل المتبقي
                </button>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max={remaining}
                  step="0.001"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  placeholder="0.000"
                  dir="ltr"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 pl-16 text-left text-xl font-black outline-none focus:border-red-500"
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
                  ر.ع
                </span>
              </div>
            </div>
            <div className="mt-6">
              <label className="mb-3 block text-sm font-bold text-zinc-400">
                الرقم المرجعي (اختياري)
              </label>
              <input
                value={reference}
                onChange={(event) =>
                  setReference(event.target.value)
                }
                placeholder="رقم التحويل أو رقم إيصال البطاقة"
                className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
              />
            </div>
            <div className="mt-6">
              <label className="mb-3 block text-sm font-bold text-zinc-400">
                صورة إيصال الدفع (اختياري)
              </label>
              {!receiptPreview ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#08090c] px-6 py-10 text-center transition hover:border-red-500/50">
                  <span className="text-4xl">📷</span>
                  <span className="mt-3 font-black">
                    اختيار صورة الإيصال
                  </span>
                  <span className="mt-2 text-xs text-zinc-600">
                    JPG أو PNG أو WEBP — حتى 5MB
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleReceiptChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#08090c]">
                  <img
                    src={receiptPreview}
                    alt="معاينة إيصال الدفع"
                    className="max-h-80 w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={removeReceipt}
                    className="w-full border-t border-white/10 px-4 py-3 font-black text-red-400"
                  >
                    حذف الصورة
                  </button>
                </div>
              )}
            </div>
            {error && (
              <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 font-bold text-red-400">
                {error}
              </div>
            )}
            <button
              type="button"
              onClick={savePayment}
              disabled={saving || remaining <= 0}
              className="mt-7 w-full rounded-xl bg-green-600 px-5 py-4 text-lg font-black transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "جارٍ حفظ الدفعة..."
                : "✅ حفظ الدفعة"}
            </button>
          </div>
          <aside className="h-fit rounded-3xl border border-white/10 bg-[#111319] p-6">
            <h2 className="text-xl font-black">
              بيانات العميل
            </h2>
            <div className="mt-6 space-y-5">
              <InfoRow
                label="العميل"
                value={jobCard.vehicle.customer.name}
              />
              <InfoRow
                label="رقم الهاتف"
                value={jobCard.vehicle.customer.phone}
              />
              <InfoRow
                label="السيارة"
                value={`${jobCard.vehicle.make} ${
                  jobCard.vehicle.model
                } ${jobCard.vehicle.year || ""}`}
              />
              <InfoRow
                label="رقم اللوحة"
                value={
                  jobCard.vehicle.plate || "غير مسجل"
                }
              />
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
function AmountCard({
  label,
  amount,
  valueClass = "text-white",
}: {
  label: string;
  amount: number;
  valueClass?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#111319] p-5">
      <p className="text-sm font-bold text-zinc-500">
        {label}
      </p>
      <p
        className={`mt-3 text-2xl font-black ${valueClass}`}
      >
        {amount.toFixed(3)} ر.ع
      </p>
    </div>
  );
}
function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-white/5 pb-4 last:border-b-0">
      <p className="text-xs font-bold text-zinc-600">
        {label}
      </p>
      <p className="mt-2 font-black text-zinc-200">
        {value}
      </p>
    </div>
  );
}