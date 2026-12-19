import { NextResponse } from "next/server";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import { parseDemoRequest, snsSubject } from "@/lib/demo-request";

const REQUIRED_ENV = [
    "AWS_SNS_REGION",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_SNS_CONTACT_US_ARN",
];

const failure = () => NextResponse.json({ error: "Failed to process submission" }, { status: 500 });
const success = () => NextResponse.json({ success: true, message: "Data sent successfully" });

export async function POST(request: Request) {
    const parsed = parseDemoRequest(await request.json().catch(() => null));
    // Bots get the normal answer, so they learn nothing.
    if ("spam" in parsed) {
        console.warn("Demo request dropped by the honeypot");
        return success();
    }
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
    if (missing.length) {
        console.error(`Demo request not sent, missing env variables: ${missing.join(", ")}`);
        return failure();
    }

    const { name, email, phone, preferredtimeslot } = parsed.data;
    const message = `
New Demo Schedule:
-------------------
Name: ${name}
Email: ${email}
Phone: ${phone}
Preferred Time: ${preferredtimeslot || "Not specified"}
    `.trim();

    try {
        const snsClient = new SNSClient({
            region: process.env.AWS_SNS_REGION!,
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
            },
        });
        await snsClient.send(
            new PublishCommand({
                TopicArn: process.env.AWS_SNS_CONTACT_US_ARN,
                Message: message,
                Subject: snsSubject(name),
            }),
        );
        return success();
    } catch (error) {
        console.error("SNS Publish Error:", error);
        return failure();
    }
}
