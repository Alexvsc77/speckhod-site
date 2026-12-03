"use client";

import { recordProductEvent } from "@/modules/analytics/events";
import {
  isPages,
  publicApiPath,
  usePagesFormConfiguration,
  type PublicConsent,
} from "@/lib/public-api";

import { useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";

type Values = {
  name: string;
  phone: string;
  region: string;
  equipment: string;
  message: string;
  consentAccepted: boolean;
};

type Props = {
  kind: "partner" | "contact";
  consent: PublicConsent | null;
};

const noSubscription = () => () => {};

export function LeadForm({ kind, consent: initialConsent }: Props) {
  const configured = usePagesFormConfiguration();
  const consent = isPages ? configured?.consent : initialConsent;
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const { register, handleSubmit, formState } = useForm<Values>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const requestKey = useRef<{ body: string; id: string } | null>(null);
  const partner = kind === "partner";

  if (!consent)
    return (
      <p className="notice">Приём обращений через сайт сейчас недоступен.</p>
    );
  if (saved)
    return (
      <p className="notice" role="status">
        {partner ? "Заявка на партнёрство принята." : "Обращение принято."}
      </p>
    );

  async function submit(values: Values) {
    if (!consent) return;
    setError("");
    const { name, phone, region, equipment, message, consentAccepted } = values;
    const endpoint = publicApiPath(
      partner ? "/api/partners/apply" : "/api/contact",
    );
    if (!endpoint) return;
    const body = JSON.stringify({
      name,
      phone,
      consentAccepted,
      consentVersion: consent.version,
      ...(partner ? { region, equipment } : { message }),
    });
    if (isPages && requestKey.current?.body !== body)
      requestKey.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(requestKey.current && {
            "Idempotency-Key": requestKey.current.id,
          }),
        },
        body,
      });
      const result = await response.json();
      if (response.ok) {
        setSaved(true);
        if (partner) recordProductEvent("partner_application_submitted");
      } else
        setError(
          [result.message, ...Object.values(result.fieldErrors ?? {})].join(
            " ",
          ),
        );
    } catch {
      setError("Не удалось связаться с сервером. Попробуй ещё раз.");
    }
  }

  return (
    <form
      className="service-form"
      method="post"
      onSubmit={(event) => void handleSubmit(submit)(event)}
    >
      <fieldset disabled={!hydrated || formState.isSubmitting}>
        <div className="field-grid">
          <label className="field">
            Имя
            <input
              autoComplete="given-name"
              required
              minLength={2}
              maxLength={100}
              {...register("name", { required: true })}
            />
          </label>
          <label className="field">
            Телефон
            <input
              type="tel"
              autoComplete="tel"
              required
              maxLength={30}
              {...register("phone", { required: true })}
            />
          </label>
        </div>
        {partner ? (
          <>
            <label className="field">
              Регион работы
              <input
                required
                minLength={2}
                maxLength={100}
                {...register("region", { required: true })}
              />
            </label>
            <label className="field">
              Какая у тебя техника
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={300}
                {...register("equipment", { required: true })}
              />
            </label>
          </>
        ) : (
          <label className="field">
            Сообщение
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={1200}
              {...register("message", { required: true })}
            />
          </label>
        )}
        {consent.isDemo && (
          <p className="notice">
            Локальная проверка. Используй вымышленные контакты.
          </p>
        )}
        <details className="consent-text">
          <summary>Текст согласия на обработку данных</summary>
          <p>{consent.text}</p>
        </details>
        <div className="checkboxes">
          <label>
            <input
              type="checkbox"
              required
              {...register("consentAccepted", { required: true })}
            />{" "}
            Даю согласие на обработку данных
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-primary" type="submit">
          {formState.isSubmitting
            ? "Отправляем…"
            : partner
              ? "Отправить заявку"
              : "Отправить обращение"}
        </button>
      </fieldset>
    </form>
  );
}
