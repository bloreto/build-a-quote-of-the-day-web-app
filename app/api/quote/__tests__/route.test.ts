/**
 * Integration tests for GET /api/quote
 *
 * Mocks @supabase/supabase-js so tests run without a real DB connection.
 * Also mocks next/server to avoid Web API globals (Request/Response) not
 * available in the jsdom environment.
 */

// ─── Mock next/server before any imports ──────────────────────────────────
// NextResponse needs the Web Request global which jsdom doesn't provide.
// We provide a minimal shim that tracks status and body.
class MockNextResponse {
  private _body: unknown;
  public status: number;

  constructor(body: unknown, init?: { status?: number }) {
    this._body = body;
    this.status = init?.status ?? 200;
  }

  async json() {
    return this._body;
  }

  static json(body: unknown, init?: { status?: number }) {
    return new MockNextResponse(body, init);
  }
}

jest.mock("next/server", () => ({
  NextResponse: MockNextResponse,
}));

// ─── Mock Supabase client ──────────────────────────────────────────────────
const mockSelect = jest.fn();
const mockOrder = jest.fn();
const mockLimit = jest.fn();
const mockFrom = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: mockFrom,
  },
}));

// Lazy import so the mock is installed before the module loads
async function importRoute() {
  const mod = await import("../route");
  return mod;
}

// ─── Helpers ──────────────────────────────────────────────────────────────
const SAMPLE_QUOTES = [
  { id: 1, text: "Be the change.", author: "Gandhi" },
  { id: 2, text: "Just do it.", author: "Nike" },
  { id: 3, text: "Stay hungry.", author: "Steve Jobs" },
];

function setupSupabaseMock({
  data,
  error,
}: {
  data: typeof SAMPLE_QUOTES | null;
  error: { message: string } | null;
}) {
  mockLimit.mockResolvedValueOnce({ data, error });
  mockOrder.mockReturnValue({ limit: mockLimit });
  mockSelect.mockReturnValue({ order: mockOrder });
  mockFrom.mockReturnValue({ select: mockSelect });
}

// ─── Tests ────────────────────────────────────────────────────────────────
describe("GET /api/quote", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  it("returns a quote with id, text, and author on success", async () => {
    setupSupabaseMock({ data: SAMPLE_QUOTES, error: null });
    const { GET } = await importRoute();

    const response = await GET();
    // Response should have json() and status (our MockNextResponse shim)
    expect(typeof response.json).toBe("function");
    expect(typeof response.status).toBe("number");

    const body = await response.json();
    expect(body).toHaveProperty("id");
    expect(body).toHaveProperty("text");
    expect(body).toHaveProperty("author");
    expect(typeof body.id).toBe("number");
    expect(typeof body.text).toBe("string");
    expect(typeof body.author).toBe("string");
  });

  it("returns one of the seeded quotes (not a fabricated one)", async () => {
    setupSupabaseMock({ data: SAMPLE_QUOTES, error: null });
    const { GET } = await importRoute();

    const response = await GET();
    const body = await response.json();
    const ids = SAMPLE_QUOTES.map((q) => q.id);
    expect(ids).toContain(body.id);
  });

  it("returns status 500 when Supabase returns an error", async () => {
    setupSupabaseMock({
      data: null,
      error: { message: "connection refused" },
    });
    const { GET } = await importRoute();

    const response = await GET();
    expect(response.status).toBe(500);

    const body = await response.json();
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
  });

  it("returns status 500 when data is null", async () => {
    setupSupabaseMock({ data: null, error: null });
    const { GET } = await importRoute();

    const response = await GET();
    expect(response.status).toBe(500);
  });

  it("returns status 500 when data is an empty array", async () => {
    setupSupabaseMock({ data: [], error: null });
    const { GET } = await importRoute();

    const response = await GET();
    expect(response.status).toBe(500);
  });

  it("queries the quotes table with correct columns", async () => {
    setupSupabaseMock({ data: SAMPLE_QUOTES, error: null });
    const { GET } = await importRoute();

    await GET();

    expect(mockFrom).toHaveBeenCalledWith("quotes");
    expect(mockSelect).toHaveBeenCalledWith("id, text, author");
    expect(mockOrder).toHaveBeenCalledWith("id", { ascending: false });
    expect(mockLimit).toHaveBeenCalledWith(1000);
  });

  it("returns status 200 on success", async () => {
    setupSupabaseMock({ data: SAMPLE_QUOTES, error: null });
    const { GET } = await importRoute();

    const response = await GET();
    expect(response.status).toBe(200);
  });

  // Edge case: single-quote DB — still works
  it("works correctly when only one quote exists in the DB", async () => {
    const singleQuote = [{ id: 42, text: "Alone but valid.", author: "Nobody" }];
    setupSupabaseMock({ data: singleQuote, error: null });
    const { GET } = await importRoute();

    const response = await GET();
    const body = await response.json();
    expect(body.id).toBe(42);
    expect(body.text).toBe("Alone but valid.");
    expect(body.author).toBe("Nobody");
  });
});
