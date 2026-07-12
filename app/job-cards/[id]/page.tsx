"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Service = {
  id: number;
  name: string;
  price: number;
  icon: string;
  category?: string;
};

type Part = {
  id: number;
  name: string;
  partNumber: string | null;
  price: string;
  stock: number;
};

type JobCardServiceItem = {
  id: number;
  qty: number;
  price: string | number;
  total: string | number;
  service: {
    id: number;
    name: string;
  };
};

type JobCardPartItem = {
  id: number;
  quantity: number;
  price: string | number;
  total: string | number;
  part: {
    id: number;
    name: string;
    partNumber: string | null;
  };
};

type Payment = {
  id: number;
  amount: string | number;
  method: string;
  paidAt: string;
};

type ActivityItem = {
  id: number;
  description: string;
  createdAt: string;
};

type JobCard = {
  id: number;
  jobCardNumber: string | null;
  status: string;
  customerNotes?: string | null;
  technicianNotes?: string | null;
  diagnosis?: string | null;

  vehicle: {
    vehicleNumber: string | null;
    make: string;
    model: string;
    year: string | null;
    color: string | null;
    plate: string | null;
    vin: string | null;
    engineType: string | null;
    transmission: string | null;
    mileage: string | null;

    customer: {
      customerNumber: string | null;
      name: string;
      phone: string;
    };
  };

  services: JobCardServiceItem[];
  parts: JobCardPartItem[];
  payments: Payment[];
  invoice: unknown | null;
};

