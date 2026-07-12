"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Vehicle = {
  id: number;
  vehicleNumber: string | null;
  plate: string | null;
  vin: string | null;
  make: string;
  model: string;
  year: string | null;
  color: string | null;
  engineType: string | null;
  transmission: string | null;
  mileage: string | null;
  jobCards: {
    id: number;
    jobCardNumber: string | null;
    status: string;
    createdAt: string;
  }[];
};

type CustomerSearchResult = {
  id: number;
  customerNumber: string | null;
  name: string;
  phone: string;
  vehicles: Vehicle[];
};

const YEARS = Array.from(
  { length: new Date().getFullYear() - 2009 },
  (_, index) => String(new Date().getFullYear() - index)
);

export default function JobCardsPage() {
  const router = useRouter();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");

  const [foundCustomer, setFoundCustomer] =
    useState<CustomerSearchResult | null>(null);

  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [useNewVehicle, setUseNewVehicle] = useState(true);

  const [model, setModel] = useState("Altima");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [vin, setVin] = useState("");
  const [plate, setPlate] = useState("");
  const [engineType, setEngineType] = useState("");
  const [transmission, setTransmission] = useState("CVT");
  const [mileage, setMileage] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function clearVehicleFields() {
    setSelectedVehicleId("");
    setModel("Altima");
    setYear("");
    setColor("");
    setVin("");
    setPlate("");
    setEngineType("");
    setTransmission("CVT");
    setMileage("");
  }

  async function searchCustomer(value: string) {
    const cleanPhone = value.replace(/\s+/g, "");

    setPhone(cleanPhone);
    setFoundCustomer(null);
    setSelectedVehicleId("");
    setError("");

    if (cleanPhone.length < 5) {
      setCustomerName("");
      return;
    }

    try {
      setSearching(true);

      const response = await fetch(
        `/api/customers/search?phone=${encodeURIComponent(cleanPhone)}`,
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          setCustomerName("");
          setUseNewVehicle(true);
          clearVehicleFields();
          return;
        }

        throw new Error("تعذر البحث عن العميل.");
      }

      const data = await response.json();

      if (data) {
        setFoundCustomer(data);
        setCustomerName(data.name);

        if (data.vehicles?.length > 0) {
          setUseNewVehicle(false);
        } else {
          setUseNewVehicle(true);
          clearVehicleFields();
        }
      }
    } catch {
      setError("حدث خطأ أثناء البحث عن العميل.");
    } finally {
      setSearching(false);
    }
  }

  function selectVehicle(vehicle: Vehicle) {
    setUseNewVehicle(false);
    setSelectedVehicleId(String(vehicle.id));

    setModel(vehicle.model || "Altima");
    setYear(vehicle.year || "");
    setColor(vehicle.color || "");
    setVin(vehicle.vin || "");
    setPlate(vehicle.plate || "");
    setEngineType(vehicle.engineType || "");
    setTransmission(vehicle.transmission || "CVT");
    setMileage(vehicle.mileage || "");
  }

  function chooseNewVehicle() {
    setUseNewVehicle(true);
    clearVehicleFields();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!customerName.trim()) {
      setError("أدخل اسم العميل.");
      return;
    }

    if (!phone.trim()) {
      setError("أدخل رقم هاتف العميل.");
      return;
    }

    if (!useNewVehicle && !selectedVehicleId) {
      setError("اختر سيارة العميل أو اضغط إضافة سيارة جديدة.");
      return;
    }

    if (useNewVehicle && !model.trim()) {
      setError("أدخل موديل السيارة.");
      return;
    }

    try {
      setSaving(true);

      const data = {
        customerName: customerName.trim(),
        phone: phone.trim(),

        existingVehicleId:
          !useNewVehicle && selectedVehicleId
            ? selectedVehicleId
            : null,

        make: "Nissan",
        model: model.trim(),
        year,
        color: color.trim(),
        vin: vin.trim(),
        plate: plate.trim(),
        engineType,
        transmission,
        mileage: mileage.trim(),

        notes: customerNotes.trim(),
      };

      const response = await fetch("/api/job-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(
          result.message ||
            "حدث خطأ أثناء حفظ الجوب كارد."
        );
        return;
      }

      router.push(`/job-cards/${result.jobCardId}`);
      router.refresh();
    } catch {
      setError("حدث خطأ في الاتصال بالنظام.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#08090c] px-4 py-6 text-white sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-black tracking-[0.3em] text-red-500">
              ALTIGEAR WORKSHOP
            </p>

            <h1 className="mt-3 text-3xl font-black lg:text-4xl">
              فتح Job Card جديد
            </h1>

            <p className="mt-2 text-sm text-zinc-500 lg:text-base">
              سجّل العميل والسيارة، ثم انتقل لإضافة الخدمات وقطع الغيار.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/job-cards/list")}
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            عرض الجوب كاردات
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* بيانات العميل */}
          <section className="rounded-3xl border border-white/10 bg-[#111319] p-5 shadow-xl shadow-black/10 lg:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-2xl">
                👤
              </div>

              <div>
                <h2 className="text-xl font-black">
                  بيانات العميل
                </h2>

                <p className="mt-1 text-sm text-zinc-500">
                  ابدأ برقم الهاتف للبحث عن العميل تلقائيًا.
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold text-zinc-300">
                  رقم الهاتف
                  <span className="mr-1 text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) =>
                      searchCustomer(event.target.value)
                    }
                    dir="ltr"
                    inputMode="tel"
                    placeholder="مثال: 91234567"
                    className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 text-left outline-none transition focus:border-red-500"
                  />

                  {searching && (
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-500">
                      جارٍ البحث...
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-zinc-300">
                  اسم العميل
                  <span className="mr-1 text-red-500">*</span>
                </label>

                <input
                  value={customerName}
                  onChange={(event) =>
                    setCustomerName(event.target.value)
                  }
                  placeholder="اسم العميل"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none transition focus:border-red-500"
                />
              </div>
            </div>

            {phone.length >= 5 &&
              !searching &&
              !foundCustomer && (
                <div className="mt-5 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-4 text-sm text-orange-300">
                  العميل غير مسجل. عند الحفظ سيتم إنشاء عميل جديد تلقائيًا.
                </div>
              )}

            {foundCustomer && (
              <div className="mt-6 rounded-2xl border border-green-500/20 bg-green-500/5 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-black text-green-400">
                      ✅ تم العثور على العميل
                    </p>

                    <h3 className="mt-1 text-lg font-black">
                      {foundCustomer.name}
                    </h3>

                    <p className="mt-1 text-sm text-zinc-500">
                      رقم العميل:{" "}
                      {foundCustomer.customerNumber ||
                        foundCustomer.id}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-500/10 px-4 py-2 text-xs font-black text-green-400">
                    عميل مسجل
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* اختيار السيارة */}
          {foundCustomer &&
            foundCustomer.vehicles.length > 0 && (
              <section className="rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-black">
                      سيارات العميل
                    </h2>

                    <p className="mt-1 text-sm text-zinc-500">
                      اختر السيارة الموجودة أو أضف سيارة جديدة.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={chooseNewVehicle}
                    className={`rounded-xl px-5 py-3 text-sm font-black transition ${
                      useNewVehicle
                        ? "bg-red-600 text-white"
                        : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    + إضافة سيارة جديدة
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {foundCustomer.vehicles.map((vehicle) => {
                    const selected =
                      selectedVehicleId === String(vehicle.id) &&
                      !useNewVehicle;

                    return (
                      <button
                        type="button"
                        key={vehicle.id}
                        onClick={() => selectVehicle(vehicle)}
                        className={`rounded-2xl border p-5 text-right transition ${
                          selected
                            ? "border-green-500 bg-green-500/10"
                            : "border-white/10 bg-[#08090c] hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-black">
                              {vehicle.make} {vehicle.model}{" "}
                              {vehicle.year || ""}
                            </h3>

                            <p className="mt-2 text-sm text-zinc-500">
                              اللوحة:{" "}
                              {vehicle.plate || "غير مسجلة"}
                            </p>

                            <p className="mt-1 text-sm text-zinc-500">
                              الشاصي:{" "}
                              {vehicle.vin || "غير مسجل"}
                            </p>
                          </div>

                          <span className="text-3xl">🚗</span>
                        </div>

                        <div className="mt-4 border-t border-white/5 pt-4 text-xs text-zinc-600">
                          آخر جوب كارد:{" "}
                          {vehicle.jobCards[0]?.jobCardNumber ||
                            "لا يوجد"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

          {/* بيانات السيارة */}
          <section className="rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-2xl">
                🚗
              </div>

              <div>
                <h2 className="text-xl font-black">
                  بيانات السيارة
                </h2>

                <p className="mt-1 text-sm text-zinc-500">
                  {useNewVehicle
                    ? "أدخل بيانات السيارة الجديدة."
                    : "راجع بيانات السيارة والعداد الحالي."}
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              <Field label="الشركة">
                <input
                  value="Nissan"
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-white/5 bg-[#08090c]/60 px-4 py-4 text-zinc-500"
                />
              </Field>

              <Field label="الموديل" required>
                <select
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                >
                  <option value="Altima">Altima</option>
                </select>
              </Field>

              <Field label="سنة الصنع">
                <select
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                >
                  <option value="">اختر السنة</option>

                  {YEARS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="رقم اللوحة">
                <input
                  value={plate}
                  onChange={(event) => setPlate(event.target.value)}
                  placeholder="رقم اللوحة"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                />
              </Field>

              <Field label="رقم الشاصي VIN">
                <input
                  value={vin}
                  onChange={(event) =>
                    setVin(event.target.value.toUpperCase())
                  }
                  dir="ltr"
                  placeholder="VIN"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 text-left uppercase outline-none focus:border-red-500"
                />
              </Field>

              <Field label="لون السيارة">
                <input
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  placeholder="مثال: أبيض"
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                />
              </Field>

              <Field label="نوع المحرك">
                <select
                  value={engineType}
                  onChange={(event) =>
                    setEngineType(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                >
                  <option value="">اختر المحرك</option>
                  <option value="2.5">2.5</option>
                  <option value="2.0 VC Turbo">
                    2.0 VC Turbo
                  </option>
                  <option value="3.5 V6">3.5 V6</option>
                </select>
              </Field>

              <Field label="نوع القير">
                <select
                  value={transmission}
                  onChange={(event) =>
                    setTransmission(event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 outline-none focus:border-red-500"
                >
                  <option value="CVT">CVT</option>
                  <option value="AT">AT</option>
                  <option value="MT">MT</option>
                </select>
              </Field>

              <Field label="العداد الحالي">
                <div className="relative">
                  <input
                    value={mileage}
                    onChange={(event) =>
                      setMileage(
                        event.target.value.replace(/\D/g, "")
                      )
                    }
                    inputMode="numeric"
                    dir="ltr"
                    placeholder="مثال: 150000"
                    className="w-full rounded-xl border border-white/10 bg-[#08090c] px-4 py-4 pl-16 text-left outline-none focus:border-red-500"
                  />

                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-zinc-600">
                    KM
                  </span>
                </div>
              </Field>
            </div>
          </section>

          {/* ملاحظات العميل */}
          <section className="rounded-3xl border border-white/10 bg-[#111319] p-5 lg:p-7">
            <div className="mb-5">
              <h2 className="text-xl font-black">
                شكوى وملاحظات العميل
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                اكتب سبب زيارة العميل أو الأعراض التي ذكرها.
              </p>
            </div>

            <textarea
              value={customerNotes}
              onChange={(event) =>
                setCustomerNotes(event.target.value)
              }
              rows={5}
              placeholder="مثال: العميل يشتكي من صوت في السيارة أو نتعة في القير..."
              className="w-full resize-none rounded-2xl border border-white/10 bg-[#08090c] px-4 py-4 leading-8 outline-none focus:border-red-500"
            />
          </section>

          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 font-bold text-red-400">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={saving}
              className="rounded-xl border border-white/10 bg-white/5 px-7 py-4 font-black text-zinc-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-red-600 px-8 py-4 font-black text-white shadow-lg shadow-red-950/40 transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "جارٍ إنشاء الجوب كارد..."
                : "إنشاء الجوب كارد والمتابعة"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-zinc-300">
        {label}

        {required && (
          <span className="mr-1 text-red-500">*</span>
        )}
      </label>

      {children}
    </div>
  );
}