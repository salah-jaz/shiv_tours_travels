import { afterEach, describe, expect, it, vi } from "vitest";

import dubaiImage from "@/assets/dubai-travel.webp";
import {
  fetchDeskSnapshot,
  getModuleApiUrl,
  packageImageFromKey,
  packageKeyFromImage,
  resolveDocumentUrl,
  saveDeskSnapshot,
  toDeskApiPayload,
  toDeskSnapshot,
  uploadMemberDocumentFile,
  type DeskApiPayload,
} from "@/lib/desk-api";

const sampleApiPayload: DeskApiPayload = {
  packages: [
    {
      id: "PK-204",
      country: "Dubai",
      title: "The city, after hours",
      nights: 4,
      days: 5,
      price: 78500,
      bookings: 18,
      status: "Published",
      imageKey: "dubai",
      inclusions: ["Flights", "4-star stay"],
    },
  ],
  vendors: [],
  customers: [],
  leads: [],
  quotes: [],
  bookings: [],
  payments: [],
  accounts: [
    {
      id: "AC-CASH",
      name: "Cash",
      type: "Cash",
      balance: 0,
      createdAt: "01 Nov 2026",
    },
  ],
  accountTransactions: [],
};

describe("desk-api helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps package image keys to imported assets and back", () => {
    expect(packageKeyFromImage(dubaiImage, "Dubai")).toBe("dubai");
    expect(packageImageFromKey("dubai", "Dubai")).toBe(dubaiImage);
    expect(packageImageFromKey("unknown", "Japan")).toBeTruthy();
  });

  it("converts between API payload and UI snapshot", () => {
    const snapshot = toDeskSnapshot(sampleApiPayload);
    expect(snapshot.packages[0]?.image).toBe(dubaiImage);

    const payload = toDeskApiPayload(snapshot);
    expect(payload.packages[0]?.imageKey).toBe("dubai");
  });

  it("fetches and saves desk snapshots via Laravel API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleApiPayload,
    });
    vi.stubGlobal("fetch", fetchMock);

    const loaded = await fetchDeskSnapshot();
    expect(loaded.packages).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/desk$/),
      expect.objectContaining({ method: "GET" }),
    );

    const saved = await saveDeskSnapshot(loaded);
    expect(saved.accounts).toHaveLength(1);
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/desk$/),
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("builds and calls module-specific API URLs", async () => {
    expect(getModuleApiUrl()).toMatch(/\/api\/desk$/);
    expect(getModuleApiUrl("bookings")).toMatch(/\/api\/bookings\?include=desk$/);
    expect(getModuleApiUrl("leads", false)).toMatch(/\/api\/leads$/);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleApiPayload,
    });
    vi.stubGlobal("fetch", fetchMock);

    const loaded = await fetchDeskSnapshot(undefined, "bookings");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings\?include=desk$/),
      expect.objectContaining({ method: "GET" }),
    );

    await saveDeskSnapshot(loaded, undefined, "leads");
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/leads\?include=desk$/),
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("resolves document URLs and uploads files to Laravel API", async () => {
    expect(resolveDocumentUrl("/api/documents/file/abc.pdf")).toMatch(
      /^http:\/\/127\.0\.0\.1:8000\/api\/documents\/file\/abc\.pdf$/,
    );
    expect(resolveDocumentUrl("data:image/png;base64,xyz")).toBe("data:image/png;base64,xyz");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        fileName: "passport.pdf",
        mimeType: "application/pdf",
        fileUrl: "/api/documents/file/uuid.pdf",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const file = new File(["pdf-bytes"], "passport.pdf", { type: "application/pdf" });
    const uploaded = await uploadMemberDocumentFile(file);
    expect(uploaded.fileName).toBe("passport.pdf");
    expect(uploaded.fileUrl).toBe("/api/documents/file/uuid.pdf");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/documents\/upload$/),
      expect.objectContaining({ method: "POST" }),
    );
  });
});
