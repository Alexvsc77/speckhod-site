import Link from "next/link";

import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Brand />
          <p>
            Диспетчерский сервис спецтехники
            <br />
            Москва и Московская область
          </p>
        </div>
        <nav aria-label="О сервисе">
          <strong>СпецХод</strong>
          <Link href="/services">Каталог техники</Link>
          <Link href="/about">О компании</Link>
          <Link href="/contacts">Контакты</Link>
          <Link href="/faq">Частые вопросы</Link>
          <Link href="/tracking">Статус заявки</Link>
        </nav>
        <nav aria-label="Документы">
          <strong>Документы</strong>
          <Link href="/legal/privacy">Политика конфиденциальности</Link>
          <Link href="/legal/terms">Условия использования</Link>
          <Link href="/legal/consent">Согласие на обработку данных</Link>
          <Link href="/legal/partner-terms">Условия для исполнителей</Link>
        </nav>
      </div>
    </footer>
  );
}
