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
