import { Router, type RequestHandler } from "express";
import jwt from "jsonwebtoken";
import type { PrismaClient } from "@prisma/client";

export function organizerRoutes(prisma: PrismaClient, secret: string) {
  const router = Router();

  const organizer: RequestHandler = (req, res, next) => {
    try {
      const user = jwt.verify(req.headers.authorization?.split(" ")[1] ?? "", secret) as { id: string; role: string };
      if (user.role === "ATTENDEE") return void res.status(403).json({ error: "Organizers only" });
      res.locals.user = user;
      next();
    } catch {
      res.status(401).json({ error: "Please log in" });
    }
  };

  router.get("/dashboard", organizer, async (_req, res) => {
    const events = await prisma.event.findMany({
      where: { organizerId: res.locals.user.id },
      include: { ticketTypes: { include: { tickets: { include: { order: true } } } } },
      orderBy: { startsAt: "asc" },
    });
    res.json(
      events.map((event) => {
        const tickets = event.ticketTypes.flatMap((type) =>
          type.tickets.map((t) => ({ ...t, price: type.price }))
        );
        const paid = tickets.filter((t) => t.order.status === "PAID");
        return {
          id: event.id,
          title: event.title,
          sold: tickets.length,
          capacity: event.ticketTypes.reduce((n, t) => n + t.capacity, 0),
          checkedIn: tickets.filter((t) => t.checkedInAt).length,
          revenue: paid.reduce((n, t) => n + t.price, 0) / 100,
        };
      })
    );
  });

  router.post("/checkin", organizer, async (req, res) => {
    const code = String(req.body.code ?? "");
    const mine = {
      code,
      order: { status: "PAID" as const },
      ticketType: { event: { organizerId: res.locals.user.id } },
    };
    // Marks the ticket only if unused, so it can't be used twice
    const updated = await prisma.ticket.updateMany({
      where: { ...mine, checkedInAt: null },
      data: { checkedInAt: new Date() },
    });
    if (updated.count === 1) return res.json({ message: "✅ Valid ticket. Welcome!" });

    const used = await prisma.ticket.findFirst({ where: mine });
    res.status(409).json({ error: used ? "⛔ Ticket already used" : "⛔ Invalid ticket" });
  });

  return router;
}