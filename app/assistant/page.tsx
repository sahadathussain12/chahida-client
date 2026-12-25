import { AgentChat } from "@/components/agent-chat";
export default function Assistant() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold text-center">চাহিদা সহায় 🤖</h1>
      <p className="text-zinc-400 text-center text-sm mt-2 mb-6">
        আসল চ্যাটের মতো কথা বলুন — বাংলা / Banglish / English, লিখে বা 🎙️ মুখে বলে।
        বাজেট সাজেশন, উপহার, অর্ডার ট্র্যাকিং, ওয়ারেন্টি চেক — সব মনে রেখে উত্তর দেয়।
        🔊 চাপলে উত্তর শুনতেও পারবেন।
      </p>
      <AgentChat full />
    </div>
  );
}
