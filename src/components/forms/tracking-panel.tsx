"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { isPages, publicApiPath, publicPath } from "@/lib/public-api";
import { formatKopecks } from "@/modules/orders/statuses";
import type { PublicTracking } from "@/modules/orders/tracking";

const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function pagesTrackingPath(token: string) {
  return publicPath(`/tracking/#${token}`);
}

function subscribeToTrackingLink(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function TrackingSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const token = useSyncExternalStore(
    subscribeToTrackingLink,
    () => (isPages ? location.hash.slice(1) : ""),
    () => "",
  );

  if (tokenPattern.test(token))
    return <TrackingPanel key={token} token={token} initial={null} />;

  return (
    <form
      className="service-form"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const input = value.trim();
        try {
          const url = new URL(input, location.origin);
          const pathMatch = url.pathname.match(
            /\/tracking\/([A-Za-z0-9_-]{43})\/?$/,
          );
          const fragment = url.pathname.endsWith("/tracking/")
            ? url.hash.slice(1)
            : "";
          const code = tokenPattern.test(input)
            ? input
            : (pathMatch?.[1] ?? fragment);
          if (!tokenPattern.test(code)) throw new Error("Invalid path");
          if (isPages) location.hash = code;
          else router.push(`/tracking/${code}`);
        } catch {
          setError("Введи полную ссылку или код из ссылки отслеживания.");
        }
      }}
    >
      <label className="field">
        Защищённая ссылка
        <input
          type="text"
          required
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-primary" type="submit">
        Проверить статус
      </button>
    </form>
  );
}

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Moscow",
});

export function TrackingPanel({
  token,
  initial,
}: {
  token: string;
  initial: PublicTracking | null;
}) {
  const [tracking, setTracking] = useState(initial);
  const [message, setMessage] = useState("");
  const endpoint = publicApiPath(`/api/tracking/${token}`);

  useEffect(() => {
    if (!endpoint) return;
    const listener = new AbortController();
    async function refresh(url: string) {
      try {
        const response = await fetch(url, {
          cache: "no-store",
          referrerPolicy: "no-referrer",
          signal: listener.signal,
        });
        if (listener.signal.aborted) return;
        if (response.ok) {
          const body = (await response.json()) as { data: PublicTracking };
          if (listener.signal.aborted) return;
          setTracking(body.data);
          setMessage("");
        } else if (response.status === 404) {
          setMessage("Ссылка отслеживания больше недоступна.");
          window.clearInterval(timer);
        } else {
          setMessage("Статус временно не обновляется.");
        }
      } catch {
        if (!listener.signal.aborted)
          setMessage("Статус временно не обновляется.");
      }
    }
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh(endpoint);
    }, 20_000);
    if (!initial) void refresh(endpoint);
    return () => {
      listener.abort();
      window.clearInterval(timer);
    };
  }, [endpoint, initial]);

  if (!tracking)
    return (
      <p className="notice" role="status">
        {endpoint
          ? message || "Загружаем статус…"
          : "Отслеживание через сайт пока недоступно."}
      </p>
    );

  return (
    <div className="service-form">
      <div className="tracking-summary">
        <strong>{tracking.category}</strong>
        <p role="status">{tracking.status}</p>
        {tracking.agreedPriceKopecks !== null && (
          <p>Согласованная цена {formatKopecks(tracking.agreedPriceKopecks)}</p>
        )}
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      <h2>История заявки</h2>
      <ol className="tracking-history">
        {tracking.history.map(({ status, at }, index) => (
          <li key={`${at}-${index}`}>
            <span>{status}</span>
            <time dateTime={at}>{dateFormat.format(new Date(at))}</time>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CopyTrackingLink({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <button
        className="button button-secondary"
        type="button"
        onClick={async () => {
          const url = new URL(path, location.origin).toString();
          try {
            await navigator.clipboard.writeText(url);
            setMessage("Ссылка скопирована.");
          } catch {
            setMessage(url);
          }
        }}
      >
        Скопировать ссылку
      </button>
      {message && (
        <p className="copy-status" role="status">
          {message}
        </p>
      )}
    </>
  );
}
