import { z } from "zod";

const text = (label: string, max = 120) =>
  z.string({ required_error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

export const signupSchema = z.object({
  name: text("Full name", 80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120),
  phone: z.string().trim().max(30).optional().default("").transform((phone) => {
    if (!phone) return "";
    let digits = phone.replace(/\D/g, "");
    if (digits.startsWith("234")) digits = digits.slice(3);
    if (digits.startsWith("0")) digits = digits.slice(1);
    return digits.length === 10 ? `+234${digits}` : phone;
  }).refine((phone) => phone === "" || /^\+234\d{10}$/.test(phone), "Enter a valid Nigerian phone number."),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(100),
  confirmPassword: z.string().min(8, "Confirm your password."),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password.").max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(120),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This reset link is invalid or expired."),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(100),
  confirmPassword: z.string().min(8, "Confirm your password.").max(100),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const profileSchema = z.object({
  name: text("Full name", 80),
  phone: z.string().trim().max(30).default(""),
  address: z.string().trim().max(300).default(""),
  currentPassword: z.string().max(100).optional(),
  newPassword: z.string().min(8, "Use at least 8 characters for your new password.").max(100).optional(),
});

export const orderSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().min(1), qty: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty.")
    .max(30),
  delivery: z.object({
    name: text("Recipient name", 80),
    phone: text("Phone number", 30),
    address: text("Delivery address", 300),
    city: text("City", 60),
    notes: z.string().trim().max(300).optional(),
  }),
});

export const orderActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline") }),
  z.object({ action: z.literal("confirm_payment") }),
  z.object({ action: z.literal("reject_payment"), note: text("A reason", 200) }),
  z.object({ action: z.literal("set_status"), status: z.enum(["out_for_delivery", "delivered"]) }),
]);

export const productSchema = z.object({
  name: text("Product name", 100),
  category: z.enum(["kitchen", "appliances", "decor"]),
  description: z.string().trim().max(1000).default(""),
  price: z.number({ invalid_type_error: "Enter a price." }).int("Use whole naira.").min(1, "Enter a price.").max(100_000_000),
  stock: z.number({ invalid_type_error: "Enter the stock." }).int("Use a whole number.").min(0).max(100000),
  tone: z.enum(["glaze", "deep", "marigold", "porcelain", "sky"]),
  icon: z.string().trim().max(20),
  image: z
    .string()
    .regex(/^p-[a-f0-9]{24}\.(jpg|png|webp)$/, "That image file is not valid.")
    .optional()
    .nullable(),
  images: z.array(z.string().regex(/^p-[a-f0-9]{24}\.(jpg|png|webp)$/, "That image file is not valid.")).optional(),
  featured: z.boolean(),
  active: z.boolean(),
});

export const settingsSchema = z.object({
  storeName: text("Store name", 60),
  bankName: text("Bank name", 60),
  accountName: text("Account name", 80),
  accountNumber: z.string().trim().regex(/^\d{10}$/, "Account numbers have 10 digits."),
  deliveryFee: z.number({ invalid_type_error: "Enter a delivery fee." }).int().min(0).max(1_000_000),
  phone: z.string().trim().max(30).default(""),
  chat: z
    .object({
      autoReply: z.boolean(),
      awayMessage: text("The away message", 500),
      useHours: z.boolean(),
      openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter an opening time."),
      closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a closing time."),
      days: z.array(z.number().int().min(0).max(6)).max(7),
    })
    .superRefine((c, ctx) => {
      if (!c.useHours) return;
      if (c.days.length === 0) ctx.addIssue({ code: "custom", message: "Choose at least one day you are available." });
      else if (c.openTime >= c.closeTime) ctx.addIssue({ code: "custom", message: "The closing time must be after the opening time." });
    })
    .optional(), // left out = keep the current chat settings
});
