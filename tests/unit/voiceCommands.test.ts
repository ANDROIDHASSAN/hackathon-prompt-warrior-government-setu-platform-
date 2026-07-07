import { describe, it, expect } from "vitest";
import { routeVoiceCommand } from "@/lib/voiceCommands";

describe("Voice command router (hands-free navigation)", () => {
  it("navigates to schemes", () => {
    expect(routeVoiceCommand("schemes dikhao")).toEqual({ action: "navigate", target: "schemes" });
  });
  it("navigates to complaints on status intent", () => {
    expect(routeVoiceCommand("meri complaint ka status")).toEqual({
      action: "navigate",
      target: "complaints",
    });
  });
  it("repeats", () => {
    expect(routeVoiceCommand("dobara bolo")).toEqual({ action: "repeat" });
  });
  it("stops", () => {
    expect(routeVoiceCommand("bas stop")).toEqual({ action: "stop" });
  });
  it("switches language", () => {
    expect(routeVoiceCommand("switch to Tamil")).toEqual({ action: "switchLanguage", lang: "ta" });
  });
  it("opens the form", () => {
    expect(routeVoiceCommand("form bharo")).toEqual({ action: "fillForm" });
  });
  it("treats anything else as a question for the agent", () => {
    const cmd = routeVoiceCommand("mujhe ghar ke liye madad chahiye");
    expect(cmd.action).toBe("ask");
  });
});
