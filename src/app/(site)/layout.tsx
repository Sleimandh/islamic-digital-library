import { ViewTransition } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MotionObserver } from "@/components/MotionObserver";
import { SuggestButton } from "@/components/SuggestButton";
import { getCategories } from "@/lib/queries";

export const revalidate = 300;

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const categories = await getCategories();
  const nav = categories.map(({ slug, name }) => ({ slug, name }));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        تخطَّ إلى المحتوى
      </a>
      <Header categories={nav} />
      <ViewTransition default="page">
        <main id="main" className="flex-1">{children}</main>
      </ViewTransition>
      <Footer categories={nav} />
      <SuggestButton />
      <MotionObserver />
    </>
  );
}
