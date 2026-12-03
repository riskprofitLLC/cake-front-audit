import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./Field";
import { Input } from "./Input";

describe("Field", () => {
  it("связывает подпись, подсказку и ошибку с полем", () => {
    render(
      <Field id="phone" label="Телефон" hint="Например +7 900 000-00-00">
        {(props) => <Input {...props} />}
      </Field>,
    );
    const input = screen.getByLabelText("Телефон");
    expect(input).toHaveAttribute("aria-describedby", "phone-hint");
    expect(document.getElementById("phone-hint")?.textContent).toContain("+7 900");
  });

  it("при ошибке поле помечается невалидным и описывается ошибкой", () => {
    render(
      <Field id="email" label="Email" error="Нужен корректный email">
        {(props) => <Input {...props} />}
      </Field>,
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "email-error");
    expect(screen.getByRole("alert").textContent).toContain("Нужен корректный");
  });
});

describe("Field без подсказки и ошибки", () => {
  it("не связывает поле с несуществующими подписями", () => {
    render(
      <Field id="name" label="Имя">
        {(props) => <input {...props} />}
      </Field>,
    );

    const input = screen.getByLabelText("Имя");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input).not.toHaveAttribute("aria-invalid");
  });
});
