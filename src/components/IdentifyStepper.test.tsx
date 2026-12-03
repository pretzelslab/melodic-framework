import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import { DEMO_RAAGAS } from "@/data/raagas";
import IdentifyStepper from "./IdentifyStepper";

describe("IdentifyStepper", () => {
  it("narrows by time + mood, then a pick reports the shortlist and filters", () => {
    const onPick = vi.fn();
    render(<IdentifyStepper raagas={DEMO_RAAGAS} songIndex={[]} songTitle="My Song" onPick={onPick} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Evening" }));
    fireEvent.click(screen.getByRole("button", { name: "Romantic" }));
    fireEvent.click(screen.getByRole("button", { name: /^Compare \d+ raagas$/ }));

    const yaman = screen.getByTestId("compare-yaman");
    expect(screen.queryByTestId("compare-bhairav")).toBeNull(); // dawn raaga filtered out
    fireEvent.click(yaman.querySelector("button")!); // "Sounds like this one"

    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({
      raagaId: "yaman",
      filters: { time: "evening", moods: ["romantic"] },
      shortlist: expect.arrayContaining(["yaman"]),
      played: [],
    }));
  });

  it("skip shows all raagas; 'Not sure' reports null", () => {
    const onPick = vi.fn();
    render(<IdentifyStepper raagas={DEMO_RAAGAS} songIndex={[]} onPick={onPick} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Skip, compare all/ }));
    expect(screen.getAllByText("Sounds like this one")).toHaveLength(DEMO_RAAGAS.length);
    fireEvent.click(screen.getByRole("button", { name: /Not sure/ }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ raagaId: null }));
  });

  it("shows the draft-notation warning and an audio fallback message without Web Audio", () => {
    render(<IdentifyStepper raagas={DEMO_RAAGAS} songIndex={[]} onPick={() => {}} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Skip, compare all/ }));
    expect(screen.getByText(/Draft notation/)).toBeInTheDocument();
    expect(screen.getByText(/can't play audio/)).toBeInTheDocument();
  });
});

describe("IdentifyStepper sargam", () => {
  it("typed sargam shows ranked raagas with reasons; a pick is tagged sargam", () => {
    const onPick = vi.fn();
    render(<IdentifyStepper raagas={DEMO_RAAGAS} songIndex={[]} onPick={onPick} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /type the sargam/ }));
    fireEvent.change(screen.getByLabelText("Sargam"), { target: { value: "S R G P D S' D P G R S .D" } });
    const cards = screen.getAllByText("Sounds like this one");
    expect(cards.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByTestId("sargam-step").textContent).toMatch(/pakad|notes you typed/);
    fireEvent.click(cards[0]);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ method: "sargam", sargam: "S R G P D S' D P G R S .D" }));
  });

  it("flags notes it can't read", () => {
    render(<IdentifyStepper raagas={DEMO_RAAGAS} songIndex={[]} onPick={() => {}} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /type the sargam/ }));
    fireEvent.change(screen.getByLabelText("Sargam"), { target: { value: "S R x G" } });
    expect(screen.getByText(/Didn't understand: x/)).toBeInTheDocument();
  });
});
