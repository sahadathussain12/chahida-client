import { AgentChat } from "@/components/agent-chat";
export default function Assistant() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold text-center">Chahida Assistant 🤖</h1>
      <p className="text-zinc-400 text-center text-sm mt-2 mb-6">
        Chat like a real conversation — in Bangla / Banglish / English, by typing or speaking 🎙️.
        Budget suggestions, gifts, order tracking, warranty checks — it remembers everything and replies.
        Tap 🔊 to listen to the reply too.
      </p>
      <AgentChat full />
    </div>
  );
}
