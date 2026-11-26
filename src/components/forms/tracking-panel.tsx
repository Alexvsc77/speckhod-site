"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { formatKopecks } from "@/modules/orders/statuses";
import type { PublicTracking } from "@/modules/orders/tracking";

export function TrackingSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="service-form"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        const input = value.trim();
        try {
          const path = /^[A-Za-z0-9_-]{43}$/.test(input)
            ? `/tracking/${input}`
            : new URL(input, location.origin).pathname;
          if (!/^\/tracking\/[A-Za-z0-9_-]{43}$/.test(path))
            throw new Error("Invalid path");
          router.push(path);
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
  initial: PublicTracking;
}) {
  const [tracking, setTracking] = useState(initial);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const listener = new AbortController();
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const response = await fetch(`/api/tracking/${token}`, {
          cache: "no-store",
          signal: listener.signal,
        });
        if (response.ok) {
          const body = (await response.json()) as { data: PublicTracking };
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
    }, 20_000);
    return () => {
      listener.abort();
      window.clearInterval(timer);
    };
  }, [token]);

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
