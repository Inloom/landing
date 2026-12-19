// Validation for /api/demoSchedule. No imports, so `node --test` can load it directly.

export interface DemoRequest {
    name: string;
    email: string;
    phone: string;
    preferredtimeslot: string;
}

export type ParsedDemoRequest = { spam: true } | { error: string } | { data: DemoRequest };

export function parseDemoRequest(body: unknown): ParsedDemoRequest {
    const fields = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    // Honeypot: the field is off-screen, so only a bot fills it in.
    if (fields.hp_field) return { spam: true };

    const text = (value: unknown) =>
        typeof value === "string" ? value.replace(/\p{Cc}+/gu, " ").trim() : "";
    const name = text(fields.name);
    const email = text(fields.email);
    const phone = text(fields.phone)
        .replace(/[\s().-]/g, "")
        .replace(/^(\+91|91(?=\d{10}$)|0)/, "");
    const preferredtimeslot = text(fields.preferredtimeslot);

    if (!name || name.length > 100) return { error: "Enter your name (up to 100 characters)." };
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { error: "Enter a valid email address." };
    }
    if (!/^\d{10}$/.test(phone)) return { error: "Enter a 10-digit phone number." };
    if (preferredtimeslot.length > 100) return { error: "Keep the time slot under 100 characters." };

    return { data: { name, email, phone, preferredtimeslot } };
}

// SNS rejects a Subject that is not ASCII, has line breaks or is 100+ characters.
export function snsSubject(name: string): string {
    return `New Demo Schedule: ${name}`.replace(/[^ -~]/g, "").replace(/ +/g, " ").trim().slice(0, 99);
}
