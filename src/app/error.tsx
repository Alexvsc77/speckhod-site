"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Не удалось открыть страницу</h1>
        <p className="lead">Попробуй загрузить её ещё раз.</p>
        <button className="button button-primary" type="button" onClick={reset}>
          Повторить
        </button>
      </div>
    </section>
  );
}