export default function JobCardDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const jobCardId = params.id;

  const servicesSection = useRef<HTMLDivElement>(null);
  const partsSection = useRef<HTMLDivElement>(null);
  const summarySection = useRef<HTMLDivElement>(null);
  const activitySection = useRef<HTMLDivElement>(null);

  const [jobCard, setJobCard] = useState<JobCard | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  const [selectedPartId, setSelectedPartId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const [customServiceName, setCustomServiceName] = useState("");
  const [customServicePrice, setCustomServicePrice] = useState("");
  const [addingCustomService, setAddingCustomService] =
    useState(false);

  const [serviceSearch, setServiceSearch] = useState("");
  const [partSearch, setPartSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [addingServiceId, setAddingServiceId] =
    useState<number | null>(null);
  const [addingPart, setAddingPart] = useState(false);
  const [issuingInvoice, setIssuingInvoice] = useState(false);
  const [error, setError] = useState("");

  const invoiceIssued = jobCard?.invoice != null;
  const canEdit =
    jobCard?.status === "open" && !invoiceIssued;

  async function loadJobCard() {
    try {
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
            "تعذر تحميل الجوب كارد."
        );
      }

      setJobCard(data);
    } catch (loadError) {
      console.error(loadError);
      setError("تعذر تحميل بيانات الجوب كارد.");
    }
  }

  async function loadServices() {
    try {
      const response = await fetch(
        "/api/job-cards/setup-services",
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) return;

      setServices(
        (data.services || []).map((service: any) => ({
          id: service.id,
          name: service.name,
          price: Number(service.defaultPrice),
          category: service.category,
          icon:
            service.category === "جير"
              ? "⚙️"
              : service.category === "مكينة"
                ? "🛢️"
                : service.category === "تنظيف"
                  ? "🧼"
                  : service.category === "برمجة"
                    ? "💻"
                    : service.category === "فرامل"
                      ? "🛞"
                      : "🔧",
        }))
      );
    } catch (loadError) {
      console.error(loadError);
    }
  }

  async function loadParts() {
    try {
      const response = await fetch("/api/parts", {
        cache: "no-store",
      });

      const data = await response.json();

      if (response.ok) {
        setParts(data);
      }
    } catch (loadError) {
      console.error(loadError);
    }
  }

  async function loadActivity() {
    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/activity`,
        {
          cache: "no-store",
        }
      );

      if (response.ok) {
        const data = await response.json();
        setActivity(data);
      }
    } catch (loadError) {
      console.error(loadError);
    }
  }

  async function refreshPageData() {
    await Promise.all([
      loadJobCard(),
      loadParts(),
      loadActivity(),
    ]);
  }

  useEffect(() => {
    async function initialLoad() {
      setLoading(true);

      await Promise.all([
        loadJobCard(),
        loadServices(),
        loadParts(),
        loadActivity(),
      ]);

      setLoading(false);
    }

    initialLoad();
  }, [jobCardId]);

  function goToSection(
    section: React.RefObject<HTMLDivElement | null>
  ) {
    section.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function addService(serviceId: number) {
    if (!canEdit) {
      alert(
        "لا يمكن تعديل الجوب كارد بعد إصدار الفاتورة."
      );
      return;
    }

    setAddingServiceId(serviceId);

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/services`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            serviceId,
            qty: 1,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        alert(
          data?.message ||
            data?.error ||
            "حدث خطأ أثناء إضافة الخدمة."
        );
        return;
      }

      await Promise.all([
        loadJobCard(),
        loadActivity(),
      ]);
    } catch (addError) {
      console.error(addError);
      alert("تعذر الاتصال بالنظام.");
    } finally {
      setAddingServiceId(null);
    }
  }

  async function addCustomService() {
    if (!canEdit) {
      alert(
        "لا يمكن تعديل الجوب كارد بعد إصدار الفاتورة."
      );
      return;
    }

    const name = customServiceName.trim();
    const price = Number(customServicePrice);

    if (!name) {
      alert("اكتب اسم الخدمة.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      alert("اكتب سعرًا صحيحًا للخدمة.");
      return;
    }

    setAddingCustomService(true);

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/services`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            manualService: true,
            name,
            price,
            qty: 1,
            saveToLibrary: false,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        alert(
          data?.message ||
            data?.error ||
            "حدث خطأ أثناء إضافة الخدمة."
        );
        return;
      }

      setCustomServiceName("");
      setCustomServicePrice("");

      await Promise.all([
        loadJobCard(),
        loadActivity(),
      ]);
    } catch (addError) {
      console.error(addError);
      alert("تعذر الاتصال بالنظام.");
    } finally {
      setAddingCustomService(false);
    }
  }

  async function deleteService(itemId: number) {
    if (!canEdit) {
      alert(
        "لا يمكن تعديل الجوب كارد بعد إصدار الفاتورة."
      );
      return;
    }

    const confirmed = confirm(
      "هل تريد حذف هذه الخدمة؟"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/services/${itemId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        alert("حدث خطأ أثناء حذف الخدمة.");
        return;
      }

      await Promise.all([
        loadJobCard(),
        loadActivity(),
      ]);
    } catch (deleteError) {
      console.error(deleteError);
      alert("تعذر الاتصال بالنظام.");
    }
  }

  async function addPartToJobCard() {
    if (!canEdit) {
      alert(
        "لا يمكن تعديل الجوب كارد بعد إصدار الفاتورة."
      );
      return;
    }

    if (!selectedPartId) {
      alert("اختر قطعة الغيار.");
      return;
    }

    const selectedQuantity = Number(quantity);

    if (
      !Number.isInteger(selectedQuantity) ||
      selectedQuantity <= 0
    ) {
      alert("أدخل كمية صحيحة.");
      return;
    }

    setAddingPart(true);

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/parts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            partId: Number(selectedPartId),
            quantity: selectedQuantity,
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        alert(
          data?.message ||
            data?.error ||
            "حدث خطأ أثناء إضافة القطعة."
        );
        return;
      }

      setSelectedPartId("");
      setQuantity("1");

      await refreshPageData();
    } catch (addError) {
      console.error(addError);
      alert("تعذر الاتصال بالنظام.");
    } finally {
      setAddingPart(false);
    }
  }

  async function deletePart(itemId: number) {
    if (!canEdit) {
      alert(
        "لا يمكن تعديل الجوب كارد بعد إصدار الفاتورة."
      );
      return;
    }

    const confirmed = confirm(
      "هل تريد حذف هذه القطعة؟"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/parts/${itemId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        alert("حدث خطأ أثناء حذف القطعة.");
        return;
      }

      await refreshPageData();
    } catch (deleteError) {
      console.error(deleteError);
      alert("تعذر الاتصال بالنظام.");
    }
  }

  async function issueInvoice() {
    if (total <= 0) {
      alert("أضف خدمة أو قطعة قبل إصدار الفاتورة.");
      return;
    }

    const confirmed = confirm(
      "بعد إصدار الفاتورة لن تستطيع تعديل الخدمات أو القطع. هل تريد المتابعة؟"
    );

    if (!confirmed) return;

    setIssuingInvoice(true);

    try {
      const response = await fetch(
        `/api/job-cards/${jobCardId}/invoice`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(
          data.message ||
            data.error ||
            "حدث خطأ أثناء إصدار الفاتورة."
        );
        return;
      }

      alert(
        `تم إصدار الفاتورة ${
          data.invoiceNumber || ""
        } بنجاح.`
      );

      router.push(
        `/job-cards/${jobCardId}/payment`
      );
    } catch (invoiceError) {
      console.error(invoiceError);
      alert("تعذر الاتصال بالخادم.");
    } finally {
      setIssuingInvoice(false);
    }
  }

  const filteredServices = useMemo(() => {
    const query = serviceSearch
      .trim()
      .toLowerCase();

    if (!query) return services;

    return services.filter((service) =>
      service.name.toLowerCase().includes(query)
    );
  }, [services, serviceSearch]);

  const filteredParts = useMemo(() => {
    const query = partSearch
      .trim()
      .toLowerCase();

    if (!query) return parts;

    return parts.filter((part) => {
      const nameMatches = part.name
        .toLowerCase()
        .includes(query);

      const numberMatches = part.partNumber
        ?.toLowerCase()
        .includes(query);

      return nameMatches || numberMatches;
    });
  }, [parts, partSearch]);

  const servicesTotal =
    jobCard?.services?.reduce(
      (sum, item) =>
        sum + Number(item.total || item.price || 0),
      0
    ) || 0;

  const partsTotal =
    jobCard?.parts?.reduce(
      (sum, item) =>
        sum + Number(item.total || 0),
      0
    ) || 0;

  const paidTotal =
    jobCard?.payments?.reduce(
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0
    ) || 0;

  const total = servicesTotal + partsTotal;
  const remaining = Math.max(total - paidTotal, 0);

  function getStatusText() {
    if (jobCard?.status === "closed") {
      return "مغلق";
    }

    if (
      jobCard?.status === "awaiting_payment"
    ) {
      return "بانتظار السداد";
    }

    return "مفتوح";
  }

  function getStatusClasses() {
    if (jobCard?.status === "closed") {
      return "border-red-500/30 bg-red-500/10 text-red-400";
    }

    if (
      jobCard?.status === "awaiting_payment"
    ) {
      return "border-orange-500/30 bg-orange-500/10 text-orange-400";
    }

    return "border-green-500/30 bg-green-500/10 text-green-400";
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] text-white">
        <div className="text-center">
          <div className="text-5xl">🔧</div>

          <p className="mt-4 font-bold text-zinc-400">
            جارٍ تحميل الجوب كارد...
          </p>
        </div>
      </main>
    );
  }

  if (!jobCard) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090c] px-6 text-white">
        <div className="max-w-md rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <div className="text-5xl">⚠️</div>

          <h1 className="mt-4 text-2xl font-black">
            تعذر فتح الجوب كارد
          </h1>

          <p className="mt-3 text-zinc-400">
            {error ||
              "الجوب كارد غير موجود."}
          </p>

          <button
            type="button"
            onClick={() =>
              router.push("/job-cards/list")
            }
            className="mt-6 rounded-xl bg-red-600 px-6 py-3 font-black"
          >
            الرجوع إلى القائمة
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#08090c] px-4 py-6 text-white sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-black tracking-[0.3em] text-red-500">
              ALTIGEAR WORKSHOP
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-black lg:text-4xl">
                Job Card #
                {jobCard.jobCardNumber ??
                  jobCard.id}
              </h1>

              <span
                className={`rounded-full border px-4 py-2 text-sm font-black ${getStatusClasses()}`}
              >
                {getStatusText()}
              </span>
            </div>

            <p className="mt-2 text-zinc-500">
              {jobCard.vehicle.customer.name}
              {" — "}
              {jobCard.vehicle.make}{" "}
              {jobCard.vehicle.model}{" "}
              {jobCard.vehicle.year || ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                router.push("/job-cards/list")
              }
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-black text-zinc-300 transition hover:bg-white/10"
            >
              جميع الجوب كاردات
            </button>

            {jobCard.status ===
              "awaiting_payment" && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/job-cards/${jobCardId}/payment`
                  )
                }
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-black transition hover:bg-blue-500"
              >
                💳 تسجيل دفعة
              </button>
            )}
          </div>
        </header>

        <div className="sticky top-0 z-30 mb-6 rounded-2xl border border-white/10 bg-[#0d0f14]/95 p-3 shadow-2xl backdrop-blur-xl">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <QuickButton
              label="الخدمات"
              icon="🔧"
              onClick={() =>
                goToSection(servicesSection)
              }
            />

            <QuickButton
              label="قطع الغيار"
              icon="🧰"
              onClick={() =>
                goToSection(partsSection)
              }
            />

            <QuickButton
              label="الحساب والدفع"
              icon="💳"
              onClick={() =>
                goToSection(summarySection)
              }
            />

            <QuickButton
              label="سجل العمليات"
              icon="📜"
              onClick={() =>
                goToSection(activitySection)
              }
            />
          </div>
        </div>

        {!canEdit && (
          <div className="mb-6 rounded-2xl border border-orange-500/20 bg-orange-500/10 px-5 py-4 font-bold text-orange-300">
            🔒 تم إصدار الفاتورة أو إغلاق
            الجوب كارد، لذلك توقفت تعديلات
            الخدمات والقطع.
          </div>
        )}

        <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <InfoCard
            label="العميل"
            value={
              jobCard.vehicle.customer.name
            }
            subValue={
              jobCard.vehicle.customer
                .customerNumber ||
              "بدون رقم عميل"
            }
            icon="👤"
          />

          <InfoCard
            label="رقم الهاتف"
            value={
              jobCard.vehicle.customer.phone
            }
            subValue="رقم التواصل"
            icon="📱"
          />

          <InfoCard
            label="السيارة"
            value={`${jobCard.vehicle.make} ${jobCard.vehicle.model}`}
            subValue={
              jobCard.vehicle.year ||
              "السنة غير مسجلة"
            }
            icon="🚗"
          />

          <InfoCard
            label="اللوحة / العداد"
            value={
              jobCard.vehicle.plate ||
              "غير مسجلة"
            }
            subValue={
              jobCard.vehicle.mileage
                ? `${jobCard.vehicle.mileage} KM`
                : "العداد غير مسجل"
            }
            icon="🛣️"
          />
        </section>

        <section className="mb-8 rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black">
                معلومات السيارة
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                بيانات سريعة للرجوع إليها أثناء
                العمل.
              </p>
            </div>

            <span className="text-3xl">
              🚘
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem
              label="رقم السيارة"
              value={
                jobCard.vehicle.vehicleNumber
              }
            />

            <DetailItem
              label="رقم الشاصي"
              value={jobCard.vehicle.vin}
            />

            <DetailItem
              label="اللون"
              value={jobCard.vehicle.color}
            />

            <DetailItem
              label="المحرك"
              value={
                jobCard.vehicle.engineType
              }
            />

            <DetailItem
              label="القير"
              value={
                jobCard.vehicle.transmission
              }
            />

            <DetailItem
              label="العداد"
              value={
                jobCard.vehicle.mileage
                  ? `${jobCard.vehicle.mileage} KM`
                  : null
              }
            />
          </div>

          {jobCard.customerNotes && (
            <div className="mt-6 rounded-2xl border border-white/5 bg-[#08090c] p-5">
              <p className="text-sm font-bold text-zinc-500">
                شكوى وملاحظات العميل
              </p>

              <p className="mt-2 leading-8 text-zinc-200">
                {jobCard.customerNotes}
              </p>
            </div>
          )}
        </section>

        <div
          ref={servicesSection}
          className="scroll-mt-32"
        />

        <section className="mb-8 rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-2xl font-black">
                🔧 الخدمات
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                اضغط على الخدمة مرة واحدة
                لإضافتها.
              </p>
            </div>

            <input
              value={serviceSearch}
              onChange={(event) =>
                setServiceSearch(
                  event.target.value
                )
              }
              placeholder="ابحث عن خدمة..."
              className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 outline-none focus:border-red-500 lg:max-w-sm"
            />
          </div>

          <div className="mb-6 rounded-2xl border border-white/10 bg-[#08090c] p-5">
            <h3 className="mb-4 text-lg font-black">
              ➕ إضافة خدمة خاصة
            </h3>

            <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
              <input
                type="text"
                disabled={
                  !canEdit ||
                  addingCustomService
                }
                placeholder="اسم الخدمة"
                value={customServiceName}
                onChange={(event) =>
                  setCustomServiceName(
                    event.target.value
                  )
                }
                className="rounded-xl border border-white/10 bg-[#111319] p-3 outline-none focus:border-blue-500 disabled:opacity-50"
              />

              <input
                type="number"
                min="0"
                step="0.001"
                disabled={
                  !canEdit ||
                  addingCustomService
                }
                placeholder="السعر"
                value={customServicePrice}
                onChange={(event) =>
                  setCustomServicePrice(
                    event.target.value
                  )
                }
                className="rounded-xl border border-white/10 bg-[#111319] p-3 outline-none focus:border-blue-500 disabled:opacity-50"
              />

              <button
                type="button"
                disabled={
                  !canEdit ||
                  addingCustomService ||
                  !customServiceName.trim() ||
                  customServicePrice === ""
                }
                onClick={addCustomService}
                className="rounded-xl bg-blue-600 px-5 py-3 font-black transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addingCustomService
                  ? "جارٍ الإضافة..."
                  : "➕ إضافة الخدمة"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map(
              (service) => (
                <button
                  key={service.id}
                  type="button"
                  disabled={
                    !canEdit ||
                    addingServiceId !== null
                  }
                  onClick={() =>
                    addService(service.id)
                  }
                  className="group rounded-2xl border border-white/5 bg-[#08090c] p-5 text-right transition hover:-translate-y-1 hover:border-red-500/30 hover:bg-[#151820] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-black">
                        {service.name}
                      </h3>

                      <p className="mt-2 text-lg font-black text-green-400">
                        {service.price.toFixed(
                          2
                        )}{" "}
                        ر.ع
                      </p>
                    </div>

                    <span className="text-4xl transition group-hover:scale-110">
                      {service.icon}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-bold text-zinc-600">
                    {addingServiceId ===
                    service.id
                      ? "جارٍ الإضافة..."
                      : "اضغط للإضافة"}
                  </p>
                </button>
              )
            )}
          </div>

          {filteredServices.length === 0 && (
            <p className="py-10 text-center text-zinc-500">
              لا توجد خدمات مطابقة للبحث.
            </p>
          )}
        </section>

        <div
          ref={partsSection}
          className="scroll-mt-32"
        />

        <section className="mb-8 rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
          <div className="mb-6">
            <h2 className="text-2xl font-black">
              🧰 قطع الغيار
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              ابحث عن القطعة ثم حدد الكمية
              واضغط إضافة.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_160px_180px]">
            <div className="space-y-3">
              <input
                disabled={!canEdit}
                value={partSearch}
                onChange={(event) =>
                  setPartSearch(
                    event.target.value
                  )
                }
                placeholder="بحث باسم القطعة أو رقمها..."
                className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-3 outline-none focus:border-red-500 disabled:opacity-50"
              />

              <select
                disabled={!canEdit}
                value={selectedPartId}
                onChange={(event) =>
                  setSelectedPartId(
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500 disabled:opacity-50"
              >
                <option value="">
                  اختر قطعة الغيار
                </option>

                {filteredParts.map(
                  (part) => (
                    <option
                      key={part.id}
                      value={part.id}
                    >
                      {part.name}
                      {part.partNumber
                        ? ` - ${part.partNumber}`
                        : ""}
                      {` - ${Number(
                        part.price
                      ).toFixed(
                        2
                      )} ر.ع - المتوفر ${
                        part.stock
                      }`}
                    </option>
                  )
                )}
              </select>
            </div>

            <input
              disabled={!canEdit}
              value={quantity}
              onChange={(event) =>
                setQuantity(
                  event.target.value.replace(
                    /\D/g,
                    ""
                  )
                )
              }
              inputMode="numeric"
              placeholder="الكمية"
              className="h-fit rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 text-center outline-none focus:border-red-500 disabled:opacity-50"
            />

            <button
              type="button"
              disabled={
                !canEdit || addingPart
              }
              onClick={addPartToJobCard}
              className="h-fit rounded-xl bg-green-600 px-5 py-4 font-black transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {addingPart
                ? "جارٍ الإضافة..."
                : "➕ إضافة القطعة"}
            </button>
          </div>
        </section>

        <div
          ref={summarySection}
          className="scroll-mt-32"
        />

        <section className="mb-8 grid gap-6 xl:grid-cols-[1fr_380px]">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111319]">
            <div className="border-b border-white/10 px-6 py-5">
              <h2 className="text-2xl font-black">
                تفاصيل الحساب
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                الخدمات والقطع المضافة إلى
                الجوب كارد.
              </p>
            </div>

            <div>
              {jobCard.services.map(
                (item) => (
                  <SummaryRow
                    key={`service-${item.id}`}
                    title={
                      item.service.name
                    }
                    subtitle={`خدمة × ${
                      item.qty || 1
                    }`}
                    amount={Number(
                      item.total
                    )}
                    canDelete={canEdit}
                    onDelete={() =>
                      deleteService(
                        item.id
                      )
                    }
                  />
                )
              )}

              {jobCard.parts.map(
                (item) => (
                  <SummaryRow
                    key={`part-${item.id}`}
                    title={item.part.name}
                    subtitle={`قطعة × ${item.quantity}`}
                    amount={Number(
                      item.total
                    )}
                    canDelete={canEdit}
                    onDelete={() =>
                      deletePart(item.id)
                    }
                  />
                )
              )}

              {jobCard.services.length ===
                0 &&
                jobCard.parts.length ===
                  0 && (
                  <div className="px-6 py-16 text-center">
                    <div className="text-5xl">
                      📭
                    </div>

                    <p className="mt-4 font-bold text-zinc-500">
                      لم تتم إضافة خدمات أو
                      قطع بعد.
                    </p>
                  </div>
                )}
            </div>
          </div>

          <aside className="h-fit rounded-3xl border border-white/10 bg-[#111319] p-6 xl:sticky xl:top-32">
            <h2 className="text-xl font-black">
              ملخص الفاتورة
            </h2>

            <div className="mt-6 space-y-4">
              <AmountRow
                label="إجمالي الخدمات"
                amount={servicesTotal}
              />

              <AmountRow
                label="إجمالي القطع"
                amount={partsTotal}
              />

              <div className="border-t border-white/10 pt-4">
                <AmountRow
                  label="الإجمالي"
                  amount={total}
                  large
                />
              </div>

              <AmountRow
                label="المدفوع"
                amount={paidTotal}
                valueClass="text-green-400"
              />

              <AmountRow
                label="المتبقي"
                amount={remaining}
                valueClass={
                  remaining <= 0
                    ? "text-green-400"
                    : "text-red-400"
                }
              />
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={issueInvoice}
                disabled={
                  issuingInvoice ||
                  total <= 0
                }
                className="mt-6 w-full rounded-xl bg-red-600 px-5 py-4 font-black transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {issuingInvoice
                  ? "جارٍ إصدار الفاتورة..."
                  : "🧾 إصدار الفاتورة"}
              </button>
            )}

            {jobCard.status ===
              "awaiting_payment" && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/job-cards/${jobCardId}/payment`
                  )
                }
                className="mt-4 w-full rounded-xl bg-blue-600 px-5 py-4 font-black transition hover:bg-blue-500"
              >
                💳 الانتقال إلى الدفع
              </button>
            )}

            {jobCard.status ===
              "closed" && (
              <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-center font-black text-red-400">
                🔒 الجوب كارد مغلق
              </div>
            )}
          </aside>
        </section>

        <div
          ref={activitySection}
          className="scroll-mt-32"
        />

        <section className="rounded-3xl border border-white/10 bg-[#111319] p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-black">
              📜 سجل العمليات
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              آخر التعديلات التي حدثت على
              الجوب كارد.
            </p>
          </div>

          {activity.length === 0 ? (
            <p className="rounded-2xl bg-[#08090c] p-6 text-center text-zinc-500">
              لا يوجد سجل عمليات حتى الآن.
            </p>
          ) : (
            <div className="space-y-3">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/5 bg-[#08090c] p-4"
                >
                  <p className="font-bold text-zinc-200">
                    {item.description}
                  </p>

                  <p className="mt-2 text-xs text-zinc-600">
                    {new Date(
                      item.createdAt
                    ).toLocaleString(
                      "ar-OM"
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function QuickButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-white/5 bg-white/5 px-4 py-3 font-black transition hover:border-red-500/30 hover:bg-red-500/10"
    >
      <span className="ml-2">{icon}</span>
      {label}
    </button>
  );
}

function InfoCard({
  label,
  value,
  subValue,
  icon,
}: {
  label: string;
  value: string;
  subValue: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#111319] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-zinc-500">
            {label}
          </p>

          <p className="mt-2 font-black text-zinc-100">
            {value}
          </p>

          <p className="mt-1 text-xs text-zinc-600">
            {subValue}
          </p>
        </div>

        <span className="text-3xl">
          {icon}
        </span>
      </div>
    </div>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value:
    | string
    | null
    | undefined;
}) {
  return (
    <div className="rounded-xl bg-[#08090c] p-4">
      <p className="text-xs font-bold text-zinc-600">
        {label}
      </p>

      <p className="mt-2 font-bold text-zinc-200">
        {value || "غير مسجل"}
      </p>
    </div>
  );
}

function SummaryRow({
  title,
  subtitle,
  amount,
  canDelete,
  onDelete,
}: {
  title: string;
  subtitle: string;
  amount: number;
  canDelete: boolean;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-white/5 px-6 py-5 last:border-b-0 sm:flex-row sm:items-center">
      <div>
        <p className="font-black text-zinc-200">
          {title}
        </p>

        <p className="mt-1 text-xs text-zinc-600">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <span className="font-black text-green-400">
          {amount.toFixed(2)} ر.ع
        </span>

        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-black text-red-400 transition hover:bg-red-600 hover:text-white"
          >
            حذف
          </button>
        )}
      </div>
    </div>
  );
}

function AmountRow({
  label,
  amount,
  large = false,
  valueClass = "text-zinc-200",
}: {
  label: string;
  amount: number;
  large?: boolean;
  valueClass?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between ${
        large
          ? "text-xl"
          : "text-sm"
      }`}
    >
      <span className="text-zinc-500">
        {label}
      </span>

      <span
        className={`font-black ${valueClass}`}
      >
        {amount.toFixed(2)} ر.ع
      </span>
    </div>
  );
}