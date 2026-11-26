type RegionalPage = {
  category: string;
  region: string;
  regionName: string;
  title: string;
  description: string;
  sections: readonly { heading: string; text: string }[];
  coverageConfirmedOn: string | null;
  published: boolean;
};

// Add an entry after the dispatcher confirms coverage and reviews the content.
const regionalPages: readonly RegionalPage[] = [];

export function publishedRegionalPages(
  categories: ReadonlySet<string>,
  entries: readonly RegionalPage[] = regionalPages,
) {
  return entries.filter(
    (page) =>
      page.published &&
      page.coverageConfirmedOn &&
      categories.has(page.category) &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.region) &&
      page.regionName.trim() &&
      page.title.trim() &&
      page.description.trim().length >= 40 &&
      page.sections.length >= 2 &&
      page.sections.every(
        ({ heading, text }) => heading.trim() && text.trim().length >= 40,
      ),
  );
}
