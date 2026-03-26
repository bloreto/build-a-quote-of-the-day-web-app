"use client";

import { useState } from "react";
import type { Quote } from "@/lib/supabase";

interface QuoteDisplayProps {
  initialQuote: Quote;
}

export default function QuoteDisplay({ initialQuote }: QuoteDisplayProps) {
  const [quote, setQuote] = useState<Quote>(initialQuote);
  const [loading, setLoading] = useState(false);

  async function fetchNewQuote() {
    setLoading(true);
    try {
      const res = await fetch("/api/quote");
      if (!res.ok) throw new Error("Failed to fetch");
      const data: Quote = await res.json();
      // Ensure we don't repeat the same quote consecutively when possible
      if (data.id === quote.id) {
        const res2 = await fetch("/api/quote");
        if (res2.ok) {
          const data2: Quote = await res2.json();
          setQuote(data2);
        } else {
          setQuote(data);
        }
      } else {
        setQuote(data);
      }
    } catch {
      // Silently fail — keep the current quote displayed
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-8">
      {/* Quote card */}
      <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-8 md:p-12 max-w-2xl w-full shadow-2xl">
        <blockquote className="text-center">
          <p className="text-xl md:text-2xl lg:text-3xl font-light text-white leading-relaxed mb-6">
            &ldquo;{quote.text}&rdquo;
          </p>
          <footer className="text-white/80 text-base md:text-lg font-medium">
            — {quote.author}
          </footer>
        </blockquote>
      </div>

      {/* New Quote button */}
      <button
        onClick={fetchNewQuote}
        disabled={loading}
        className="
          px-8 py-3 rounded-full
          bg-white text-indigo-600
          font-semibold text-base md:text-lg
          shadow-lg
          hover:bg-white/90 active:scale-95
          disabled:opacity-60 disabled:cursor-not-allowed
          transition-all duration-200
        "
      >
        {loading ? "Loading…" : "New Quote"}
      </button>
    </div>
  );
}
