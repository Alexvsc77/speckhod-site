import { MapPin } from "lucide-react";
import { getImageProps } from "next/image";
import Link from "next/link";

export function Hero() {
  const { props: desktop } = getImageProps({
    src: "/images/hero-tow.webp",
    alt: "",
    width: 1600,
    height: 900,
    sizes: "100vw",
    loading: "eager",
    fetchPriority: "high",
  });
  return (
    <section className="hero">
      <picture>
        <source
          type="image/avif"
          media="(max-width: 480px)"
          srcSet="/images/hero-tow-mobile-480.avif 480w, /images/hero-tow-mobile-720.avif 720w"
          sizes="100vw"
        />
        <source
          type="image/avif"
          media="(max-width: 760px)"
          srcSet="/images/hero-tow-mobile-720.avif 720w, /images/hero-tow-mobile-905.avif 905w"
          sizes="100vw"
        />
        <source
          media="(max-width: 760px)"
          srcSet="/images/hero-tow-mobile-480.webp 480w, /images/hero-tow-mobile-720.webp 720w, /images/hero-tow-mobile-905.webp 905w"
          sizes="100vw"
        />
        {/* The picture sources supply a pre-optimized crop for mobile. */}
        <img {...desktop} className="hero-image" alt="" />
      </picture>
      <div className="wrap hero-wrap">
        <div className="hero-body" data-enter>
          <p className="hero-location">
            <MapPin aria-hidden="true" size={18} /> Москва и Московская область
          </p>
          <h1>
            Тяжёлые задачи.
            <br />
            <span>Простые решения.</span>
          </h1>
          <p className="hero-description">
            Заказывайте спецтехнику в Москве и Московской области. Подберём
            исполнителя и согласуем стоимость вашей задачи.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/order">
              Оставить заявку
            </Link>
            <a className="button button-outline" href="#catalog">
              Выбрать спецтехнику
            </a>
          </div>
          <Link className="text-link hero-quick" href="/order/quick">
            Срочно нужен эвакуатор?
          </Link>
        </div>
      </div>
    </section>
  );
}
