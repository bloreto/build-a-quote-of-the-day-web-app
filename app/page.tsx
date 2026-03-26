import { supabase } from "@/lib/supabase";
import type { Quote } from "@/lib/supabase";
import QuoteDisplay from "@/components/QuoteDisplay";

async function getRandomQuote(): Promise<Quote> {
  const { data, error } = await supabase
    .from("quotes")
    .select("id, text, author")
    .limit(1000);

  if (error || !data || data.length === 0) {
    // Fallback quote in case the DB isn't seeded yet
    return {
      id: 0,
      text: "The journey of a thousand miles begins with a single step.",
      author: "Lao Tzu",
    };
  }

  const randomIndex = Math.floor(Math.random() * data.length);
  return data[randomIndex];
}

export default async function HomePage() {
  const initialQuote = await getRandomQuote();

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex flex-col items-center justify-center p-6">
      {/* Header */}
      <h1 className="text-white text-3xl md:text-4xl font-bold tracking-tight mb-10 opacity-90">
        Quote of the Day
      </h1>

      <QuoteDisplay initialQuote={initialQuote} />

      {/* Footer */}
      <p className="mt-12 text-white/50 text-sm">
        Powered by Supabase &amp; Next.js
      </p>
    </main>
  );
}
