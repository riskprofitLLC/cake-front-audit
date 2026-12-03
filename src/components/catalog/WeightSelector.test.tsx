import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { WeightSelector } from "./WeightSelector";

/** Поле массы: десятичный ввод и границы min/max товара */

const field = () => screen.getByLabelText(/Масса торта/) as HTMLInputElement;

// Харнесс с настоящим состоянием родителя: проверяем и текст поля, и массу
function Harness({ minKg = 2, maxKg = 8 }: { minKg?: number; maxKg?: number }) {
  const [kg, setKg] = useState(minKg);
  return (
    <div>
      <WeightSelector minKg={minKg} maxKg={maxKg} valueKg={kg} onChange={setKg} />
      <output data-testid="weight">{kg}</output>
    </div>
  );
}

describe("WeightSelector", () => {
  it("позволяет набрать десятичную массу 3.5 кг посимвольно", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(field());
    await user.keyboard("3.5");

    // Точка не съедается переформатированием и масса доходит до родителя
    expect(field().value).toBe("3.5");
    expect(screen.getByTestId("weight")).toHaveTextContent("3.5");
  });

  it("держит черновик недописанного числа и разбирает его на blur", () => {
    render(<Harness />);

    fireEvent.change(field(), { target: { value: "4." } });
    expect(field().value).toBe("4.");

    fireEvent.blur(field());
    expect(field().value).toBe("4");
    expect(screen.getByTestId("weight")).toHaveTextContent("4");
  });

  it("зажимает выход за границы и не оставляет поле пустым", () => {
    render(<Harness />);

    fireEvent.change(field(), { target: { value: "100" } });
    expect(field().value).toBe("8");
    expect(screen.getByTestId("weight")).toHaveTextContent("8");

    fireEvent.change(field(), { target: { value: "" } });
    fireEvent.blur(field());
    // Пустой ввод возвращает текущую массу, а не оставляет поле пустым
    expect(field().value).toBe("8");
  });

  it("шагает кнопками и блокируется на границах товара", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole("button", { name: "Уменьшить массу" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Увеличить массу" }));
    expect(field().value).toBe("2.5");
  });
});

describe("WeightSelector без границ товара", () => {
  it("шагает от половины килограмма и не сужает подсказку", async () => {
    const user = userEvent.setup();
    function Open() {
      const [kg, setKg] = useState(1);
      return (
        <div>
          <WeightSelector valueKg={kg} onChange={setKg} />
          <output data-testid="weight">{kg}</output>
        </div>
      );
    }
    render(<Open />);

    // Без min/max шаг считаем от 0.5 кг, подсказка без диапазона
    expect(screen.getByText("Шаг 0.5 кг")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Увеличить массу" }));
    expect(field().value).toBe("1.5");

    await user.click(screen.getByRole("button", { name: "Уменьшить массу" }));
    expect(field().value).toBe("1");
  });

  it("недописанное число не роняет поле и разбирается на выходе из него", () => {
    function Open() {
      const [kg, setKg] = useState(2);
      return (
        <div>
          <WeightSelector minKg={2} maxKg={8} valueKg={kg} onChange={setKg} />
          <output data-testid="weight">{kg}</output>
        </div>
      );
    }
    render(<Open />);

    // Один минус — ещё не число: значение не коммитим, но и текст не теряем
    fireEvent.change(field(), { target: { value: "-" } });
    expect(field().value).toBe("-");
    expect(screen.getByTestId("weight")).toHaveTextContent("2");

    // На выходе из поля черновик нечисловой — масса остаётся прежней
    fireEvent.blur(field());
    expect(field().value).toBe("2");
  });

  it("выход из поля без черновика ничего не меняет", () => {
    render(<Harness />);
    fireEvent.blur(field());
    expect(field().value).toBe("2");
expect(screen.getByTestId("weight")).toHaveTextContent("2");
});
});
describe("WeightSelector только с минимумом", () => {
  it("подсказка показывает только нижнюю границу", () => {
    function MinOnly() {
      const [kg, setKg] = useState(3);
      return (
        <div>
          <WeightSelector minKg={3} valueKg={kg} onChange={setKg} />
          <output data-testid="weight">{kg}</output>
        </div>
      );
    }
    render(<MinOnly />);

    expect(screen.getByText("Шаг 0.5 кг · доступно от 3 кг")).toBeInTheDocument();
  });
});
