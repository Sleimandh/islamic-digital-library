import type { QuestionInput } from "@/lib/types";

type Parsed<T> = { items: T[]; errors: string[] };

const blocks = (text: string) =>
  text.replace(/\r/g, "").split(/\n[ \t]*\n+/).map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);

/** يحذف ترقيم الخيار: «أ) » و«ب- » و«1. »… */
const stripMarker = (line: string) => line.replace(/^(?:[أ-يa-zA-Z]|[0-9٠-٩]{1,2})\s*[).\-–ـ]\s+/, "").trim();
const EXPLANATION = /^(?:الشرح|التعليل|الدليل)\s*:\s*/;

/**
 * أسئلة ملصقة دفعة واحدة: سطر فارغ بين كل سؤال وآخر، السطر الأول نص السؤال،
 * ثم خيار في كل سطر، وعلامة * قبل الصحيح (أو بعده)، وسطر اختياري يبدأ بـ«الشرح:».
 */
export function parseQuestions(text: string): Parsed<QuestionInput> {
  const items: QuestionInput[] = [];
  const errors: string[] = [];
  blocks(text).forEach(([question, ...rest], i) => {
    const at = `السؤال ${i + 1}`;
    const exp = rest.findIndex((l) => EXPLANATION.test(l));
    const lines = exp === -1 ? rest : rest.slice(0, exp);
    const explanation = exp === -1 ? null : rest.slice(exp).join("\n").replace(EXPLANATION, "") || null;
    const starred = lines.map((l) => /^[*＊]|[*＊]$/.test(l));
    const options = lines.map((l) => stripMarker(l.replace(/^[*＊]\s*|\s*[*＊]$/g, "")));
    if (options.length < 2 || options.length > 6) errors.push(`${at}: عدد الخيارات يجب أن يكون بين ٢ و٦`);
    else if (starred.filter(Boolean).length !== 1) errors.push(`${at}: ضع علامة * قبل الجواب الصحيح وحده`);
    else if (options.some((o) => !o)) errors.push(`${at}: فيه خيار فارغ`);
    else items.push({ question: question.replace(/^[0-9٠-٩]{1,3}\s*[).\-–ـ]\s*/, ""), options, correct_index: starred.indexOf(true), explanation });
  });
  return { items, errors };
}

/** بطاقات ملصقة دفعة واحدة: سطر فارغ بين كل بطاقة وأخرى، السطر الأول الوجه وما بعده الظهر. */
export function parseCards(text: string): Parsed<{ front: string; back: string }> {
  const items: { front: string; back: string }[] = [];
  const errors: string[] = [];
  blocks(text).forEach(([front, ...back], i) => {
    if (!back.length) errors.push(`البطاقة ${i + 1}: ينقصها الجواب في السطر الثاني`);
    else items.push({ front, back: back.join("\n") });
  });
  return { items, errors };
}
