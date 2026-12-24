/* eslint-disable @next/next/no-img-element */
import { ViewTransition, type CSSProperties } from "react";
import { learningEnamel, learningMotifSrc } from "@/lib/learning-sections";

/**
 * ميدالية علم من علوم «طلب العلم»: حلقة زخرفية تدور، وقرص مينا ملوّن، ورسم ذهبي يطفو فوقه.
 * الحجم من className (العرض). وshared يجعلها تنتقل بسلاسة إلى رأس صفحة القسم عند فتحه.
 */
export function LearningMedallion({ slug, index = 0, shared = false, className = "" }: { slug: string; index?: number; shared?: boolean; className?: string }) {
  const [light, dark] = learningEnamel(slug);
  const style = { "--enamel-light": light, "--enamel-dark": dark, "--float-delay": `${-index * 0.7}s` } as CSSProperties;
  const medallion = (
    <span aria-hidden data-ambient style={style} className={`medallion ${className}`}>
      <span className="medallion-float">
        <span className="medallion-halo" />
        <img src="/icons/learn/ring.svg" alt="" className="medallion-ring" />
        <span className="medallion-disc"><span className="medallion-shine" /></span>
        <img src={learningMotifSrc(slug)} alt="" className="medallion-motif" />
      </span>
    </span>
  );
  return shared ? <ViewTransition name={`learning-${slug}`} share="morph" default="none">{medallion}</ViewTransition> : medallion;
}
