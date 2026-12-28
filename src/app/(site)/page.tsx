import Link from "next/link";
import { AuthorCard } from "@/components/AuthorCard";
import { BookGrid } from "@/components/BookCard";
import { CategoryGrid } from "@/components/CategoryGrid";
import { LearningFeature } from "@/components/LearningFeature";
import { MutunFeature } from "@/components/MutunFeature";
import { GoldDust, Ornament } from "@/components/Ornament";
import { SearchBar } from "@/components/SearchBar";
import { EmptyState, SectionHeading } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { getAuthors, getBooks, getCategories, getCategoryCounts, getLibraryStats, getSubcategories } from "@/lib/queries";

export const revalidate = 300;

export default async function HomePage() {
  const [featured, recent, popular, categories, counts, featuredAuthors, stats] = await Promise.all([
    getBooks({ featured: true, limit: 12 }),
    getBooks({ sort: "newest", limit: 12 }),
    getBooks({ sort: "downloads", limit: 12 }),
    getCategories(),
    getCategoryCounts(),
    getAuthors({ featured: true, limit: 8 }),
    getLibraryStats(),
  ]);

  // «طلب العلم الشرعي» له قسم مستقل بارز، فلا يتكرر في شبكة التصنيفات
  const learning = categories.find((c) => c.slug === LEARNING_SLUG);
  const learningSections = learning ? await getSubcategories(learning.id) : [];
  const libraryCategories = categories.filter((c) => c.slug !== LEARNING_SLUG);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "ar",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* البطل */}
      <section className="pattern-bg relative overflow-hidden text-white">
        <Ornament className="-right-40 -top-40 h-[30rem] w-[30rem] opacity-20 sm:-right-32 sm:h-[38rem] sm:w-[38rem]" />
        <Ornament reverse className="-bottom-56 -left-48 h-[28rem] w-[28rem] opacity-15 sm:h-[36rem] sm:w-[36rem]" />
        <GoldDust />
        <div className="rise-in relative mx-auto max-w-5xl px-4 pb-32 pt-8 text-center sm:px-6 sm:pb-40 sm:pt-16">
          <p className="mb-2 font-display text-lg text-gold-300 sm:mb-4">بسم الله الرحمن الرحيم</p>
          <h1 className="font-display text-5xl font-bold leading-tight sm:text-7xl">{SITE_NAME}</h1>
          <p className="mt-3 font-display text-xl text-gold-300">مكتبة إسلامية رقمية</p>
          <p className="mx-auto mt-3 max-w-2xl sm:mt-5 text-lg leading-8 text-brand-100/90">
            كنوز التراث الإسلامي بين يديك: آلاف الكتب في العلوم الشرعية والعربية، متاحة للقراءة والتحميل مجاناً بصيغة PDF.
          </p>
          <div className="mx-auto mt-6 max-w-3xl sm:mt-9">
            <SearchBar />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm sm:mt-7 sm:gap-x-10 text-gold-200">
            <span><strong className="font-display text-2xl text-white">{formatNumber(stats.books)}</strong> كتاب</span>
            <span><strong className="font-display text-2xl text-white">{formatNumber(stats.authors)}</strong> مؤلف</span>
            <span><strong className="font-display text-2xl text-white">{formatNumber(categories.length)}</strong> تصنيفاً</span>
            <span className="hidden sm:inline">تحميل مجاني بلا تسجيل</span>
          </div>
        </div>
        <div className="relative h-3 bg-gradient-to-l from-gold-600 via-gold-400 to-gold-600 opacity-70" />
      </section>

      <div className="relative z-10 mx-auto -mt-28 max-w-7xl space-y-8 px-3 sm:-mt-32 sm:space-y-12 sm:px-6">
        <MutunFeature />
        {learning && <LearningFeature category={learning} sections={learningSections} counts={counts} />}
      </div>

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:px-6">
        {/* تعريف */}
        <section data-reveal className="grid items-center gap-8 rounded-3xl border border-gold-200 bg-beige p-8 sm:p-12 lg:grid-cols-[1fr_2fr]">
          <div className="text-center lg:text-right">
            <p className="font-display text-5xl text-gold-600">۞</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-brand-900">عن المكتبة</h2>
          </div>
          <div className="space-y-4 leading-8 text-ink/90">
            <p>
              {SITE_NAME} مشروع علمي يهدف إلى جمع أمهات الكتب ومراجع طلب العلم الشرعي في مكان واحد موثوق،
              مرتّبةً في تصنيفات واضحة تشمل الفقه وأصوله، والحديث ومصطلحه، والعقيدة، والتفسير وعلومه، والسيرة،
              واللغة العربية، والتزكية، والتاريخ، وكتب الردود.
            </p>
            <p>
              جميع الكتب متاحة للقراءة والتحميل مجاناً دون إنشاء حساب، مع بحث عربي ذكي يتجاوز اختلاف التشكيل والهمزات،
              لتصل إلى الكتاب الذي تريده بأيسر طريق.
            </p>
            <Link href="/about" className="inline-block font-semibold text-brand-700 hover:text-gold-700">اقرأ المزيد عن المكتبة ←</Link>
          </div>
        </section>

        {featured.length > 0 && (
          <section>
            <SectionHeading title="كتب مختارة" subtitle="مختارات من أمهات الكتب ينصح بها فريق المكتبة" />
            <BookGrid books={featured.slice(0, 12)} priorityCount={6} />
          </section>
        )}

        <section>
          <SectionHeading title="تصفّح التصنيفات" subtitle="اختر الباب الذي تريده من أبواب العلم" href="/categories" linkLabel="كل التصنيفات" />
          <CategoryGrid categories={libraryCategories} counts={counts} authorCount={stats.authors} />
        </section>

        <section>
          <SectionHeading title="أُضيف حديثاً" href="/books?sort=newest" />
          {recent.length ? (
            <BookGrid books={recent} priorityCount={featured.length ? 0 : 6} />
          ) : (
            <EmptyState title="لم تُضف كتب بعد">ستظهر الكتب هنا فور إضافتها من لوحة التحكم.</EmptyState>
          )}
        </section>

        {popular.some((b) => b.download_count > 0) && (
          <section>
            <SectionHeading title="الأكثر تحميلاً" href="/books?sort=downloads" />
            <BookGrid books={popular} />
          </section>
        )}

        {featuredAuthors.authors.length > 0 && (
          <section>
            <SectionHeading title="أعلام ومؤلفون" subtitle="تعرّف على العلماء وتصفّح مؤلفاتهم" href="/authors" linkLabel="دليل المؤلفين" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredAuthors.authors.map((a) => <AuthorCard key={a.id} author={a} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
