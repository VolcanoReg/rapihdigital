/**
 * RapihDigital – Hybrid Database Helper
 *
 * Primary: Supabase (PostgreSQL) when NEXT_PUBLIC_SUPABASE_URL is set
 * Fallback: Server-side fs-based db.json file
 *
 * Manages: orders, users, admins, event logs.
 */

import { supabase } from "./supabase";

/* ─── Types ─────────────────────────────────────────────── */

export type OrderStatus = "pending" | "paid" | "failed" | "canceled" | "expired";

export interface Order {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  package_key: string;
  package_name: string;
  amount: number;
  scheduled_date: string | null;
  scheduled_time: string | null;
  status: OrderStatus;
  transaction_id: string;
  consent_given: boolean;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  created_at: string;
  updated_at: string;
}

export interface EventLog {
  id: string;
  type: string;
  message: string;
  order_id?: string;
  timestamp: string;
}

export interface AdminUser {
  email: string;
  password_hash: string;
  created_at?: string;
}

export interface Database {
  orders: Order[];
  users: User[];
  event_logs: EventLog[];
  admins: AdminUser[];
}

/* ─── Package Price Map ─────────────────────────────────── */

export { PACKAGE_PRICES, PACKAGE_DISPLAY_NAMES } from "./constants";

/* ─── Default Seed Data ─────────────────────────────────── */

const DEFAULT_DB: Database = {
  orders: [],
  users: [],
  event_logs: [],
  admins: [
    {
      email: "admin@rapihdigital.com",
      password_hash: "rapihdigital2026",
      created_at: new Date().toISOString(),
    },
  ],
};

/* ─── ID Generator ──────────────────────────────────────── */

