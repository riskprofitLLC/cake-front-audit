import { describe, expect, it } from "vitest";
import { isNavLinkActive, navLinks } from "./navLinks";

/** Навигация витрины: список пунктов и подсветка активного */

describe("navLinks", () => {
  it("перечисляет разделы витрины", () => {
    expect(navLinks.map((link) => link.href)).toEqual([
      "/cakes",
      "/#how-to-order",
      "/#reviews",
      "/#faq",
    ]);
  });

  it("точный адрес активен только на своей странице", () => {
    expect(isNavLinkActive("/cakes", "/cakes")).toBe(true);
    expect(isNavLinkActive("/cakes", "/order")).toBe(false);
  });

  it("якоря активны на главной", () => {
    expect(isNavLinkActive("/#reviews", "/")).toBe(true);
    expect(isNavLinkActive("/#reviews", "/cakes")).toBe(false);
  });

  it("без адреса страницы активных пунктов нет", () => {
    expect(isNavLinkActive("/cakes", null)).toBe(false);
  });
});