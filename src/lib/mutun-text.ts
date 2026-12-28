import "server-only";
import bayquniyyah from "@/data/mutun/bayquniyyah.json";
import qawaidArba from "@/data/mutun/qawaid-arba.json";
import tuhfatAlAtfal from "@/data/mutun/tuhfat-al-atfal.json";
import usulThalathah from "@/data/mutun/usul-thalathah.json";
import nawaqidAlIslam from "@/data/mutun/nawaqid-al-islam.json";
import alAqidahAtTahawiyyah from "@/data/mutun/al-aqidah-at-tahawiyyah.json";
import alArbaunAnNawawiyyah from "@/data/mutun/al-arbaun-an-nawawiyyah.json";
import shurutAsSalah from "@/data/mutun/shurut-as-salah.json";
import arRahbiyyah from "@/data/mutun/ar-rahbiyyah.json";
import alWaraqat from "@/data/mutun/al-waraqat.json";
import alAjurrumiyyah from "@/data/mutun/al-ajurrumiyyah.json";
import qasidatAlIlbiri from "@/data/mutun/qasidat-al-ilbiri.json";
import unwanAlHikam from "@/data/mutun/unwan-al-hikam.json";
import type { MatnText } from "@/lib/mutun";

const TEXTS: Record<string, unknown> = {
  "tuhfat-al-atfal": tuhfatAlAtfal,
  bayquniyyah,
  "qawaid-arba": qawaidArba,
  "usul-thalathah": usulThalathah,
  "nawaqid-al-islam": nawaqidAlIslam,
  "al-aqidah-at-tahawiyyah": alAqidahAtTahawiyyah,
  "al-arbaun-an-nawawiyyah": alArbaunAnNawawiyyah,
  "shurut-as-salah": shurutAsSalah,
  "ar-rahbiyyah": arRahbiyyah,
  "al-waraqat": alWaraqat,
  "al-ajurrumiyyah": alAjurrumiyyah,
  "qasidat-al-ilbiri": qasidatAlIlbiri,
  "unwan-al-hikam": unwanAlHikam,
};

export const getMatnText = (slug: string) => TEXTS[slug] as MatnText | undefined;
