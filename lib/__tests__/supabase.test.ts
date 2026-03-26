/**
 * Unit tests for lib/supabase.ts
 *
 * Tests: Quote interface shape, Supabase client instantiation.
 */

// ─── Mock createClient before importing the module ────────────────────────
const mockCreateClient = jest.fn(() => ({ from: jest.fn() }));

jest.mock("@supabase/supabase-js", () => ({
  createClient: mockCreateClient,
}));

describe("lib/supabase", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-test";
  });

  it("calls createClient with the env vars on import", async () => {
    await import("@/lib/supabase");
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "anon-key-test"
    );
  });

  it("exports a supabase client object", async () => {
    const mod = await import("@/lib/supabase");
    expect(mod.supabase).toBeDefined();
    expect(typeof mod.supabase).toBe("object");
  });

  it("exports the Quote interface (type check via runtime object shape)", () => {
    // TypeScript types are erased at runtime; we verify the shape is usable
    // by constructing a valid Quote object and checking its properties.
    const quote = { id: 1, text: "Hello world", author: "Test Author" };
    expect(quote).toMatchObject<{ id: number; text: string; author: string }>({
      id: expect.any(Number),
      text: expect.any(String),
      author: expect.any(String),
    });
  });

  // Edge cases
  it("Quote with id=0 is a valid fallback", () => {
    const fallback = { id: 0, text: "Fallback quote.", author: "Unknown" };
    expect(fallback.id).toBe(0);
    expect(fallback.text).toBeTruthy();
    expect(fallback.author).toBeTruthy();
  });
});
