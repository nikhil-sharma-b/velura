import { describe, expect, test } from "bun:test"

import {
  storageLabel,
  storageLevel,
} from "@/features/library/lib/storage-label"

describe("the storage meter's words", () => {
  test.each([
    [0, "normal", "Nothing stored yet · 5 GB free"],
    [200_000, "normal", "Less than 1 MB of 5 GB used"],
    [340_000_000, "normal", "340 MB of 5 GB used"],
    [1_200_000_000, "normal", "1.2 GB of 5 GB used"],
    [2_000_000_000, "normal", "2 GB of 5 GB used"],
    [4_499_999_999, "normal", "4.4 GB of 5 GB used"],
    [
      4_500_000_000,
      "nearly-full",
      "4.5 GB of 5 GB used. Delete or export what you no longer need.",
    ],
    [
      4_999_999_999,
      "nearly-full",
      "4.9 GB of 5 GB used. Delete or export what you no longer need.",
    ],
    [
      5_000_000_000,
      "full",
      "Storage full: 5 GB of 5 GB. Delete a document to make room.",
    ],
    [
      6_000_000_000,
      "full",
      "Storage full: 5 GB of 5 GB. Delete a document to make room.",
    ],
  ] as const)("%d bytes", (bytes, level, label) => {
    expect(storageLevel(bytes)).toBe(level)
    expect(storageLabel(bytes)).toBe(label)
  })
})
