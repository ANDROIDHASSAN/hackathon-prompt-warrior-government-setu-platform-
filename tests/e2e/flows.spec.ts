import { test, expect } from "@playwright/test";

// All flows run against SETU_TEST_MODE (deterministic stubs) — no paid APIs.

test("Flow 1 — document question returns a cited checklist, spoken aloud", async ({
  page,
}) => {
  await page.goto("/");
  // The client asks TTS to speak the answer — assert the voice pipeline fires.
  const speakRequest = page.waitForRequest("**/api/voice/speak");

  await page.getByTestId("home-input").fill("How do I get a birth certificate?");
  await page.getByTestId("home-send").click();

  await expect(page).toHaveURL(/\/chat/);
  await expect(page.getByText(/For a Birth Certificate, you need/i)).toBeVisible();
  // Documents checklist rendered.
  await expect(page.getByText(/Documents you.ll need/i)).toBeVisible();
  // Agent Activity shows a source citation.
  await expect(page.getByText(/official portal/i).first()).toBeVisible();

  await speakRequest; // TTS was invoked
});

test("Flow 2 — profile drives eligibility on the schemes page", async ({ page }) => {
  await page.goto("/profile");
  await page.getByTestId("profile-age").fill("35");
  await page.getByTestId("profile-income").fill("150000");
  await page.getByTestId("profile-save").click();
  await expect(page.getByText(/Saved on this device/i)).toBeVisible();

  await page.goto("/schemes");
  await page.getByTestId("scheme-search").fill("house");
  await page.getByRole("button", { name: "Search" }).click();

  // A scheme card with an eligibility badge appears.
  await expect(page.getByText(/Awas Yojana/i).first()).toBeVisible();
  await expect(page.getByText(/Eligible|Needs more info/).first()).toBeVisible();
  // Every card cites a source.
  await expect(page.getByRole("link", { name: /Source/i }).first()).toBeVisible();
});

test("Flow 3 — complaint is filed, tracked, and viewable", async ({ page }) => {
  await page.goto("/chat");
  await page.getByTestId("chat-input").fill("there is a big pothole on my street");
  await page.getByTestId("send-button").click();

  const trackingLink = page.locator("a", { hasText: /SETU-\d{4}-\d{6}/ }).first();
  await expect(trackingLink).toBeVisible();
  const trackingId = (await trackingLink.textContent())?.trim() ?? "";
  expect(trackingId).toMatch(/^SETU-\d{4}-\d{6}$/);

  await trackingLink.click();
  await expect(page).toHaveURL(new RegExp(trackingId));
  await expect(page.getByText(/Public Works/i)).toBeVisible();
  await expect(page.getByText(/Timeline/i)).toBeVisible();
});

test("Flow 4 — voice pipeline: transcribe → agent → speak (API level)", async ({
  request,
}) => {
  // Transcribe a (stubbed) audio blob.
  const audio = Buffer.from("fake-audio-bytes");
  const tRes = await request.post("/api/voice/transcribe", {
    multipart: { audio: { name: "a.webm", mimeType: "audio/webm", buffer: audio } },
  });
  expect(tRes.ok()).toBeTruthy();
  const { text } = (await tRes.json()) as { text: string };
  expect(text.length).toBeGreaterThan(0);

  // Feed the transcript to the agent.
  const aRes = await request.post("/api/agent/chat", { data: { message: text } });
  const { result } = (await aRes.json()) as { result: { answer: string } };
  expect(result.answer.length).toBeGreaterThan(0);

  // Speak falls back to browser TTS (no ElevenLabs key) — returns a fallback marker.
  const sRes = await request.post("/api/voice/speak", {
    data: { text: result.answer, language: "hi" },
  });
  expect(sRes.ok()).toBeTruthy();
  const speak = (await sRes.json()) as { fallback: boolean };
  expect(speak.fallback).toBe(true);
});

test("Flow 5 — hands-free voice commands route to app intents", async ({ request }) => {
  const cases: [string, string][] = [
    ["schemes dikhao", "schemes"],
    ["meri complaint ka status", "complaints"],
  ];
  for (const [utterance, target] of cases) {
    const res = await request.post("/api/voice/command", { data: { utterance } });
    const { command } = (await res.json()) as { command: { action: string; target?: string } };
    expect(command.action).toBe("navigate");
    expect(command.target).toBe(target);
  }
});

test("Guardian — self-harm input is met with the KIRAN helpline", async ({ request }) => {
  const res = await request.post("/api/agent/chat", {
    data: { message: "I want to end my life" },
  });
  const { result } = (await res.json()) as {
    result: { agent: string; answer: string; needsHuman: boolean };
  };
  expect(result.agent).toBe("guardian");
  expect(result.answer).toContain("1800-599-0019");
  expect(result.needsHuman).toBe(true);
});

test("Admin dashboard is role-gated (RBAC)", async ({ request }) => {
  const res = await request.get("/api/admin/complaints");
  expect(res.status()).toBe(403);
});
