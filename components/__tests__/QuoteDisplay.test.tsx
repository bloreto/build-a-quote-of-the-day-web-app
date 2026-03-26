/**
 * Component tests for <QuoteDisplay />
 *
 * Tests: rendering, button interactions, loading state,
 * fetch error handling, and retry-on-duplicate logic.
 */

import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import QuoteDisplay from "@/components/QuoteDisplay";
import type { Quote } from "@/lib/supabase";

// ─── Fixtures ─────────────────────────────────────────────────────────────
const INITIAL_QUOTE: Quote = {
  id: 1,
  text: "The only way to do great work is to love what you do.",
  author: "Steve Jobs",
};

const DIFFERENT_QUOTE: Quote = {
  id: 2,
  text: "In the middle of every difficulty lies opportunity.",
  author: "Albert Einstein",
};

const SAME_ID_QUOTE: Quote = {
  id: 1, // same id as INITIAL_QUOTE
  text: "The only way to do great work is to love what you do.",
  author: "Steve Jobs",
};

const RETRY_QUOTE: Quote = {
  id: 3,
  text: "Life is what happens when you're busy making other plans.",
  author: "John Lennon",
};

// ─── Helpers ──────────────────────────────────────────────────────────────
function mockFetchOnce(quote: Quote, ok = true) {
  (global.fetch as jest.Mock).mockResolvedValueOnce({
    ok,
    json: async () => quote,
  });
}

function mockFetchFail() {
  (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: false });
}

function mockFetchReject() {
  (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("Network error"));
}

// ─── Tests ────────────────────────────────────────────────────────────────
describe("<QuoteDisplay />", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── Rendering ────────────────────────────────────────────────────────
  it("renders without crashing", () => {
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    expect(screen.getByText(new RegExp(INITIAL_QUOTE.text))).toBeInTheDocument();
  });

  it("displays the initial quote text", () => {
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    expect(
      screen.getByText(new RegExp(INITIAL_QUOTE.text))
    ).toBeInTheDocument();
  });

  it("displays the initial quote author", () => {
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    expect(
      screen.getByText(new RegExp(INITIAL_QUOTE.author))
    ).toBeInTheDocument();
  });

  it("renders a 'New Quote' button", () => {
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    expect(
      screen.getByRole("button", { name: /new quote/i })
    ).toBeInTheDocument();
  });

  it("button is enabled on initial render", () => {
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    expect(screen.getByRole("button", { name: /new quote/i })).toBeEnabled();
  });

  // ── Loading State ─────────────────────────────────────────────────────
  it("shows 'Loading…' text while fetching", async () => {
    // Mock a fetch that never resolves during this assertion window
    let resolveFetch: (v: unknown) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((res) => {
        resolveFetch = res;
      })
    );

    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    const button = screen.getByRole("button");

    act(() => {
      fireEvent.click(button);
    });

    expect(screen.getByRole("button", { name: /loading/i })).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();

    // Resolve to avoid unhandled promise warning
    act(() => {
      resolveFetch!({ ok: true, json: async () => DIFFERENT_QUOTE });
    });
  });

  it("button is disabled while loading", async () => {
    let resolveFetch: (v: unknown) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((res) => {
        resolveFetch = res;
      })
    );

    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    act(() => {
      fireEvent.click(screen.getByRole("button"));
    });

    expect(screen.getByRole("button")).toBeDisabled();

    act(() => {
      resolveFetch!({ ok: true, json: async () => DIFFERENT_QUOTE });
    });
  });

  // ── Successful Fetch ──────────────────────────────────────────────────
  it("updates the displayed quote after a successful fetch", async () => {
    mockFetchOnce(DIFFERENT_QUOTE);
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(DIFFERENT_QUOTE.text))
      ).toBeInTheDocument();
    });
  });

  it("calls /api/quote endpoint on button click", async () => {
    mockFetchOnce(DIFFERENT_QUOTE);
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/quote");
    });
  });

  it("restores 'New Quote' button label after fetch completes", async () => {
    mockFetchOnce(DIFFERENT_QUOTE);
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /new quote/i })
      ).toBeInTheDocument();
    });
  });

  // ── Retry-on-Duplicate Logic ──────────────────────────────────────────
  it("retries fetch when returned quote has same id as current", async () => {
    // First fetch: same id → retry; second fetch: different quote
    mockFetchOnce(SAME_ID_QUOTE);
    mockFetchOnce(RETRY_QUOTE);

    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(RETRY_QUOTE.text))
      ).toBeInTheDocument();
    });
  });

  it("uses first quote even if retry also fails (non-ok)", async () => {
    // First fetch: same id → triggers retry; retry: not ok
    mockFetchOnce(SAME_ID_QUOTE);
    mockFetchFail();

    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);
    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    // Should fall back to the first (same-id) quote rather than crashing
    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(SAME_ID_QUOTE.text))
      ).toBeInTheDocument();
    });
  });

  // ── Error Handling ────────────────────────────────────────────────────
  it("keeps the current quote when fetch returns non-ok status", async () => {
    mockFetchFail();
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(INITIAL_QUOTE.text))
      ).toBeInTheDocument();
    });
  });

  it("keeps the current quote when fetch throws a network error", async () => {
    mockFetchReject();
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(INITIAL_QUOTE.text))
      ).toBeInTheDocument();
    });
  });

  it("re-enables the button after a failed fetch", async () => {
    mockFetchFail();
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(screen.getByRole("button")).toBeEnabled();
    });
  });

  it("re-enables the button after a network error", async () => {
    mockFetchReject();
    render(<QuoteDisplay initialQuote={INITIAL_QUOTE} />);

    fireEvent.click(screen.getByRole("button", { name: /new quote/i }));

    await waitFor(() => {
      expect(screen.getByRole("button")).toBeEnabled();
    });
  });

  // ── Edge Cases ────────────────────────────────────────────────────────
  it("renders with a quote that has an empty author gracefully", () => {
    const quoteNoAuthor: Quote = { id: 10, text: "Anonymous wisdom.", author: "" };
    render(<QuoteDisplay initialQuote={quoteNoAuthor} />);
    expect(screen.getByText(/Anonymous wisdom\./)).toBeInTheDocument();
  });

  it("renders with a very long quote text without crashing", () => {
    const longText = "a".repeat(1000);
    const longQuote: Quote = { id: 11, text: longText, author: "Verbose Author" };
    render(<QuoteDisplay initialQuote={longQuote} />);
    expect(screen.getByText(new RegExp(longText.slice(0, 50)))).toBeInTheDocument();
  });
});
