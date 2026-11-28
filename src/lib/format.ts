import type { Category, OrderStatus, PaymentStatus } from "./db";

export const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export const categoryLabel: Record<Category, string> = {
  kitchen: "Kitchen appliances",
  appliances: "Home appliances",
  decor: "Home decor",
};

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: "Waiting for Whunmie to accept",
  accepted: "Order accepted",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  unpaid: "Not paid yet",
  submitted: "Waiting for confirmation",
  approved: "Payment approved",
  rejected: "Payment not confirmed",
};

export type Tint = "ok" | "warn" | "bad" | "info" | "neutral";

export const orderTint: Record<OrderStatus, Tint> = {
  pending: "warn",
  accepted: "info",
  out_for_delivery: "info",
  delivered: "ok",
  declined: "bad",
  cancelled: "neutral",
};

export const paymentTint: Record<PaymentStatus, Tint> = {
  unpaid: "neutral",
  submitted: "warn",
  approved: "ok",
  rejected: "bad",
};
