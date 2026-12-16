"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/tracking";
import { cn } from "@/lib/utils";

export type EmiVehicle = { slug: string; name: string; startingPrice: number | null };

const TENURES = [1, 2, 3, 4, 5, 6, 7];
// "Rs 12,34,567": Indian grouping, written Rs as across the site.
const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr = { format: (n: number) => `Rs ${rupees.format(n)}` };

/** Standard reducing-balance EMI: P × r × (1 + r)^n / ((1 + r)^n − 1), with r the monthly rate. */
export function emi(principal: number, annualRatePct: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const f = (1 + r) ** months;
  return (principal * r * f) / (f - 1);
}

const digits = (v: string) => Number(v.replace(/[^\d.]/g, "")) || 0;

/** EMI estimate from the price, down payment, tenure and the rate the visitor was quoted. No rate is assumed. */
export function EmiCalculator({ vehicles }: { vehicles: EmiVehicle[] }) {
  const params = useSearchParams();
  const initial = vehicles.find((v) => v.slug === params.get("model"));
  const [model, setModel] = useState(initial?.slug ?? "");
  const [price, setPrice] = useState(initial?.startingPrice ? String(initial.startingPrice) : "");
  const [down, setDown] = useState(initial?.startingPrice ? String(Math.round(initial.startingPrice * 0.2)) : "");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState(5);
  const tracked = useRef(false);

  const loan = Math.max(0, digits(price) - digits(down));
  const rateNum = digits(rate);
  const valid = loan > 0 && rate !== "" && rateNum > 0 && rateNum < 30;
  const result = useMemo(() => {
    if (!valid) return null;
    const months = years * 12;
    const monthly = emi(loan, rateNum, months);
    return { monthly, total: monthly * months, interest: monthly * months - loan };
  }, [valid, loan, rateNum, years]);

  useEffect(() => {
    if (!result || tracked.current) return;
    tracked.current = true;
    trackEvent("emi_calculated", { vehicle: model || undefined, tenure_years: years, page: window.location.pathname });
  }, [result, model, years]);

  const chooseModel = (slug: string) => {
    setModel(slug);
    const v = vehicles.find((x) => x.slug === slug);
    if (v?.startingPrice) {
      setPrice(String(v.startingPrice));
      setDown(String(Math.round(v.startingPrice * 0.2)));
    }
  };

  const label = "mb-1.5 block text-[12px] font-semibold tracking-wide text-ink/70";
  const input = "block h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-vw-cyan";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="grid gap-4">
        <div>
          <label htmlFor="emi-model" className={label}>Model (optional)</label>
          <select id="emi-model" value={model} onChange={(e) => chooseModel(e.target.value)} className={cn(input, "appearance-none")}>
            <option value="">Enter a price yourself</option>
            {vehicles.map((v) => (
              <option key={v.slug} value={v.slug}>{v.name}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">Choosing a model fills in its ex-showroom starting price. Replace it with your on-road price for a closer estimate.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="emi-price" className={label}>Car price (Rs)</label>
            <input id="emi-price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} className={input} placeholder="e.g. 800000" />
          </div>
          <div>
            <label htmlFor="emi-down" className={label}>Down payment (Rs)</label>
            <input id="emi-down" inputMode="numeric" value={down} onChange={(e) => setDown(e.target.value.replace(/[^\d]/g, ""))} className={input} placeholder="e.g. 160000" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="emi-rate" className={label}>Interest rate (% a year) *</label>
            <input id="emi-rate" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} className={input} placeholder="The rate you were quoted" />
          </div>
          <div>
            <label htmlFor="emi-tenure" className={label}>Loan tenure</label>
            <select id="emi-tenure" value={years} onChange={(e) => setYears(Number(e.target.value))} className={cn(input, "appearance-none")}>
              {TENURES.map((y) => (
                <option key={y} value={y}>{y} year{y > 1 ? "s" : ""} ({y * 12} months)</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="flex flex-col justify-between rounded-[var(--radius-card)] bg-vw-blue p-6 text-white sm:p-8">
        {result ? (
          <div>
            <p className="eyebrow text-vw-cyan">Estimated EMI</p>
            <p className="mt-2 font-display text-4xl font-light sm:text-5xl">{inr.format(Math.round(result.monthly))}<span className="text-base font-semibold text-white/60"> / month</span></p>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-white/55">Loan amount</dt><dd className="mt-1 font-semibold">{inr.format(loan)}</dd></div>
              <div><dt className="text-white/55">Total interest</dt><dd className="mt-1 font-semibold">{inr.format(Math.round(result.interest))}</dd></div>
              <div><dt className="text-white/55">Total repayable</dt><dd className="mt-1 font-semibold">{inr.format(Math.round(result.total))}</dd></div>
              <div><dt className="text-white/55">Tenure</dt><dd className="mt-1 font-semibold">{years * 12} months</dd></div>
            </dl>
          </div>
        ) : (
          <div>
            <p className="eyebrow text-vw-cyan">Estimated EMI</p>
            <p className="mt-3 text-white/70">
              {loan > 0 ? "Enter the interest rate you were quoted to see your monthly instalment." : "Enter the car price and your down payment to begin."}
            </p>
          </div>
        )}
        <div className="mt-8">
          <a href="#finance-enquiry" data-cta="emi_get_loan_offers" className="font-display inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-[14px] font-medium text-vw-blue transition-colors hover:bg-mist">
            Get loan help for this car
          </a>
          <p className="mt-3 text-xs leading-5 text-white/45">An estimate only. The lender decides the rate, amount and tenure; processing fees and charges are extra.</p>
        </div>
      </div>
    </div>
  );
}
