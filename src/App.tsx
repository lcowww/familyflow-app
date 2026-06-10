import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Baby,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Heart,
  Home,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Trees,
  TrendingUp,
} from "lucide-react";

const SUPABASE_URL = "https://heldchlrehvwivhgkhdd.supabase.co";
const SUPABASE_KEY = "sb_publishable_s3XZrMuw-WZ64znp17xPXA_A_hC5kOS";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const DEFAULT_FAMILY_ID = "wu-family-2026";
const NEWLINE = String.fromCharCode(10);

type EventItem = { id?: string; family_id?: string; title: string; date: string; type: string; assigned_to?: string; reminder?: string; created_at?: string };
type ShoppingItem = { id?: string; family_id?: string; name: string; category?: string; assigned_to?: string; urgent?: boolean; done?: boolean; created_at?: string };
type LifeLog = { id?: string; family_id?: string; title?: string; content?: string; mood?: string; date?: string; created_at?: string };
type PlaceItem = { id?: string; family_id?: string; name: string; category?: string; city?: string; date?: string; note?: string; created_at?: string };
type GrowthRecord = { id?: string; family_id?: string; date?: string; height_cm?: number | null; weight_kg?: number | null; reading_count?: number; outdoor_minutes?: number; note?: string; created_at?: string };
type ChildActivity = { id?: string; family_id?: string; date: string; category: string; project_name: string; target_amount: number; actual_amount: number; unit: string; note?: string; created_at?: string };
type FamilyMemory = { id?: string; family_id?: string; title: string; content?: string; location?: string; participants?: string; tags?: string; memory_date: string; created_at?: string };
type CalendarItem = EventItem & { source?: "event" | "waste" };

const members = ["妈妈", "爸爸", "崽崽", "阿嬷", "安公", "爷爷", "奶奶", "阿祖", "姨母婆", "全家"];
const learningCategories = ["中文", "英语", "德语", "数学", "大运动", "艺术类活动", "逻辑训练", "创造性活动"];
const weekNames = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const wasteStyles: Record<string, { label: string; color: string; bg: string; emoji: string }> = {
  Restabfall: { label: "Restmüll", color: "#27272a", bg: "#f4f4f5", emoji: "⚫" },
  Bioabfall: { label: "Bioabfall", color: "#166534", bg: "#dcfce7", emoji: "🟢" },
  Altpapier: { label: "Altpapier", color: "#1d4ed8", bg: "#dbeafe", emoji: "🔵" },
  Wertstoffe: { label: "Wertstoffe", color: "#a16207", bg: "#fef3c7", emoji: "🟡" },
  Tannenbaum: { label: "Tannenbäume", color: "#047857", bg: "#d1fae5", emoji: "🌲" },
};

function makeWaste(dates: string[], type: string, title: string, assignedTo = "全家"): CalendarItem[] {
  return dates.map((date) => ({ id: `${type}-${date}`, title, date, type, assigned_to: assignedTo, source: "waste" }));
}

const wasteItems: CalendarItem[] = [
  ...makeWaste(["2026-06-03","2026-06-17","2026-07-01","2026-07-15","2026-07-29","2026-08-12","2026-08-26","2026-09-09","2026-09-23","2026-10-07","2026-10-21","2026-11-04","2026-11-18","2026-12-02","2026-12-16","2026-12-30"], "Altpapier", "纸箱/纸垃圾 rausstellen"),
  ...makeWaste(["2026-06-06","2026-06-12","2026-06-19","2026-06-26","2026-07-03","2026-07-10","2026-07-17","2026-07-24","2026-07-31","2026-08-07","2026-08-14","2026-08-21","2026-08-28","2026-09-04","2026-09-11","2026-09-18","2026-09-25","2026-10-02","2026-10-09","2026-10-16","2026-10-23","2026-10-30","2026-11-06","2026-11-20","2026-12-04","2026-12-18"], "Bioabfall", "Bio Müll rausstellen", "妈妈"),
  ...makeWaste(["2026-06-08","2026-06-22","2026-07-06","2026-07-20","2026-08-03","2026-08-17","2026-08-31","2026-09-14","2026-09-28","2026-10-12","2026-10-26","2026-11-09","2026-11-23","2026-12-07","2026-12-19"], "Restabfall", "Restmüll rausstellen", "爸爸"),
  ...makeWaste(["2026-06-11","2026-06-25","2026-07-09","2026-07-23","2026-08-06","2026-08-20","2026-09-03","2026-09-17","2026-10-01","2026-10-15","2026-10-29","2026-11-12","2026-11-26","2026-12-10","2026-12-23"], "Wertstoffe", "黄袋/可回收 rausstellen", "爸爸"),
];

