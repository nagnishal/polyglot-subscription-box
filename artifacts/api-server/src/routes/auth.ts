import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, customersTable, vendorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// POST /auth/register
router.post("/auth/register", async (req, res) => {
  const { email, password, role, firstName, lastName, companyName } = req.body as {
    email: string;
    password: string;
    role: "customer" | "vendor";
    firstName: string;
    lastName: string;
    companyName?: string;
  };

  if (!email || !password || !role || !firstName || !lastName) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }
  if (!["customer", "vendor"].includes(role)) {
    res.status(400).json({ error: "Role must be customer or vendor" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (existing.length > 0) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  let customerId: number | null = null;
  let vendorId: number | null = null;

  if (role === "customer") {
    const [customer] = await db.insert(customersTable).values({
      email: email.toLowerCase(),
      firstName,
      lastName,
    }).returning();
    customerId = customer.id;
  } else {
    const [vendor] = await db.insert(vendorsTable).values({
      companyName: companyName || `${firstName} ${lastName}`,
      contactName: `${firstName} ${lastName}`,
      email: email.toLowerCase(),
      category: "beauty",
      description: "New vendor partner",
      status: "pending",
    }).returning();
    vendorId = vendor.id;
  }

  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase(),
    passwordHash,
    role,
    firstName,
    lastName,
    customerId,
    vendorId,
  }).returning();

  const session = req.session as Record<string, unknown>;
  session["userId"] = user.id;
  session["role"] = user.role;

  res.status(201).json({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    customerId: user.customerId,
    vendorId: user.vendorId,
  });
});

// POST /auth/login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const session = req.session as Record<string, unknown>;
  session["userId"] = user.id;
  session["role"] = user.role;

  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    customerId: user.customerId,
    vendorId: user.vendorId,
  });
});

// POST /auth/logout
router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// GET /auth/me
router.get("/auth/me", async (req, res) => {
  const session = req.session as Record<string, unknown>;
  const userId = session["userId"] as number | undefined;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    customerId: user.customerId,
    vendorId: user.vendorId,
  });
});

export default router;
