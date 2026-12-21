import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { rollDiceExpr } from "../convex/lib/tableDice";

type AnyDoc = Record<string, any>;
type Visibility = "public" | "gm" | "secret";
const VIS: { key: Visibility; label: string; hint: string }[] = [
  { key: "public", label: "公開", hint: "全團都看得到" },
  { key: "gm", label: "私密", hint: "只有你和 GM" },
  { key: "secret", label: "秘密", hint: "只有你自己（暗骰）" },
];
const visLabel = (v: string) => VIS.find((x) => x.key === v)?.label ?? v;
const fmtTime = (ts: number) => new Intl.DateTimeFormat("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(ts));

function secureFace(faces: number): number {
  const buf = new Uint32Array(1);
  const limit = 4294967296 - (4294967296 % faces);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return (buf[0] % faces) + 1;
}

/** Backend-first rollout guard: if the table functions are not deployed yet,
 * show an explicit pending state instead of crashing the whole vault. */
export class TableBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="campaign-table-pending" role="status">
      <strong>跑團桌尚未啟用</strong>
      <p>聊天、骰子與戰利品分配需要新版後端先部署；角色分享與 DM 團員角色不受影響。若後端剛部署完成，稍等片刻再重新檢查。</p>
      <button type="button" onClick={() => this.setState({ failed: false })}>重新檢查</button>
    </div>;
  }
}

