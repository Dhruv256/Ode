"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { checkpoint, recover, mergeDrafts, type Row } from "./recovery";
import Experience, { Thumb } from "./Experience";
import { themes, tones, notes, type Wish } from "./model";
import { wishPath } from "./links";
import s from "./dashboard.module.css";

const api = "/api/new-year/admin";
const link = (r: Row) => location.origin + wishPath(r.name, r.token!);
async function compress(file: Blob) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024)
    throw new Error("Choose a JPEG, PNG or WebP up to 20 MB.");
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.8, 0.72, 0.64, 0.55, 0.45]) {
      const src = canvas.toDataURL("image/jpeg", q);
      if (src.startsWith("data:image/jpeg;") && (src.length < 400000 || (q === 0.45 && src.length < 1199900))) return src;
    }
    throw new Error("Try a smaller image.");
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
function Preview({ wish, close }: { wish: Wish; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog className={s.preview} ref={dialog} onClose={close}>
      <button onClick={close}>Close preview ×</button>
      <Experience wish={wish} />
    </dialog>
  );
}
export default function Dashboard({ owner }: { owner: string }) {
  const { getToken, isLoaded, userId } = useAuth();
  const auth = useRef(getToken);
  auth.current = getToken;
  const [expired, setExpired] = useState(false);
  const [backupFailed, setBackupFailed] = useState(false);
  const previous = useRef<Row[]>([]);
  const request = useCallback(async (path = "", init?: RequestInit) => {
    for (const refresh of [false, true]) {
      const token = await auth.current({ skipCache: refresh }).catch(() => null);
      if (!token) continue;
      const headers = new Headers(init?.headers);
      headers.set("Authorization", "Bearer " + token);
      const response = await fetch(api + path, { cache: "no-store", ...init, headers });
      // Retry only a rejected authentication, never an ambiguous write.
      if (response.status === 401) continue;
      if (response.status === 403) break;
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save. Please retry.");
      setExpired(false);
      return data;
    }
    setExpired(true);
    throw new Error("Sign in in a separate tab, then retry here.");
  }, []);
  const [rows, setRows] = useState<Row[]>([]),
    [theme, choose] = useState<Wish["theme"]>("retro_os");
  const [names, paste] = useState(""),
    [count, select] = useState("1"),
    [preview, show] = useState<Row>();
  const [busy, work] = useState("Loading greetings…"),
    [notice, say] = useState(""),
    [failed, fail] = useState(false);
  const loaded = useRef(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!isLoaded || userId !== owner || loaded.current) return;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem("friendship-theme");
    } catch {
      /* Private browsing */
    }
    if (stored && Object.hasOwn(themes, stored)) choose(stored as Wish["theme"]);
    let active = true;
    work("Loading greetings…");
    Promise.all([request(), recover(owner).catch(() => {
      if (active) setBackupFailed(true);
      return [];
    })])
      .then(([data, edits]) => {
        if (!active) return;
        loaded.current = true;
        fail(false);
        const restored = mergeDrafts(data, edits);
        previous.current = restored;
        setRows(restored);
        if (edits.length) say("Restored unsaved changes from this browser. Review before saving.");
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        if (active) work("");
      });
    return () => {
      active = false;
    };
  }, [isLoaded, owner, userId, request, attempt]);
  useEffect(() => {
    if (!loaded.current) return;
    void checkpoint(owner, previous.current, rows).catch(() => setBackupFailed(true));
    previous.current = rows;
    if (!rows.some(row => row.dirty)) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [owner, rows]);
  const parsed = names
    .split(/[,;\n]/)
    .map((n) => n.trim())
    .filter(Boolean);
  function patch(key: string, changes: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, dirty: true, ...changes } : r)));
  }
  async function run(label: string, fn: () => Promise<void>) {
    work(label);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      work("");
    }
  }
  function add() {
    if (parsed.length > 100 || parsed.some((n) => n.length > 80))
      return say("Add up to 100 names at a time, each up to 80 characters.");
    const newRows = Array.from(
      { length: Math.min(100, Math.max(parsed.length, Math.floor(Number(count)), 1)) },
      (_, i): Row => ({
        key: crypto.randomUUID(),
        name: parsed[i] || "",
        tone: "funny",
        theme,
        message: "",
        photos: [],
        published: false,
        dirty: true,
      }),
    );
    setRows([...newRows, ...rows]);
    paste("");
    select("1");
    say("");
  }
  async function save(batch: Row[], publish?: boolean) {
    if (batch.some((r) => !r.name.trim())) return say("Give each new friend a name first.");
    await run("Saving…", async () => {
      for (const r of batch) {
        const { id, name, theme, tone, message, photos } = r;
        const saved = await request("", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, name, theme, tone, message, photos, published: publish ?? r.published }),
        });
        // Complete the browser cleanup before reporting success, even on an immediate reload.
        if (r.dirty) await checkpoint(owner, [r], []).catch(() => setBackupFailed(true));
        patch(r.key, { ...saved, dirty: false });
      }
      say(batch.length === 1 ? "Saved for " + batch[0].name : "Saved " + batch.length + " greetings.");
    });
  }
  function copy(list: Row[]) {
    const value = list.map((r) => (list.length === 1 ? link(r) : r.name + " — " + link(r))).join("\n");
    navigator.clipboard
      ?.writeText(value)
      .then(() => say("Copied " + list.length + " link" + (list.length === 1 ? "" : "s")))
      .catch(() => window.prompt("Copy links", value));
    if (!navigator.clipboard) window.prompt("Copy links", value);
  }
  const live = rows.filter((r) => r.published),
    changed = rows.filter((r) => r.dirty),
    drafts = rows.filter((r) => !r.published);
  return (
    <>
      <main className={s.admin}>
        <div>
          <header>
            <a href="/dashboard">← Ode dashboard</a>
            <h1>New Year Wishes <em>2027</em></h1>
            <p>
              {rows.length} friends · {live.length} live · {changed.length} unsaved
            </p>
          </header>
          <div role="status" className={s.status}>
            {isLoaded && userId !== owner ? "Sign in to continue." : busy || notice}
          </div>
          {backupFailed && <p role="alert">Browser backup unavailable. Keep this tab open until you save.</p>}
          {(expired || (isLoaded && userId !== owner)) && (
            <a href="/dashboard" target="_blank" rel="noopener noreferrer">Open Ode to reconnect ↗</a>
          )}
          {isLoaded && userId !== owner ? null : failed ? (
            <p>
              Couldn’t load greetings. <button onClick={() => retry(n => n + 1)}>Retry</button>
            </p>
          ) : (
            <fieldset disabled={!!busy}>
              <section>
                <h2>Choose a default for new friends</h2>
                <div className={s.themes}>
                  {(Object.keys(themes) as Wish["theme"][]).map((t) => (
                    <button
                      key={t}
                      aria-pressed={theme === t}
                      onClick={() => {
                        choose(t);
                        try {
                          localStorage.setItem("friendship-theme", t);
                        } catch {
                          /* Session only */
                        }
                      }}
                    >
                      <Thumb theme={t} />
                      {themes[t]} {theme === t ? "✓" : ""}
                    </button>
                  ))}
                </div>
                {!!rows.length && (
                  <button
                    onClick={() =>
                      setRows(rows.map((r) => (r.theme === theme ? r : { ...r, theme, dirty: true })))
                    }
                  >
                    Apply {themes[theme]} to all
                  </button>
                )}
                <div className={s.line}>
                  <label>
                    Friends
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={count}
                      onChange={(e) => select(e.target.value)}
                    />
                  </label>
                  <label className={s.grow}>
                    Paste names
                    <textarea
                      rows={2}
                      placeholder="Aarav, Anoli, Dev…"
                      value={names}
                      onChange={(e) => {
                        paste(e.target.value);
                        select(String(e.target.value.split(/[,;\n]/).filter((n) => n.trim()).length || 1));
                      }}
                    />
                  </label>
                  <button className={s.primary} onClick={add}>
                    + Add friends
                  </button>
                </div>
              </section>
              <div className={s.line}>
                <h2 className={s.grow}>Greetings</h2>
                {!!changed.length && (
                  <button onClick={() => save(changed)}>Save changes ({changed.length})</button>
                )}
                {!!drafts.length && (
                  <button className={s.primary} onClick={() => save(drafts, true)}>
                    Publish all drafts ({drafts.length})
                  </button>
                )}
                {!!live.length && <button onClick={() => copy(live)}>Copy all links</button>}
              </div>
              {!rows.length && !busy && <p>Add your first friend above. A name is enough to get started.</p>}
              {rows.map((r) => (
                <section key={r.key}>
                  <small>
                    {r.published ? "● LIVE" : "○ DRAFT"} {r.dirty ? " · Unsaved changes" : ""}
                  </small>
                  <div className={s.line}>
                    <label className={s.grow}>
                      Name
                      <input
                        maxLength={80}
                        value={r.name}
                        onChange={(e) => patch(r.key, { name: e.target.value })}
                      />
                    </label>
                    <label>
                      Theme
                      <select
                        value={r.theme}
                        onChange={(e) => patch(r.key, { theme: e.target.value as Wish["theme"] })}
                      >
                        {Object.entries(themes).map(([k, v]) => (
                          <option value={k} key={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Tone
                      <select
                        value={r.tone}
                        onChange={(e) => patch(r.key, { tone: e.target.value as Wish["tone"] })}
                      >
                        {Object.entries(tones).map(([k, v]) => (
                          <option value={k} key={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    Personal message · optional
                    <textarea
                      rows={3}
                      maxLength={1500}
                      value={r.message}
                      placeholder={notes[r.tone]}
                      onChange={(e) => patch(r.key, { message: e.target.value })}
                    />
                  </label>
                  <div className={s.line}>
                    {r.photos.map((p, i) => (
                      <button
                        key={i}
                        aria-label={"Remove photo " + (i + 1)}
                        onClick={() => patch(r.key, { photos: r.photos.filter((_, j) => j !== i) })}
                      >
                        <img loading="lazy" src={p} alt="" /> ×
                      </button>
                    ))}
                    {r.photos.length < 3 && (
                      <label>
                        Photos ({r.photos.length}/3)
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            e.target.value = "";
                            if (files.length + r.photos.length > 3)
                              return say("Choose at most three photos per friend.");
                            run("Compressing…", async () => {
                              const photos = [...r.photos];
                              for (const file of files) photos.push(await compress(file));
                              patch(r.key, { photos });
                            });
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <div className={s.line}>
                    <button disabled={!r.name.trim()} onClick={() => show(r)}>
                      Preview
                    </button>
                    <button
                      onClick={() =>
                        run("Duplicating…", async () => {
                          const photos = await Promise.all(
                            r.photos.map(async (p) =>
                              p.startsWith("data:") ? p : compress(await (await fetch(p)).blob()),
                            ),
                          );
                          setRows([
                            {
                              ...r,
                              key: crypto.randomUUID(),
                              photos,
                              id: undefined,
                              token: undefined,
                              dirty: true,
                              published: false,
                            },
                            ...rows,
                          ]);
                          window.scrollTo(0, 0);
                        })
                      }
                    >
                      Duplicate
                    </button>
                    <button
                      onClick={() =>
                        run("Removing…", async () => {
                          if (!confirm("Delete this greeting and its photos?")) return;
                          if (r.id) await request("?id=" + r.id, { method: "DELETE" });
                          setRows(rows.filter((item) => item.key !== r.key));
                        })
                      }
                    >
                      Delete
                    </button>
                    {r.dirty && (
                      <button onClick={() => save([r])}>{r.published ? "Save edit" : "Save draft"}</button>
                    )}
                    {!r.published ? (
                      <button className={s.primary} onClick={() => save([r], true)}>
                        Generate link
                      </button>
                    ) : (
                      <>
                        <button onClick={() => save([r], false)}>Unpublish</button>
                        <button className={s.primary} onClick={() => copy([r])}>
                          Copy link
                        </button>
                        <a
                          href={
                            "https://wa.me/?text=" +
                            encodeURIComponent("Hey " + r.name + ", your 2027 update is ready! " + link(r))
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          WhatsApp ↗
                        </a>
                      </>
                    )}
                  </div>
                </section>
              ))}
            </fieldset>
          )}
        </div>
      </main>
      {preview && <Preview wish={preview} close={() => show(undefined)} />}
    </>
  );
}
