"use client";

import { Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { useRef, useState } from "react";

import { Brand } from "./brand";

const navigation = [
  { href: "/services", label: "Услуги" },
  { href: "/prices", label: "Цены" },
  { href: "/#how", label: "Как это работает" },
  { href: "/partners", label: "Партнёрам" },
  { href: "/contacts", label: "Контакты" },
] as const;

export function SiteHeader({
  phone,
  email,
}: {
  phone?: string;
  email?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      {(phone || email) && (
        <div className="header-contact-bar">
          <div className="wrap header-contacts">
            {phone && (
              <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>
                <Phone size={15} aria-hidden="true" />
                <span>{phone}</span>
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`}>
                <Mail size={15} aria-hidden="true" />
                <span>{email}</span>
              </a>
            )}
          </div>
        </div>
      )}
      <div className="wrap header-row">
        <Brand />
        <nav className="desktop-nav" aria-label="Основная навигация">
          {navigation.map(({ href, label }) => (
            <Link href={href} key={href}>
              {label}
            </Link>
          ))}
        </nav>
        <span className="header-region">
          <MapPin size={17} aria-hidden="true" /> Москва и МО
        </span>
        <Link className="button button-primary header-cta" href="/order">
          Заказать технику
        </Link>
        <button
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          aria-controls="mobile-navigation"
          aria-expanded={open}
          className="menu-trigger"
          type="button"
          ref={trigger}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <m.nav
            id="mobile-navigation"
            className="mobile-nav"
            aria-label="Мобильная навигация"
            hidden={!open}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{ duration: 0.15 }}
          >
            {navigation.map(({ href, label }) => (
              <Link href={href} key={href} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            <Link href="/order" onClick={() => setOpen(false)}>
              Заказать технику
            </Link>
          </m.nav>
        </MotionConfig>
      </LazyMotion>
    </header>
  );
}
