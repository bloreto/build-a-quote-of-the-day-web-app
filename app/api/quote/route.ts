import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("quotes")
    .select("id, text, author")
    .order("id", { ascending: false })
    .limit(1000);

  if (error || !data || data.length === 0) {
    return NextResponse.json(
      { error: "Failed to fetch quote" },
      { status: 500 }
    );
  }

  // Pick a random quote client-side random to avoid ORDER BY RANDOM() performance issues
  const randomIndex = Math.floor(Math.random() * data.length);
  const quote = data[randomIndex];

  return NextResponse.json(quote);
}
