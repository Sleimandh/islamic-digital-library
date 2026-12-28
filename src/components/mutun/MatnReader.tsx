"use client";

import { useMemo, useState } from "react";
import { MatnListen } from "@/components/mutun/MatnListen";
import { MatnRecite } from "@/components/mutun/MatnRecite";
import { HeadphonesIcon, MicIcon } from "@/components/icons";
import { layoutMatn } from "@/lib/matn-layout";
import { useMatnAudio } from "@/lib/matn-player";
import type { Matn, MatnText } from "@/lib/mutun";

const TABS = [
  { id: "listen", label: "استمع واحفظ", icon: HeadphonesIcon },
  { id: "recite", label: "سمّع حفظك", icon: MicIcon },
] as const;

export function MatnReader({ matn, text }: { matn: Matn; text: MatnText }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("listen");
  const [section, setSection] = useState(0);
  const layout = useMemo(() => layoutMatn(text), [text]);
  const audio = useMatnAudio({ src: matn.audio, duration: matn.duration });

  const open = (id: typeof tab) => {
    if (id === tab) return;
    audio.pause();
    audio.setLoop(null);
    audio.setRate(1);
    setTab(id);
  };

  return (
    <div>
      <div role="tablist" aria-label="طريقة الحفظ" className="mx-auto grid max-w-xl grid-cols-2 gap-1.5 rounded-full border border-gold-200 bg-white p-1.5 shadow-sm">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="matn-panel" onClick={() => open(t.id)}
            className={`flex items-center justify-center gap-2 rounded-full px-3 py-3 text-base font-bold transition active:scale-[0.97] sm:text-lg ${tab === t.id ? "bg-brand-800 text-white" : "text-brand-900 hover:bg-brand-50"}`}>
            <t.icon width={20} height={20} /> {t.label}
          </button>
        ))}
      </div>
      <div key={tab} role="tabpanel" id="matn-panel" aria-labelledby={`tab-${tab}`} className="step-in mt-8">
        {tab === "listen"
          ? <MatnListen matn={matn} layout={layout} audio={audio} section={section} onSection={setSection} />
          : <MatnRecite matn={matn} layout={layout} audio={audio} section={section} onSection={setSection} />}
      </div>
    </div>
  );
}
