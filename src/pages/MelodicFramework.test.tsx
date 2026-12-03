import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { db } from "@/lib/supabase";
import { adminCall, adminLogin } from "@/lib/adminApi";
import MelodicFramework from "./MelodicFramework";

vi.mock("@/lib/supabase", () => ({ db: { from: vi.fn() } }));
vi.mock("@/lib/adminApi", () => ({ adminCall: vi.fn(), adminLogin: vi.fn(), adminLogout: vi.fn() }));

const insert = vi.fn();
function builder(data: unknown[] = []) {
  const b: Record<string, unknown> = {
    select: vi.fn(() => b),
    eq: vi.fn(() => b),
    insert,
    then: (resolve: (v: { data: unknown[] }) => void) => resolve({ data }),
  };
  return b;
}

beforeEach(() => {
  vi.clearAllMocks();
  insert.mockResolvedValue({ error: null });
  (db.from as ReturnType<typeof vi.fn>).mockReturnValue(builder());
  (adminCall as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, error: "login-required" });
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ items: [] }) })));
  (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
});

describe("MelodicFramework (standalone)", () => {
  it("renders without portfolio gate and links back to the portfolio", () => {
    render(<MelodicFramework />);
    expect(screen.getByRole("heading", { name: "Melodic Framework" })).toBeInTheDocument();
    expect(screen.getByText(/Back to Portfolio/).closest("a")).toHaveAttribute("href", expect.stringContaining("preetibuilds"));
    expect(screen.getAllByText("Admin")).toHaveLength(1); // single admin entry point
  });

  it("title lookup suggests a raaga and 'Use' selects it", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "Kahe Tarse Naina" } });
    const panel = await screen.findByTestId("raaga-suggestions");
    expect(panel).toHaveTextContent("Yaman");
    fireEvent.click(screen.getAllByRole("button", { name: "Use" })[0]);
    expect((screen.getByDisplayValue(/Yaman/) as HTMLSelectElement).value).toBe("yaman");
  });

  it("can submit with 'I don't know the raaga'; insert error is shown, not swallowed", async () => {
    insert.mockResolvedValueOnce({ error: { message: "rls" } });
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "unknown" } });
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "Some New Song" } });
    fireEvent.change(screen.getByPlaceholderText(/Lata Mangeshkar/), { target: { value: "Singer" } });
    fireEvent.click(screen.getByRole("button", { name: /review queue/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't save/);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ raaga_id: "unknown", status: "pending" }));
    fireEvent.click(screen.getByRole("button", { name: /review queue/ }));
    expect(await screen.findByText(/Admin will identify the raaga/)).toBeInTheDocument();
  });

  it("singer is optional: blank is saved as 'Unknown singer'", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "yaman" } });
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "Some New Song" } });
    const add = screen.getByRole("button", { name: /^Add to Yaman/ });
    expect(add).not.toBeDisabled();
    fireEvent.click(add);
    await waitFor(() => expect(insert).toHaveBeenCalledWith(expect.objectContaining({ singer: "Unknown singer" })));
  });

  it("title dropdown includes curated songs and fills raaga + movie", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "chaudhvin ka" } });
    fireEvent.mouseDown(await screen.findByText("Chaudhvin Ka Chand Ho"));
    expect(screen.getByDisplayValue("Chaudhvin Ka Chand")).toBeInTheDocument();
    expect((screen.getAllByRole("combobox")[0] as HTMLSelectElement).value).toBe("pahadi");
  });

  it("listen and compare: pick sets the raaga and the judgment is saved on submit", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "Some New Song" } });
    fireEvent.click(screen.getByRole("button", { name: /Help me find the raaga/ }));
    fireEvent.click(screen.getByRole("button", { name: /Skip, compare all/ }));
    fireEvent.click(screen.getByTestId("compare-yaman").querySelector("button")!);
    expect((screen.getAllByRole("combobox")[0] as HTMLSelectElement).value).toBe("yaman");
    expect(screen.getByText(/Picked by listening/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Add to Yaman/ }));
    await waitFor(() => expect(db.from).toHaveBeenCalledWith("melodic_judgments"));
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      identify_method: "listen_compare", chosen_raaga_id: "yaman", submitted_raaga_id: "yaman", song_title: "Some New Song",
    }));
  });

  it("admin login uses the Melodic password endpoint", async () => {
    (adminLogin as ReturnType<typeof vi.fn>).mockResolvedValue("ok");
    (adminCall as ReturnType<typeof vi.fn>).mockImplementation(async (b: { action: string }) =>
      b.action === "songs.pending" ? { ok: true, data: [] } : { ok: false, error: "login-required" });
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Admin"));
    fireEvent.change(screen.getByLabelText("Admin password"), { target: { value: "pw" } });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(screen.getByText(/Admin · Song Requests/)).toBeInTheDocument());
    expect(adminLogin).toHaveBeenCalledWith("pw");
  });

  it("admin sees community votes beside a pending song and can use the top vote", async () => {
    (adminLogin as ReturnType<typeof vi.fn>).mockResolvedValue("ok");
    const pending = [{ id: "11111111-1111-1111-1111-111111111111", raaga_id: "unknown", title: "Some Song", singer: "X", movie: "Film",
      composer: null, genre: "film", youtube_id: null, status: "pending", created_at: "2026-12-01T00:00:00Z" }];
    const jd = (chosen: string | null, method = "listen_compare") => ({ song_title: "some song", movie: "Film", identify_method: method,
      chosen_raaga_id: chosen, submitted_raaga_id: "unknown", created_at: "2026-12-02T00:00:00Z" });
    (adminCall as ReturnType<typeof vi.fn>).mockImplementation(async (b: { action: string }) =>
      b.action === "songs.pending" ? { ok: true, data: pending }
      : b.action === "judgments.recent" ? { ok: true, data: [jd("yaman"), jd("yaman", "sargam"), jd("bhupali"), jd(null)] }
      : { ok: false, error: "login-required" });
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Admin"));
    fireEvent.change(screen.getByLabelText("Admin password"), { target: { value: "pw" } });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(screen.getByTestId(`votes-${pending[0].id}`)).toHaveTextContent("Community votes (4)"));
    const votes = screen.getByTestId(`votes-${pending[0].id}`);
    expect(votes).toHaveTextContent("Yaman 2");
    expect(votes).toHaveTextContent("Not sure 1");
    fireEvent.click(screen.getByRole("button", { name: /Use top vote \(Yaman\)/ }));
    const card = votes.closest("div.rounded-lg")!;
    expect((card.querySelector("select") as HTMLSelectElement).value).toBe("yaman");
  });

  it("unknown title offers find-by-ear and notes; dead AI lookup says so", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Add a song to any raaga"));
    fireEvent.change(screen.getByPlaceholderText(/Start typing/), { target: { value: "Zzqx Unknown Tune" } });
    const miss = screen.getByTestId("lookup-miss");
    fireEvent.click(screen.getByRole("button", { name: /Ask AI/ }));
    await waitFor(() => expect(miss).toHaveTextContent(/AI lookup isn't available/));
    fireEvent.click(screen.getByRole("button", { name: "I know the notes" }));
    expect(screen.getByTestId("sargam-step")).toBeInTheDocument();
  });

  it("raaga card shows grammar and related songs", async () => {
    render(<MelodicFramework />);
    fireEvent.click(screen.getByText("Yaman"));
    expect(screen.getByTestId("grammar-panel")).toHaveTextContent("Kalyan");
    fireEvent.click(screen.getAllByText(/Related songs/)[0]);
    expect(screen.getByTestId("related-strip").textContent).toMatch(/similar scale|Also in/);
  });
});
