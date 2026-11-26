"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { CalculationOption } from "@/modules/pricing/pricing-service";

function CalculatorLink() {
  return (
    <Link className="text-link" href="/calculator" prefetch={false}>
      Открыть калькулятор
    </Link>
  );
}

const Calculator = dynamic(
  () =>
    import("@/components/forms/order-flow").then(({ OrderFlow }) => OrderFlow),
  { ssr: false, loading: CalculatorLink },
);

export function HomeCalculator({ options }: { options: CalculationOption[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) {
          setNearby(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container}>
      {nearby ? (
        <Calculator mode="calculator" options={options} />
      ) : (
        <CalculatorLink />
      )}
    </div>
  );
}
