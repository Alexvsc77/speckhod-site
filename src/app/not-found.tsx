import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Страница не найдена</h1>
        <p className="lead">Проверь адрес или открой каталог спецтехники.</p>
        <Link className="button button-primary" href="/services">
          Открыть каталог
        </Link>
      </div>
    </section>
  );
}