export function CampaignTable({ campaignId, isGm }: { campaignId: string; isGm: boolean }) {
  const messages = useQuery(anyApi.table.listMessages, { campaignId }) as AnyDoc[] | undefined;
  const loot = useQuery(anyApi.table.listLoot, { campaignId }) as AnyDoc[] | undefined;
  const members = useQuery(anyApi.table.members, { campaignId }) as AnyDoc[] | undefined;
  const postMessage = useMutation(anyApi.table.postMessage);
  const postDice = useMutation(anyApi.table.postDice);
  const addLoot = useMutation(anyApi.table.addLoot);
  const assignLoot = useMutation(anyApi.table.assignLoot);
  const removeLoot = useMutation(anyApi.table.removeLoot);
  const [vis, setVis] = useState<Visibility>("public");
  const [text, setText] = useState("");
  const [expr, setExpr] = useState("1d20");
  const [label, setLabel] = useState("");
  const [lootName, setLootName] = useState("");
  const [lootNote, setLootNote] = useState("");
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [diceOpen, setDiceOpen] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const count = messages?.length ?? 0;
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [count]);

  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    if (!online) { setError("目前離線，尚未送出；草稿保留在本頁，恢復連線後再送出。"); return; }
    setBusy(true); setError("");
    try { await fn(); }
    catch { setError("送出失敗，請確認連線後再試一次；輸入內容保留在本頁，不會遺失。"); }
    finally { setBusy(false); }
  };
  const sendDisabled = busy || !online;
  const sendChat = () => run(async () => {
    if (!text.trim()) return;
    await postMessage({ campaignId, text: text.trim(), visibility: vis });
    setText("");
  });
  const sendDice = (raw: string) => run(async () => {
    let roll;
    try { roll = rollDiceExpr(raw, secureFace); }
    catch { setError("骰式格式不正確，例如 1d20+5、2d6、2d20kh1（優勢）。"); return; }
    await postDice({ campaignId, visibility: vis, label: label.trim(), ...roll });
  });

  return <div className="campaign-table">
    {!online && <p role="status" className="campaign-table-offline">目前離線：可以繼續閱讀已載入的紀錄並編輯草稿，送出與擲骰會在恢復連線後才可使用。</p>}
    <section className="campaign-table-chat" aria-label="跑團聊天與擲骰紀錄">
      <h5>聊天與擲骰</h5>
      <div className="campaign-table-log" ref={logRef} aria-live="polite">
        {messages === undefined ? <p role="status">讀取跑團桌…</p>
          : messages.length === 0 ? <p className="empty">還沒有訊息。公開骰全團可見；私密只有你和 GM；秘密只有你自己。</p>
          : <>{messages.length >= 200 && <p className="empty">最多顯示最近 200 則你可見的訊息；更早的紀錄不在此視窗。</p>}{messages.map((m) => <article key={String(m.id)} className={`campaign-table-msg vis-${m.visibility}${m.mine ? " mine" : ""}`}>
              <header><strong>{m.authorLabel}</strong>
                <span className={`vis-badge vis-${m.visibility}`}>{visLabel(m.visibility)}</span>
                <time>{fmtTime(Number(m.createdAt))}</time></header>
              {m.kind === "dice"
                ? <p className="campaign-table-dice">{m.label ? `${m.label}・` : ""}{m.expr}（{m.detail}）＝ <strong>{m.total}</strong></p>
                : <p>{m.text}</p>}
            </article>)}</>}
      </div>
      <div className="campaign-table-vis" role="group" aria-label="送出範圍">
        {VIS.map((x) => <button key={x.key} type="button" aria-pressed={vis === x.key}
          className={vis === x.key ? "vis-on" : ""} onClick={() => setVis(x.key)}
          title={x.hint}>{x.label}</button>)}
        <small>{VIS.find((x) => x.key === vis)?.hint}；聊天與擲骰共用這個範圍，每則都會標示，不會混在一起。</small>
      </div>
      <form className="campaign-table-send" onSubmit={(e) => { e.preventDefault(); void sendChat(); }}>
        <input value={text} maxLength={1000} onChange={(e) => setText(e.target.value)}
          placeholder="輸入訊息…" aria-label="聊天訊息" autoComplete="off" />
        <button type="submit" disabled={sendDisabled || !text.trim()}>送出</button>
      </form>
      <button type="button" className="campaign-table-dice-toggle" aria-expanded={diceOpen}
        aria-controls="campaign-table-dice" onClick={() => setDiceOpen((v) => !v)}>
        {diceOpen ? "收合骰子" : "擲骰"}
      </button>
      <div id="campaign-table-dice" className="campaign-table-dice-drawer" hidden={!diceOpen}>
        <div className="campaign-table-quick" role="group" aria-label="快速擲骰">
          {[4, 6, 8, 10, 12, 20, 100].map((n) => <button key={n} type="button" disabled={sendDisabled}
            onClick={() => void sendDice(`1d${n}`)}>D{n}</button>)}
          <button type="button" disabled={sendDisabled} onClick={() => void sendDice("2d20kh1")}>優勢</button>
          <button type="button" disabled={sendDisabled} onClick={() => void sendDice("2d20kl1")}>劣勢</button>
        </div>
        <form className="campaign-table-send" onSubmit={(e) => { e.preventDefault(); void sendDice(expr); }}>
          <input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)}
            placeholder="檢定名稱（可空）" aria-label="擲骰名稱" autoComplete="off" />
          <input value={expr} maxLength={20} onChange={(e) => setExpr(e.target.value)}
            placeholder="1d20+5" aria-label="骰式" autoComplete="off" />
          <button type="submit" disabled={sendDisabled}>擲</button>
        </form>
        <small>骰子在你的裝置產生，伺服器會核對骰面與總和一致才記錄。</small>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </section>
    <section className="campaign-table-loot" aria-label="團隊戰利品分配">
      <h5>團隊戰利品</h5>
      {loot === undefined ? <p role="status">讀取戰利品…</p>
        : loot.length === 0 ? <p className="empty">尚未登記戰利品。{isGm ? "在下方新增後分配給團員。" : "由 GM 登記與分配。"}</p>
        : <ul className="campaign-loot-list">{loot.map((item) => <li key={String(item.id)}>
            <div><strong>{item.name}</strong>{item.note ? <small>{item.note}</small> : null}
              <small>{item.assigneeId ? `已分配給 ${item.assigneeLabel}` : "未分配"}</small></div>
            {isGm && <div className="actions">
              <select aria-label={`分配 ${item.name}`} value={item.assigneeId ? String(item.assigneeId) : ""}
                disabled={sendDisabled || members === undefined}
                onChange={(e) => void run(() => assignLoot({ campaignId, lootId: item.id, assigneeId: e.target.value || null }))}>
                <option value="">未分配</option>
                {(members ?? []).map((m) => <option key={String(m.userId)} value={String(m.userId)}>{m.label}{m.isGm ? "（GM）" : ""}</option>)}
              </select>
              <button type="button" className="danger" disabled={sendDisabled}
                onClick={() => { if (confirm(`移除戰利品「${item.name}」？`)) void run(() => removeLoot({ campaignId, lootId: item.id })); }}>移除</button>
            </div>}
          </li>)}</ul>}
      {isGm && members === undefined && loot !== undefined && <p role="status" className="empty">讀取團員名單中，名單載入後才能分配戰利品。</p>}
      {isGm && <form className="campaign-table-send" onSubmit={(e) => {
          e.preventDefault();
          void run(async () => { if (!lootName.trim()) return; await addLoot({ campaignId, name: lootName.trim(), note: lootNote.trim() }); setLootName(""); setLootNote(""); });
        }}>
        <input value={lootName} maxLength={120} onChange={(e) => setLootName(e.target.value)}
          placeholder="新增戰利品名稱" aria-label="戰利品名稱" autoComplete="off" />
        <input value={lootNote} maxLength={300} onChange={(e) => setLootNote(e.target.value)}
          placeholder="備註（可空）" aria-label="戰利品備註" autoComplete="off" />
        <button type="submit" disabled={sendDisabled || !lootName.trim()}>新增</button>
      </form>}
      <small>分配只記錄歸屬，不會自動改寫角色背包；領到的玩家請自行登記入庫。</small>
    </section>
  </div>;
}
