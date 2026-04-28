import { describe, expect, it } from "vitest";
import type { LotteryRecord, LotteryTemplate, TemplateType } from "@/features/watchlist/types";
import {
  calculateStatistics,
  createLotteryRecord,
  findOrCreateTemplate,
  parseRecords,
  parseTemplates,
} from "./lottery-template";

const createMockTemplate = (
  id: string,
  type: TemplateType,
  title: string,
  options: string[],
): LotteryTemplate => ({
  id,
  type,
  title,
  options,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
});

const createMockRecord = (
  id: string,
  templateId: string,
  templateType: TemplateType,
  templateTitle: string,
  templateOptions: string[],
  winner: string,
  spunAt: string,
): LotteryRecord => ({
  id,
  templateId,
  templateType,
  templateTitle,
  templateOptions,
  winner,
  spunAt,
});

describe("lottery-template", () => {
  describe("parseTemplates", () => {
    it("returns empty array for non-array input", () => {
      expect(parseTemplates(null)).toEqual([]);
      expect(parseTemplates(undefined)).toEqual([]);
      expect(parseTemplates("string")).toEqual([]);
      expect(parseTemplates(123)).toEqual([]);
      expect(parseTemplates({})).toEqual([]);
    });

    it("parses valid templates", () => {
      const input = [
        {
          id: "t1",
          type: "quick",
          title: "Test Quick",
          options: ["A", "B", "C"],
          createdAt: "2024-01-01T00:00:00.000Z",
          updatedAt: "2024-01-01T00:00:00.000Z",
        },
        {
          id: "t2",
          type: "custom",
          title: "Test Custom",
          options: ["X", "Y"],
          createdAt: "2024-01-02T00:00:00.000Z",
          updatedAt: "2024-01-02T00:00:00.000Z",
        },
      ];

      const result = parseTemplates(input);
      expect(result).toHaveLength(2);
      expect(result[0]?.id).toBe("t1");
      expect(result[0]?.type).toBe("quick");
      expect(result[0]?.title).toBe("Test Quick");
      expect(result[0]?.options).toEqual(["A", "B", "C"]);
      expect(result[1]?.id).toBe("t2");
      expect(result[1]?.type).toBe("custom");
    });

    it("filters out invalid templates", () => {
      const input = [
        { id: "t1", type: "quick", title: "", options: ["A"] },
        { id: "t2", type: "quick", title: "Valid", options: [] },
        null,
        "string",
        { id: "t3", type: "quick", title: "Valid", options: ["A", "B"] },
      ];

      const result = parseTemplates(input);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe("t3");
    });
  });

  describe("parseRecords", () => {
    it("returns empty array for non-array input", () => {
      expect(parseRecords(null)).toEqual([]);
      expect(parseRecords(undefined)).toEqual([]);
      expect(parseRecords("string")).toEqual([]);
    });

    it("parses valid records", () => {
      const input = [
        {
          id: "r1",
          templateId: "t1",
          templateType: "quick",
          templateTitle: "Test",
          templateOptions: ["A", "B"],
          winner: "A",
          spunAt: "2024-01-01T00:00:00.000Z",
        },
      ];

      const result = parseRecords(input);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe("r1");
      expect(result[0]?.templateId).toBe("t1");
      expect(result[0]?.winner).toBe("A");
    });

    it("filters out invalid records", () => {
      const input = [
        { id: "r1", templateId: "", winner: "A" },
        { id: "r2", templateId: "t1", winner: "" },
        null,
        { id: "r3", templateId: "t1", winner: "A" },
      ];

      const result = parseRecords(input);
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe("r3");
    });
  });

  describe("findOrCreateTemplate", () => {
    it("finds existing template with same title and options", () => {
      const existingTemplates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test Template", ["A", "B", "C"]),
        createMockTemplate("t2", "custom", "Another Template", ["X", "Y"]),
      ];

      const { template, isNew } = findOrCreateTemplate(
        existingTemplates,
        "quick",
        "Test Template",
        ["A", "B", "C"],
      );

      expect(isNew).toBe(false);
      expect(template.id).toBe("t1");
    });

    it("finds template regardless of option order", () => {
      const existingTemplates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test Template", ["A", "B", "C"]),
      ];

      const { template, isNew } = findOrCreateTemplate(
        existingTemplates,
        "quick",
        "Test Template",
        ["C", "A", "B"],
      );

      expect(isNew).toBe(false);
      expect(template.id).toBe("t1");
    });

    it("creates new template when title is different", () => {
      const existingTemplates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Old Title", ["A", "B", "C"]),
      ];

      const { template, isNew } = findOrCreateTemplate(
        existingTemplates,
        "quick",
        "New Title",
        ["A", "B", "C"],
      );

      expect(isNew).toBe(true);
      expect(template.id).not.toBe("t1");
      expect(template.title).toBe("New Title");
    });

    it("creates new template when options are different", () => {
      const existingTemplates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test", ["A", "B", "C"]),
      ];

      const { template, isNew } = findOrCreateTemplate(
        existingTemplates,
        "quick",
        "Test",
        ["A", "B", "D"],
      );

      expect(isNew).toBe(true);
      expect(template.id).not.toBe("t1");
    });

    it("creates new template when type is different", () => {
      const existingTemplates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test", ["A", "B", "C"]),
      ];

      const { template, isNew } = findOrCreateTemplate(
        existingTemplates,
        "custom",
        "Test",
        ["A", "B", "C"],
      );

      expect(isNew).toBe(true);
      expect(template.type).toBe("custom");
    });

    it("creates new template when list is empty", () => {
      const { template, isNew } = findOrCreateTemplate([], "quick", "Test", ["A", "B"]);

      expect(isNew).toBe(true);
      expect(template.title).toBe("Test");
      expect(template.options).toEqual(["A", "B"]);
    });
  });

  describe("createLotteryRecord", () => {
    it("creates record with template data", () => {
      const template: LotteryTemplate = createMockTemplate(
        "t1",
        "quick",
        "Test Template",
        ["A", "B", "C"],
      );

      const record = createLotteryRecord(template, "B");

      expect(record.templateId).toBe("t1");
      expect(record.templateType).toBe("quick");
      expect(record.templateTitle).toBe("Test Template");
      expect(record.templateOptions).toEqual(["A", "B", "C"]);
      expect(record.winner).toBe("B");
      expect(record.id).toBeDefined();
      expect(record.spunAt).toBeDefined();
    });
  });

  describe("calculateStatistics", () => {
    it("calculates correct statistics for records", () => {
      const templates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Quick Template", ["A", "B", "C"]),
        createMockTemplate("t2", "custom", "Custom Template", ["X", "Y"]),
      ];

      const records: LotteryRecord[] = [
        createMockRecord("r1", "t1", "quick", "Quick Template", ["A", "B", "C"], "A", "2024-01-01T00:00:00.000Z"),
        createMockRecord("r2", "t1", "quick", "Quick Template", ["A", "B", "C"], "B", "2024-01-01T01:00:00.000Z"),
        createMockRecord("r3", "t1", "quick", "Quick Template", ["A", "B", "C"], "A", "2024-01-01T02:00:00.000Z"),
        createMockRecord("r4", "t2", "custom", "Custom Template", ["X", "Y"], "X", "2024-01-01T03:00:00.000Z"),
        createMockRecord("r5", "t2", "custom", "Custom Template", ["X", "Y"], "X", "2024-01-01T04:00:00.000Z"),
      ];

      const stats = calculateStatistics(records, templates);

      expect(stats).toHaveLength(2);

      const t1Stats = stats.find((s) => s.templateId === "t1");
      const t2Stats = stats.find((s) => s.templateId === "t2");

      expect(t1Stats).toBeDefined();
      expect(t1Stats?.totalSpins).toBe(3);
      expect(t1Stats?.optionCounts["A"]).toBe(2);
      expect(t1Stats?.optionCounts["B"]).toBe(1);
      expect(t1Stats?.optionCounts["C"]).toBe(0);
      expect(t1Stats?.lastSpunAt).toBe("2024-01-01T02:00:00.000Z");

      expect(t2Stats).toBeDefined();
      expect(t2Stats?.totalSpins).toBe(2);
      expect(t2Stats?.optionCounts["X"]).toBe(2);
      expect(t2Stats?.optionCounts["Y"]).toBe(0);
      expect(t2Stats?.lastSpunAt).toBe("2024-01-01T04:00:00.000Z");
    });

    it("returns empty array when no records", () => {
      const templates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test", ["A", "B"]),
      ];

      const stats = calculateStatistics([], templates);
      expect(stats).toEqual([]);
    });

    it("sorts statistics by last spun time descending", () => {
      const templates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Template 1", ["A"]),
        createMockTemplate("t2", "quick", "Template 2", ["B"]),
        createMockTemplate("t3", "quick", "Template 3", ["C"]),
      ];

      const records: LotteryRecord[] = [
        createMockRecord("r1", "t1", "quick", "Template 1", ["A"], "A", "2024-01-01T00:00:00.000Z"),
        createMockRecord("r2", "t3", "quick", "Template 3", ["C"], "C", "2024-01-03T00:00:00.000Z"),
        createMockRecord("r3", "t2", "quick", "Template 2", ["B"], "B", "2024-01-02T00:00:00.000Z"),
      ];

      const stats = calculateStatistics(records, templates);

      expect(stats[0]?.templateId).toBe("t3");
      expect(stats[1]?.templateId).toBe("t2");
      expect(stats[2]?.templateId).toBe("t1");
    });

    it("excludes records without matching template", () => {
      const templates: LotteryTemplate[] = [
        createMockTemplate("t1", "quick", "Test", ["A", "B"]),
      ];

      const records: LotteryRecord[] = [
        createMockRecord("r1", "t1", "quick", "Test", ["A", "B"], "A", "2024-01-01T00:00:00.000Z"),
        createMockRecord("r2", "t999", "quick", "Unknown", ["X"], "X", "2024-01-02T00:00:00.000Z"),
      ];

      const stats = calculateStatistics(records, templates);

      expect(stats).toHaveLength(1);
      expect(stats[0]?.templateId).toBe("t1");
      expect(stats[0]?.totalSpins).toBe(1);
    });
  });
});