function today() { return new Date().toISOString().slice(0, 10); }
function dateOf(item: { date?: string; created_at?: string }) { return item.date || item.created_at?.slice(0, 10) || today(); }
function toDate(date: string) { return new Date(`${date}T00:00:00`); }
function toISO(date: Date) { return date.toISOString().slice(0, 10); }
function formatDate(date: string) { return toDate(date).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit", weekday: "short" }); }
function formatMonth(date: Date) { return date.toLocaleDateString("zh-CN", { year: "numeric", month: "long" }); }
function daysFromToday(date: string) { return Math.round((toDate(date).getTime() - toDate(today()).getTime()) / 86400000); }
function startOfWeek(date: Date) { const d = new Date(date); const day = d.getDay(); d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day)); return d; }
function addDays(date: Date, days: number) { const d = new Date(date); d.setDate(d.getDate() + days); return d; }
function addMonths(date: Date, months: number) { const d = new Date(date); d.setMonth(d.getMonth() + months); return d; }
function getMonthGrid(date: Date) { const first = new Date(date.getFullYear(), date.getMonth(), 1); const start = startOfWeek(first); return Array.from({ length: 42 }, (_, i) => addDays(start, i)); }
function sameMonth(a: Date, b: Date) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth(); }
function withFamily<T extends object>(item: T, familyId: string): T & { family_id: string } { return { ...item, family_id: familyId }; }

function getWeeklyActivitySummary(activities: ChildActivity[], baseDate: Date) {
  const start = startOfWeek(baseDate);
  const end = addDays(start, 6);
  const rows = activities.filter((x) => {
    const d = toDate(x.date);
    return d >= start && d <= end;
  });
  const grouped = new Map<string, { category: string; project_name: string; target: number; actual: number; unit: string }>();
  rows.forEach((x) => {
    const key = `${x.category}__${x.project_name}`;
    const old = grouped.get(key);
    if (old) {
      old.target += Number(x.target_amount) || 0;
      old.actual += Number(x.actual_amount) || 0;
    } else {
      grouped.set(key, {
        category: x.category,
        project_name: x.project_name,
        target: Number(x.target_amount) || 0,
        actual: Number(x.actual_amount) || 0,
        unit: x.unit || "次",
      });
    }
  });
  return Array.from(grouped.values()).sort((a, b) => a.category.localeCompare(b.category));
}

function buildReport(args: { events: EventItem[]; shopping: ShoppingItem[]; lifeLogs: LifeLog[]; places: PlaceItem[]; growth: GrowthRecord[]; activities: ChildActivity[]; memories: FamilyMemory[] }) {
  const recent = args.lifeLogs.slice(0, 5).map((x) => `- ${dateOf(x)} ${x.title || "生活记录"}: ${x.content || ""}`).join(NEWLINE);
  return [
    "家庭生活小结", "",
    `日程：${args.events.length} 条`,
    `采购未完成：${args.shopping.filter((x) => !x.done).length} 项`,
    `学习/运动记录：${args.activities.length} 条`,
    `生活记录：${args.lifeLogs.length} 条`,
    `家庭回忆：${args.memories.length} 条`,
    `地点记录：${args.places.length} 个`,
    `成长记录：${args.growth.length} 条`,
    "", "最近回忆：", recent || "暂无记录", "",
    "建议：继续记录学习、运动、家庭回忆、照片和地点，后面可以生成更完整的家庭月报。",
  ].join(NEWLINE);
}

function AppButton(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  const { active, style, ...rest } = props;
  return <button {...rest} style={{ border: "1px solid #d1d5db", borderRadius: 14, padding: "10px 14px", background: active ? "#111827" : "white", color: active ? "white" : "#111827", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, fontWeight: 600, ...style }} />;
}

function Card(props: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <div style={{ background: "rgba(255,255,255,0.92)", border: "1px solid rgba(226,232,240,0.9)", borderRadius: 24, padding: 18, boxShadow: "0 10px 30px rgba(15,23,42,0.06)", ...props.style }}>{props.children}</div>;
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #d1d5db", borderRadius: 14, padding: "10px 12px", fontSize: 14 }} />;
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ width: "100%", boxSizing: "border-box", border: "1px solid #d1d5db", borderRadius: 14, padding: "10px 12px", background: "white", fontSize: 14 }} />;
}

function SectionTitle({ icon: Icon, title }: { icon: any; title: string }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}><Icon size={20} /><h2 style={{ fontSize: 18, margin: 0, fontWeight: 800 }}>{title}</h2></div>;
}

function MemberBadge({ name }: { name?: string }) {
  return <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", borderRadius: 999, padding: "4px 8px", whiteSpace: "nowrap" }}>{name || "全家"}</span>;
}

function Chip({ item }: { item: CalendarItem }) {
  const waste = wasteStyles[item.type];
  const isWaste = item.source === "waste";
  return <div title={item.title} style={{ fontSize: 12, lineHeight: 1.3, borderRadius: 999, padding: "4px 8px", background: isWaste ? waste?.bg || "#f1f5f9" : "#ede9fe", color: isWaste ? waste?.color || "#334155" : "#6d28d9", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 4 }}>{isWaste ? `${waste?.emoji || "🗑"} ${waste?.label || item.type}` : item.title}</div>;
}

