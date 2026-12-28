import "server-only";
import bayquniyyah from "@/data/mutun/bayquniyyah.json";
import qawaidArba from "@/data/mutun/qawaid-arba.json";
import tuhfatAlAtfal from "@/data/mutun/tuhfat-al-atfal.json";
import usulThalathah from "@/data/mutun/usul-thalathah.json";
import type { MatnText } from "@/lib/mutun";

const TEXTS: Record<string, unknown> = {
  "tuhfat-al-atfal": tuhfatAlAtfal,
  bayquniyyah,
  "qawaid-arba": qawaidArba,
  "usul-thalathah": usulThalathah,
};

export const getMatnText = (slug: string) => TEXTS[slug] as MatnText | undefined;
