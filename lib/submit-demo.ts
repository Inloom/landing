import axios from "axios";
import { toast } from "sonner";

const FAILURE = "Couldn't send your request. Please email info@nextorg.in.";

/** Posts a demo request and tells the visitor how it went. Returns true when it was sent. */
export async function submitDemoRequest(payload: Record<string, string>): Promise<boolean> {
    try {
        await axios.post("/api/demoSchedule", payload, { timeout: 20_000 });
        toast.success("Thanks! We'll call you to fix a time.");
        return true;
    } catch (error) {
        console.error("Error submitting form:", error);
        const invalid = axios.isAxiosError(error) && error.response?.status === 400;
        toast.error((invalid && error.response?.data?.error) || FAILURE, { duration: 10_000 });
        return false;
    }
}
