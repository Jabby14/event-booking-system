import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { eventRoutes } from "./events";
import { organizerRoutes } from "./organizer";

const prisma = new PrismaClient();
const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET!;
if (!SECRET) throw new Error("JWT_SECRET is missing in .env");

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8),
  role: z.enum(["ATTENDEE", "ORGANIZER"]).default("ATTENDEE"),
});

const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string(),
});

function session(user: { id: string; name: string; role: string }) {
  const token = jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: "7d" });
  return { token, user: { id: user.id, name: user.name, role: user.role } };
}

app.post("/auth/register", async (req, res) => {
  const data = registerSchema.safeParse(req.body);
  if (!data.success) return res.status(400).json({ error: "Invalid details" });

  const { password, ...rest } = data.data;
  const exists = await prisma.user.findUnique({ where: { email: rest.email } });
  if (exists) return res.status(409).json({ error: "Email already registered" });

  const user = await prisma.user.create({
    data: { ...rest, passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json(session(user));
});

app.post("/auth/login", async (req, res) => {
  const data = loginSchema.safeParse(req.body);
  if (!data.success) return res.status(400).json({ error: "Invalid details" });

  const user = await prisma.user.findUnique({ where: { email: data.data.email } });
  if (!user || !(await bcrypt.compare(data.data.password, user.passwordHash))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json(session(user));
});

app.use(eventRoutes(prisma, SECRET));
app.use(organizerRoutes(prisma, SECRET));

app.listen(Number(process.env.PORT) || 4000, () => console.log("API running on http://localhost:4000"));