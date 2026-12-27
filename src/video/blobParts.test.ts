import { describe, expect, it } from "vitest";
import { BlobParts, blobPartsStream } from "./blobParts";

const bytes = (...v: number[]) => new Uint8Array(v);
const read = async (p: BlobParts) => [...new Uint8Array(await p.blob("video/mp4").arrayBuffer())];

describe("BlobParts", () => {
  it("joins writes at the end", async () => {
    const p = new BlobParts();
    p.write(0, bytes(1, 2, 3));
    p.write(3, bytes(4, 5));
    expect(p.size).toBe(5);
    expect(await read(p)).toEqual([1, 2, 3, 4, 5]);
  });

  it("patches bytes inside one part", async () => {
    const p = new BlobParts();
    p.write(0, bytes(1, 2, 3, 4));
    p.write(4, bytes(5, 6, 7, 8));
    p.write(1, bytes(9, 9));
    expect(await read(p)).toEqual([1, 9, 9, 4, 5, 6, 7, 8]);
    expect(p.size).toBe(8);
  });

  it("patches bytes across parts", async () => {
    const p = new BlobParts();
    p.write(0, bytes(1, 2, 3));
    p.write(3, bytes(4, 5, 6));
    p.write(6, bytes(7, 8, 9));
    p.write(2, bytes(0, 0, 0, 0, 0));
    expect(await read(p)).toEqual([1, 2, 0, 0, 0, 0, 0, 8, 9]);
  });

  it("patches the end and runs on past it", async () => {
    const p = new BlobParts();
    p.write(0, bytes(1, 2, 3));
    p.write(2, bytes(7, 8, 9));
    expect(await read(p)).toEqual([1, 2, 7, 8, 9]);
    expect(p.size).toBe(5);
  });

  it("leaves a gap of zeros for a write past the end", async () => {
    const p = new BlobParts();
    p.write(0, bytes(1));
    p.write(3, bytes(4));
    expect(await read(p)).toEqual([1, 0, 0, 4]);
  });

  it("keeps a copy of the data, not the caller's buffer", async () => {
    const p = new BlobParts();
    const b = bytes(1, 2);
    p.write(0, b);
    b[0] = 9;
    expect(await read(p)).toEqual([1, 2]);
  });

  it("types the blob as asked", () => {
    const p = new BlobParts();
    p.write(0, bytes(1));
    expect(p.blob("image/gif").type).toBe("image/gif");
  });
});

describe("blobPartsStream", () => {
  it("writes a muxer's chunks at their positions", async () => {
    const p = new BlobParts();
    const w = blobPartsStream(p).getWriter();
    await w.write({ type: "write", data: bytes(0, 0, 0, 0), position: 0 });
    await w.write({ type: "write", data: bytes(5, 6), position: 4 });
    await w.write({ type: "write", data: bytes(1, 2), position: 0 });
    await w.close();
    expect(await read(p)).toEqual([1, 2, 0, 0, 5, 6]);
  });
});
