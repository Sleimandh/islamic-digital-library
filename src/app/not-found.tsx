import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getCategories } from "@/lib/queries";
import SiteNotFound from "./(site)/not-found";

export default async function RootNotFound() {
  const cats = (await getCategories()).map(({ slug, name }) => ({ slug, name }));
  return (
    <>
      <Header categories={cats} />
      <main className="flex-1"><SiteNotFound /></main>
      <Footer categories={cats} />
    </>
  );
}
