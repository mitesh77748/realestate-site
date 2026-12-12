import { Mail, MessageCircle, Phone } from "lucide-react";
import type { Agent } from "@/lib/types";

/** Call · WhatsApp · Email buttons for an advisor. */
export function AgentContact({
  agent,
  message,
}: {
  agent: Agent;
  message?: string;
}) {
  const text =
    message ??
    `Hi ${agent.name.split(" ")[0]}, I'm looking for a property and would like your help.`;
  return (
    <div className="grid grid-cols-3 gap-2">
      <a
        href={`tel:${agent.phone.replace(/[^+\d]/g, "")}`}
        className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
      >
        <Phone className="size-4" /> Call
      </a>
      <a
        href={`https://wa.me/${agent.whatsapp}?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noreferrer"
        className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
      >
        <MessageCircle className="size-4" /> WhatsApp
      </a>
      <a
        href={`mailto:${agent.email}`}
        className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
      >
        <Mail className="size-4" /> Email
      </a>
    </div>
  );
}