function Row({ title, sub, right, done, onClick }: { title: string; sub?: string; right?: string; done?: boolean; onClick?: () => void }) {
  return <div onClick={onClick} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: "1px solid #e5e7eb", borderRadius: 16, padding: 12, marginBottom: 10, background: done ? "#f0fdf4" : "white", cursor: onClick ? "pointer" : "default" }}><div><div style={{ fontWeight: 700, textDecoration: done ? "line-through" : "none" }}>{title}</div>{sub && <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>{sub}</div>}</div>{right && <MemberBadge name={right} />}</div>;
}

function FormGrid({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 14 }}>{children}</div>;
}

function ProgressBar({ value }: { value: number }) {
  const safe = Math.max(0, Math.min(100, value));
  return <div style={{ height: 9, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}><div style={{ width: `${safe}%`, height: "100%", background: "#111827", borderRadius: 999 }} /></div>;
}

function LearningDashboard({ activities, currentDate }: { activities: ChildActivity[]; currentDate: Date }) {
  const summary = getWeeklyActivitySummary(activities, currentDate);
  const byCategory = learningCategories.map((cat) => ({ category: cat, items: summary.filter((x) => x.category === cat) }));
  return <Card style={{ marginBottom: 16 }}>
    <SectionTitle icon={TrendingUp} title="本周学习 / 运动看板" />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
      {byCategory.map(({ category, items }) => (
        <div key={category} style={{ border: "1px solid #e5e7eb", borderRadius: 18, padding: 14, background: "white" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>{category}</h3>
          {items.length === 0 ? <p style={{ color: "#94a3b8", fontSize: 13 }}>暂无记录</p> : items.map((x) => {
            const percent = x.target > 0 ? Math.round((x.actual / x.target) * 100) : 0;
            return <div key={`${x.category}-${x.project_name}`} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, marginBottom: 6 }}>
                <strong>{x.project_name}</strong>
                <span style={{ color: "#64748b" }}>{x.actual}/{x.target}{x.unit} · {percent}%</span>
              </div>
              <ProgressBar value={percent} />
            </div>;
          })}
        </div>
      ))}
    </div>
  </Card>;
}

function MiniLineChart({ data, field, label, suffix }: { data: GrowthRecord[]; field: keyof GrowthRecord; label: string; suffix: string }) {
  const points = data.filter((x) => x[field] !== null && x[field] !== undefined).slice().sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  if (points.length === 0) return <p style={{ color: "#64748b" }}>暂无{label}数据。</p>;
  const values = points.map((x) => Number(x[field]) || 0);
  const min = Math.min(...values), max = Math.max(...values), range = max - min || 1;
  const line = points.map((x, index) => {
    const value = Number(x[field]) || 0;
    const px = points.length === 1 ? 50 : (index / (points.length - 1)) * 100;
    const py = 90 - ((value - min) / range) * 70;
    return `${px},${py}`;
  }).join(" ");
  const latest = points[points.length - 1];
  return <div><p style={{ marginTop: 0, color: "#64748b", fontSize: 13 }}>最新：{String(latest[field] ?? "-")}{suffix}</p><svg viewBox="0 0 100 100" style={{ width: "100%", height: 150, border: "1px solid #e5e7eb", borderRadius: 16 }}><polyline points={line} fill="none" stroke="#111827" strokeWidth="3" /></svg></div>;
}

function TodayTimeline({ items }: { items: CalendarItem[] }) {
  const hours = Array.from({ length: 15 }, (_, i) => i + 7);
  const todayList = items.filter((x) => dateOf(x) === today());

  function getHour(item: CalendarItem) {
    const timeMatch = item.title.match(/(\d{1,2}):(\d{2})/);
    if (!timeMatch) return null;
    const hour = Number(timeMatch[1]);
    if (hour < 7 || hour > 21) return null;
    return hour;
  }

  const allDay = todayList.filter((x) => getHour(x) === null);

  return <Card>
    <SectionTitle icon={Bell} title="今日时间轴 07:00–21:00" />
    {allDay.length > 0 && (
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 12, marginBottom: 14, background: "#fff" }}>
        <strong>全天 / 未设时间</strong>
        <div style={{ marginTop: 8 }}>{allDay.map((x) => <Chip key={x.id || `${x.title}-${x.date}`} item={x} />)}</div>
      </div>
    )}
    <div style={{ display: "grid", gap: 8 }}>
      {hours.map((hour) => {
        const hourItems = todayList.filter((x) => getHour(x) === hour);
        return <div key={hour} style={{ display: "grid", gridTemplateColumns: "72px 1fr", gap: 10, alignItems: "stretch" }}>
          <div style={{ color: "#64748b", fontSize: 13, paddingTop: 10, textAlign: "right" }}>{String(hour).padStart(2, "0")}:00</div>
          <div style={{ minHeight: 52, borderLeft: "2px solid #e5e7eb", paddingLeft: 12, paddingBottom: 8 }}>
            {hourItems.length === 0 ? <div style={{ height: 38, borderRadius: 14, background: "#f8fafc" }} /> : hourItems.map((x) => (
              <div key={x.id || `${x.title}-${x.date}`} style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 10, background: "white", marginBottom: 8 }}>
                <strong>{x.title}</strong>
                <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>{x.type} · {x.assigned_to || "全家"}</div>
              </div>
            ))}
          </div>
        </div>;
      })}
    </div>
  </Card>;
}

