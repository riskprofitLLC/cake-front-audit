import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RatingStarsDisplay, RatingStarsInput } from "./RatingStars";

/** Звёзды отзыва: показ оценки и выбор оценки покупателем */

describe("RatingStarsDisplay", () => {
  it("подписывает оценку и закрашивает ровно столько звёзд", () => {
    const { container } = render(<RatingStarsDisplay rating={3} />);

    expect(screen.getByLabelText("Оценка 3 из 5")).toBeInTheDocument();
    expect(container.querySelectorAll("svg.fill-gold-500")).toHaveLength(3);
    expect(container.querySelectorAll("svg.text-cream-300")).toHaveLength(2);
  });

  it("без оценки не закрашивает ни одной звезды", () => {
    const { container } = render(<RatingStarsDisplay rating={0} />);

    expect(screen.getByLabelText("Оценка 0 из 5")).toBeInTheDocument();
    expect(container.querySelectorAll("svg.fill-gold-500")).toHaveLength(0);
  });
});

describe("RatingStarsInput", () => {
  it("выбор звезды сообщает оценку и отмечает её в группе", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<RatingStarsInput value={2} onChange={onChange} />);

    expect(screen.getByRole("radiogroup", { name: "Оценка отзыва" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "2 из 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "4 из 5" })).toHaveAttribute(
      "aria-checked",
      "false",
    );

    await user.click(screen.getByRole("radio", { name: "4 из 5" }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
});