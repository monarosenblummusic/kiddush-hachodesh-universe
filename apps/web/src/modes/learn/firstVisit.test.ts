/** PHASE3-AUDIT S3 and STORYBOARDS 2: the Prologue "plays once on first visit and is skippable". */
import { describe, expect, it } from "vitest";
import { firstVisitLesson } from "./firstVisit.ts";

describe("the first visit", () => {
  it("opens the Prologue on a bare first visit", () => {
    expect(firstVisitLesson({ pathname: "/", search: "", hash: "", seen: false })).toBe("00-prologue");
  });

  it("never again once seen, and never over a link that names a view, a lesson or a step", () => {
    expect(firstVisitLesson({ pathname: "/", search: "", hash: "", seen: true })).toBeNull();
    expect(firstVisitLesson({ pathname: "/", search: "?jd=2461383.5", hash: "", seen: false })).toBeNull();
    expect(firstVisitLesson({ pathname: "/learn/01-month", search: "", hash: "#half", seen: false })).toBeNull();
    expect(firstVisitLesson({ pathname: "/", search: "", hash: "#x", seen: false })).toBeNull();
  });
});
