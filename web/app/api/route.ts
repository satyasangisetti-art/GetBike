import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { query, demo } from "../../lib/db";
import { listing, price, today } from "../../lib/rules";

type Profile = {
  id: string;
  name: string;
  role: "Owner" | "Renter" | "Admin";
  suspended: number;
};
class Failure extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
function check(
  ok: unknown,
  message = "Access denied",
  status = 403,
): asserts ok {
  if (!ok) throw new Failure(message, status);
}
export async function POST(req: NextRequest) {
  try {
    check(
      req.headers.get("content-type") === "application/json" &&
        (!req.headers.get("origin") ||
          new URL(req.headers.get("origin")!).host === req.headers.get("host")),
    );
    const body = await req.text();
    check(body.length < 8000, "Request too large", 413);
    const p = JSON.parse(body),
      a = p.action;
    let token = req.cookies.get("gb")?.value || "",
      uid = "";
    const auth = demo
      ? null
      : createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        ).auth;
    if (a === "logout") token = "";
    if (demo) {
      check(["localhost", "127.0.0.1"].includes(req.nextUrl.hostname));
      if (a === "demo")
        token = z.enum(["Renter", "Owner", "Admin"]).parse(p.role);
      uid = token;
    } else if (auth) {
      if (a === "register" || a === "login") {
        const credentials = {
          email: z.email().parse(p.email),
          password: z.string().min(8).max(256).parse(p.password),
        };
        const result =
          a === "register"
            ? await auth.signUp({
                ...credentials,
                options: {
                  data: {
                    name: z.string().trim().min(1).max(60).parse(p.name),
                    role: z.enum(["Owner", "Renter"]).parse(p.role),
                  },
                },
              })
            : await auth.signInWithPassword(credentials);
        check(
          !result.error,
          "Check your credentials and email verification.",
          401,
        );
        check(
          result.data.session,
          "Check your email to verify your account, then log in.",
          409,
        );
        token = result.data.session.access_token;
      }
      if (token) {
        const u = (await auth.getUser(token)).data.user;
        if (u?.email_confirmed_at) {
          uid = u.id;
          await query(
            "insert into profiles(id,name,role) values(?,?,?) on conflict(id) do nothing",
            uid,
            String(u.user_metadata.name || "Member").slice(0, 60),
            u.user_metadata.role === "Owner" ? "Owner" : "Renter",
          );
        }
      }
    }
    const [user] = await query<Profile>(
      "select * from profiles where id=?",
      uid,
    );
    check(!user?.suspended, "Account suspended");
    const admin = user?.role === "Admin",
      owner = user?.role === "Owner",
      renter = user?.role === "Renter";
    const id = () => z.number().int().positive().parse(p.id);
    const day = today();
    if (a === "save") {
      check(owner);
      const b = listing.parse(p),
        fields = [b.name, b.city, b.type, b.color, b.price, b.notes];
      if (p.id)
        check(
          (
            await query(
              "update bikes set name=?,city=?,type=?,color=?,price=?,notes=?,approved=0 where id=? and owner=? returning id",
              ...fields,
              id(),
              uid,
            )
          ).length,
        );
      else
        await query(
          "insert into bikes(name,city,type,color,price,notes,owner) values(?,?,?,?,?,?,?)",
          ...fields,
          uid,
        );
    } else if (a === "toggle") {
      check(
        owner &&
          (
            await query(
              "update bikes set active=1-active where id=? and owner=? returning id",
              id(),
              uid,
            )
          ).length,
      );
    } else if (a === "approve" || a === "suspend") {
      check(admin);
      const target = a === "approve" ? id() : z.string().parse(p.target);
      if (a === "approve")
        check(
          (
            await query(
              "update bikes set approved=1-approved where id=? returning id",
              target,
            )
          ).length,
        );
      else
        check(
          (
            await query(
              "update profiles set suspended=1-suspended where id=? and role<>'Admin' returning id",
              target,
            )
          ).length,
        );
      await query(
        "insert into audit(actor,action,target) values(?,?,?)",
        uid,
        a,
        String(target),
      );
    } else if (a === "book") {
      check(renter);
      const [b] = await query<{ price: number }>(
        "select price from bikes where id=?",
        id(),
      );
      check(
        b && price(p.start, p.end, b.price) === p.total,
        "Refresh the quoted price",
        409,
      );
      const booked = await query(
        `insert into trips(bike,renter,start,finish,total) select id,?,?,?,? from bikes where id=? and price=? and approved=1 and active=1 and not exists(select 1 from profiles where profiles.id=bikes.owner and suspended=1) returning id`,
        uid,
        p.start,
        p.end,
        p.total,
        id(),
        b.price,
      );
      check(booked.length, "Listing unavailable", 409);
    } else if (a === "cancel") {
      check(
        renter &&
          (
            await query(
              "update trips set canceled=1 where id=? and renter=? and start>? and canceled=0 and stage='Confirmed' returning id",
              id(),
              uid,
              day,
            )
          ).length,
      );
    } else if (a === "pickup" || a === "return") {
      const pickup = a === "pickup";
      check(
        (owner || admin) &&
          (
            await query(
              `update trips set stage=? where id=? and stage=? and start<=? and canceled=0 and bike in(select id from bikes where owner=? or ?=1) returning id`,
              pickup ? "Active" : "Completed",
              id(),
              pickup ? "Confirmed" : "Active",
              day,
              uid,
              +admin,
            )
          ).length,
      );
    } else if (a === "review") {
      check(
        renter &&
          (
            await query(
              "insert into reviews(trip,rating,comment) select id,?,? from trips where id=? and renter=? and stage='Completed' and canceled=0 on conflict do nothing returning trip",
              z.coerce.number().int().min(1).max(5).parse(p.rating),
              z.string().trim().min(1).max(500).parse(p.comment),
              id(),
              uid,
            )
          ).length,
      );
    } else
      check(
        ["state", "login", "register", "logout", "demo"].includes(a),
        "Unknown action",
        400,
      );
    const bikes = await query(
      `select b.*,p.name as host,(select avg(rating) from reviews join trips on trip=trips.id where bike=b.id) as rating from bikes b left join profiles p on p.id=b.owner where (approved=1 and active=1 and coalesce(suspended,0)=0) or owner=? or ?=1 order by b.id desc`,
      uid,
      +admin,
    );
    const busy = await query(
      'select bike,cast(start as text) as start,cast(finish as text) as "end" from trips where canceled=0 and finish>=?',
      day,
    );
    const trips = user
      ? await query(
          `select t.id,b.name,b.city,p.name as guest,t.total,t.canceled,t.stage,cast(t.start as text) as start,cast(t.finish as text) as "end",r.rating from trips t join bikes b on b.id=t.bike join profiles p on p.id=t.renter left join reviews r on r.trip=t.id where t.renter=? or b.owner=? or ?=1 order by t.id desc`,
          uid,
          uid,
          +admin,
        )
      : [];
    const users = admin ? await query("select * from profiles") : [];
    const res = NextResponse.json(
      {
        demo,
        user,
        bikes,
        busy,
        trips,
        users,
        today: day,
        support: process.env.SUPPORT_EMAIL,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (["demo", "login", "register", "logout"].includes(a))
      res.cookies.set("gb", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: token ? 3600 : 0,
      });
    return res;
  } catch (e) {
    const conflict = e instanceof Error && e.message.includes("no_overlap");
    const err =
      e instanceof Failure
        ? e
        : conflict
          ? new Failure("Already booked for those dates.", 409)
          : e instanceof RangeError
            ? new Failure(e.message)
            : e instanceof z.ZodError || e instanceof SyntaxError
              ? new Failure("Check the form fields.")
              : new Failure(
                  "Service unavailable. Check database and auth configuration.",
                  503,
                );
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}
