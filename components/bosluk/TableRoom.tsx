"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { LogOut, MapPin, Send } from "lucide-react";
import { leaveTable, sendMessage } from "@/app/panel/bosluk/actions";
import type { Member, Message, MyTable } from "@/lib/bosluk";
import { activityLabel, clock } from "@/lib/gaps";
import { ICON } from "@/lib/ui";
import { showToast } from "../Toast";
import ActivityIcon from "./ActivityIcon";
import PersonMenu from "./PersonMenu";

const POLL_MS = 5000;

/** Oturduğun masa: kimler var, kısa sohbet, kalkma. Masa boşlukla birlikte kapanır. */
export default function TableRoom({
  table,
  viewerId,
  initialMembers,
  initialMessages,
}: {
  table: MyTable;
  viewerId: string;
  initialMembers: Member[];
  initialMessages: Message[];
}) {
  const router = useRouter();
  const [members, setMembers] = useState(initialMembers);
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const list = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/bosluk/${table.id}`, { cache: "no-store" });
      if (r.status === 404 || r.status === 401) return router.refresh(); // masa kapandı
      if (!r.ok) return;
      const d = (await r.json()) as { members: Member[]; messages: Message[] };
      setMembers(d.members);
      setMessages(d.messages);
    } catch {
      // bağlantı yoksa bir sonraki denemede gelir
    }
  }, [router, table.id]);

  // Ekran açıkken birkaç saniyede bir tazele
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void load();
    };
    const t = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lastId]);

  const others = members.filter((m) => m.id !== viewerId);
  const empty = table.seats - members.length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      <section className="card overflow-hidden lg:col-span-2">
        <div className="flex items-center gap-4 px-5 pt-5 sm:px-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-honey-400 text-[#2a1d05]">
            <ActivityIcon id={table.activity} size={23} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[21px] leading-tight font-bold text-ink">
              {activityLabel(table.activity)} masası
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[14px] text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} {...ICON} />
                {table.place}
              </span>
              <span className="tabular-nums">
                {clock(table.from)}-{clock(table.to)}
              </span>
            </p>
          </div>
        </div>

        <div
          ref={list}
          role="log"
          aria-label="Masa sohbeti"
          tabIndex={0}
          className="mt-5 h-[300px] space-y-3 overflow-y-auto border-y border-line bg-background/60 px-5 py-4 sm:px-6"
        >
          {messages.length === 0 && (
            <p className="pt-24 text-center text-[14px] text-muted">
              {others.length ? "Masa sessiz. Biri “neredesin” desin artık." : "Masa kuruldu, sandalyeler ısınıyor."}
            </p>
          )}
          {messages.map((m) => {
            const mine = m.userId === viewerId;
            return (
              <div key={m.id} className={mine ? "flex flex-col items-end" : "flex flex-col items-start"}>
                {!mine && <span className="mb-0.5 text-[12px] font-semibold text-muted">@{m.username}</span>}
                <p
                  className={`max-w-[85%] rounded-[16px] px-3.5 py-2 text-[15px] leading-snug break-words ${
                    mine ? "bg-[#6d45d9] text-white" : "bg-surface text-ink shadow-soft"
                  }`}
                >
                  {m.body}
                </p>
              </div>
            );
          })}
        </div>

        <form
          className="flex gap-2 p-4 sm:px-6"
          onSubmit={(e) => {
            e.preventDefault();
            const body = text.trim();
            if (!body) return;
            start(async () => {
              const r = await sendMessage(table.id, body);
              if (r.error) return showToast({ title: r.error, tone: "miss" });
              setText("");
              await load();
            });
          }}
        >
          <label htmlFor="masa-mesaj" className="sr-only">
            Mesaj yaz
          </label>
          <input
            id="masa-mesaj"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={200}
            autoComplete="off"
            placeholder="Masaya yaz"
            className="input min-w-0 flex-1"
          />
          <button
            disabled={pending || !text.trim()}
            aria-label="Gönder"
            className="btn btn-primary h-12 w-12 shrink-0 px-0"
          >
            <Send size={18} {...ICON} />
          </button>
        </form>
      </section>

      <div className="space-y-5">
        <section className="card card-pad">
          <h2 className="h-card">Masadakiler</h2>
          <ul className="mt-2 divide-y divide-line">
            <li className="py-2.5 font-semibold text-ink">Sen</li>
            {others.map((m) => (
              <PersonMenu key={m.id} tableId={table.id} userId={m.id} username={m.username} inRoom />
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-muted">
            {empty > 0 ? `${empty} sandalye boş. Biri oturunca haber veririm.` : "Masa doldu."}
          </p>
        </section>
        <p className="px-1 text-[13px] leading-relaxed text-muted">
          Masa {clock(table.to)} olunca kapanır, sohbet silinir. Kalabalık ve açık bir yerde buluşun; adres ya da
          telefon paylaşma.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!window.confirm("Masadan kalkıyor musun?")) return;
            start(async () => {
              const r = await leaveTable(table.id);
              showToast(r.error ? { title: r.error, tone: "miss" } : { title: "Masadan kalktın", tone: "info" });
              router.refresh();
            });
          }}
          className="btn btn-secondary w-full"
        >
          <LogOut size={16} {...ICON} />
          Masadan kalk
        </button>
      </div>
    </div>
  );
}
