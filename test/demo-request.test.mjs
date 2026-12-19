import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDemoRequest, snsSubject } from "../lib/demo-request.ts";

const valid = { name: "Asha Rao", email: "asha@school.edu", phone: "9876543210" };

test("accepts a valid request", () => {
    assert.deepEqual(parseDemoRequest(valid), { data: { ...valid, preferredtimeslot: "" } });
});

test("normalises Indian phone formats", () => {
    for (const phone of ["+91 98765 43210", "919876543210", "09876543210", "(98765)-43210"]) {
        assert.equal(parseDemoRequest({ ...valid, phone }).data?.phone, "9876543210", phone);
    }
    // A 10-digit number that happens to start with 91 is kept whole.
    assert.equal(parseDemoRequest({ ...valid, phone: "9112345678" }).data?.phone, "9112345678");
});

test("rejects bad input", () => {
    const bad = [
        null,
        "text",
        {},
        { ...valid, name: "  " },
        { ...valid, name: "a".repeat(101) },
        { ...valid, name: { toString: 1 } },
        { ...valid, email: "asha@school" },
        { ...valid, phone: "12345" },
        { ...valid, phone: "98765abcde" },
        { ...valid, preferredtimeslot: "a".repeat(101) },
    ];
    for (const body of bad) assert.ok(parseDemoRequest(body).error, JSON.stringify(body));
});

test("flags the honeypot as spam", () => {
    assert.deepEqual(parseDemoRequest({ ...valid, hp_field: "http://spam.example" }), { spam: true });
});

test("keeps non-English names and removes line breaks", () => {
    assert.equal(parseDemoRequest({ ...valid, name: "आशा\r\nराव" }).data?.name, "आशा राव");
});

test("builds a subject SNS accepts", () => {
    assert.match(snsSubject("आशा Rao"), /^New Demo Schedule: [ -~]*Rao$/);
    assert.ok(snsSubject("a".repeat(100)).length < 100);
});
