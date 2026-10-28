import { describe, it, expect } from "vitest";
import { batchComputeProfiles, parseCsvBatch } from "../src/lib/batchCompute";

describe("Enterprise Batch Compute Engine", () => {
  const sampleProfiles = [
    {
      id: "emp_1",
      name: "Aarav Sharma",
      age: 28,
      residentialStatus: "resident" as const,
      salary: {
        grossSalary: 1_200_000, // 12 LPA
        basicPlusDA: 600_000,
        hraReceived: 240_000,
        rentPaid: 180_000,
        isMetroCity: true,
        employerNpsContribution: 0,
        professionalTax: 2500,
      },
      houseProperties: [],
      deductions: { section80C: 150_000, section80D_selfFamily: 25_000, section80CCD1B: 0, section80D_parents: 0, parentsAreSenior: false, section80E: 0, section80G: 0 },
      taxesPaid: 50_000,
    },
    {
      id: "emp_2",
      name: "Priya Patel",
      age: 34,
      residentialStatus: "resident" as const,
      salary: {
        grossSalary: 2_500_000, // 25 LPA
        basicPlusDA: 1_250_000,
        hraReceived: 500_000,
        rentPaid: 360_000,
        isMetroCity: false,
        employerNpsContribution: 100_000,
        professionalTax: 2500,
      },
      houseProperties: [],
      deductions: { section80C: 150_000, section80D_selfFamily: 25_000, section80CCD1B: 50_000, section80D_parents: 0, parentsAreSenior: false, section80E: 0, section80G: 0 },
      taxesPaid: 200_000,
    },
    {
      id: "emp_3",
      name: "Rohan Verma",
      age: 42,
      residentialStatus: "resident" as const,
      salary: {
        grossSalary: 4_500_000, // 45 LPA
        basicPlusDA: 2_250_000,
        hraReceived: 900_000,
        rentPaid: 600_000,
        isMetroCity: true,
        employerNpsContribution: 200_000,
        professionalTax: 2500,
      },
      houseProperties: [],
      deductions: { section80C: 150_000, section80D_selfFamily: 25_000, section80CCD1B: 50_000, section80D_parents: 50_000, parentsAreSenior: true, section80E: 0, section80G: 0 },
      taxesPaid: 800_000,
    },
  ];

  it("computes batch results with aggregate payroll metrics and regime split", () => {
    const batch = batchComputeProfiles(sampleProfiles);

    expect(batch.totalRecords).toBe(3);
    expect(batch.validRecords).toBe(3);
    expect(batch.totalGrossIncome).toBe(1_200_000 + 2_500_000 + 4_500_000);
    expect(batch.totalOldRegimeTax).toBeGreaterThan(0);
    expect(batch.totalNewRegimeTax).toBeGreaterThan(0);
    expect(batch.aggregateSavings).toBeGreaterThanOrEqual(0);
    expect(batch.results.length).toBe(3);

    for (const r of batch.results) {
      expect(r.valid).toBe(true);
      expect(r.oldRegimeTax).toBeGreaterThanOrEqual(0);
      expect(r.newRegimeTax).toBeGreaterThanOrEqual(0);
      expect(r.itrForm).toBe("ITR-1");
    }
  });

  it("parses CSV into valid tax profiles", () => {
    const csv = `Name, GrossSalary, BasicDA, HRA, RentPaid, City, 80C, 80D
Kunal Mehra, 1500000, 750000, 300000, 240000, Delhi, 150000, 25000
Sneha Roy, 2200000, 1100000, 440000, 300000, Bangalore, 150000, 20000`;

    const parsed = parseCsvBatch(csv);
    expect(parsed.length).toBe(2);
    expect(parsed[0].name).toBe("Kunal Mehra");
    expect(parsed[0].salary?.grossSalary).toBe(1_500_000);
    expect(parsed[0].salary?.isMetroCity).toBe(true); // Delhi is metro
    expect(parsed[0].deductions?.section80C).toBe(150_000);

    const batch = batchComputeProfiles(parsed);
    expect(batch.validRecords).toBe(2);
    expect(batch.results[0].savingsRupees).toBeGreaterThanOrEqual(0);
  });

  it("enforces maxRows boundary (caps CSV parsing at 500 records)", () => {
    const lines = ["Name, GrossSalary, BasicDA"];
    for (let i = 1; i <= 600; i++) {
      lines.push(`Employee ${i}, 1000000, 500000`);
    }
    const parsed = parseCsvBatch(lines.join("\n"), 500);
    expect(parsed.length).toBe(500);
    expect(parsed[499].name).toBe("Employee 500");
  });
});