export function generateId(prefix: string = "ORD"): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${date}-${rand}`;
}

/* ═══════════════════════════════════════════════════════════
   LOCAL FALLBACK (fs-based JSON)
   ═══════════════════════════════════════════════════════════ */

let cachedDb: Database | null = null;

function getDbPath(): string {
  const path = require("path");
  return path.join(process.cwd(), "db.json");
}

function readDbFromFile(): Database {
  if (cachedDb) return cachedDb;
  try {
    const fs = require("fs");
    const dbPath = getDbPath();
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, "utf-8");
      cachedDb = JSON.parse(raw) as Database;
      // Ensure new fields exist for backward compat
      if (!cachedDb!.users) cachedDb!.users = [];
      if (!cachedDb!.event_logs && (cachedDb as unknown as Record<string, unknown>).eventLogs) {
        cachedDb!.event_logs = (cachedDb as unknown as Record<string, unknown>).eventLogs as EventLog[];
      }
      if (!cachedDb!.event_logs) cachedDb!.event_logs = [];
      return cachedDb!;
    }
  } catch {
    // File doesn't exist or can't be read
  }
  cachedDb = structuredClone(DEFAULT_DB);
  writeDbToFile(cachedDb);
  return cachedDb;
}

function writeDbToFile(db: Database): void {
  try {
    const fs = require("fs");
    const dbPath = getDbPath();
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
    cachedDb = db;
  } catch (err) {
    console.error("[db] Failed to write db.json:", err);
  }
}

/* ═══════════════════════════════════════════════════════════
   PUBLIC API — ORDER OPERATIONS
   ═══════════════════════════════════════════════════════════ */

export async function addOrder(order: Order): Promise<void> {
  if (supabase) {
    await supabase.from("orders").insert(order);
    await supabase.from("event_logs").insert({
      id: `LOG-${Date.now()}`,
      type: "order_created",
      message: `Pesanan baru dari ${order.name} – ${order.package_name} (${order.transaction_id})`,
      order_id: order.id,
      timestamp: new Date().toISOString(),
    });
    // Upsert user profile from order data
    await upsertUser({
      id: generateId("USR"),
      email: order.email,
      name: order.name,
      whatsapp: order.whatsapp,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    return;
  }
  // Fallback
  const db = readDbFromFile();
  db.orders.push(order);
  db.event_logs.push({
    id: `LOG-${Date.now()}`,
    type: "order_created",
    message: `Pesanan baru dari ${order.name} – ${order.package_name} (${order.transaction_id})`,
    order_id: order.id,
    timestamp: new Date().toISOString(),
  });
  // Upsert user in local
  const existingUser = db.users.find(u => u.email.toLowerCase() === order.email.toLowerCase());
  if (existingUser) {
    existingUser.name = order.name;
    existingUser.whatsapp = order.whatsapp;
    existingUser.updated_at = new Date().toISOString();
  } else {
    db.users.push({
      id: generateId("USR"),
      email: order.email,
      name: order.name,
      whatsapp: order.whatsapp,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }
  writeDbToFile(db);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null> {
  const now = new Date().toISOString();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .update({ status, updated_at: now })
      .eq("id", orderId)
      .select()
      .single();
    if (error || !data) return null;
    await supabase.from("event_logs").insert({
      id: `LOG-${Date.now()}`,
      type: "status_changed",
      message: `Status pesanan ${data.transaction_id} diubah menjadi "${status}" (${data.name})`,
      order_id: orderId,
      timestamp: now,
    });
    return data as Order;
  }
  // Fallback
  const db = readDbFromFile();
  const order = db.orders.find(o => o.id === orderId);
  if (!order) return null;
  order.status = status;
  order.updated_at = now;
  db.event_logs.push({
    id: `LOG-${Date.now()}`,
    type: "status_changed",
    message: `Status pesanan ${order.transaction_id} diubah menjadi "${status}" (${order.name})`,
    order_id: order.id,
    timestamp: now,
  });
  writeDbToFile(db);
  return order;
}

export async function findOrderById(orderId: string): Promise<Order | null> {
  if (supabase) {
    const { data } = await supabase.from("orders").select("*").eq("id", orderId).single();
    return (data as Order) ?? null;
  }
  const db = readDbFromFile();
  return db.orders.find(o => o.id === orderId) ?? null;
}

export async function findOrdersByEmail(email: string): Promise<Order[]> {
  if (supabase) {
    const { data } = await supabase.from("orders").select("*").ilike("email", email).order("created_at", { ascending: false });
    return (data as Order[]) ?? [];
  }
  const db = readDbFromFile();
  return db.orders.filter(o => o.email.toLowerCase() === email.toLowerCase());
}

export async function getAllOrders(): Promise<Order[]> {
  if (supabase) {
    const { data } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    return (data as Order[]) ?? [];
  }
  const db = readDbFromFile();
  return db.orders;
}

/* ═══════════════════════════════════════════════════════════
   PUBLIC API — USER OPERATIONS
   ═══════════════════════════════════════════════════════════ */

export async function findUserByEmail(email: string): Promise<User | null> {
  if (supabase) {
    const { data } = await supabase.from("users").select("*").ilike("email", email).single();
    return (data as User) ?? null;
  }
  const db = readDbFromFile();
  return db.users.find(u => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function upsertUser(user: User): Promise<User> {
  if (supabase) {
    const { data } = await supabase
      .from("users")
      .upsert(user, { onConflict: "email" })
      .select()
      .single();
    return (data as User) ?? user;
  }
  const db = readDbFromFile();
  const existing = db.users.find(u => u.email.toLowerCase() === user.email.toLowerCase());
  if (existing) {
    existing.name = user.name;
    existing.whatsapp = user.whatsapp;
    existing.updated_at = new Date().toISOString();
    writeDbToFile(db);
    return existing;
  }
  db.users.push(user);
  writeDbToFile(db);
  return user;
}

/* ═══════════════════════════════════════════════════════════
   PUBLIC API — ADMIN OPERATIONS
   ═══════════════════════════════════════════════════════════ */

export async function validateAdmin(email: string, password: string): Promise<boolean> {
  if (supabase) {
    const { data } = await supabase
      .from("admins")
      .select("password_hash")
      .ilike("email", email)
      .single();
    return data?.password_hash === password;
  }
  const db = readDbFromFile();
  return db.admins.some(
    a => a.email.toLowerCase() === email.toLowerCase() && a.password_hash === password
  );
}

export async function listAdmins(): Promise<{ email: string; created_at?: string }[]> {
  if (supabase) {
    const { data } = await supabase.from("admins").select("email, created_at").order("created_at", { ascending: true });
    return (data as { email: string; created_at: string }[]) ?? [];
  }
  const db = readDbFromFile();
  return db.admins.map(a => ({ email: a.email, created_at: a.created_at }));
}

export async function addAdmin(email: string, password: string): Promise<boolean> {
  const now = new Date().toISOString();
  if (supabase) {
    const { error } = await supabase.from("admins").insert({
      email: email.toLowerCase(),
      password_hash: password,
      created_at: now,
    });
    return !error;
  }
  const db = readDbFromFile();
  if (db.admins.some(a => a.email.toLowerCase() === email.toLowerCase())) return false;
  db.admins.push({ email: email.toLowerCase(), password_hash: password, created_at: now });
  writeDbToFile(db);
  return true;
}

export async function updateAdminPassword(email: string, newPassword: string): Promise<boolean> {
  if (supabase) {
    const { error } = await supabase
      .from("admins")
      .update({ password_hash: newPassword })
      .ilike("email", email);
    return !error;
  }
  const db = readDbFromFile();
  const admin = db.admins.find(a => a.email.toLowerCase() === email.toLowerCase());
  if (!admin) return false;
  admin.password_hash = newPassword;
  writeDbToFile(db);
  return true;
}

/* ═══════════════════════════════════════════════════════════
   PUBLIC API — STATISTICS
   ═══════════════════════════════════════════════════════════ */

export async function getStats() {
  const orders = await getAllOrders();
  const paidOrders = orders.filter(o => o.status === "paid");
  const totalOrders = orders.length;
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.amount, 0);
  const paidRate = totalOrders > 0 ? Math.round((paidOrders.length / totalOrders) * 100) : 0;

  const packageBreakdown: Record<string, { count: number; revenue: number }> = {};
  for (const o of paidOrders) {
    if (!packageBreakdown[o.package_key]) {
      packageBreakdown[o.package_key] = { count: 0, revenue: 0 };
    }
    packageBreakdown[o.package_key].count++;
    packageBreakdown[o.package_key].revenue += o.amount;
  }

  const statusFunnel = {
    pending: orders.filter(o => o.status === "pending").length,
    paid: paidOrders.length,
    failed: orders.filter(o => o.status === "failed").length,
    canceled: orders.filter(o => o.status === "canceled").length,
    expired: orders.filter(o => o.status === "expired").length,
  };

  let recentLogs: EventLog[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("event_logs")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(30);
    recentLogs = (data as EventLog[]) ?? [];
  } else {
    const db = readDbFromFile();
    recentLogs = db.event_logs.slice(-30).reverse();
  }

  return {
    totalOrders,
    totalRevenue,
    paidRate,
    paidCount: paidOrders.length,
    packageBreakdown,
    statusFunnel,
    recentLogs,
  };
}
