import { describe, expect, it } from "vitest";
import { changeOwnerSchema, countStockSchema, customerDetailsSchema, vehicleDetailsSchema } from "./validation";

const id = "00000000-0000-4000-8000-000000000001";
const car = { id, plate: " 3-a12345 aa ", make: "", model: " Vitz ", year: "", color: "", notes: "" };

describe("correcting a customer", () => {
  it("takes a phone away when the field is emptied, and tidies spaces", () => {
    expect(customerDetailsSchema.parse({ id, name: " Abebe  ", phone: "" })).toEqual({ id, name: "Abebe", phone: null });
    expect(customerDetailsSchema.parse({ id, name: "Abebe", phone: "0911 23-45 67" }).phone).toBe("0911234567");
  });
  it("refuses a broken phone or an empty name", () => {
    expect(customerDetailsSchema.safeParse({ id, name: "Abebe", phone: "12" }).success).toBe(false);
    expect(customerDetailsSchema.safeParse({ id, name: " ", phone: "" }).success).toBe(false);
    expect(changeOwnerSchema.safeParse({ id, name: "Abebe", phone: "" }).success).toBe(false);
  });
});

describe("correcting a car", () => {
  it("writes the plate in capitals and clears emptied fields", () => {
    expect(vehicleDetailsSchema.parse(car)).toEqual({ id, plate: "3-A12345 AA", make: null, model: "Vitz", year: null, color: null, notes: null });
  });
  it("refuses a plate the search could not find and an impossible year", () => {
    expect(vehicleDetailsSchema.safeParse({ ...car, plate: "- -" }).success).toBe(false);
    for (const year of ["1900", "3000", "x", "2012.5"]) expect(vehicleDetailsSchema.safeParse({ ...car, year }).success).toBe(false);
    expect(vehicleDetailsSchema.parse({ ...car, year: "2012" }).year).toBe(2012);
  });
});

describe("counting the shelf", () => {
  const count = (counted: string) => countStockSchema.safeParse({ item: id, expected: "4", counted, reason: "broken" });
  it("takes zero, but not an empty box, a word or less than nothing", () => {
    expect(count("0").data?.counted).toBe(0);
    expect(count(" 2.5 ").data?.counted).toBe(2.5);
    for (const bad of ["", "  ", "two", "-1"]) expect(count(bad).success).toBe(false);
  });
});
