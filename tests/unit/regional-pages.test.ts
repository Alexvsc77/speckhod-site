import { expect, it } from "vitest";

import { publishedRegionalPages } from "@/modules/catalog/regional-pages";

it("only exposes reviewed regional content for an active category", () => {
  const draft = {
    category: "tow-truck",
    region: "test-region",
    regionName: "Учебный район",
    title: "Учебная страница эвакуатора",
    description:
      "Условный пример для проверки правил публикации страницы региона.",
    sections: [
      {
        heading: "Зона подачи",
        text: "Проверка содержания первой секции учебной страницы.",
      },
      {
        heading: "Условия подъезда",
        text: "Проверка содержания второй секции учебной страницы.",
      },
    ],
    coverageConfirmedOn: "2026-11-26",
    published: true,
  };
  const categories = new Set(["tow-truck"]);
  expect(publishedRegionalPages(categories, [draft])).toEqual([draft]);
  expect(publishedRegionalPages(categories)).toEqual([]);
  expect(
    publishedRegionalPages(categories, [
      { ...draft, coverageConfirmedOn: null },
      { ...draft, published: false },
      { ...draft, category: "missing" },
      { ...draft, region: "../other" },
      { ...draft, sections: [] },
    ]),
  ).toEqual([]);
});