function CalendarBoard({ items, currentDate, setCurrentDate }: { items: CalendarItem[]; currentDate: Date; setCurrentDate: (date: Date) => void }) {
  const [view, setView] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState(today());
  const days = view === "month" ? getMonthGrid(currentDate) : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(currentDate), i));
  const selectedItems = items.filter((x) => dateOf(x) === selectedDate);

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <AppButton onClick={() => setCurrentDate(view === "month" ? addMonths(currentDate, -1) : addDays(currentDate, -7))}><ChevronLeft size={16} /></AppButton>
        <div style={{ fontWeight: 800, fontSize: 18, minWidth: 120, textAlign: "center" }}>{formatMonth(currentDate)}</div>
        <AppButton onClick={() => setCurrentDate(view === "month" ? addMonths(currentDate, 1) : addDays(currentDate, 7))}><ChevronRight size={16} /></AppButton>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <AppButton active={view === "week"} onClick={() => setView("week")}>周视图</AppButton>
        <AppButton active={view === "month"} onClick={() => setView("month")}>月视图</AppButton>
        <AppButton onClick={() => setCurrentDate(toDate(today()))}>回到今天</AppButton>
      </div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 8 }}>{weekNames.map((d) => <div key={d} style={{ textAlign: "center", color: "#64748b", fontSize: 13, fontWeight: 700 }}>{d}</div>)}</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
      {days.map((day) => {
        const iso = toISO(day);
        const dayItems = items.filter((x) => dateOf(x) === iso);
        const active = iso === selectedDate;
        const muted = view === "month" && !sameMonth(day, currentDate);
        return <div key={iso} onClick={() => setSelectedDate(iso)} style={{ minHeight: view === "month" ? 112 : 180, border: active ? "2px solid #111827" : "1px solid #e5e7eb", borderRadius: 18, padding: 10, background: muted ? "#f8fafc" : "white", opacity: muted ? 0.55 : 1, cursor: "pointer", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><strong style={{ fontSize: 14 }}>{day.getDate()}</strong>{iso === today() && <span style={{ fontSize: 11, color: "#2563eb", fontWeight: 800 }}>今天</span>}</div>
          {dayItems.slice(0, view === "month" ? 3 : 8).map((item) => <Chip key={item.id || `${item.title}-${item.date}`} item={item} />)}
        </div>;
      })}
    </div>
    <Card style={{ marginTop: 16, boxShadow: "none" }}>
      <SectionTitle icon={CalendarDays} title={`${formatDate(selectedDate)} 详细事项`} />
      {selectedItems.length === 0 ? <p style={{ color: "#64748b" }}>这一天暂无事项。</p> : selectedItems.map((x) => <Row key={x.id || `${x.title}-${x.date}`} title={x.title} sub={`${x.source === "waste" ? "垃圾" : "日程"} · ${x.type}`} right={x.assigned_to} />)}
    </Card>
  </div>;
}

function WasteBoard({ currentDate, setCurrentDate }: { currentDate: Date; setCurrentDate: (date: Date) => void }) {
  const monthDays = getMonthGrid(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(currentDate), i));
  const weekWaste = wasteItems.filter((x) => weekDays.some((d) => toISO(d) === x.date));

  return <div style={{ display: "grid", gap: 16 }}>
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <SectionTitle icon={Trash2} title="本周垃圾看板" />
        <div style={{ display: "flex", gap: 8 }}><AppButton onClick={() => setCurrentDate(addDays(currentDate, -7))}><ChevronLeft size={16} /></AppButton><AppButton onClick={() => setCurrentDate(toDate(today()))}>本周</AppButton><AppButton onClick={() => setCurrentDate(addDays(currentDate, 7))}><ChevronRight size={16} /></AppButton></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
        {weekDays.map((d) => {
          const iso = toISO(d);
          const items = weekWaste.filter((x) => x.date === iso);
          return <div key={iso} style={{ border: "1px solid #e5e7eb", borderRadius: 18, padding: 12, background: "white", minHeight: 110 }}><strong>{formatDate(iso)}</strong>{items.length === 0 ? <p style={{ color: "#94a3b8", fontSize: 13 }}>无</p> : items.map((x) => <Chip key={x.id} item={x} />)}</div>;
        })}
      </div>
    </Card>
    <Card>
      <SectionTitle icon={CalendarDays} title={`垃圾月历 · ${formatMonth(currentDate)}`} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 8 }}>{weekNames.map((d) => <div key={d} style={{ textAlign: "center", color: "#64748b", fontSize: 13, fontWeight: 700 }}>{d}</div>)}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
        {monthDays.map((day) => {
          const iso = toISO(day);
          const items = wasteItems.filter((x) => x.date === iso);
          const muted = !sameMonth(day, currentDate);
          return <div key={iso} style={{ minHeight: 95, border: "1px solid #e5e7eb", borderRadius: 16, padding: 9, background: muted ? "#f8fafc" : "white", opacity: muted ? 0.45 : 1 }}><strong style={{ fontSize: 13 }}>{day.getDate()}</strong>{items.map((x) => <Chip key={x.id} item={x} />)}</div>;
        })}
      </div>
    </Card>
  </div>;
}

