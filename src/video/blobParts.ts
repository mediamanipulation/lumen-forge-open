/** A file being written as a list of Blob parts (docs/video.md): writes at the end append a part,
 *  and a write over earlier bytes (MP4 and WebM fill in their sizes at the end) slices the parts
 *  around it. A long video is never one growing buffer, and the browser may keep big Blobs on
 *  disk. */

interface Part {
  start: number;
  blob: Blob;
}

export class BlobParts {
  private parts: Part[] = [];
  private end = 0;

  get size(): number {
    return this.end;
  }

  write(position: number, data: Uint8Array) {
    // A copy: the muxer may reuse its buffer.
    const blob = new Blob([data.slice() as BlobPart]);
    const n = blob.size;
    if (position >= this.end) {
      if (position > this.end) this.push(new Blob([new Uint8Array(position - this.end)]));
      this.push(blob);
      return;
    }
    const stop = position + n;
    const before: Part[] = [],
      after: Part[] = [];
    for (const p of this.parts) {
      const pEnd = p.start + p.blob.size;
      if (pEnd <= position) before.push(p);
      else if (p.start >= stop) after.push(p);
      else {
        // Overlapped: keep what lies outside the write.
        if (p.start < position) before.push({ start: p.start, blob: p.blob.slice(0, position - p.start) });
        if (pEnd > stop) after.push({ start: stop, blob: p.blob.slice(stop - p.start) });
      }
    }
    this.parts = [...before, { start: position, blob }, ...after];
    this.end = Math.max(this.end, stop);
  }

  blob(type: string): Blob {
    return new Blob(
      this.parts.map((p) => p.blob),
      { type },
    );
  }

  private push(blob: Blob) {
    this.parts.push({ start: this.end, blob });
    this.end += blob.size;
  }
}

/** A muxer's chunk: data to write at position. */
export interface PositionedChunk {
  type: "write";
  data: Uint8Array;
  position: number;
}

/** A stream a muxer (Mediabunny's StreamTarget) writes into parts through. */
export function blobPartsStream(parts: BlobParts): WritableStream<PositionedChunk> {
  return new WritableStream<PositionedChunk>({ write: (c) => parts.write(c.position, c.data) });
}
