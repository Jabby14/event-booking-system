import { Router, type RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { randomUUID } from "crypto";
import type { PrismaClient } from "@prisma/client";

const eventSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  category: z.string().min(2),
  venue: z.string().min(2),
  startsAt: z.coerce.date(),
  imageUrl: z.string().url().optional(),
  ticketTypes: z
    .array(
      z.object({
        name: z.string().min(1),
        price: z.number().int().min(0),
        capacity: z.number().int().positive(),
      })
    )
    .min(1),
});

const bookingSchema = z.object({
  ticketTypeId: z.string(),
  quantity: z.number().int().min(1).max(10),
});

export function eventRoutes(prisma: PrismaClient, secret: string) {
  const router = Router();

  const auth: RequestHandler = (req, res, next) => {
    try {
      const token = req.headers.authorization?.split(" ")[1] ?? "";
      res.locals.user = jwt.verify(token, secret);
      next();
    } catch {
      res.status(401).json({ error: "Please log in" });
    }
  };

  router.get("/events", async (_req, res) => {
    const events = await prisma.event.findMany({
      where: { published: true },
      include: { ticketTypes: true },
      orderBy: { startsAt: "asc" },
    });
    res.json(events);
  });

  router.post("/events", auth, async (req, res) => {
    if (res.locals.user.role === "ATTENDEE") {
      return res.status(403).json({ error: "Organizers only" });
    }
    const data = eventSchema.safeParse(req.body);
    if (!data.success) return res.status(400).json({ error: "Invalid event" });

    const { ticketTypes, ...details } = data.data;
    const event = await prisma.event.create({
      data: {
        ...details,
        published: true,
        organizerId: res.locals.user.id,
        ticketTypes: { create: ticketTypes },
      },
      include: { ticketTypes: true },
    });
    res.status(201).json(event);
  });

  router.post("/bookings", auth, async (req, res) => {
    const data = bookingSchema.safeParse(req.body);
    if (!data.success) return res.status(400).json({ error: "Invalid booking" });
    const { ticketTypeId, quantity } = data.data;

    const type = await prisma.ticketType.findUnique({ where: { id: ticketTypeId } });
    if (!type) return res.status(404).json({ error: "Ticket not found" });

    const order = await prisma.$transaction(
      async (tx) => {
        // Only succeeds if enough seats remain, so we never oversell
        const reserved = await tx.ticketType.updateMany({
          where: { id: ticketTypeId, sold: { lte: type.capacity - quantity } },
          data: { sold: { increment: quantity } },
        });
        if (reserved.count === 0) return null;

        const total = type.price * quantity;
        return tx.order.create({
          data: {
            reference: randomUUID(),
            total,
            status: total === 0 ? "PAID" : "PENDING",
            userId: res.locals.user.id,
            tickets: {
              create: Array.from({ length: quantity }, () => ({ ticketTypeId })),
            },
          },
          include: { tickets: true },
        });
      },
      { maxWait: 10000, timeout: 15000 }
    );

    if (!order) return res.status(409).json({ error: "Not enough seats left" });
    res.status(201).json(order);
  });

  return router;
}