function App() {
  const [tab, setTab] = useState("home");
  const [message, setMessage] = useState("未同步");
  const [loading, setLoading] = useState(false);
  const [familyId, setFamilyId] = useState(localStorage.getItem("familyflow_family_id") || DEFAULT_FAMILY_ID);
  const [familyInput, setFamilyInput] = useState(localStorage.getItem("familyflow_family_id") || DEFAULT_FAMILY_ID);
  const [email, setEmail] = useState(localStorage.getItem("familyflow_user") || "family@example.com");

  const [events, setEvents] = useState<EventItem[]>([]);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [lifeLogs, setLifeLogs] = useState<LifeLog[]>([]);
  const [memories, setMemories] = useState<FamilyMemory[]>([]);
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [growth, setGrowth] = useState<GrowthRecord[]>([]);
  const [activities, setActivities] = useState<ChildActivity[]>([]);
  const [calendarDate, setCalendarDate] = useState(toDate(today()));

  const [eventForm, setEventForm] = useState<EventItem>({ title: "", date: today(), type: "Termin", assigned_to: "妈妈", reminder: "提前1天" });
  const [shoppingForm, setShoppingForm] = useState({ name: "", category: "食品", assigned_to: "全家", urgent: false });
  const [activityForm, setActivityForm] = useState<ChildActivity>({ date: today(), category: "英语", project_name: "", target_amount: 5, actual_amount: 0, unit: "本", note: "" });
  const [lifeForm, setLifeForm] = useState<LifeLog>({ title: "", content: "", mood: "开心", date: today() });
  const [memoryForm, setMemoryForm] = useState<FamilyMemory>({ title: "", content: "", location: "", participants: "", tags: "", memory_date: today() });
  const [placeForm, setPlaceForm] = useState<PlaceItem>({ name: "", category: "公园", city: "Wiesbaden", date: today(), note: "" });
  const [growthForm, setGrowthForm] = useState({ date: today(), height_cm: "", weight_kg: "", reading_count: "", outdoor_minutes: "" });

  async function loadData(activeFamilyId = familyId) {
    setLoading(true);
    const [a, b, d, e, f, g, h] = await Promise.all([
      supabase.from("family_events").select("*").eq("family_id", activeFamilyId).order("date", { ascending: true }),
      supabase.from("shopping_items").select("*").eq("family_id", activeFamilyId).order("created_at", { ascending: false }),
      supabase.from("life_logs").select("*").eq("family_id", activeFamilyId).order("date", { ascending: false }),
      supabase.from("family_places").select("*").eq("family_id", activeFamilyId).order("date", { ascending: false }),
      supabase.from("growth_records").select("*").eq("family_id", activeFamilyId).order("date", { ascending: false }),
      supabase.from("child_activity_logs").select("*").eq("family_id", activeFamilyId).order("date", { ascending: false }),
      supabase.from("family_memories").select("*").eq("family_id", activeFamilyId).order("memory_date", { ascending: false }),
    ]);

    if (a.error || b.error || d.error || e.error || f.error || g.error || h.error) {
      setMessage(a.error?.message || b.error?.message || d.error?.message || e.error?.message || f.error?.message || g.error?.message || h.error?.message || "同步失败");
    } else {
      setEvents(a.data || []);
      setShopping(b.data || []);
      setLifeLogs(d.data || []);
      setPlaces(e.data || []);
      setGrowth(f.data || []);
      setActivities(g.data || []);
      setMemories(h.data || []);
      setMessage(`已同步：${activeFamilyId}`);
    }

    setLoading(false);
  }

  useEffect(() => { loadData(familyId); }, []);

  function enterFamily() {
    const next = familyInput.trim() || DEFAULT_FAMILY_ID;
    localStorage.setItem("familyflow_user", email);
    localStorage.setItem("familyflow_family_id", next);
    setFamilyId(next);
    loadData(next);
  }

  async function addEvent() {
    if (!eventForm.title.trim()) return;
    const { data, error } = await supabase.from("family_events").insert(withFamily(eventForm, familyId)).select().single();
    if (!error && data) setEvents((prev) => [...prev, data]);
    setMessage(error ? error.message : "日程已保存");
    setEventForm({ title: "", date: today(), type: "Termin", assigned_to: "妈妈", reminder: "提前1天" });
  }

  async function addShopping() {
    if (!shoppingForm.name.trim()) return;
    const { data, error } = await supabase.from("shopping_items").insert(withFamily({ ...shoppingForm, done: false }, familyId)).select().single();
    if (!error && data) setShopping((prev) => [data, ...prev]);
    setMessage(error ? error.message : "采购已保存");
    setShoppingForm({ name: "", category: "食品", assigned_to: "全家", urgent: false });
  }

  async function deleteShopping(item: ShoppingItem) {
    if (!item.id) return;
    const { error } = await supabase.from("shopping_items").delete().eq("id", item.id);
    if (error) {
      setMessage(`删除失败：${error.message}`);
      return;
    }
    setShopping((prev) => prev.filter((x) => x.id !== item.id));
    setMessage("采购已删除");
  }

  async function toggleShopping(item: ShoppingItem) {
    const { data } = await supabase.from("shopping_items").update({ done: !item.done }).eq("id", item.id).select().single();
    if (data) setShopping((prev) => prev.map((x) => (x.id === item.id ? data : x)));
  }

  async function addActivity() {
    if (!activityForm.project_name.trim()) return;
    const item = { ...activityForm, target_amount: Number(activityForm.target_amount) || 0, actual_amount: Number(activityForm.actual_amount) || 0 };
    const { data, error } = await supabase.from("child_activity_logs").insert(withFamily(item, familyId)).select().single();
    if (!error && data) setActivities((prev) => [data, ...prev]);
    setMessage(error ? error.message : "学习/运动记录已保存");
    setActivityForm({ date: today(), category: activityForm.category, project_name: "", target_amount: 5, actual_amount: 0, unit: activityForm.unit, note: "" });
  }

  async function addLifeLog() {
    if (!lifeForm.title?.trim() && !lifeForm.content?.trim()) return;
    const { data, error } = await supabase.from("life_logs").insert(withFamily(lifeForm, familyId)).select().single();
    if (!error && data) setLifeLogs((prev) => [data, ...prev]);
    setMessage(error ? error.message : "生活记录已保存");
    setLifeForm({ title: "", content: "", mood: "开心", date: today() });
  }

  async function addMemory() {
    if (!memoryForm.title.trim()) return;
    const { data, error } = await supabase.from("family_memories").insert(withFamily(memoryForm, familyId)).select().single();
    if (!error && data) setMemories((prev) => [data, ...prev]);
    setMessage(error ? error.message : "家庭回忆已保存");
    setMemoryForm({ title: "", content: "", location: "", participants: "", tags: "", memory_date: today() });
  }

  async function addPlace() {
    if (!placeForm.name.trim()) return;
    const { data, error } = await supabase.from("family_places").insert(withFamily(placeForm, familyId)).select().single();
    if (!error && data) setPlaces((prev) => [data, ...prev]);
    setMessage(error ? error.message : "地点已保存");
    setPlaceForm({ name: "", category: "公园", city: "Wiesbaden", date: today(), note: "" });
  }

  async function addGrowth() {
    const item = { date: growthForm.date, height_cm: Number(growthForm.height_cm) || null, weight_kg: Number(growthForm.weight_kg) || null, reading_count: Number(growthForm.reading_count) || 0, outdoor_minutes: Number(growthForm.outdoor_minutes) || 0 };
    const { data, error } = await supabase.from("growth_records").insert(withFamily(item, familyId)).select().single();
    if (!error && data) setGrowth((prev) => [data, ...prev]);
    setMessage(error ? error.message : "成长记录已保存");
    setGrowthForm({ date: today(), height_cm: "", weight_kg: "", reading_count: "", outdoor_minutes: "" });
  }

  const calendarItems: CalendarItem[] = useMemo(() => [...events.map((x) => ({ ...x, source: "event" as const })), ...wasteItems], [events]);
  const todayItems = calendarItems.filter((x) => dateOf(x) === today());
  const nextWaste = wasteItems.filter((x) => daysFromToday(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const report = buildReport({ events, shopping, lifeLogs, places, growth, activities, memories });

  const nav = [
    { id: "home", label: "首页", icon: Home },
    { id: "calendar", label: "日历", icon: CalendarDays },
    { id: "waste", label: "垃圾", icon: Trash2 },
    { id: "shopping", label: "采购", icon: ShoppingCart },
    { id: "child", label: "崽崽", icon: Baby },
    { id: "life", label: "生活", icon: Heart },
    { id: "memory", label: "家庭回忆", icon: Heart },
    { id: "map", label: "地图", icon: MapPin },
    { id: "growth", label: "成长", icon: TrendingUp },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)", color: "#111827", padding: 32, fontFamily: "Inter, Arial, sans-serif" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
          <div><h1 style={{ fontSize: 30, margin: 0, fontWeight: 800 }}>FamilyFlow 小家管家</h1><p style={{ color: "#64748b", fontSize: 14, marginTop: 8 }}>共享日程 · 家庭采购 · 崽崽成长 · 家庭回忆</p></div>
          <AppButton onClick={() => loadData(familyId)}><RefreshCw size={16} /> {loading ? "同步中" : "刷新"}</AppButton>
        </header>

        <Card style={{ marginBottom: 20 }}>
          <SectionTitle icon={Cloud} title="家庭空间" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12 }}>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="家庭邮箱" />
            <Input value={familyInput} onChange={(e) => setFamilyInput(e.target.value)} placeholder="家庭码，比如 wu-family-2026" />
            <AppButton onClick={enterFamily}>进入同步</AppButton>
          </div>
          <p style={{ color: "#64748b", fontSize: 13 }}>{message} · 当前家庭码：{familyId}</p>
        </Card>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 10, marginBottom: 18 }}>
          {nav.map((item) => { const Icon = item.icon; return <AppButton key={item.id} active={tab === item.id} onClick={() => setTab(item.id)}><Icon size={16} /> {item.label}</AppButton>; })}
        </div>

        {tab === "home" && <div style={{ display: "grid", gap: 16 }}>
          <TodayTimeline items={calendarItems} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <Card><p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>今日事项</p><h2>{todayItems.length}</h2></Card>
            <Card><p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>未完成采购</p><h2>{shopping.filter((x) => !x.done).length}</h2></Card>
            <Card><p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>本周学习/运动</p><h2>{getWeeklyActivitySummary(activities, calendarDate).length}</h2></Card>
            <Card><p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>家庭回忆</p><h2>{memories.length}</h2></Card>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
            <Card><SectionTitle icon={Bell} title="今日提醒" />{todayItems.length === 0 ? <p style={{ color: "#64748b" }}>今天暂无事项。</p> : todayItems.map((x) => <Row key={x.id} title={x.title} sub={`${formatDate(dateOf(x))} · ${x.type}`} right={x.assigned_to} />)}</Card>
            <Card><SectionTitle icon={Trash2} title="下一批垃圾" />{nextWaste.map((x) => <Row key={x.id} title={x.title} sub={`${formatDate(x.date)} · ${x.type}`} right={x.assigned_to} />)}</Card>
          </div>
          <LearningDashboard activities={activities} currentDate={calendarDate} />
        </div>}

        {tab === "calendar" && <Card><SectionTitle icon={CalendarDays} title="共享日历" /><FormGrid><Input value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="日程标题，如 09:30 Kita Termin" /><Input type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} /><Select value={eventForm.type} onChange={(e) => setEventForm({ ...eventForm, type: e.target.value })}><option>Termin</option><option>账单</option><option>出差</option><option>出去玩</option><option>其他</option><option>Kita</option></Select><Select value={eventForm.assigned_to} onChange={(e) => setEventForm({ ...eventForm, assigned_to: e.target.value })}>{members.map((m) => <option key={m}>{m}</option>)}</Select><AppButton onClick={addEvent}><Plus size={16} /> 新增</AppButton></FormGrid><CalendarBoard items={calendarItems} currentDate={calendarDate} setCurrentDate={setCalendarDate} /></Card>}

        {tab === "waste" && <WasteBoard currentDate={calendarDate} setCurrentDate={setCalendarDate} />}

        {tab === "shopping" && <Card><SectionTitle icon={ShoppingCart} title="家庭采购" /><FormGrid><Input value={shoppingForm.name} onChange={(e) => setShoppingForm({ ...shoppingForm, name: e.target.value })} placeholder="采购物品" /><Select value={shoppingForm.category} onChange={(e) => setShoppingForm({ ...shoppingForm, category: e.target.value })}><option>食品</option><option>宝宝用品</option><option>日用品</option><option>药品</option><option>家居</option></Select><Select value={shoppingForm.assigned_to} onChange={(e) => setShoppingForm({ ...shoppingForm, assigned_to: e.target.value })}>{members.map((m) => <option key={m}>{m}</option>)}</Select><AppButton onClick={addShopping}><Plus size={16} /> 新增</AppButton></FormGrid>{shopping.map((x) => <div key={x.id} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}><Row title={x.name} sub={`${x.category || ""}${x.urgent ? " · 急需" : ""}`} right={x.assigned_to} done={x.done} onClick={() => toggleShopping(x)} /><AppButton onClick={() => deleteShopping(x)} style={{ color: "#b91c1c", borderColor: "#fecaca" }}>删除</AppButton></div>)}</Card>}

        {tab === "child" && <div><LearningDashboard activities={activities} currentDate={calendarDate} /><Card><SectionTitle icon={Baby} title="崽崽学习 / 运动任务" /><FormGrid><Input type="date" value={activityForm.date} onChange={(e) => setActivityForm({ ...activityForm, date: e.target.value })} /><Select value={activityForm.category} onChange={(e) => setActivityForm({ ...activityForm, category: e.target.value })}>{learningCategories.map((x) => <option key={x}>{x}</option>)}</Select><Input value={activityForm.project_name} onChange={(e) => setActivityForm({ ...activityForm, project_name: e.target.value })} placeholder="项目名称，如 Raz AA / 德语绘本 / 骑车" /><Input type="number" value={activityForm.target_amount} onChange={(e) => setActivityForm({ ...activityForm, target_amount: Number(e.target.value) })} placeholder="目标量" /><Input type="number" value={activityForm.actual_amount} onChange={(e) => setActivityForm({ ...activityForm, actual_amount: Number(e.target.value) })} placeholder="完成量" /><Select value={activityForm.unit} onChange={(e) => setActivityForm({ ...activityForm, unit: e.target.value })}><option>本</option><option>分钟</option><option>次</option><option>页</option><option>题</option></Select><AppButton onClick={addActivity}><Plus size={16} /> 新增记录</AppButton></FormGrid>{activities.slice(0, 20).map((x) => <Row key={x.id} title={`${x.category} · ${x.project_name}`} sub={`${formatDate(x.date)} · 完成 ${x.actual_amount}/${x.target_amount}${x.unit}`} />)}</Card></div>}

        {tab === "life" && <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}><Card><SectionTitle icon={Heart} title="生活记录" /><FormGrid><Input value={lifeForm.title || ""} onChange={(e) => setLifeForm({ ...lifeForm, title: e.target.value })} placeholder="标题" /><Input value={lifeForm.content || ""} onChange={(e) => setLifeForm({ ...lifeForm, content: e.target.value })} placeholder="记录一句话" /><Input type="date" value={lifeForm.date || today()} onChange={(e) => setLifeForm({ ...lifeForm, date: e.target.value })} /><AppButton onClick={addLifeLog}><Plus size={16} /> 新增</AppButton></FormGrid>{lifeLogs.map((x) => <Row key={x.id} title={x.title || "生活记录"} sub={`${formatDate(dateOf(x))} · ${x.content || ""}`} right={x.mood} />)}</Card><Card><SectionTitle icon={Heart} title="自动报告" /><pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 13, lineHeight: 1.6 }}>{report}</pre></Card></div>}

        {tab === "memory" && <Card><SectionTitle icon={Heart} title="家庭回忆" /><FormGrid><Input value={memoryForm.title} onChange={(e) => setMemoryForm({ ...memoryForm, title: e.target.value })} placeholder="标题，如 法兰克福动物园" /><Input value={memoryForm.location || ""} onChange={(e) => setMemoryForm({ ...memoryForm, location: e.target.value })} placeholder="地点" /><Input value={memoryForm.participants || ""} onChange={(e) => setMemoryForm({ ...memoryForm, participants: e.target.value })} placeholder="成员，如 爸爸,妈妈,崽崽" /><Input value={memoryForm.tags || ""} onChange={(e) => setMemoryForm({ ...memoryForm, tags: e.target.value })} placeholder="标签，如 动物园,户外" /><Input type="date" value={memoryForm.memory_date} onChange={(e) => setMemoryForm({ ...memoryForm, memory_date: e.target.value })} /></FormGrid><Input value={memoryForm.content || ""} onChange={(e) => setMemoryForm({ ...memoryForm, content: e.target.value })} placeholder="回忆内容" /><div style={{ marginTop: 12 }}><AppButton onClick={addMemory}><Plus size={16} /> 保存回忆</AppButton></div><div style={{ marginTop: 20 }}>{memories.map((m) => <Row key={m.id} title={m.title} sub={`${m.memory_date} · ${m.location || ""} · ${m.participants || ""} · ${m.tags || ""}`} />)}</div></Card>}

        {tab === "map" && <Card><SectionTitle icon={MapPin} title="家庭地图 / 去过的地方" /><FormGrid><Input value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} placeholder="地点名" /><Input value={placeForm.city || ""} onChange={(e) => setPlaceForm({ ...placeForm, city: e.target.value })} placeholder="城市" /><Select value={placeForm.category} onChange={(e) => setPlaceForm({ ...placeForm, category: e.target.value })}><option>公园</option><option>游乐场</option><option>动物园</option><option>旅行</option><option>餐厅</option><option>其他</option></Select><AppButton onClick={addPlace}><Plus size={16} /> 新增</AppButton></FormGrid>{places.map((x) => <Row key={x.id} title={x.name} sub={`${x.city || ""} · ${x.category || ""} · ${formatDate(dateOf(x))}`} />)}</Card>}

        {tab === "growth" && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}><Card style={{ gridColumn: "1 / -1" }}><SectionTitle icon={TrendingUp} title="宝宝成长曲线" /><FormGrid><Input type="date" value={growthForm.date} onChange={(e) => setGrowthForm({ ...growthForm, date: e.target.value })} /><Input value={growthForm.height_cm} onChange={(e) => setGrowthForm({ ...growthForm, height_cm: e.target.value })} placeholder="身高 cm" /><Input value={growthForm.weight_kg} onChange={(e) => setGrowthForm({ ...growthForm, weight_kg: e.target.value })} placeholder="体重 kg" /><Input value={growthForm.reading_count} onChange={(e) => setGrowthForm({ ...growthForm, reading_count: e.target.value })} placeholder="阅读本数" /><Input value={growthForm.outdoor_minutes} onChange={(e) => setGrowthForm({ ...growthForm, outdoor_minutes: e.target.value })} placeholder="户外分钟" /><AppButton onClick={addGrowth}><Plus size={16} /> 新增</AppButton></FormGrid></Card><Card><SectionTitle icon={TrendingUp} title="身高" /><MiniLineChart data={growth} field="height_cm" label="身高" suffix="cm" /></Card><Card><SectionTitle icon={TrendingUp} title="体重" /><MiniLineChart data={growth} field="weight_kg" label="体重" suffix="kg" /></Card><Card><SectionTitle icon={BookOpen} title="阅读" /><MiniLineChart data={growth} field="reading_count" label="阅读" suffix="本" /></Card><Card><SectionTitle icon={Trees} title="户外" /><MiniLineChart data={growth} field="outdoor_minutes" label="户外" suffix="分钟" /></Card></div>}
      </div>
    </div>
  );
}

export default App;